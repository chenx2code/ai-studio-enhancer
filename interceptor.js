(function () {
  'use strict';

  // Guard against double installation when injected via manifest world: "MAIN"
  if (window.__AISE_INTERCEPTOR_INSTALLED__) return;
  window.__AISE_INTERCEPTOR_INSTALLED__ = true;

  // Define core keywords for target APIs
  const TARGET_KEYWORDS = [
    'CreatePrompt',
    'ResolveDriveResource',
    'UpdatePrompt'
  ];

  // Match Google Drive v3 file metadata XHR endpoints across Google API hosts
  const DRIVE_METADATA_URL_REGEX = /^https:\/\/(?:content|www|clients6)\.googleapis\.com\/drive\/v3\/files\/([^/?#]+)(?:[?#]|$)/i;

  // Strict MIME whitelist for inline binary/media pairs (explicitly excludes URLs and text/JSON blobs)
  const INLINE_MEDIA_MIME_REGEX = /^(?:image|audio|video)\/[a-zA-Z0-9.+_-]+$|^application\/(?:pdf|octet-stream|zip|x-pdf|msword|vnd\.[a-zA-Z0-9.+_-]+)$/i;
  const BASE64_CHUNK_REGEX = /^[A-Za-z0-9+/=_-]+$/;
  const DRIVE_ID_ALLOWLIST_REGEX = /^[A-Za-z0-9_-]{10,120}$/;
  const PINNED_EXPORT_TTL_MS = 5 * 60 * 1000;

  const GOOGLE_APPS_EXPORT_MAP = {
    'application/vnd.google-apps.document': {
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ext: '.docx'
    },
    'application/vnd.google-apps.spreadsheet': {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ext: '.xlsx'
    },
    'application/vnd.google-apps.presentation': {
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      ext: '.pptx'
    }
  };

  // Atomic session media cache, Drive ID allowlist, pinned export snapshots, and Bearer closure
  let aiseAssetStore = new Map();        // assetKey -> { mimeType, base64, approxBytes }
  let aiseAllowedDriveIds = new Set();   // Drive File IDs belonging to the active conversation
  const aisePinnedExports = new Map();   // exportId -> { store, allowedDriveIds, timerId }
  const aiseActiveAborts = new Map();    // requestId -> AbortController
  let aiseDriveBearer = '';
  let aiseAssetSeq = 0;

  function aiseGetTargetOrigin() {
    try {
      if (window.location && window.location.origin && window.location.origin !== 'null') {
        return window.location.origin;
      }
    } catch (e) {
      // Ignore origin lookup errors
    }
    return '*';
  }

  // Match Google Drive v2/v3 endpoints (including batch) for Bearer capture
  const DRIVE_BEARER_URL_REGEX = /googleapis\.com\/(?:batch\/)?drive\/v[23]\//i;
  const BEARER_HEADER_REGEX = /^Bearer\s+(\S+)$/i;

  function aiseNotifyBearerReady() {
    window.postMessage(
      { source: 'AISE_INTERCEPTOR', type: 'AISE_DRIVE_BEARER_READY' },
      aiseGetTargetOrigin()
    );
  }

  function aiseExtractBearerFromHeaders(headers) {
    if (!headers) return '';
    let auth = '';
    if (typeof Headers !== 'undefined' && headers instanceof Headers) {
      auth = headers.get('authorization') || headers.get('Authorization') || '';
    } else if (Array.isArray(headers)) {
      const found = headers.find((pair) => Array.isArray(pair) && String(pair[0]).toLowerCase() === 'authorization');
      auth = found ? found[1] : '';
    } else if (typeof headers === 'object') {
      const keys = Object.keys(headers);
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].toLowerCase() === 'authorization') {
          auth = headers[keys[i]];
          break;
        }
      }
    }
    if (typeof auth !== 'string') return '';
    const match = auth.trim().match(BEARER_HEADER_REGEX);
    return match ? `Bearer ${match[1]}` : '';
  }

  function aiseCaptureDriveBearer(url, primaryHeaders, secondaryHeaders) {
    if (!url || !DRIVE_BEARER_URL_REGEX.test(String(url))) return;
    const nextBearer =
      aiseExtractBearerFromHeaders(primaryHeaders) ||
      aiseExtractBearerFromHeaders(secondaryHeaders);
    if (!nextBearer) return;
    const changed = nextBearer !== aiseDriveBearer;
    aiseDriveBearer = nextBearer;
    if (changed) {
      // Broadcast readiness without exposing the token value to the content script
      aiseNotifyBearerReady();
    }
  }

  function aiseReadGapiBearer() {
    try {
      const tokenObj =
        (window.gapi && window.gapi.client && typeof window.gapi.client.getToken === 'function'
          ? window.gapi.client.getToken()
          : null) ||
        (window.gapi && window.gapi.auth && typeof window.gapi.auth.getToken === 'function'
          ? window.gapi.auth.getToken()
          : null);
      const accessToken =
        tokenObj && typeof tokenObj.access_token === 'string'
          ? tokenObj.access_token.trim()
          : '';
      if (accessToken.length > 20) {
        return `Bearer ${accessToken}`;
      }
    } catch (e) {
      // Ignore errors when gapi is unavailable or restricted
    }
    return '';
  }

  function aiseResolveDriveBearer(options = {}) {
    const forceRefresh = Boolean(options.forceRefresh);
    const expiredBearer = options.expiredBearer || '';
    if (!forceRefresh && aiseDriveBearer) {
      return aiseDriveBearer;
    }
    const liveBearer = aiseReadGapiBearer();
    if (liveBearer && liveBearer !== expiredBearer) {
      aiseDriveBearer = liveBearer;
      return liveBearer;
    }
    return '';
  }

  function aiseIsLikelyBase64(str) {
    if (typeof str !== 'string' || str.length <= 64 || str.startsWith('[OMITTED_')) return false;
    // Sample head, middle, and tail to stay O(1) even on multi-megabyte payloads
    const len = str.length;
    const sampleSize = 512;
    if (len <= sampleSize * 3) {
      return BASE64_CHUNK_REGEX.test(str);
    }
    const mid = Math.floor((len - sampleSize) / 2);
    return (
      BASE64_CHUNK_REGEX.test(str.slice(0, sampleSize)) &&
      BASE64_CHUNK_REGEX.test(str.slice(mid, mid + sampleSize)) &&
      BASE64_CHUNK_REGEX.test(str.slice(len - sampleSize))
    );
  }

  function aiseEstimateDecodedBytes(base64) {
    const len = base64.length;
    const pad = base64.endsWith('==') ? 2 : (base64.endsWith('=') ? 1 : 0);
    return Math.max(0, Math.floor(len * 0.75) - pad);
  }

  function aiseIsInlineMediaPair(pair) {
    if (!Array.isArray(pair) || pair.length < 2) return false;
    if (typeof pair[0] !== 'string' || typeof pair[1] !== 'string') return false;
    const mime = pair[0].trim();
    if (!mime || mime.includes('://') || !INLINE_MEDIA_MIME_REGEX.test(mime)) return false;
    return aiseIsLikelyBase64(pair[1]);
  }

  function aiseStashInlineMedia(pair, targetStore, rpcInlineMap) {
    if (!aiseIsInlineMediaPair(pair)) return null;
    const mimeType = pair[0].trim();
    const base64 = pair[1];
    const approxBytes = aiseEstimateDecodedBytes(base64);

    // Deduplicate identical inline payloads within a single RPC via fingerprint + strict equality
    const head = base64.slice(0, 64);
    const tail = base64.slice(-64);
    const fpKey = `${mimeType}|${base64.length}|${head}|${tail}`;
    let bucket = rpcInlineMap.get(fpKey);
    let assetKey = '';

    if (bucket) {
      for (let i = 0; i < bucket.length; i++) {
        if (bucket[i].base64 === base64) {
          assetKey = bucket[i].assetKey;
          break;
        }
      }
    }

    if (!assetKey) {
      assetKey = `inline_${++aiseAssetSeq}`;
      targetStore.set(assetKey, { mimeType, base64, approxBytes });
      if (!bucket) {
        bucket = [];
        rpcInlineMap.set(fpKey, bucket);
      }
      bucket.push({ base64, assetKey });
    }

    // Preserve [mimeType, placeholder, meta] array contract for full backward compatibility
    return [
      mimeType,
      '[OMITTED_MEDIA_DATA]',
      {
        __aiseInlineAsset: true,
        assetKey,
        mimeType,
        approxBytes
      }
    ];
  }

  function aiseCollectDriveIdsFromSlot(slot, targetSet) {
    function walk(node, depth) {
      if (depth > 4 || node === null || node === undefined) return;
      if (typeof node === 'string') {
        const trimmed = node.trim();
        if (!trimmed || trimmed.startsWith('[OMITTED_') || trimmed === 'Document' || trimmed === 'File') return;
        if (DRIVE_ID_ALLOWLIST_REGEX.test(trimmed)) {
          targetSet.add(trimmed);
        }
        return;
      }
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          walk(node[i], depth + 1);
        }
      }
    }
    walk(slot, 0);
  }

  function aiseBase64ToUint8Array(base64) {
    const normalized = /[_-]/.test(base64)
      ? base64.replace(/-/g, '+').replace(/_/g, '/')
      : base64;
    const binary = atob(normalized);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // --- Hook window.fetch to capture Drive Bearer token ---
  const aiseOrigFetch = window.fetch;
  if (typeof aiseOrigFetch === 'function') {
    window.fetch = function (...args) {
      try {
        const req = args[0];
        const init = args[1] || {};
        let url = '';
        if (typeof req === 'string') {
          url = req;
        } else if (typeof URL !== 'undefined' && req instanceof URL) {
          url = req.href;
        } else if (req && typeof req.url === 'string') {
          url = req.url;
        }
        if (url) {
          aiseCaptureDriveBearer(url, init && init.headers, req && req.headers);
        }
      } catch (e) {
        // Ignore fetch hook inspection errors
      }
      return aiseOrigFetch.apply(this, args);
    };
  }

  const DRIVE_RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
  const DRIVE_MAX_TRANSIENT_RETRIES = 2;
  const DRIVE_META_TIMEOUT_MS = 15000;
  const DRIVE_IDLE_TIMEOUT_MS = 45000;
  const DRIVE_MAX_RETRY_AFTER_MS = 10000;

  function aiseSleepWithSignal(ms, signal) {
    return new Promise((resolve) => {
      if (signal && signal.aborted) {
        resolve();
        return;
      }
      let settled = false;
      let timer = null;
      const done = () => {
        if (settled) return;
        settled = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        if (signal) signal.removeEventListener('abort', done);
        resolve();
      };
      if (signal) signal.addEventListener('abort', done, { once: true });
      timer = setTimeout(done, Math.max(0, ms));
    });
  }

  function aiseParseRetryAfterMs(headerValue) {
    if (!headerValue || typeof headerValue !== 'string') return 0;
    const trimmed = headerValue.trim();
    if (!trimmed) return 0;
    const asSeconds = Number(trimmed);
    if (Number.isFinite(asSeconds) && asSeconds >= 0) {
      return Math.min(DRIVE_MAX_RETRY_AFTER_MS, Math.max(250, Math.round(asSeconds * 1000)));
    }
    const parsedDate = Date.parse(trimmed);
    if (Number.isFinite(parsedDate)) {
      const delta = parsedDate - Date.now();
      if (delta > 0) {
        return Math.min(DRIVE_MAX_RETRY_AFTER_MS, Math.max(250, delta));
      }
    }
    return 0;
  }

  function aiseComputeRetryDelayMs(attempt, retryAfterMs) {
    if (retryAfterMs > 0) return retryAfterMs;
    const base = 500 * Math.pow(2, attempt);
    const jitter = Math.floor(Math.random() * 300);
    return Math.min(DRIVE_MAX_RETRY_AFTER_MS, base + jitter);
  }

  // Create a child AbortController linked to parentSignal with a resettable idle timeout
  function aiseCreateLinkedAbortController(parentSignal, timeoutMs) {
    const child = new AbortController();
    let timedOut = false;
    let timer = null;

    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const resetTimeout = () => {
      clearTimer();
      if (timeoutMs > 0 && !child.signal.aborted) {
        timer = setTimeout(() => {
          timedOut = true;
          try { child.abort(); } catch (e) {}
        }, timeoutMs);
      }
    };

    const onParentAbort = () => {
      clearTimer();
      try { child.abort(); } catch (e) {}
    };

    if (parentSignal) {
      if (parentSignal.aborted) {
        onParentAbort();
      } else {
        parentSignal.addEventListener('abort', onParentAbort, { once: true });
      }
    }
    if (!child.signal.aborted) {
      resetTimeout();
    }

    return {
      signal: child.signal,
      resetTimeout,
      didTimeout: () => timedOut,
      cleanup: () => {
        clearTimer();
        if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
      }
    };
  }

  async function aiseFetchDriveMetadata(driveFileId, bearer, signal) {
    if (signal && signal.aborted) {
      return { ok: false, reason: 'ABORTED' };
    }
    const metaUrl =
      `https://content.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}` +
      `?supportsAllDrives=true&fields=${encodeURIComponent('id,mimeType,name,fileExtension')}`;
    const linked = aiseCreateLinkedAbortController(signal, DRIVE_META_TIMEOUT_MS);
    try {
      const resp = await aiseOrigFetch(metaUrl, {
        method: 'GET',
        headers: { Authorization: bearer },
        signal: linked.signal
      });
      if (resp.status === 401) {
        return { ok: false, reason: 'AUTH_EXPIRED' };
      }
      if (!resp.ok) {
        const retryable = DRIVE_RETRYABLE_STATUSES.has(resp.status);
        const retryAfterMs = retryable ? aiseParseRetryAfterMs(resp.headers.get('retry-after')) : 0;
        return { ok: false, reason: `HTTP_${resp.status}`, retryable, retryAfterMs };
      }

      let data = null;
      try {
        data = await resp.json();
      } catch (e) {
        if (signal && signal.aborted) {
          return { ok: false, reason: 'ABORTED' };
        }
        if (linked.didTimeout()) {
          return { ok: false, reason: 'TIMEOUT', retryable: true, retryAfterMs: 0 };
        }
        return { ok: false, reason: 'INVALID_METADATA_JSON' };
      }

      if (!data || typeof data !== 'object' || Array.isArray(data) || data.error) {
        return { ok: false, reason: 'INVALID_METADATA_RESPONSE' };
      }

      const resolvedId = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : driveFileId;
      const name = typeof data.name === 'string' ? data.name.trim() : '';
      const mimeType = typeof data.mimeType === 'string' ? data.mimeType.trim() : '';
      const fileExtension = typeof data.fileExtension === 'string' ? data.fileExtension.trim() : '';

      // Broadcast raw Drive metadata using the existing FROM_INTERCEPTOR contract
      // so State caches the original MIME (not exported .docx/.xlsx/.pptx MIME)
      if (name || mimeType) {
        window.postMessage(
          {
            type: 'FROM_INTERCEPTOR',
            apiKeyword: 'DRIVE_FILE_METADATA',
            payload: { id: resolvedId, name, mimeType, fileExtension }
          },
          aiseGetTargetOrigin()
        );
      }

      return { ok: true, name, mimeType, fileExtension };
    } catch (err) {
      if (signal && signal.aborted) {
        return { ok: false, reason: 'ABORTED' };
      }
      if (linked.didTimeout()) {
        return { ok: false, reason: 'TIMEOUT', retryable: true, retryAfterMs: 0 };
      }
      return { ok: false, reason: 'FETCH_ERROR', retryable: true, retryAfterMs: 0 };
    } finally {
      linked.cleanup();
    }
  }

  async function aiseFetchDriveBytes(driveFileId, mimeType, needsMetadata, maxBytes, signal) {
    const bearer = aiseResolveDriveBearer();
    if (!bearer) {
      return { ok: false, reason: 'NO_AUTH_TOKEN' };
    }

    let cachedMeta = null;
    let metaExhausted = false;

    const executeAttempt = async (activeBearer) => {
      if (signal && signal.aborted) {
        return { ok: false, reason: 'ABORTED' };
      }
      let resolvedName = '';
      let resolvedMime = mimeType || 'application/octet-stream';
      let resolvedExt = '';
      let exportedExt = '';

      if (needsMetadata) {
        if (!cachedMeta && !metaExhausted) {
          for (let metaAttempt = 0; metaAttempt <= DRIVE_MAX_TRANSIENT_RETRIES; metaAttempt++) {
            const metaRes = await aiseFetchDriveMetadata(driveFileId, activeBearer, signal);
            if (!metaRes.ok && (metaRes.reason === 'AUTH_EXPIRED' || metaRes.reason === 'ABORTED')) {
              return metaRes;
            }
            if (metaRes.ok) {
              cachedMeta = metaRes;
              break;
            }
            if (metaRes.retryable && metaAttempt < DRIVE_MAX_TRANSIENT_RETRIES && !(signal && signal.aborted)) {
              await aiseSleepWithSignal(aiseComputeRetryDelayMs(metaAttempt, metaRes.retryAfterMs), signal);
              continue;
            }
            metaExhausted = true;
            break;
          }
        }
        if (cachedMeta) {
          resolvedName = cachedMeta.name || '';
          resolvedExt = cachedMeta.fileExtension || '';
          if (cachedMeta.mimeType) {
            resolvedMime = cachedMeta.mimeType;
          }
        }
      }

      if (signal && signal.aborted) {
        return { ok: false, reason: 'ABORTED' };
      }

      let url;
      if (resolvedMime && resolvedMime.startsWith('application/vnd.google-apps.')) {
        const exportSpec = GOOGLE_APPS_EXPORT_MAP[resolvedMime];
        if (!exportSpec) {
          return { ok: false, reason: 'UNSUPPORTED_GOOGLE_APP' };
        }
        url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}/export?mimeType=${encodeURIComponent(exportSpec.mimeType)}&supportsAllDrives=true`;
        resolvedMime = exportSpec.mimeType;
        exportedExt = exportSpec.ext;
      } else {
        url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media&supportsAllDrives=true`;
      }

      const linked = aiseCreateLinkedAbortController(signal, DRIVE_IDLE_TIMEOUT_MS);
      let reader = null;
      try {
        // Use native fetch reference to bypass our own fetch hook
        const resp = await aiseOrigFetch(url, {
          method: 'GET',
          headers: { Authorization: activeBearer },
          signal: linked.signal
        });

        if (resp.status === 401) {
          return { ok: false, reason: 'AUTH_EXPIRED' };
        }
        if (!resp.ok) {
          const retryable = DRIVE_RETRYABLE_STATUSES.has(resp.status);
          const retryAfterMs = retryable ? aiseParseRetryAfterMs(resp.headers.get('retry-after')) : 0;
          return { ok: false, reason: `HTTP_${resp.status}`, retryable, retryAfterMs };
        }

        const contentLength = Number(resp.headers.get('content-length') || 0);
        if (contentLength > 0 && contentLength > maxBytes) {
          return { ok: false, reason: 'EXCEEDS_MAX_SIZE' };
        }

        const headerMime = resp.headers.get('content-type');
        if (headerMime && !headerMime.includes('octet-stream')) {
          resolvedMime = headerMime.split(';')[0].trim();
        }

        if (!resp.body || typeof resp.body.getReader !== 'function') {
          linked.resetTimeout();
          const fallbackBuf = await resp.arrayBuffer();
          if (fallbackBuf.byteLength > maxBytes) {
            return { ok: false, reason: 'EXCEEDS_MAX_SIZE' };
          }
          return {
            ok: true,
            bytes: new Uint8Array(fallbackBuf),
            mimeType: resolvedMime,
            resolvedName,
            resolvedExt,
            exportedExt
          };
        }

        reader = resp.body.getReader();
        const chunks = [];
        let total = 0;

        while (true) {
          linked.resetTimeout();
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;
          total += value.byteLength;
          if (total > maxBytes) {
            reader.cancel().catch(() => {});
            return { ok: false, reason: 'EXCEEDS_MAX_SIZE' };
          }
          chunks.push(value);
        }

        const merged = new Uint8Array(total);
        let pos = 0;
        for (let i = 0; i < chunks.length; i++) {
          merged.set(chunks[i], pos);
          pos += chunks[i].byteLength;
        }

        return {
          ok: true,
          bytes: merged,
          mimeType: resolvedMime,
          resolvedName,
          resolvedExt,
          exportedExt
        };
      } catch (err) {
        if (reader) {
          try { reader.cancel().catch(() => {}); } catch (e) {}
        }
        if (signal && signal.aborted) {
          return { ok: false, reason: 'ABORTED' };
        }
        if (linked.didTimeout()) {
          return { ok: false, reason: 'TIMEOUT', retryable: true, retryAfterMs: 0 };
        }
        return { ok: false, reason: 'FETCH_ERROR', retryable: true, retryAfterMs: 0 };
      } finally {
        linked.cleanup();
      }
    };

    const executeWithTransientRetries = async (activeBearer) => {
      let lastResult = null;
      for (let attempt = 0; attempt <= DRIVE_MAX_TRANSIENT_RETRIES; attempt++) {
        lastResult = await executeAttempt(activeBearer);
        if (lastResult.ok || !lastResult.retryable || (signal && signal.aborted)) {
          return lastResult;
        }
        if (attempt < DRIVE_MAX_TRANSIENT_RETRIES) {
          await aiseSleepWithSignal(aiseComputeRetryDelayMs(attempt, lastResult.retryAfterMs), signal);
          if (signal && signal.aborted) {
            return { ok: false, reason: 'ABORTED' };
          }
        }
      }
      return lastResult;
    };

    let result = await executeWithTransientRetries(bearer);
    if (!result.ok && result.reason === 'AUTH_EXPIRED' && !(signal && signal.aborted)) {
      const expiredBearer = bearer;
      if (aiseDriveBearer === expiredBearer) {
        aiseDriveBearer = '';
      }
      const refreshed = aiseResolveDriveBearer({ forceRefresh: true, expiredBearer });
      if (refreshed) {
        metaExhausted = false;
        result = await executeWithTransientRetries(refreshed);
      }
    }
    return result;
  }

  function aisePostAssetResult(payload, transfer) {
    window.postMessage(
      Object.assign({ source: 'AISE_INTERCEPTOR', type: 'AISE_ASSET_RESULT' }, payload),
      aiseGetTargetOrigin(),
      transfer || undefined
    );
  }

  function aiseReleasePinnedExport(exportId) {
    const pinned = aisePinnedExports.get(exportId);
    if (!pinned) return;
    clearTimeout(pinned.timerId);
    aisePinnedExports.delete(exportId);
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const expectedOrigin = aiseGetTargetOrigin();
    if (expectedOrigin !== '*' && event.origin !== expectedOrigin) return;
    if (!event.data || event.data.source !== 'AISE_CONTENT') return;

    const { type, requestId, exportId } = event.data;

    if (type === 'AISE_EXPORT_BEGIN') {
      if (typeof exportId === 'string' && exportId) {
        aiseReleasePinnedExport(exportId);
        const timerId = setTimeout(() => {
          aisePinnedExports.delete(exportId);
        }, PINNED_EXPORT_TTL_MS);
        aisePinnedExports.set(exportId, {
          store: aiseAssetStore,
          allowedDriveIds: aiseAllowedDriveIds,
          timerId
        });
      }
      return;
    }

    if (type === 'AISE_EXPORT_END') {
      if (typeof exportId === 'string' && exportId) {
        aiseReleasePinnedExport(exportId);
      }
      return;
    }

    if (type === 'AISE_CHECK_DRIVE_TOKEN') {
      const hasToken = Boolean(aiseResolveDriveBearer());
      window.postMessage(
        { source: 'AISE_INTERCEPTOR', type: 'AISE_DRIVE_TOKEN_STATUS', requestId, hasToken },
        aiseGetTargetOrigin()
      );
      return;
    }

    if (type === 'AISE_ABORT_ASSET') {
      const ctrl = aiseActiveAborts.get(requestId);
      if (ctrl) {
        ctrl.abort();
        aiseActiveAborts.delete(requestId);
      }
      return;
    }

    if (type !== 'AISE_FETCH_ASSET') return;

    const { mode, assetKey, driveFileId, mimeType, maxBytes = 80 * 1024 * 1024 } = event.data;
    const pinned = exportId ? aisePinnedExports.get(exportId) : null;
    const activeStore = pinned ? pinned.store : aiseAssetStore;
    const activeAllowedDriveIds = pinned ? pinned.allowedDriveIds : aiseAllowedDriveIds;

    const ctrl = new AbortController();
    aiseActiveAborts.set(requestId, ctrl);

    try {
      if (mode === 'inline') {
        const entry = activeStore.get(assetKey);
        if (!entry) {
          aisePostAssetResult({ requestId, ok: false, reason: 'NOT_FOUND' });
          return;
        }
        // Pre-check estimated decoded size before allocating bytes with atob()
        if (entry.base64.length * 0.75 > maxBytes) {
          aisePostAssetResult({ requestId, ok: false, reason: 'EXCEEDS_MAX_SIZE' });
          return;
        }
        // Decode a fresh Uint8Array per request to avoid Detached ArrayBuffer on repeated exports
        const bytes = aiseBase64ToUint8Array(entry.base64);
        if (bytes.byteLength > maxBytes) {
          aisePostAssetResult({ requestId, ok: false, reason: 'EXCEEDS_MAX_SIZE' });
          return;
        }
        aisePostAssetResult(
          { requestId, ok: true, mimeType: entry.mimeType, buffer: bytes.buffer },
          [bytes.buffer]
        );
        return;
      }

      if (mode === 'drive') {
        if (typeof driveFileId !== 'string' || !activeAllowedDriveIds.has(driveFileId)) {
          aisePostAssetResult({ requestId, ok: false, reason: 'DRIVE_ID_NOT_ALLOWED' });
          return;
        }
        const res = await aiseFetchDriveBytes(
          driveFileId,
          mimeType,
          Boolean(event.data.needsMetadata),
          maxBytes,
          ctrl.signal
        );
        if (!res.ok) {
          aisePostAssetResult({ requestId, ok: false, reason: res.reason });
          return;
        }
        aisePostAssetResult(
          {
            requestId,
            ok: true,
            mimeType: res.mimeType,
            resolvedName: res.resolvedName || '',
            resolvedExt: res.resolvedExt || '',
            exportedExt: res.exportedExt || '',
            buffer: res.bytes.buffer
          },
          [res.bytes.buffer]
        );
      }
    } catch (err) {
      const reason = err && err.name === 'AbortError' ? 'ABORTED' : 'FETCH_ERROR';
      aisePostAssetResult({ requestId, ok: false, reason });
    } finally {
      aiseActiveAborts.delete(requestId);
    }
  });

  function isSafeShortString(str) {
    if (typeof str !== 'string') return false;
    const trimmed = str.trim();
    if (!trimmed || trimmed.length >= 500) return false;
    if (/^data:[^;]+;base64,/i.test(trimmed)) return false;
    if (trimmed.length >= 180 && /^[A-Za-z0-9+/=_-]+$/.test(trimmed)) return false;
    return true;
  }

  // Collect short non-blob strings up to a shallow depth for attachment metadata inspection
  function extractShallowSafeStrings(root) {
    const out = [];
    const seen = new Set();
    const maxItems = 24;
    const maxDepth = 4;

    function walk(node, depth) {
      if (out.length >= maxItems || node === null || node === undefined) return;
      if (typeof node === 'string') {
        const trimmed = node.trim();
        if (!isSafeShortString(trimmed)) return;
        if (!seen.has(trimmed)) {
          seen.add(trimmed);
          out.push(trimmed);
        }
        return;
      }
      if (depth >= maxDepth) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length && out.length < maxItems; i++) {
          walk(node[i], depth + 1);
        }
      } else if (typeof node === 'object') {
        const vals = Object.values(node);
        for (let i = 0; i < vals.length && out.length < maxItems; i++) {
          walk(vals[i], depth + 1);
        }
      }
    }

    walk(root, 0);
    return out;
  }

  // Sanitize a single turn[1] image entry while preserving slot count and any Drive File IDs
  function sanitizeImageSlot(imgEntry) {
    if (typeof imgEntry === 'string') {
      const trimmed = imgEntry.trim();
      return isSafeShortString(trimmed) ? trimmed : '[OMITTED_IMAGE]';
    }
    if (imgEntry && (Array.isArray(imgEntry) || typeof imgEntry === 'object')) {
      const safeStrings = extractShallowSafeStrings(imgEntry);
      if (safeStrings.length === 1) return safeStrings[0];
      if (safeStrings.length > 1) return safeStrings;
    }
    return '[OMITTED_IMAGE]';
  }

  // Check if a URL contains any of the target keywords
  function getTargetKeyword(url) {
    if (!url) return null;
    // Ensure URL is a string
    const urlStr = typeof url === 'string' ? url : url.toString();
    return TARGET_KEYWORDS.find(keyword => urlStr.includes(keyword));
  }

  // Extract Drive File ID when URL points to Drive v3 metadata JSON (excluding media downloads)
  function getDriveFileIdFromUrl(url) {
    if (!url) return null;
    const urlStr = typeof url === 'string' ? url : url.toString();
    const match = urlStr.match(DRIVE_METADATA_URL_REGEX);
    if (!match) return null;
    if (/[?&]alt=media(?:[&#]|$)/i.test(urlStr)) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch (e) {
      return match[1];
    }
  }

  // --- Intercept XMLHttpRequest ---
  const originalXhrOpen = window.XMLHttpRequest.prototype.open;
  const originalXhrSetRequestHeader = window.XMLHttpRequest.prototype.setRequestHeader;
  const originalXhrSend = window.XMLHttpRequest.prototype.send;

  window.XMLHttpRequest.prototype.open = function (...args) {
    this._method = typeof args[0] === 'string' ? args[0].toUpperCase() : 'GET';
    // Ensure _url is a string even if a URL object is passed
    this._url = typeof args[1] === 'string' ? args[1] : (args[1] ? args[1].toString() : '');
    return originalXhrOpen.apply(this, args);
  };

  window.XMLHttpRequest.prototype.setRequestHeader = function (header, value) {
    try {
      if (typeof header === 'string' && header.toLowerCase() === 'authorization' && this._url) {
        aiseCaptureDriveBearer(this._url, { Authorization: value });
      }
    } catch (e) {
      // Ignore header inspection errors
    }
    return originalXhrSetRequestHeader.apply(this, arguments);
  };

  window.XMLHttpRequest.prototype.send = function (...args) {
    const matchedKeyword = getTargetKeyword(this._url);
    const driveFileId = !matchedKeyword && this._method !== 'DELETE'
      ? getDriveFileIdFromUrl(this._url)
      : null;

    // Only attach listener if this is a target API request or Drive metadata request
    if (matchedKeyword || driveFileId) {
      const xhr = this;

      // Use loadend so it always fires (success, error, or abort)
      function onLoadEnd() {
        xhr.removeEventListener('loadend', onLoadEnd);
        if (xhr.readyState !== 4) return;

        if (driveFileId) {
          if (typeof xhr.status === 'number' && (xhr.status < 200 || xhr.status >= 300)) return;
          try {
            let data = null;
            if (!xhr.responseType || xhr.responseType === 'text') {
              if (!xhr.responseText) return;
              data = JSON.parse(xhr.responseText);
            } else if (xhr.responseType === 'json') {
              data = xhr.response;
            } else {
              return;
            }

            if (!data || typeof data !== 'object' || Array.isArray(data) || data.error) return;
            const resolvedId = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : driveFileId;
            const name = typeof data.name === 'string' ? data.name.trim() : '';
            const mimeType = typeof data.mimeType === 'string' ? data.mimeType.trim() : '';
            const fileExtension = typeof data.fileExtension === 'string' ? data.fileExtension.trim() : '';
            if (!resolvedId || (!name && !mimeType)) return;

            window.postMessage({
              type: 'FROM_INTERCEPTOR',
              apiKeyword: 'DRIVE_FILE_METADATA',
              payload: {
                id: resolvedId,
                name,
                mimeType,
                fileExtension
              }
            }, '*');
          } catch (e) {
            // Ignore non-JSON or aborted Drive metadata responses
          }
          return;
        }

        try {
          if (!xhr.responseType || xhr.responseType === 'text') {
            // Proceed to parse text JSON
          } else {
            return;
          }
          const data = JSON.parse(xhr.responseText);
          let turns = null;
          let promptData = null;

          if (matchedKeyword === 'ResolveDriveResource') {
            turns = data?.[0]?.[13]?.[0];
            promptData = data?.[0]?.[4];
          } else if (matchedKeyword === 'UpdatePrompt' || matchedKeyword === 'CreatePrompt') {
            turns = data?.[13]?.[0];
            promptData = data?.[4];
          }

          // Clean up heavy data from turns to prevent memory bloat (OOM)
          const isHttpOk = typeof xhr.status === 'number' && xhr.status >= 200 && xhr.status < 300;
          if (turns && Array.isArray(turns)) {
            const nextStore = isHttpOk ? new Map() : null;
            const nextAllowedDriveIds = isHttpOk ? new Set() : null;
            const rpcInlineMap = isHttpOk ? new Map() : null;

            turns.forEach(turn => {
              if (!Array.isArray(turn)) return;
              // turn[1] is imageContent (preserve array length and any Drive File IDs)
              if (turn[1] && Array.isArray(turn[1])) {
                turn[1] = turn[1].map(sanitizeImageSlot);
                if (nextAllowedDriveIds) {
                  aiseCollectDriveIdsFromSlot(turn[1], nextAllowedDriveIds);
                }
              }
              // turn[2] is Drive video content on user turns (strictly array-only to avoid model reply strings)
              if (Array.isArray(turn[2])) {
                turn[2] = turn[2].map(sanitizeImageSlot);
                if (nextAllowedDriveIds) {
                  aiseCollectDriveIdsFromSlot(turn[2], nextAllowedDriveIds);
                }
              }
              // turn[3] is cloudFileContent (preserve shallow metadata/MIME/filename/Drive ID strings while stripping heavy payloads)
              if (turn[3] && Array.isArray(turn[3])) {
                const safeStrings = extractShallowSafeStrings(turn[3]);
                turn[3] = safeStrings.length > 0 ? safeStrings : ['[OMITTED_CLOUD_FILE]'];
                if (nextAllowedDriveIds) {
                  aiseCollectDriveIdsFromSlot(turn[3], nextAllowedDriveIds);
                }
              }
              // turn[12] is inlineContent (preserve [mimeType, placeholder, meta] array contract)
              if (turn[12] && Array.isArray(turn[12])) {
                const stashed12 = nextStore ? aiseStashInlineMedia(turn[12], nextStore, rpcInlineMap) : null;
                if (stashed12) {
                  turn[12] = stashed12;
                } else if (typeof turn[12][0] === 'string' && turn[12][0].startsWith('image/')) {
                  turn[12] = [turn[12][0], '[OMITTED_IMAGE_DATA]'];
                }
              }
              // turn[23] is docContent (preserve shallow metadata/MIME/filename strings while discarding heavy base64 data)
              if (turn[23] && Array.isArray(turn[23])) {
                const safeStrings = extractShallowSafeStrings(turn[23]);
                turn[23] = safeStrings.length > 0 ? safeStrings : ['Document'];
                if (nextAllowedDriveIds) {
                  aiseCollectDriveIdsFromSlot(turn[23], nextAllowedDriveIds);
                }
              }
              // turn[29] is parts array; stash inline media in part[2] and drop part[14] (thoughtSignature)
              if (turn[29] && Array.isArray(turn[29])) {
                for (let p = 0; p < turn[29].length; p++) {
                  const part = turn[29][p];
                  if (!Array.isArray(part)) continue;
                  if (nextStore) {
                    const stashedPart2 = aiseStashInlineMedia(part[2], nextStore, rpcInlineMap);
                    if (stashedPart2) {
                      part[2] = stashedPart2;
                    }
                  } else if (aiseIsInlineMediaPair(part[2])) {
                    part[2] = [part[2][0].trim(), '[OMITTED_MEDIA_DATA]'];
                  }
                  // CRITICAL: part[14] is thoughtSignature; strip it and NEVER stash as an asset
                  if (typeof part[14] === 'string' && part[14].length > 256) {
                    part[14] = null;
                  }
                }
              }
            });

            // Atomically swap only on HTTP 2xx so failed responses never wipe active caches
            if (isHttpOk) {
              aiseAssetStore = nextStore;
              aiseAllowedDriveIds = nextAllowedDriveIds;
            }
          }

          window.postMessage({ type: 'FROM_INTERCEPTOR', payload: { turns, promptData }, apiKeyword: matchedKeyword }, '*');
        } catch (e) {
          console.error('Error parsing XHR response to JSON:', e);
        }
      }

      this.addEventListener('loadend', onLoadEnd);
    }

    return originalXhrSend.apply(this, args);
  };

})();
