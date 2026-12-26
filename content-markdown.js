(function (global) {
  'use strict';
  global.__AIStudioEnhancer__ = global.__AIStudioEnhancer__ || {};

  let activeExport = null;
  let exportSeq = 0;
  let exportEpoch = 0;
  let successResetTimer = null;
  let exportProgressState = null;
  let exportProgressCardEl = null;
  let hoveredProgressBtnId = null;
  let resizeListenerBound = false;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function createSvgElement(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    const keys = Object.keys(attrs);
    for (let i = 0; i < keys.length; i++) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
    return el;
  }

  function createCancellableSpinnerNode() {
    const wrap = document.createElement('span');
    wrap.className = 'aise-action-spin-wrap';

    const spinnerSvg = createSvgElement('svg', {
      class: 'enhancer-spinner-composited',
      viewBox: '0 0 24 24',
      width: '16',
      height: '16',
      fill: 'none',
      'aria-hidden': 'true'
    });
    spinnerSvg.appendChild(createSvgElement('circle', {
      cx: '12',
      cy: '12',
      r: '9',
      stroke: 'currentColor',
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      'stroke-dasharray': '40 18'
    }));

    const stopWrap = document.createElement('span');
    stopWrap.className = 'aise-export-stop-icon';
    const stopSvg = createSvgElement('svg', {
      viewBox: '0 0 12 12',
      width: '12',
      height: '12',
      fill: 'currentColor',
      'aria-hidden': 'true'
    });
    stopSvg.appendChild(createSvgElement('rect', {
      x: '1.5',
      y: '1.5',
      width: '9',
      height: '9',
      rx: '2'
    }));
    stopWrap.appendChild(stopSvg);

    wrap.appendChild(spinnerSvg);
    wrap.appendChild(stopWrap);
    return wrap;
  }

  function createCheckIconNode() {
    const svg = createSvgElement('svg', {
      viewBox: '0 0 24 24',
      width: '16',
      height: '16',
      fill: 'currentColor',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgElement('path', {
      d: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'
    }));
    return svg;
  }

  function createDownloadIconNode() {
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined notranslate ms-button-icon-symbol';
    icon.textContent = 'download';
    return icon;
  }

  function formatBytesMB(bytes) {
    return `${((Number(bytes) || 0) / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDownloadingAssetsText(completed, total, totalBytes) {
    const template = getLocaleMessage(
      'exportDownloadingAssets',
      'Downloading assets ({done}/{total} · {size})...'
    );
    return template
      .replace('{done}', String(completed))
      .replace('{total}', String(total))
      .replace('{size}', formatBytesMB(totalBytes));
  }

  function formatSuccessDetailText(turnCount, filename) {
    const template = getLocaleMessage(
      'exportSuccessDetail',
      'Downloaded {count} turns to {filename}'
    );
    return template
      .replace('{count}', String(turnCount))
      .replace('{filename}', String(filename));
  }

  function matchesSelectorSafe(el, selector) {
    try {
      return Boolean(el && typeof el.matches === 'function' && el.matches(selector));
    } catch (err) {
      return false;
    }
  }

  function getExportButtonEl() {
    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    const btnId = (Utils && Utils.SELECTORS && Utils.SELECTORS.id && Utils.SELECTORS.id.exportButton) || 'export-markdown-btn';
    return document.getElementById(btnId);
  }

  function getObsidianButtonEl() {
    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    const btnId = (Utils && Utils.SELECTORS && Utils.SELECTORS.id && Utils.SELECTORS.id.obsidianButton) || 'export-obsidian-btn';
    return document.getElementById(btnId);
  }

  function resolveProgressAnchorButton(target) {
    if (target === 'obsidian') {
      return getObsidianButtonEl();
    }
    return getExportButtonEl();
  }

  function ensureExportProgressCard() {
    if (exportProgressCardEl && exportProgressCardEl.isConnected) {
      return exportProgressCardEl;
    }
    const existing = document.getElementById('aise-export-progress-card');
    if (existing) {
      exportProgressCardEl = existing;
      return existing;
    }
    if (typeof document === 'undefined' || !document.body) return null;

    const card = document.createElement('div');
    card.id = 'aise-export-progress-card';
    card.className = 'aise-export-progress-card';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    const textEl = document.createElement('div');
    textEl.className = 'aise-export-progress-text';

    const trackEl = document.createElement('div');
    trackEl.className = 'aise-export-progress-track';

    const fillEl = document.createElement('div');
    fillEl.className = 'aise-export-progress-fill';

    trackEl.appendChild(fillEl);
    card.appendChild(textEl);
    card.appendChild(trackEl);
    document.body.appendChild(card);
    exportProgressCardEl = card;

    if (!resizeListenerBound) {
      resizeListenerBound = true;
      global.addEventListener('resize', () => {
        if (exportProgressCardEl && exportProgressCardEl.classList.contains('is-visible')) {
          const btn = resolveProgressAnchorButton(exportProgressState && exportProgressState.target);
          if (btn) positionExportProgressCard(btn);
        }
      }, { passive: true });
    }
    return card;
  }

  function renderExportProgressCard() {
    if (!exportProgressCardEl || !exportProgressState) return;
    exportProgressCardEl.classList.toggle('is-obsidian', exportProgressState.target === 'obsidian');
    const textEl = exportProgressCardEl.querySelector('.aise-export-progress-text');
    const fillEl = exportProgressCardEl.querySelector('.aise-export-progress-fill');
    if (textEl) {
      textEl.textContent = exportProgressState.text || '';
    }
    if (fillEl) {
      if (exportProgressState.indeterminate || !(exportProgressState.total > 0)) {
        fillEl.classList.add('is-indeterminate');
        fillEl.style.width = '';
      } else {
        fillEl.classList.remove('is-indeterminate');
        const pct = Math.max(6, Math.min(100, Math.round((exportProgressState.done / exportProgressState.total) * 100)));
        fillEl.style.width = `${pct}%`;
      }
    }
  }

  function positionExportProgressCard(anchorBtn) {
    if (!exportProgressCardEl || !anchorBtn || typeof anchorBtn.getBoundingClientRect !== 'function') return;
    const rect = anchorBtn.getBoundingClientRect();
    const vw = global.innerWidth || 1280;
    const top = Math.max(8, Math.round(rect.bottom + 8));
    const cardWidth = exportProgressCardEl.offsetWidth || 0;
    exportProgressCardEl.style.top = `${top}px`;
    if (cardWidth > 0 && rect.right - cardWidth < 12) {
      exportProgressCardEl.style.left = '12px';
      exportProgressCardEl.style.right = 'auto';
    } else {
      exportProgressCardEl.style.left = 'auto';
      exportProgressCardEl.style.right = `${Math.max(12, Math.round(vw - rect.right))}px`;
    }
  }

  function showExportProgressCard(anchorBtn) {
    const btn = anchorBtn || resolveProgressAnchorButton(exportProgressState && exportProgressState.target);
    if (!btn || !btn.classList.contains('is-loading')) return;
    if (!exportProgressState || !exportProgressState.text) return;
    const expectedAnchor = resolveProgressAnchorButton(exportProgressState.target);
    if (expectedAnchor && btn !== expectedAnchor) return;
    const card = ensureExportProgressCard();
    if (!card) return;
    renderExportProgressCard();
    card.classList.add('is-visible');
    positionExportProgressCard(btn);
  }

  function hideExportProgressCard({ clearState = true, target = '' } = {}) {
    if (target && exportProgressState && exportProgressState.target && exportProgressState.target !== target) {
      return;
    }
    if (clearState) {
      exportProgressState = null;
      hoveredProgressBtnId = null;
    }
    if (exportProgressCardEl) {
      exportProgressCardEl.classList.remove('is-visible');
    }
  }

  function updateExportProgress({ text = '', done = 0, total = 0, indeterminate = true, target = '' } = {}) {
    const resolvedTarget = target || (exportProgressState && exportProgressState.target) || 'markdown';
    exportProgressState = {
      text: String(text || ''),
      done: Number(done) || 0,
      total: Number(total) || 0,
      indeterminate: Boolean(indeterminate),
      target: resolvedTarget
    };
    const btn = resolveProgressAnchorButton(resolvedTarget);
    const isVisible = Boolean(exportProgressCardEl && exportProgressCardEl.classList.contains('is-visible'));
    if (isVisible) {
      renderExportProgressCard();
      if (btn) positionExportProgressCard(btn);
      return;
    }
    if (
      btn &&
      btn.classList.contains('is-loading') &&
      (hoveredProgressBtnId === btn.id || matchesSelectorSafe(btn, ':hover') || matchesSelectorSafe(btn, ':focus-visible'))
    ) {
      showExportProgressCard(btn);
    }
  }

  function bindExportButtonInteractions(btn) {
    if (!btn || !btn.dataset || btn.dataset.aiseProgressBound === '1') return;
    btn.dataset.aiseProgressBound = '1';
    btn.addEventListener('mouseenter', () => {
      hoveredProgressBtnId = btn.id || null;
      if (btn.classList.contains('is-loading')) {
        showExportProgressCard(btn);
      }
    });
    btn.addEventListener('mouseleave', () => {
      if (hoveredProgressBtnId === btn.id) {
        hoveredProgressBtnId = null;
      }
      hideExportProgressCard({ clearState: false });
    });
    btn.addEventListener('focus', () => {
      if (btn.classList.contains('is-loading') && matchesSelectorSafe(btn, ':focus-visible')) {
        hoveredProgressBtnId = btn.id || null;
        showExportProgressCard(btn);
      }
    });
    btn.addEventListener('blur', () => {
      if (hoveredProgressBtnId === btn.id) {
        hoveredProgressBtnId = null;
      }
      hideExportProgressCard({ clearState: false });
    });
  }

  function getLocaleMessage(key, fallback) {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getMessage === 'function') {
        const msg = chrome.i18n.getMessage(key);
        if (msg) return msg;
      }
    } catch (err) {
      // Ignore i18n lookup errors and use fallback
    }
    return fallback;
  }

  function loadMarkdownExportSettings() {
    const defaults = {
      includeThoughts: false,
      includeLink: false,
      includeAccount: false,
      includePromptNumber: true,
      bundleAssets: true
    };
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        try {
          chrome.storage.local.get(
            ['includeThoughts', 'includeLink', 'includeAccount', 'includePromptNumber', 'bundleAssets'],
            (result) => {
              const safe = result || {};
              resolve({
                includeThoughts: Boolean(safe.includeThoughts),
                includeLink: Boolean(safe.includeLink),
                includeAccount: Boolean(safe.includeAccount),
                includePromptNumber: safe.includePromptNumber !== undefined ? Boolean(safe.includePromptNumber) : true,
                bundleAssets: safe.bundleAssets !== undefined ? Boolean(safe.bundleAssets) : true
              });
            }
          );
          return;
        } catch (err) {
          // Fall through to defaults
        }
      }
      resolve(defaults);
    });
  }

  // Update export button three-state UI (idle / spin-to-cancel / success) without innerHTML
  function setExportButtonState(state, tooltip) {
    const btn = getExportButtonEl();
    if (!btn) return;

    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    const nextGroup =
      state === 'success' ? 'success'
        : state === 'idle' ? 'idle'
          : 'spin';
    const prevGroup = (btn.dataset && btn.dataset.aiseVisualGroup) || 'idle';

    if (nextGroup === 'spin') {
      if (successResetTimer) {
        clearTimeout(successResetTimer);
        successResetTimer = null;
      }
      if (Utils && typeof Utils.hideTooltip === 'function') Utils.hideTooltip();
      bindExportButtonInteractions(btn);
      btn.classList.remove('is-success');
      btn.classList.add('is-loading');
      // Remove native title so the browser tooltip never overlaps the progress card
      if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
      btn.setAttribute('aria-label', getLocaleMessage('exportCancelAria', 'Cancel export'));
      btn.setAttribute('aria-busy', 'true');
      if (prevGroup !== 'spin') {
        if (typeof btn.replaceChildren === 'function') {
          btn.replaceChildren(createCancellableSpinnerNode());
        } else {
          while (btn.firstChild) btn.removeChild(btn.firstChild);
          btn.appendChild(createCancellableSpinnerNode());
        }
        if (btn.dataset) btn.dataset.aiseVisualGroup = 'spin';
      }
      return;
    }

    if (nextGroup === 'success') {
      btn.classList.remove('is-loading');
      btn.classList.add('is-success');
      const tip = tooltip || getLocaleMessage('exportSuccess', 'Markdown downloaded');
      if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
      if (btn.dataset) btn.dataset.tooltip = tip;
      btn.setAttribute('aria-label', tip);
      btn.setAttribute('aria-busy', 'false');
      if (prevGroup !== 'success') {
        if (typeof btn.replaceChildren === 'function') {
          btn.replaceChildren(createCheckIconNode());
        } else {
          while (btn.firstChild) btn.removeChild(btn.firstChild);
          btn.appendChild(createCheckIconNode());
        }
        if (btn.dataset) btn.dataset.aiseVisualGroup = 'success';
      }
      return;
    }

    // Idle state: reuse existing tooltipDownloadMarkdown key (fallback tooltipCopyMarkdown)
    btn.classList.remove('is-loading', 'is-success');
    const idleFallback = getLocaleMessage('tooltipCopyMarkdown', 'Download conversation as Markdown (.md)');
    const defaultTip = tooltip || getLocaleMessage('tooltipDownloadMarkdown', idleFallback);
    if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
    if (btn.dataset) btn.dataset.tooltip = defaultTip;
    btn.setAttribute('aria-label', defaultTip);
    btn.setAttribute('aria-busy', 'false');
    if (prevGroup !== 'idle') {
      if (typeof btn.replaceChildren === 'function') {
        btn.replaceChildren(createDownloadIconNode());
      } else {
        while (btn.firstChild) btn.removeChild(btn.firstChild);
        btn.appendChild(createDownloadIconNode());
      }
      if (btn.dataset) btn.dataset.aiseVisualGroup = 'idle';
    }
  }

  // Show a non-blocking frosted-glass toast via shared Utils.showActionToast
  function showExportToast(message, isWarning = false) {
    if (!message) return;
    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    if (Utils && typeof Utils.showActionToast === 'function') {
      Utils.showActionToast({
        id: 'aise-export-toast',
        tone: isWarning ? 'warning' : 'success',
        accent: 'zip',
        iconName: isWarning ? 'warningTriangle' : 'check',
        message,
        durationMs: 6000
      });
    }
  }

  function isRetryableDownloadReason(reasonKey) {
    if (!reasonKey) return false;
    return (
      reasonKey === 'FETCH_ERROR' ||
      reasonKey === 'TIMEOUT' ||
      reasonKey === 'HTTP_408' ||
      reasonKey === 'HTTP_429' ||
      /^HTTP_5\d\d$/.test(reasonKey)
    );
  }

  function buildHardLimitReasonsSummary(counts) {
    const parts = [];
    const maxSize = Number(counts.EXCEEDS_MAX_SIZE || 0);
    const totalLimit = Number(counts.TOTAL_LIMIT_EXCEEDED || 0);
    const googleApp = Number(counts.UNSUPPORTED_GOOGLE_APP || 0);
    const inaccessible =
      Number(counts.HTTP_403 || 0) +
      Number(counts.HTTP_404 || 0) +
      Number(counts.DRIVE_ID_NOT_ALLOWED || 0);

    let accounted = maxSize + totalLimit + googleApp + inaccessible;
    if (maxSize > 0) {
      parts.push(
        getLocaleMessage('exportWarnReasonMaxSize', '{n} exceeded the 80 MB limit').replace('{n}', String(maxSize))
      );
    }
    if (totalLimit > 0) {
      parts.push(
        getLocaleMessage('exportWarnReasonTotalLimit', '{n} exceeded the 400 MB archive limit').replace('{n}', String(totalLimit))
      );
    }
    if (googleApp > 0) {
      parts.push(
        getLocaleMessage('exportWarnReasonGoogleApp', '{n} unsupported Google Workspace file(s)').replace('{n}', String(googleApp))
      );
    }
    if (inaccessible > 0) {
      parts.push(
        getLocaleMessage('exportWarnReasonInaccessible', '{n} deleted or inaccessible Drive file(s)').replace('{n}', String(inaccessible))
      );
    }

    let otherCount = 0;
    const keys = Object.keys(counts);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = Number(counts[k] || 0);
      if (v <= 0) continue;
      if (
        k === 'EXCEEDS_MAX_SIZE' ||
        k === 'TOTAL_LIMIT_EXCEEDED' ||
        k === 'UNSUPPORTED_GOOGLE_APP' ||
        k === 'HTTP_403' ||
        k === 'HTTP_404' ||
        k === 'DRIVE_ID_NOT_ALLOWED' ||
        k === 'ABORTED'
      ) {
        continue;
      }
      otherCount += v;
    }
    if (otherCount > 0 || (parts.length === 0 && accounted === 0)) {
      const fallbackN = otherCount > 0 ? otherCount : 1;
      parts.push(
        getLocaleMessage('exportWarnReasonOther', '{n} attachment(s) could not be downloaded').replace('{n}', String(fallbackN))
      );
    }

    const uiLang =
      typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function'
        ? String(chrome.i18n.getUILanguage() || '').toLowerCase()
        : '';
    const sep = uiLang.startsWith('zh') || uiLang.startsWith('ja') ? '、' : ', ';
    const joined = parts.join(sep);
    return getLocaleMessage('exportWarnSkippedSubSuffix', '{reasons}, noted in the Markdown.').replace('{reasons}', joined);
  }

  function notifySkipped(successCount, skippedTotal, reasonCounts, options = {}) {
    if (skippedTotal <= 0) return;
    const counts = reasonCounts || {};
    const opts = options && typeof options === 'object' ? options : {};
    const isVaultMode = opts.mode === 'vault';
    const isObsidianUriMode = opts.mode === 'obsidian_uri';
    const isObsidianAccent = isVaultMode || isObsidianUriMode;
    const savedAsZip = Boolean(opts.savedAsZip);
    const onRetry = typeof opts.onRetry === 'function' ? opts.onRetry : null;
    const onDownloadZip = typeof opts.onDownloadZip === 'function' ? opts.onDownloadZip : null;
    const onOpenInObsidian = isVaultMode && typeof opts.onOpenInObsidian === 'function' ? opts.onOpenInObsidian : null;

    const refreshLabel = getLocaleMessage('exportWarnRefreshBtn', 'Refresh');
    const retryDownloadLabel = getLocaleMessage('exportWarnRetryDownloadBtn', 'Retry download');
    const retryExportLabel = getLocaleMessage('exportWarnRetryExportBtn', 'Retry export');
    const downloadZipLabel = getLocaleMessage('exportWarnDownloadZipBtn', 'Download ZIP');
    const openInObsidianLabel = getLocaleMessage('obsidianOpenInApp', 'Open in Obsidian');

    const triggerReload = () => {
      try {
        if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
          window.location.reload();
        }
      } catch (e) {}
    };

    const vaultWriteFailedCount = Number(counts.VAULT_ASSET_WRITE_ERROR || 0);
    let retryableDownloadCount = 0;
    const countKeys = Object.keys(counts);
    for (let i = 0; i < countKeys.length; i++) {
      const k = countKeys[i];
      if (isRetryableDownloadReason(k)) {
        retryableDownloadCount += Number(counts[k] || 0);
      }
    }

    let message = '';
    let subMessage = '';
    let leftAction = null;
    let actions = [];
    let durationMs = 0;

    if (counts.AUTH_EXPIRED > 0) {
      // P1: Drive 401 session expired
      if (isVaultMode) {
        message = getLocaleMessage('exportWarnVaultExpiredTitle', 'Note saved — Drive session expired');
        subMessage = getLocaleMessage(
          'exportWarnVaultExpiredSub',
          'Refresh and export again to automatically update with attachments.'
        );
        if (onOpenInObsidian) {
          leftAction = {
            label: openInObsidianLabel,
            variant: 'outlined',
            onClick: (dismiss) => {
              dismiss();
              onOpenInObsidian();
            }
          };
        }
      } else if (isObsidianUriMode) {
        message = getLocaleMessage('exportWarnObsidianUriExpiredTitle', 'Sent to Obsidian — cloud attachments failed');
        subMessage = getLocaleMessage(
          'exportWarnVaultExpiredSub',
          'Refresh and export again to automatically update with attachments.'
        );
      } else {
        message = getLocaleMessage('exportWarnZipExpiredTitle', 'Saved Markdown — Drive session expired');
        subMessage = getLocaleMessage(
          'exportWarnZipExpiredSub',
          'Refresh this page and download again to include attachments.'
        );
      }
      actions = [
        {
          label: refreshLabel,
          variant: 'primary',
          onClick: (dismiss) => {
            dismiss();
            triggerReload();
          }
        }
      ];
      durationMs = 0;
    } else if (counts.NO_AUTH_TOKEN > 0) {
      // P2: Drive session not ready
      if (isVaultMode) {
        message = getLocaleMessage('exportWarnVaultNotReadyTitle', 'Note saved — attachments not ready');
        subMessage = getLocaleMessage(
          'exportWarnVaultNotReadySub',
          'Scroll to an attachment or refresh, then export again to include files.'
        );
        if (onOpenInObsidian) {
          leftAction = {
            label: openInObsidianLabel,
            variant: 'outlined',
            onClick: (dismiss) => {
              dismiss();
              onOpenInObsidian();
            }
          };
        }
      } else if (isObsidianUriMode) {
        message = getLocaleMessage('exportWarnObsidianUriNotReadyTitle', 'Sent to Obsidian — cloud attachments not ready');
        subMessage = getLocaleMessage(
          'exportWarnVaultNotReadySub',
          'Scroll to an attachment or refresh, then export again to include files.'
        );
      } else {
        message = getLocaleMessage('exportWarnZipNotReadyTitle', 'Saved Markdown — attachments not ready');
        subMessage = getLocaleMessage(
          'exportWarnZipNotReadySub',
          'Scroll to an attachment in the chat or refresh, then download again.'
        );
      }
      actions = [
        {
          label: refreshLabel,
          variant: 'primary',
          onClick: (dismiss) => {
            dismiss();
            triggerReload();
          }
        }
      ];
      durationMs = 0;
    } else if (isVaultMode && vaultWriteFailedCount > 0) {
      // P3: Obsidian Vault local attachment write failed (Vault-exclusive)
      message = getLocaleMessage(
        'exportWarnVaultWriteTitle',
        "Note saved — {n} attachment(s) couldn't save"
      ).replace('{n}', String(skippedTotal));
      subMessage = getLocaleMessage(
        'exportWarnVaultWriteSub',
        'Folder access may be busy or restricted. Retry export or download as ZIP.'
      );
      if (onOpenInObsidian) {
        leftAction = {
          label: openInObsidianLabel,
          variant: 'outlined',
          onClick: (dismiss) => {
            dismiss();
            onOpenInObsidian();
          }
        };
      }
      if (onDownloadZip) {
        actions.push({
          label: downloadZipLabel,
          variant: 'outlined',
          onClick: (dismiss) => {
            dismiss();
            onDownloadZip();
          }
        });
      }
      if (onRetry) {
        actions.push({
          label: retryExportLabel,
          variant: 'primary',
          onClick: (dismiss) => {
            dismiss();
            onRetry();
          }
        });
      }
      durationMs = 0;
    } else if (retryableDownloadCount > 0) {
      // P4/P5-A: Retryable transient network / timeout / rate-limit failure
      if (isVaultMode) {
        message = getLocaleMessage(
          'exportWarnVaultRetryTitle',
          'Note saved — {n} attachment(s) failed'
        ).replace('{n}', String(skippedTotal));
        subMessage = getLocaleMessage(
          'exportWarnVaultRetrySub',
          'A temporary network issue occurred. Retry to fill in the missing files.'
        );
        if (onOpenInObsidian) {
          leftAction = {
            label: openInObsidianLabel,
            variant: 'outlined',
            onClick: (dismiss) => {
              dismiss();
              onOpenInObsidian();
            }
          };
        }
        if (onRetry) {
          actions.push({
            label: retryExportLabel,
            variant: 'primary',
            onClick: (dismiss) => {
              dismiss();
              onRetry();
            }
          });
        }
      } else if (isObsidianUriMode) {
        message = getLocaleMessage(
          'exportWarnObsidianUriRetryTitle',
          'Sent to Obsidian — {n} attachment(s) failed'
        ).replace('{n}', String(skippedTotal));
        subMessage = getLocaleMessage(
          'exportWarnVaultRetrySub',
          'A temporary network issue occurred. Retry export to fill in the missing files.'
        );
        if (onRetry) {
          actions.push({
            label: retryExportLabel,
            variant: 'primary',
            onClick: (dismiss) => {
              dismiss();
              onRetry();
            }
          });
        }
      } else {
        const titleKey = savedAsZip ? 'exportWarnZipRetryTitle' : 'exportWarnMdRetryTitle';
        const titleFallback = savedAsZip
          ? 'ZIP downloaded — {n} attachment(s) failed'
          : 'Saved Markdown — {n} attachment(s) failed';
        message = getLocaleMessage(titleKey, titleFallback).replace('{n}', String(skippedTotal));
        subMessage = getLocaleMessage(
          'exportWarnZipRetrySub',
          'A temporary network issue occurred. Missing items are noted in the Markdown.'
        );
        if (onRetry) {
          actions.push({
            label: retryDownloadLabel,
            variant: 'primary',
            onClick: (dismiss) => {
              dismiss();
              onRetry();
            }
          });
        }
      }
      durationMs = 0;
    } else {
      // P4/P5-B: Non-retryable hard limits (size / deleted / unsupported Google Workspace)
      if (isVaultMode) {
        message = getLocaleMessage(
          'exportWarnVaultSkippedTitle',
          'Saved to Vault ({n} skipped)'
        ).replace('{n}', String(skippedTotal));
        if (onOpenInObsidian) {
          actions.push({
            label: openInObsidianLabel,
            variant: 'primary',
            onClick: (dismiss) => {
              dismiss();
              onOpenInObsidian();
            }
          });
        }
      } else if (isObsidianUriMode) {
        message = getLocaleMessage(
          'exportWarnObsidianUriSkippedTitle',
          'Sent to Obsidian ({n} skipped)'
        ).replace('{n}', String(skippedTotal));
      } else {
        const titleKey = savedAsZip ? 'exportWarnZipSkippedTitle' : 'exportWarnMdSkippedTitle';
        const titleFallback = savedAsZip
          ? 'ZIP downloaded ({n} skipped)'
          : 'Saved Markdown ({n} skipped)';
        message = getLocaleMessage(titleKey, titleFallback).replace('{n}', String(skippedTotal));
      }
      subMessage = buildHardLimitReasonsSummary(counts);
      durationMs = 6000;
    }

    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    if (Utils && typeof Utils.showActionToast === 'function') {
      Utils.showActionToast({
        id: 'aise-export-warning-toast',
        tone: 'warning',
        accent: isObsidianAccent ? 'obsidian' : 'zip',
        iconName: 'warningTriangle',
        message,
        subMessage,
        leftAction,
        actions,
        durationMs
      });
    }
  }

  /**
   * Silently warm up a Drive session token by scrolling directly to a single Drive turn
   * when both passive capture and window.gapi yielded no token. Restores scroll immediately.
   */
  async function warmupDriveSessionIfNeeded(collector, totalTurns, signal, onStatus) {
    const Assets = global.__AIStudioEnhancer__.Assets;
    if (!Assets || typeof Assets.checkDriveTokenReady !== 'function') return;

    const driveTasks = collector.tasks.filter((t) => t.sourceType === 'drive');
    if (driveTasks.length === 0) return;

    if (await Assets.checkDriveTokenReady(1500, signal)) return;
    if (signal && signal.aborted) return;

    const scroller = global.__AIStudioEnhancer__.CatalogNavigator
      && typeof global.__AIStudioEnhancer__.CatalogNavigator.getChatScrollContainer === 'function'
      ? global.__AIStudioEnhancer__.CatalogNavigator.getChatScrollContainer()
      : null;
    if (!scroller) return;

    const maxScrollTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    // Skip warmup scrolling when the container cannot scroll
    if (maxScrollTop <= 1) return;

    if (onStatus) onStatus('initializingDriveSession');

    // Prefer image or video Drive tasks because mounting ms-image-chunk / ms-video-chunk reliably triggers alt=media
    const targetTask =
      driveTasks.find((t) => t.kind === 'image' || t.kind === 'video') || driveTasks[0];
    const prevScrollTop = scroller.scrollTop;
    const prevScrollBehavior = scroller.style.scrollBehavior;
    const wasNearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;

    try {
      scroller.style.scrollBehavior = 'auto';

      const turnNodes = document.querySelectorAll('ms-chat-turn');
      const targetNode =
        Number.isInteger(targetTask.rawTurnIndex) && targetTask.rawTurnIndex >= 0
          ? turnNodes[targetTask.rawTurnIndex]
          : null;

      let targetScrollTop = 0;
      if (targetNode) {
        const scrollerRect = scroller.getBoundingClientRect();
        const nodeRect = targetNode.getBoundingClientRect();
        targetScrollTop = Math.max(0, scroller.scrollTop + (nodeRect.top - scrollerRect.top));
      } else if (totalTurns > 1 && Number.isInteger(targetTask.rawTurnIndex)) {
        const ratio = Math.min(1, Math.max(0, targetTask.rawTurnIndex / (totalTurns - 1)));
        targetScrollTop = Math.floor(maxScrollTop * ratio);
      }

      // Register waiter BEFORE mutating scrollTop to prevent missed-wakeup races
      const readyPromise = Assets.waitForDriveBearerReady(1500, signal);
      scroller.scrollTop = targetScrollTop;
      const ready = await readyPromise;

      // Retry at the very top only when not already there and not aborted
      if (!ready && (!signal || !signal.aborted) && scroller.scrollTop > 0) {
        const topReadyPromise = Assets.waitForDriveBearerReady(1500, signal);
        scroller.scrollTop = 0;
        await topReadyPromise;
      }
    } finally {
      scroller.scrollTop = wasNearBottom ? scroller.scrollHeight : prevScrollTop;
      scroller.style.scrollBehavior = prevScrollBehavior;
    }
  }

  function abortActiveExport() {
    exportEpoch += 1;
    if (successResetTimer) {
      clearTimeout(successResetTimer);
      successResetTimer = null;
    }
    const hadActive = Boolean(activeExport);
    if (activeExport) {
      const current = activeExport;
      activeExport = null;
      try {
        current.abortController.abort();
      } catch (err) {
        // Ignore abort errors
      }
    }
    hideExportProgressCard({ clearState: true, target: 'markdown' });
    const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
    if (Utils && typeof Utils.hideActionToast === 'function') {
      Utils.hideActionToast('aise-export-warning-toast', true);
      Utils.hideActionToast('aise-no-data-toast', true);
      Utils.hideActionToast('aise-export-toast', true);
    }
    setExportButtonState('idle');
    return hadActive;
  }

  function triggerBlobDownload(blob, filename) {
    try {
      const blobUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      downloadLink.style.display = 'none';

      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();

      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 120000);
    } catch (err) {
      console.error('Failed to trigger download: ', err);
    }
  }

  /**
   * Main entry point to export conversation history as Markdown (.md) or Markdown + assets ZIP (.zip).
   * Clicking again while an export is running cancels the active export.
   */
  async function exportToMarkdown(options) {
    // Handle direct click event listeners where the first argument is a MouseEvent/Event
    const isEvent = options && (
      (typeof Event !== 'undefined' && options instanceof Event) ||
      typeof options.preventDefault === 'function'
    );
    const safeOptions = (options && typeof options === 'object' && !isEvent) ? options : {};
    const onProgress = typeof safeOptions.onProgress === 'function' ? safeOptions.onProgress : null;

    if (activeExport) {
      abortActiveExport();
      return;
    }

    const Obsidian = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Obsidian;
    if (Obsidian && typeof Obsidian.isCurrentlyExporting === 'function' && Obsidian.isCurrentlyExporting()) {
      return;
    }

    const conversationHistory = global.__AIStudioEnhancer__.State.getHistory();
    const promptTitle = global.__AIStudioEnhancer__.State.getTitle();

    if (!conversationHistory || conversationHistory.length === 0) {
      if (Obsidian && typeof Obsidian.showNoDataToast === 'function') {
        Obsidian.showNoDataToast('zip');
      } else {
        const Utils = global.__AIStudioEnhancer__ && global.__AIStudioEnhancer__.Utils;
        if (Utils && typeof Utils.showActionToast === 'function') {
          Utils.showActionToast({
            id: 'aise-no-data-toast',
            tone: 'warning',
            accent: 'zip',
            iconName: 'warningTriangle',
            message: getLocaleMessage('noDataToastTitle', 'No conversation content to export'),
            subMessage: getLocaleMessage(
              'noDataToastSub',
              'Send a message first, or refresh once the chat finishes loading.'
            ),
            durationMs: 6000,
            actions: [
              {
                label: getLocaleMessage('exportWarnRefreshBtn', 'Refresh'),
                variant: 'primary',
                onClick: (dismiss) => {
                  dismiss();
                  if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
                    window.location.reload();
                  }
                }
              }
            ]
          });
        }
      }
      return;
    }

    const exportId = `aise_exp_${Date.now()}_${++exportSeq}`;
    const runEpoch = ++exportEpoch;
    const abortController = new AbortController();
    const startUrl = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const retryDownloadOnSameRoute = () => {
      if (startUrl && typeof window !== 'undefined' && window.location && window.location.href !== startUrl) {
        return;
      }
      exportToMarkdown(safeOptions);
    };
    const isAborted = () => abortController.signal.aborted || exportEpoch !== runEpoch;
    activeExport = { abortController, exportId };

    // Enter exporting state immediately without popping the progress card on text-only chats
    setExportButtonState('exporting');

    const Assets = global.__AIStudioEnhancer__.Assets;
    const Zip = global.__AIStudioEnhancer__.Zip;
    let collector = null;
    let sessionStarted = false;
    let didSucceed = false;

    const markSuccess = (filename) => {
      didSucceed = true;
      const turnCount = groupConversationHistory(conversationHistory).length;
      const detailTip = formatSuccessDetailText(turnCount, filename);
      hideExportProgressCard({ clearState: true, target: 'markdown' });
      setExportButtonState('success', detailTip);
      if (successResetTimer) clearTimeout(successResetTimer);
      successResetTimer = setTimeout(() => {
        successResetTimer = null;
        if (exportEpoch === runEpoch) {
          setExportButtonState('idle');
        }
      }, 1200);
    };

    try {
      const settings = await loadMarkdownExportSettings();
      if (isAborted()) return;

      const safeTitle = Zip && typeof Zip.sanitizePathSegment === 'function'
        ? Zip.sanitizePathSegment(promptTitle || 'AI_Studio_Conversation', 80, 'AI_Studio_Conversation')
        : sanitizeFilename(promptTitle).replace(/\.md$/i, '');

      const canBundle = Boolean(settings.bundleAssets && Assets && Zip && typeof Assets.AssetCollector === 'function');
      collector = canBundle ? new Assets.AssetCollector() : null;

      if (collector && typeof Assets.beginExportSession === 'function') {
        Assets.beginExportSession(exportId);
        sessionStarted = true;
      }

      const rawMarkdown = assembleMarkdown(conversationHistory, promptTitle, {
        includeThoughts: settings.includeThoughts,
        includeLink: settings.includeLink,
        includeAccount: settings.includeAccount,
        includePromptNumber: settings.includePromptNumber,
        assetCollector: collector
      });

      // 1. Smart fallback: download single .md when bundling is disabled or no attachments exist
      if (!collector || collector.tasks.length === 0) {
        const mdFilename = `${safeTitle}.md`;
        downloadMarkdownFile(rawMarkdown, mdFilename);
        markSuccess(mdFilename);
        return;
      }

      // 2. Warm up Drive session if needed (gapi / silent single-turn scroll) before downloading
      const totalTasks = collector.tasks.length;
      const hasDriveTasks = collector.tasks.some((t) => t.sourceType === 'drive');
      if (hasDriveTasks) {
        await warmupDriveSessionIfNeeded(
          collector,
          conversationHistory.length,
          abortController.signal,
          (statusKey) => {
            if (isAborted()) return;
            updateExportProgress({
              text: getLocaleMessage(statusKey, 'Initializing Drive session...'),
              indeterminate: true,
              target: 'markdown'
            });
          }
        );
        if (isAborted()) return;
      }

      // 3. Download all collected assets concurrently with live progress card
      updateExportProgress({
        text: formatDownloadingAssetsText(0, totalTasks, 0),
        done: 0,
        total: totalTasks,
        indeterminate: false,
        target: 'markdown'
      });
      await collector.downloadAll({
        exportId,
        signal: abortController.signal,
        onProgress: (info) => {
          if (isAborted()) return;
          updateExportProgress({
            text: formatDownloadingAssetsText(info.completed, info.total, info.totalBytes),
            done: info.completed,
            total: info.total,
            indeterminate: false,
            target: 'markdown'
          });
          if (onProgress) onProgress(info);
        }
      });

      if (isAborted()) return;

      // 4. Resolve placeholders safely and decide between ZIP and single .md
      const { markdown, files, successCount, skippedCount, failedCount, reasonCounts } = collector.finalizeMarkdown(rawMarkdown);
      const skippedTotal = skippedCount + failedCount;

      if (successCount === 0) {
        downloadMarkdownFile(markdown, `${safeTitle}.md`);
        notifySkipped(successCount, skippedTotal, reasonCounts, {
          mode: 'zip',
          savedAsZip: false,
          onRetry: retryDownloadOnSameRoute
        });
        // Do not flash a green success checkmark when all attachments failed
        didSucceed = false;
        return;
      }

      // 5. Yield one paint frame before synchronous ZIP assembly so the packing label renders
      updateExportProgress({
        text: getLocaleMessage('exportPackingZip', 'Building ZIP archive…'),
        indeterminate: true,
        target: 'markdown'
      });
      await new Promise((r) => setTimeout(r, 0));
      if (isAborted()) return;

      const builder = Zip.createZipBuilder();
      builder.addFile(`${safeTitle}/${safeTitle}.md`, markdown);
      for (const [filename, bytes] of files.entries()) {
        builder.addFile(`${safeTitle}/assets/${filename}`, bytes);
      }
      files.clear();

      const zipFilename = `${safeTitle}.zip`;
      const zipBlob = builder.buildBlob();
      triggerBlobDownload(zipBlob, zipFilename);

      if (skippedTotal > 0) {
        notifySkipped(successCount, skippedTotal, reasonCounts, {
          mode: 'zip',
          savedAsZip: true,
          onRetry: retryDownloadOnSameRoute
        });
      }
      markSuccess(zipFilename);
    } catch (err) {
      console.error('AI Studio Enhancer: Failed to export conversation:', err);
    } finally {
      if (collector && typeof collector.release === 'function') {
        collector.release();
      }
      if (sessionStarted && Assets && typeof Assets.endExportSession === 'function') {
        Assets.endExportSession(exportId);
      }
      if (exportEpoch === runEpoch) {
        activeExport = null;
        hideExportProgressCard({ clearState: true, target: 'markdown' });
        if (!didSucceed) {
          setExportButtonState('idle');
        }
      }
    }
  }

  /**
   * Group consecutive user chunks into single prompt rounds with corresponding model responses.
   * In Google AI Studio, a multi-attachment user submission is split into consecutive 'user' turns.
   */
  function groupConversationHistory(conversationHistory) {
    if (!Array.isArray(conversationHistory)) return [];

    const rounds = [];
    let currentRound = null;

    for (let i = 0; i < conversationHistory.length; i++) {
      const turn = conversationHistory[i];
      if (!Array.isArray(turn) || turn.length < 9) continue;

      const role = turn[8];
      if (role === 'user') {
        // If there's no round yet, or the current round already received model turns, start a new round
        if (!currentRound || currentRound.modelTurns.length > 0) {
          currentRound = {
            roundIndex: rounds.length,
            userChunks: [],
            modelTurns: []
          };
          rounds.push(currentRound);
        }
        currentRound.userChunks.push({ turn, index: i });
      } else if (role === 'model') {
        if (!currentRound) {
          currentRound = {
            roundIndex: rounds.length,
            userChunks: [],
            modelTurns: []
          };
          rounds.push(currentRound);
        }
        currentRound.modelTurns.push({ turn, index: i });
      }
    }

    return rounds;
  }

  /**
   * Detect whether conversation is primarily Chinese or English for labels.
   */
  function detectLanguage(title, rounds) {
    let allText = title || '';
    rounds.forEach(r => {
      r.userChunks.forEach(({ turn }) => {
        if (turn[0] && typeof turn[0] === 'string') allText += turn[0];
      });
    });

    if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
      if (document.documentElement.lang.toLowerCase().startsWith('zh')) return true;
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      if (navigator.language.toLowerCase().startsWith('zh')) return true;
    }
    if (chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
      if (chrome.i18n.getUILanguage().toLowerCase().startsWith('zh')) return true;
    }
    return /[\u4e00-\u9fa5]/.test(allText);
  }

  /**
   * Query all rendered user chat turn DOM elements.
   */
  function getUserTurnDOMElements() {
    const Utils = global.__AIStudioEnhancer__.Utils;
    if (!Utils || typeof Utils.getUserTurnElements !== 'function') return [];
    return Utils.getUserTurnElements();
  }

  /**
   * Format user turn with H2 heading and attachments according to rules:
   * - Multiple attachments: rendered inline on a single line (> [Image 1] [Image 2] ...)
   * - Single attachment: rendered on its own line (> [Image])
   */
  function formatUserTurn(round, roundElements, isChinese, options = {}) {
    const Attachments = global.__AIStudioEnhancer__.Attachments;
    const assetCollector = options.assetCollector || null;

    // 1. Combine all user text in this round
    const textParts = [];
    round.userChunks.forEach(({ turn }) => {
      const txt = (turn[0] || '').trim();
      if (txt) textParts.push(txt);
    });
    const text = textParts.join('\n\n').trim();

    const shouldIncludeNumber = options.includePromptNumber !== undefined
      ? !!options.includePromptNumber
      : true;
    const turnNumber = options.turnNumber;
    const turnIndex = turnNumber || (round.roundIndex + 1);
    const includeNumber = shouldIncludeNumber && !!turnNumber;

    const basePromptLabel = chrome.i18n.getMessage('promptLabel') || (isChinese ? '用户提问' : 'User Prompt');
    const promptLabel = includeNumber ? `${basePromptLabel} #${turnNumber}` : basePromptLabel;
    let heading = '';
    let quoteBlock = '';
    let attachmentBlock = '';
    const collectedPlaceholders = [];

    if (assetCollector && Attachments && typeof Attachments.extractTurnAttachments === 'function') {
      // Asset bundling mode: keep heading plain text and emit attachments as standalone paragraphs
      const seenYouTubeLines = new Set();
      for (let i = 0; i < round.userChunks.length; i++) {
        const turn = round.userChunks[i].turn;
        if (!Array.isArray(turn)) continue;
        if (Array.isArray(turn[13]) && turn[13].length > 0) {
          const ytUrls = (Attachments && typeof Attachments.extractYouTubeUrls === 'function')
            ? Attachments.extractYouTubeUrls(turn[13])
            : [];
          const ytLines = ytUrls.length > 0
            ? ytUrls.map((url) => `> [YouTube Video](${url})`)
            : ['> [YouTube Video]'];
          for (let k = 0; k < ytLines.length; k++) {
            if (!seenYouTubeLines.has(ytLines[k])) {
              seenYouTubeLines.add(ytLines[k]);
              collectedPlaceholders.push(ytLines[k]);
            }
          }
        }
        const atts = Attachments.extractTurnAttachments(turn);
        const rawTurnIndex = typeof round.userChunks[i].index === 'number' ? round.userChunks[i].index : undefined;
        for (let j = 0; j < atts.length; j++) {
          collectedPlaceholders.push(
            assetCollector.register(turnIndex, 'user', Object.assign({}, atts[j], { rawTurnIndex }))
          );
        }
      }

      if (text) {
        const isMultiline = text.includes('\n');
        if (!isMultiline) {
          if (text.length <= 200) {
            heading = text;
          } else {
            heading = text.substring(0, 200) + '...';
            quoteBlock =
              `> **[${promptLabel}]**\n` +
              text.split('\n').map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
          }
        } else {
          const lines = text.split('\n');
          const firstLine = lines[0].trim();
          if (firstLine.length > 200) {
            heading = firstLine.substring(0, 200) + '...';
          } else {
            heading = firstLine.replace(/[:：]$/, '...');
          }
          quoteBlock =
            `> **[${promptLabel}]**\n` +
            lines.map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
        }
      } else {
        heading = chrome.i18n.getMessage('untitledPrompt') || (isChinese ? '未命名提问' : 'Untitled Prompt');
      }
    } else {
      // Plain Markdown mode (used by Obsidian export and when bundleAssets is disabled)
      const rawAttachments = Attachments && Attachments.extractRoundAttachments
        ? Attachments.extractRoundAttachments(round.userChunks, roundElements, text)
        : [];

      const totalImages = rawAttachments.filter(a => a.type === 'image').length;
      let imageCounter = 0;

      const youTubeUrlsByTurn = new Map();
      for (let i = 0; i < round.userChunks.length; i++) {
        const chunk = round.userChunks[i];
        if (chunk && Array.isArray(chunk.turn) && Array.isArray(chunk.turn[13]) && chunk.turn[13].length > 0) {
          const ytUrls = (Attachments && typeof Attachments.extractYouTubeUrls === 'function')
            ? Attachments.extractYouTubeUrls(chunk.turn[13])
            : [];
          youTubeUrlsByTurn.set(chunk.index, ytUrls);
        }
      }
      const seenYouTubeLabels = new Set();

      const formattedAttachments = [];
      for (let i = 0; i < rawAttachments.length; i++) {
        const att = rawAttachments[i];
        if (att.type === 'image') {
          imageCounter++;
          if (!att.isDefaultName && att.fileName) {
            formattedAttachments.push(`[${att.fileType || 'Image'}] ${att.fileName}`);
          } else {
            formattedAttachments.push(totalImages > 1 ? `[Image ${imageCounter}]` : '[Image]');
          }
        } else if (att.type === 'video') {
          const isYouTube = Boolean(att.isYouTube) || (!att.driveFileId && youTubeUrlsByTurn.has(att.turnIndex));
          if (isYouTube) {
            const ytUrls = youTubeUrlsByTurn.get(att.turnIndex) || [];
            const labels = ytUrls.length > 0
              ? ytUrls.map((url) => `[YouTube Video](${url})`)
              : ['[YouTube Video]'];
            for (let k = 0; k < labels.length; k++) {
              if (!seenYouTubeLabels.has(labels[k])) {
                seenYouTubeLabels.add(labels[k]);
                formattedAttachments.push(labels[k]);
              }
            }
          } else if (att.isDefaultName || !att.fileName) {
            formattedAttachments.push('[Video]');
          } else {
            const tag = String(att.fileType || 'VIDEO').toUpperCase();
            formattedAttachments.push(`[${tag}] ${att.fileName}`);
          }
        } else {
          if (att.isDefaultName) {
            formattedAttachments.push(att.fileType && att.fileType !== 'FILE' ? `[${att.fileType} File]` : '[File]');
          } else {
            formattedAttachments.push(att.fileName ? `[${att.fileType || 'File'}] ${att.fileName}` : `[${att.fileType || 'File'}]`);
          }
        }
      }

      if (text) {
        const isMultiline = text.includes('\n');
        if (!isMultiline) {
          if (text.length <= 200) {
            heading = text;
          } else {
            heading = text.substring(0, 200) + '...';
            quoteBlock =
              `> **[${promptLabel}]**\n` +
              text.split('\n').map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
          }
        } else {
          const lines = text.split('\n');
          const firstLine = lines[0].trim();
          if (firstLine.length > 200) {
            heading = firstLine.substring(0, 200) + '...';
          } else {
            heading = firstLine.replace(/[:：]$/, '...');
          }
          quoteBlock =
            `> **[${promptLabel}]**\n` +
            lines.map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
        }

        // Attachments follow heading as blockquote
        if (formattedAttachments.length === 1) {
          // Single attachment occupies its own line
          attachmentBlock = `> ${formattedAttachments[0]}`;
        } else if (formattedAttachments.length > 1) {
          // Multiple attachments placed together on a single line
          attachmentBlock = `> ${formattedAttachments.join(' ')}`;
        }
      } else {
        // No text, only attachments
        if (formattedAttachments.length === 1) {
          heading = formattedAttachments[0];
        } else if (formattedAttachments.length > 1) {
          heading = chrome.i18n.getMessage('untitledPrompt') || (isChinese ? '未命名提问' : 'Untitled Prompt');
          attachmentBlock = `> ${formattedAttachments.join(' ')}`;
        } else {
          heading = chrome.i18n.getMessage('untitledPrompt') || (isChinese ? '未命名提问' : 'Untitled Prompt');
        }
      }
    }

    const prefix = includeNumber ? `${turnNumber}. ` : '';
    const finalHeading = `## ${prefix}${heading}`;
    const parts = [finalHeading];
    if (collectedPlaceholders.length > 0) {
      for (let i = 0; i < collectedPlaceholders.length; i++) {
        parts.push(collectedPlaceholders[i]);
      }
    } else if (attachmentBlock) {
      parts.push(attachmentBlock);
    }
    if (quoteBlock) {
      parts.push(quoteBlock);
    }

    return parts.join('\n\n');
  }

  /**
   * Return the localized placeholder text for an empty model turn.
   */
  function getEmptyResponseText(isChinese) {
    const Utils = global.__AIStudioEnhancer__.Utils;
    const localeKey = Utils && typeof Utils.getLocaleVariant === 'function' ? Utils.getLocaleVariant() : 'en';
    if (localeKey === 'ja') return '*(応答なし)*';
    if (localeKey === 'ko') return '*(응답 없음)*';
    if (!isChinese) return '*(No response)*';
    return localeKey === 'zh_TW' ? '*(無回覆內容)*' : '*(无回答内容)*';
  }

  /**
   * Format model response, preserving thinking process if enabled, and demoting headings to H3+.
   */
  function formatModelTurn(round, includeThoughts, isChinese, options = {}) {
    if (!round.modelTurns || round.modelTurns.length === 0) {
      return getEmptyResponseText(isChinese);
    }

    const Attachments = global.__AIStudioEnhancer__.Attachments;
    const assetCollector = options.assetCollector || null;
    const turnIndex = options.turnNumber || (round.roundIndex + 1);
    const parts = [];
    const thoughtLabel = chrome.i18n.getMessage('thoughtProcess') || (isChinese ? '思考过程' : 'Thought Process');
    let hasModelAssets = false;

    const collectModelTurnAssets = (turnEntry) => {
      if (!assetCollector || !Attachments || typeof Attachments.extractTurnAttachments !== 'function') return;
      const rawTurn = turnEntry && turnEntry.turn ? turnEntry.turn : turnEntry;
      const rawTurnIndex = turnEntry && typeof turnEntry.index === 'number' ? turnEntry.index : undefined;
      const atts = Attachments.extractTurnAttachments(rawTurn);
      for (let i = 0; i < atts.length; i++) {
        parts.push(
          assetCollector.register(turnIndex, 'model', Object.assign({}, atts[i], { rawTurnIndex }))
        );
        hasModelAssets = true;
      }
    };

    if (round.modelTurns.length > 1) {
      // Multiple model turns: turns before the last one are thought process turns (or interleaved media turns)
      const thoughtTurns = round.modelTurns.slice(0, -1);
      const answerTurn = round.modelTurns[round.modelTurns.length - 1];

      if (includeThoughts) {
        const thoughtTexts = thoughtTurns
          .map(t => (t.turn[2] && typeof t.turn[2] === 'string') ? t.turn[2] : (t.turn[0] || ''))
          .filter(Boolean)
          .join('\n\n');
        if (thoughtTexts) {
          const demoted = demoteAIHeadings(thoughtTexts);
          const quoted = demoted.split('\n').map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
          parts.push(`> **[${thoughtLabel}]**\n${quoted}`);
        }
      }

      for (let i = 0; i < thoughtTurns.length; i++) {
        collectModelTurnAssets(thoughtTurns[i]);
      }

      let answerText = (answerTurn.turn[2] && typeof answerTurn.turn[2] === 'string') ? answerTurn.turn[2] : (answerTurn.turn[0] || '');
      if (!includeThoughts) {
        answerText = answerText.replace(/<think>[\s\S]*?<\/think>\n*/gi, '').trim();
      }
      if (answerText) {
        parts.push(demoteAIHeadings(answerText));
      }
      collectModelTurnAssets(answerTurn);

      if (parts.length === 0 && !hasModelAssets) {
        parts.push(getEmptyResponseText(isChinese));
      }
    } else {
      // Exactly 1 model turn
      const singleTurn = round.modelTurns[0];
      let content = (singleTurn.turn[2] && typeof singleTurn.turn[2] === 'string') ? singleTurn.turn[2] : (singleTurn.turn[0] || '');

      if (!includeThoughts) {
        content = content.replace(/<think>[\s\S]*?<\/think>\n*/gi, '').trim();
      } else {
        // Format <think> tags into blockquotes
        content = content.replace(/<think>([\s\S]*?)<\/think>\n*/gi, (_, thinkContent) => {
          const quoted = thinkContent.trim().split('\n').map(l => (l.trim() ? `> ${l}` : '>')).join('\n');
          return `> **[${thoughtLabel}]**\n${quoted}\n\n`;
        });
      }

      if (content) {
        parts.push(demoteAIHeadings(content));
      }
      collectModelTurnAssets(singleTurn);

      if (!content && !hasModelAssets) {
        parts.push(getEmptyResponseText(isChinese));
      }
    }

    return parts.join('\n\n');
  }

  /**
   * Assemble the complete Markdown document from conversation turns and settings.
   */
  function formatLocalDate(dateInput) {
    const d = dateInput instanceof Date && !Number.isNaN(dateInput.getTime()) ? dateInput : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function assembleMarkdown(conversationHistory, promptTitle, settings) {
    const safeSettings = settings || {};
    const includeThoughts = 'includeThoughts' in safeSettings ? Boolean(safeSettings.includeThoughts) : false;
    const includeAccount = 'includeAccount' in safeSettings ? Boolean(safeSettings.includeAccount) : false;
    const includeLink = 'includeLink' in safeSettings ? Boolean(safeSettings.includeLink) : false;
    const includePromptNumber = 'includePromptNumber' in safeSettings ? Boolean(safeSettings.includePromptNumber) : true;
    const forObsidian = Boolean(safeSettings.forObsidian);
    const chatId = typeof safeSettings.chatId === 'string' ? safeSettings.chatId.trim() : '';
    const assetCollector = safeSettings.assetCollector || null;

    const rounds = groupConversationHistory(conversationHistory);
    const isChinese = detectLanguage(promptTitle, rounds);

    const parts = [];
    const Utils = global.__AIStudioEnhancer__.Utils;
    const title = (promptTitle || '').trim() || (chrome.i18n.getMessage('promptTitleDefault') || (isChinese ? '未命名对话' : 'Untitled Conversation'));
    const accountEmail = includeAccount && Utils && Utils.extractUserAccount ? Utils.extractUserAccount() : '';
    const currentUrl = typeof window !== 'undefined' && window.location ? window.location.href : '';

    if (forObsidian) {
      // YAML Frontmatter for Obsidian Properties (JSON.stringify prevents breaking on quotes/backslashes/newlines)
      const fmLines = [
        '---',
        `title: ${JSON.stringify(String(title || ''))}`
      ];
      if (includeLink && currentUrl) {
        fmLines.push(`source: ${JSON.stringify(String(currentUrl))}`);
      }
      if (includeAccount && accountEmail) {
        fmLines.push(`account: ${JSON.stringify(String(accountEmail))}`);
      }
      if (chatId) {
        fmLines.push(`chat_id: ${JSON.stringify(String(chatId))}`);
      }
      fmLines.push(`exported_at: ${formatLocalDate(safeSettings.exportedAt)}`);
      fmLines.push('tags:');
      fmLines.push('  - ai-studio');
      fmLines.push('---');
      parts.push(fmLines.join('\n'));
    } else {
      // 1. Single Root Heading (H1)
      parts.push(`# ${title}\n`);

      // 2. Metadata (Account and Original Conversation Link based on popup settings)
      const metaLines = [];
      if (includeAccount && accountEmail) {
        const accountText = chrome.i18n.getMessage('accountInfo') || (isChinese ? '账号' : 'Account');
        metaLines.push(`> **${accountText}:** ${accountEmail}`);
      }
      if (includeLink && currentUrl) {
        const originalLinkText = chrome.i18n.getMessage('originalConversation') || (isChinese ? '原始对话链接' : 'Original Conversation');
        metaLines.push(`> **${originalLinkText}:** [${currentUrl}](${currentUrl})`);
      }

      if (metaLines.length > 0) {
        parts.push(metaLines.join('\n'));
        parts.push('\n---\n');
      }
    }

    // 3. Conversation Rounds
    const userTurnElements = assetCollector ? [] : getUserTurnDOMElements();
    let userChunkCounter = 0;

    rounds.forEach((round, roundIndex) => {
      const startDomIndex = userChunkCounter;
      const endDomIndex = userChunkCounter + round.userChunks.length - 1;
      userChunkCounter += round.userChunks.length;

      const roundElements = [];
      if (!assetCollector) {
        for (let d = startDomIndex; d <= endDomIndex; d++) {
          if (userTurnElements[d]) {
            roundElements.push({ element: userTurnElements[d], domIndex: d });
          }
        }
      }

      const turnNumber = roundIndex + 1;
      const userMarkdown = formatUserTurn(round, roundElements, isChinese, {
        includePromptNumber,
        turnNumber,
        assetCollector
      });
      if (userMarkdown) {
        parts.push(userMarkdown);
      }

      const modelMarkdown = formatModelTurn(round, includeThoughts, isChinese, {
        turnNumber,
        assetCollector
      });
      if (modelMarkdown) {
        parts.push(modelMarkdown);
      }

      parts.push('\n---\n');
    });

    return parts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /**
   * Cross-platform safe filename generation.
   */
  function sanitizeFilename(name) {
    let filename = (name || '').trim();
    if (!filename) {
      filename = chrome.i18n.getMessage('promptTitleDefault') || 'conversation';
    }
    // Remove invalid filename characters \ / : * ? " < > | and control characters
    filename = filename.replace(/[\\/:*?"<>|\x00-\x1F\x7F]/g, '_').trim();
    // Collapse consecutive underscores
    filename = filename.replace(/_+/g, '_');
    // Remove leading and trailing dots and spaces
    filename = filename.replace(/^[. ]+|[. ]+$/g, '');
    // Limit filename length to 100 characters to prevent filesystem issues
    if (filename.length > 100) {
      filename = filename.substring(0, 100).trim();
      filename = filename.replace(/^[. ]+|[. ]+$/g, '');
    }
    return (filename || 'conversation') + '.md';
  }

  /**
   * Trigger client-side file download via Blob URL.
   */
  function downloadMarkdownFile(content, filename) {
    try {
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
      const blobUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      downloadLink.style.display = 'none';

      document.body.appendChild(downloadLink);
      downloadLink.click();

      setTimeout(() => {
        if (downloadLink.parentNode) {
          document.body.removeChild(downloadLink);
        }
      }, 1000);
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 60000);
    } catch (err) {
      console.error('Failed to trigger download: ', err);
    }
  }

  /**
   * Dynamically shifts AI headings so that the highest heading starts at H3 (###) or deeper,
   * preserving relative hierarchy between subheadings.
   * Headings exceeding level 6 are converted to bold paragraphs to prevent flattening.
   * Fenced code blocks (``` and ~~~) are strictly protected to keep comments intact.
   *
   * @param {string} markdownText - Raw markdown text
   * @returns {string} - Markdown text with adjusted heading levels
   */
  function demoteAIHeadings(markdownText) {
    if (!markdownText) return '';

    const lines = markdownText.split('\n');
    let inCodeBlock = false;
    let codeFenceChar = '';
    let codeFenceLen = 0;

    // Pass 1: Find minimum heading level (L_min) outside code blocks
    let minLevel = 7;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (fenceMatch) {
        const matchFence = fenceMatch[1];
        const matchChar = matchFence[0];
        const matchLen = matchFence.length;

        if (!inCodeBlock) {
          inCodeBlock = true;
          codeFenceChar = matchChar;
          codeFenceLen = matchLen;
          continue;
        } else if (matchChar === codeFenceChar && matchLen >= codeFenceLen) {
          inCodeBlock = false;
          codeFenceChar = '';
          codeFenceLen = 0;
          continue;
        }
      }

      if (inCodeBlock) continue;

      const headingMatch = line.match(/^((?: {0,3}>[ \t]*)*)(#{1,6})[ \t]+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[2].length;
        if (level < minLevel) {
          minLevel = level;
        }
      }
    }

    // Determine shift amount:
    // If L_min = 1 (used #), shift +2 (# -> ###, ## -> ####, etc.)
    // If L_min = 2 (used ##), shift +1 (## -> ###, ### -> ####, etc.)
    // If L_min >= 3 (used ### or lower, or no headings), shift +0 (keep as-is)
    let shift = 0;
    if (minLevel === 1) {
      shift = 2;
    } else if (minLevel === 2) {
      shift = 1;
    }

    if (shift === 0) {
      return markdownText;
    }

    // Pass 2: Apply shift and bold fallback (> 6) outside code blocks
    inCodeBlock = false;
    codeFenceChar = '';
    codeFenceLen = 0;
    const resultLines = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (fenceMatch) {
        const matchFence = fenceMatch[1];
        const matchChar = matchFence[0];
        const matchLen = matchFence.length;

        if (!inCodeBlock) {
          inCodeBlock = true;
          codeFenceChar = matchChar;
          codeFenceLen = matchLen;
          resultLines.push(line);
          continue;
        } else if (matchChar === codeFenceChar && matchLen >= codeFenceLen) {
          inCodeBlock = false;
          codeFenceChar = '';
          codeFenceLen = 0;
          resultLines.push(line);
          continue;
        }
      }

      if (inCodeBlock) {
        resultLines.push(line);
        continue;
      }

      const headingMatch = line.match(/^((?: {0,3}>[ \t]*)*)(#{1,6})[ \t]+(.*)$/);
      if (headingMatch) {
        const quotePrefix = headingMatch[1];
        const originalLevel = headingMatch[2].length;
        const headingContent = headingMatch[3];
        const newLevel = originalLevel + shift;

        if (newLevel <= 6) {
          resultLines.push(`${quotePrefix}${'#'.repeat(newLevel)} ${headingContent}`);
        } else {
          resultLines.push(`${quotePrefix}**${headingContent}**`);
        }
      } else {
        resultLines.push(line);
      }
    }

    return resultLines.join('\n');
  }

  global.__AIStudioEnhancer__.Markdown = {
    exportToMarkdown,
    downloadMarkdown: exportToMarkdown,
    abortActiveExport,
    isExporting: () => Boolean(activeExport),
    bindExportButtonInteractions,
    updateExportProgress,
    hideExportProgressCard,
    createCancellableSpinnerNode,
    createCheckIconNode,
    formatDownloadingAssetsText,
    showExportToast,
    notifySkipped,
    triggerBlobDownload,
    warmupDriveSessionIfNeeded,
    groupConversationHistory,
    assembleMarkdown,
    formatUserTurn,
    formatModelTurn,
    demoteAIHeadings,
    sanitizeFilename
  };

})(window);
