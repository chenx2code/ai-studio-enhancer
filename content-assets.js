/**
 * content-assets.js
 * Asset collection, concurrent download scheduling, size guardrails, and safe Markdown placeholder resolution.
 */
(function (global) {
  'use strict';

  global.__AIStudioEnhancer__ = global.__AIStudioEnhancer__ || {};

  const MAX_SINGLE_ASSET_BYTES = 80 * 1024 * 1024;  // 80 MB per file
  const MAX_TOTAL_ZIP_BYTES = 400 * 1024 * 1024;    // 400 MB total archive
  const CONCURRENCY_INLINE = 5;
  const CONCURRENCY_DRIVE = 4;

  const MIME_EXT_MAP = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/svg+xml': '.svg',
    'image/bmp': '.bmp',
    'image/heic': '.heic',
    'image/heif': '.heif',
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/mp4': '.m4a',
    'audio/aac': '.aac',
    'audio/flac': '.flac',
    'audio/l16': '.pcm',
    'audio/pcm': '.pcm',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
    'video/x-matroska': '.mkv',
    'video/x-msvideo': '.avi',
    'application/pdf': '.pdf',
    'text/plain': '.txt',
    'text/markdown': '.md',
    'text/csv': '.csv',
    'text/x-python': '.py',
    'text/javascript': '.js',
    'application/javascript': '.js',
    'application/json': '.json',
    'application/x-yaml': '.yaml',
    'application/zip': '.zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx'
  };

  let reqSeq = 0;
  const pendingRequests = new Map();
  const pendingTokenChecks = new Map();
  const bearerReadyWaiters = new Set();

  function getTargetOrigin() {
    try {
      if (global.location && global.location.origin && global.location.origin !== 'null') {
        return global.location.origin;
      }
    } catch (err) {
      // Ignore origin read errors
    }
    return '*';
  }

  // Listen for asset fetch responses and Drive token events from interceptor.js (MAIN World)
  global.addEventListener('message', (event) => {
    if (event.source !== global) return;
    const expectedOrigin = getTargetOrigin();
    if (expectedOrigin !== '*' && event.origin !== expectedOrigin) return;
    if (!event.data || event.data.source !== 'AISE_INTERCEPTOR') return;

    if (event.data.type === 'AISE_DRIVE_TOKEN_STATUS') {
      const pendingToken = pendingTokenChecks.get(event.data.requestId);
      if (pendingToken) {
        pendingTokenChecks.delete(event.data.requestId);
        pendingToken.resolve(Boolean(event.data.hasToken));
      }
      return;
    }

    if (event.data.type === 'AISE_DRIVE_BEARER_READY') {
      const waiters = Array.from(bearerReadyWaiters);
      bearerReadyWaiters.clear();
      for (let i = 0; i < waiters.length; i++) {
        waiters[i]();
      }
      return;
    }

    if (event.data.type !== 'AISE_ASSET_RESULT') return;

    const pending = pendingRequests.get(event.data.requestId);
    if (!pending) return;
    pendingRequests.delete(event.data.requestId);
    pending.resolve(event.data);
  });

  function checkDriveTokenReady(timeoutMs = 1500, signal = null) {
    return new Promise((resolve) => {
      if (signal && signal.aborted) {
        resolve(false);
        return;
      }

      const requestId = `aise_tok_${Date.now()}_${++reqSeq}`;
      let settled = false;
      let timer = null;

      const finish = (hasToken) => {
        if (settled) return;
        settled = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        pendingTokenChecks.delete(requestId);
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve(Boolean(hasToken));
      };

      const onAbort = () => finish(false);

      timer = setTimeout(() => finish(false), timeoutMs);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });

      pendingTokenChecks.set(requestId, {
        resolve: (hasToken) => finish(hasToken)
      });

      global.postMessage(
        { source: 'AISE_CONTENT', type: 'AISE_CHECK_DRIVE_TOKEN', requestId },
        getTargetOrigin()
      );
    });
  }

  function waitForDriveBearerReady(timeoutMs = 3000, signal = null) {
    return new Promise((resolve) => {
      if (signal && signal.aborted) {
        resolve(false);
        return;
      }

      let settled = false;
      let timer = null;

      const finish = (ready) => {
        if (settled) return;
        settled = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        bearerReadyWaiters.delete(onReady);
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve(ready);
      };

      const onReady = () => finish(true);
      const onAbort = () => finish(false);

      timer = setTimeout(() => finish(false), timeoutMs);
      bearerReadyWaiters.add(onReady);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  function beginExportSession(exportId) {
    if (!exportId) return;
    global.postMessage(
      { source: 'AISE_CONTENT', type: 'AISE_EXPORT_BEGIN', exportId },
      getTargetOrigin()
    );
  }

  function endExportSession(exportId) {
    if (!exportId) return;
    global.postMessage(
      { source: 'AISE_CONTENT', type: 'AISE_EXPORT_END', exportId },
      getTargetOrigin()
    );
  }

  function fetchAssetFromMainWorld(task, exportId, signal) {
    return new Promise((resolve) => {
      if (signal && signal.aborted) {
        resolve({ ok: false, reason: 'ABORTED' });
        return;
      }

      const targetOrigin = getTargetOrigin();
      const requestId = `aise_req_${Date.now()}_${++reqSeq}`;
      const onAbort = () => {
        pendingRequests.delete(requestId);
        global.postMessage(
          { source: 'AISE_CONTENT', type: 'AISE_ABORT_ASSET', requestId },
          targetOrigin
        );
        resolve({ ok: false, reason: 'ABORTED' });
      };

      if (signal) signal.addEventListener('abort', onAbort, { once: true });

      pendingRequests.set(requestId, {
        resolve: (data) => {
          if (signal) signal.removeEventListener('abort', onAbort);
          resolve(data);
        }
      });

      const needsMetadata = Boolean(
        task.sourceType === 'drive' &&
        (!task.originalName || !task.mimeType || task.mimeType === 'application/octet-stream')
      );

      global.postMessage({
        source: 'AISE_CONTENT',
        type: 'AISE_FETCH_ASSET',
        requestId,
        exportId: exportId || '',
        mode: task.sourceType,
        assetKey: task.assetKey,
        driveFileId: task.driveFileId,
        mimeType: task.mimeType,
        needsMetadata,
        maxBytes: MAX_SINGLE_ASSET_BYTES
      }, targetOrigin);
    });
  }

  function encodeMarkdownPath(filename) {
    return String(filename || '').replace(/[% ()\[\]#?]/g, (ch) => {
      if (ch === '(') return '%28';
      if (ch === ')') return '%29';
      return encodeURIComponent(ch);
    });
  }

  function normalizeAssetDir(rawDir) {
    const cleaned = String(rawDir || 'assets')
      .replace(/\\/g, '/')
      .split('/')
      .map((seg) => seg.trim())
      .filter((seg) => seg && seg !== '.' && seg !== '..')
      .join('/');
    return cleaned || 'assets';
  }

  function escapeMarkdownLinkLabel(label) {
    return String(label || '').replace(/([[\]])/g, '\\$1');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getExtFromMime(mimeType) {
    if (!mimeType) return '.bin';
    const clean = mimeType.split(';')[0].trim().toLowerCase();
    return MIME_EXT_MAP[clean] || '.bin';
  }

  /**
   * Resolve a clean, human-readable file type tag (e.g. DOCX, XLSX, PDF, PY).
   * Prioritizes filename extension (filtering numeric-only suffixes), then reuses MIME_EXT_MAP.
   */
  function resolveDisplayFileTag(filename, mimeType, kind) {
    const cleanName = String(filename || '').trim();
    const dotIdx = cleanName.lastIndexOf('.');
    if (dotIdx > 0 && dotIdx < cleanName.length - 1) {
      const ext = cleanName.slice(dotIdx + 1).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (ext && ext.length <= 10 && /[A-Z]/.test(ext)) {
        return ext;
      }
    }

    const baseMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
    const mappedExt = MIME_EXT_MAP[baseMime];
    if (mappedExt) {
      return mappedExt.replace(/^\./, '').toUpperCase();
    }

    return String(kind || 'FILE').toUpperCase().slice(0, 10);
  }

  function formatSkipReason(reason) {
    switch (reason) {
      case 'EXCEEDS_MAX_SIZE': return 'exceeds 80 MB limit';
      case 'TOTAL_LIMIT_EXCEEDED': return 'exceeds 400 MB archive limit';
      case 'AUTH_EXPIRED': return 'Drive session expired - refresh page and retry';
      case 'NO_AUTH_TOKEN': return 'missing Drive session token - refresh page and retry';
      case 'DRIVE_ID_NOT_ALLOWED': return 'Drive file is not part of this conversation';
      case 'UNSUPPORTED_GOOGLE_APP': return 'Google Workspace file (open in Drive)';
      case 'VAULT_WRITE_FAILED': return 'failed to save to Obsidian Vault';
      case 'ABORTED': return 'cancelled';
      default: return 'download failed';
    }
  }

  function getDedupeKey(task) {
    return task.driveFileId ? `drive:${task.driveFileId}` : `inline:${task.assetKey}`;
  }

  function applyResolvedMetadataToTask(task, res) {
    task.bytes = res.bytes;
    task.mimeType = res.mimeType || task.mimeType;
    task.exportedExt = res.exportedExt || '';
    task.resolvedExt = res.resolvedExt || '';
    if (!task.originalName && res.resolvedName) {
      task.originalName = res.resolvedName;
    }
    if (task.kind === 'file' && task.mimeType) {
      const lowerMime = task.mimeType.toLowerCase();
      if (lowerMime.startsWith('image/')) {
        task.kind = 'image';
      } else if (lowerMime.startsWith('audio/')) {
        task.kind = 'audio';
      } else if (lowerMime.startsWith('video/')) {
        task.kind = 'video';
      }
    }
    task.status = 'done';
  }

  function hasFileExtension(name) {
    return /\.[a-zA-Z0-9]*[a-zA-Z][a-zA-Z0-9]{0,9}$/.test(String(name || '').trim());
  }

  function normalizeExtension(ext) {
    const cleaned = String(ext || '').trim().replace(/^\.+/, '');
    if (!cleaned || !/^[a-zA-Z0-9]+$/.test(cleaned)) return '';
    return `.${cleaned}`;
  }

  class AssetCollector {
    constructor() {
      this.tasks = [];
      this.seq = 0;
    }

    register(turnIndex, role, descriptor) {
      const id = `asset_${++this.seq}`;
      const placeholder = `<!--AISE_ASSET_${this.seq}-->`;
      this.tasks.push({
        id,
        placeholder,
        turnIndex,
        rawTurnIndex: Number.isInteger(descriptor.rawTurnIndex) ? descriptor.rawTurnIndex : null,
        role,
        sourceType: descriptor.sourceType,
        kind: descriptor.kind || 'file',
        assetKey: descriptor.assetKey || '',
        driveFileId: descriptor.driveFileId || '',
        mimeType: descriptor.mimeType || '',
        originalName: descriptor.originalName || '',
        status: 'pending',
        bytes: null,
        resolvedExt: '',
        exportedExt: '',
        skipReason: ''
      });
      return placeholder;
    }

    async downloadAll({ exportId, signal, onProgress } = {}) {
      const total = this.tasks.length;
      if (total === 0) return;

      let completed = 0;
      let totalBytes = 0;
      let totalLimitReached = false;
      let lastReportTime = 0;

      // Coalesce identical assets and track counted keys so reused files are only billed once
      const inflightMap = new Map();
      const countedKeys = new Set();
      const limitRejectedKeys = new Set();

      const reportProgress = (force = false) => {
        if (!onProgress) return;
        const now = Date.now();
        if (force || now - lastReportTime >= 250) {
          lastReportTime = now;
          onProgress({ completed, total, totalBytes });
        }
      };

      const runTask = async (task) => {
        if (signal && signal.aborted) {
          task.status = 'skipped';
          task.skipReason = 'ABORTED';
          return;
        }

        const dedupeKey = getDedupeKey(task);
        if (totalLimitReached && !countedKeys.has(dedupeKey)) {
          task.status = 'skipped';
          task.skipReason = 'TOTAL_LIMIT_EXCEEDED';
          completed++;
          reportProgress();
          return;
        }

        let promise = inflightMap.get(dedupeKey);
        if (!promise) {
          promise = fetchAssetFromMainWorld(task, exportId, signal).then((res) => {
            if (res && res.ok && res.buffer) {
              return {
                ok: true,
                bytes: new Uint8Array(res.buffer),
                mimeType: res.mimeType,
                resolvedName: res.resolvedName || '',
                resolvedExt: res.resolvedExt || '',
                exportedExt: res.exportedExt || ''
              };
            }
            return { ok: false, reason: (res && res.reason) || 'FETCH_ERROR' };
          });
          inflightMap.set(dedupeKey, promise);
        }

        const res = await promise;
        if (signal && signal.aborted) {
          task.status = 'skipped';
          task.skipReason = 'ABORTED';
          return;
        }

        if (!res.ok) {
          task.status = res.reason === 'EXCEEDS_MAX_SIZE' ? 'skipped' : 'failed';
          task.skipReason = res.reason;
        } else if (countedKeys.has(dedupeKey)) {
          // Reuse already-accounted bytes without adding to totalBytes again
          applyResolvedMetadataToTask(task, res);
        } else if (limitRejectedKeys.has(dedupeKey) || totalBytes + res.bytes.byteLength > MAX_TOTAL_ZIP_BYTES) {
          totalLimitReached = true;
          limitRejectedKeys.add(dedupeKey);
          task.status = 'skipped';
          task.skipReason = 'TOTAL_LIMIT_EXCEEDED';
        } else {
          countedKeys.add(dedupeKey);
          totalBytes += res.bytes.byteLength;
          applyResolvedMetadataToTask(task, res);
        }

        completed++;
        reportProgress();
      };

      const runPool = async (list, limit) => {
        let idx = 0;
        const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
          while (idx < list.length && !(signal && signal.aborted)) {
            const current = list[idx++];
            await runTask(current);
          }
        });
        await Promise.all(workers);
      };

      const inlineTasks = this.tasks.filter((t) => t.sourceType === 'inline');
      const driveTasks = this.tasks.filter((t) => t.sourceType === 'drive');

      await Promise.all([
        runPool(inlineTasks, CONCURRENCY_INLINE),
        runPool(driveTasks, CONCURRENCY_DRIVE)
      ]);
      reportProgress(true);
    }

    finalizeMarkdown(rawMarkdown, options = {}) {
      const Zip = global.__AIStudioEnhancer__.Zip;
      const allocateName = Zip.createUniqueNameAllocator();
      const files = new Map();         // filename -> Uint8Array
      const assetEntries = [];         // [{ path, data, occurrenceCount }]
      const assetEntryByPath = new Map();
      const dedupeFileMap = new Map(); // dedupeKey -> filename
      const perTurnKindCounter = new Map();
      const taskResolutions = [];      // [{ placeholder, replacement, assetPath, displayName }]

      const resolvedAssetDir = normalizeAssetDir(options && options.assetDir ? options.assetDir : 'assets');
      const encodedAssetDir = resolvedAssetDir.split('/').map(encodeMarkdownPath).join('/');
      const profile = options && options.profile === 'obsidian' ? 'obsidian' : 'standard';

      let markdown = rawMarkdown;
      let successCount = 0;
      let skippedCount = 0;
      let failedCount = 0;
      const reasonCounts = {};

      for (let i = 0; i < this.tasks.length; i++) {
        const task = this.tasks[i];
        let replacement = '';
        let assetPath = '';
        let displayName = '';

        if (task.status === 'done' && task.bytes) {
          const dedupeKey = getDedupeKey(task);
          let filename = dedupeFileMap.get(dedupeKey);

          if (!filename) {
            let desiredName = task.originalName;
            if (desiredName && task.exportedExt && !desiredName.toLowerCase().endsWith(task.exportedExt.toLowerCase())) {
              desiredName += task.exportedExt;
            } else if (desiredName && !hasFileExtension(desiredName) && task.resolvedExt) {
              const normExt = normalizeExtension(task.resolvedExt);
              if (normExt && !desiredName.toLowerCase().endsWith(normExt.toLowerCase())) {
                desiredName += normExt;
              }
            }
            if (!desiredName) {
              const counterKey = `${task.turnIndex}_${task.kind}`;
              const seq = (perTurnKindCounter.get(counterKey) || 0) + 1;
              perTurnKindCounter.set(counterKey, seq);
              const kindPrefix = task.kind === 'image' ? 'img' : task.kind;
              desiredName = `turn${pad2(task.turnIndex)}_${kindPrefix}${pad2(seq)}${getExtFromMime(task.mimeType)}`;
            }
            filename = allocateName(desiredName);
            dedupeFileMap.set(dedupeKey, filename);
            files.set(filename, task.bytes);
            const entryPath = `${resolvedAssetDir}/${filename}`;
            const entry = {
              path: entryPath,
              data: task.bytes,
              occurrenceCount: 0
            };
            assetEntries.push(entry);
            assetEntryByPath.set(entryPath, entry);
          }

          assetPath = `${resolvedAssetDir}/${filename}`;
          displayName = filename;
          const trackedEntry = assetEntryByPath.get(assetPath);
          if (trackedEntry) {
            trackedEntry.occurrenceCount += 1;
          }

          // Drop task-level byte reference after moving into archive map
          task.bytes = null;

          const encoded = encodeMarkdownPath(filename);
          const relUrl = `./${encodedAssetDir}/${encoded}`;
          const safeLabel = escapeMarkdownLinkLabel(filename);
          if (task.kind === 'image') {
            // Quote user-uploaded images so they visually match the user prompt block
            replacement = task.role === 'user'
              ? `> ![${safeLabel}](${relUrl})`
              : `![${safeLabel}](${relUrl})`;
          } else if (profile === 'obsidian' && (task.kind === 'audio' || task.kind === 'video')) {
            // Obsidian natively embeds audio and video with ![label](relUrl)
            replacement = task.role === 'user'
              ? `> ![${safeLabel}](${relUrl})`
              : `![${safeLabel}](${relUrl})`;
          } else {
            const tag = resolveDisplayFileTag(filename, task.mimeType, task.kind);
            replacement = `> [${tag}] [${safeLabel}](${relUrl})`;
          }
          successCount++;
        } else {
          task.bytes = null;
          const reasonKey = task.skipReason || 'FETCH_ERROR';
          reasonCounts[reasonKey] = (reasonCounts[reasonKey] || 0) + 1;
          displayName = task.originalName || `${task.kind} (Turn ${task.turnIndex})`;
          replacement = `> [Attachment skipped: ${displayName} — ${formatSkipReason(reasonKey)}]`;
          if (task.status === 'skipped') skippedCount++;
          else failedCount++;
        }

        taskResolutions.push({ placeholder: task.placeholder, replacement, assetPath, displayName });
        // Use replacer function so "$" characters in filenames are never interpreted as patterns
        markdown = markdown.replace(task.placeholder, () => replacement);
      }

      const rewriteFailedAssets = (failedPaths, reasonKey = 'VAULT_WRITE_FAILED') => {
        const failedSet = failedPaths instanceof Set ? failedPaths : new Set(failedPaths || []);
        if (failedSet.size === 0) {
          return { markdown, failedOccurrences: 0 };
        }
        let rewritten = rawMarkdown;
        let failedOccurrences = 0;
        const reasonText = formatSkipReason(reasonKey);
        for (let i = 0; i < taskResolutions.length; i++) {
          const item = taskResolutions[i];
          if (item.assetPath && failedSet.has(item.assetPath)) {
            failedOccurrences += 1;
            const fallback = `> [Attachment skipped: ${item.displayName} — ${reasonText}]`;
            rewritten = rewritten.replace(item.placeholder, () => fallback);
          } else {
            rewritten = rewritten.replace(item.placeholder, () => item.replacement);
          }
        }
        return { markdown: rewritten, failedOccurrences };
      };

      return { markdown, files, assetEntries, successCount, skippedCount, failedCount, reasonCounts, rewriteFailedAssets };
    }

    release() {
      for (let i = 0; i < this.tasks.length; i++) {
        this.tasks[i].bytes = null;
      }
      this.tasks.length = 0;
    }
  }

  global.__AIStudioEnhancer__.Assets = {
    AssetCollector,
    MAX_SINGLE_ASSET_BYTES,
    MAX_TOTAL_ZIP_BYTES,
    beginExportSession,
    endExportSession,
    checkDriveTokenReady,
    waitForDriveBearerReady
  };
})(window);
