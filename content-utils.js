(function (global) {
  'use strict';
  global.__AIStudioEnhancer__ = global.__AIStudioEnhancer__ || {};

  /**
   * Configuration object for storing all fragile CSS selectors and class names.
   */
  const SELECTORS = {
    query: {
      toolbar: 'ms-toolbar .toolbar-container',
      runSettingsButton: '[iconname="tune"], [aria-label*="run settings"], [aria-label*="Run settings"], [aria-label*="settings panel"]',
      moreActionsButton: 'button[aria-label="View more actions"]',
      nativeSidePanel: 'ms-right-side-panel:not(#catalog-side-panel)',
      nativeSidePanelCloseButton: 'ms-right-side-panel:not(#catalog-side-panel) button[iconname="close"]',
      chunkEditor: 'ms-chunk-editor',
      chatTurn: 'ms-chat-turn',
      chatTurnContainer: '.chat-turn-container',
      conversationObserverTarget: 'body',
      temporaryChatToggle: 'ms-incognito-mode-toggle',
      temporaryChatIndicator: 'ms-incognito-mode-indicator',
    },
    class: {
      userTurn: 'user',
      nativePanelHeader: 'header',
      nativePanelTitle: 'no-select v3-font-headline-2',
      nativeMaterialIcon: 'material-symbols-outlined notranslate',
      nativeSettingsWrapper: 'settings-items-wrapper',
      nativeScrollableArea: 'scrollable-area',
    },
    tag: {
      chatTurn: 'ms-chat-turn',
    },
    id: {
      exportButton: 'export-markdown-btn',
      obsidianButton: 'export-obsidian-btn',
      catalogButton: 'catalog-toggle-btn',
      catalogPanel: 'catalog-side-panel',
      catalogListContainer: 'catalog-list-container',
      scrollToBottomButton: 'scroll-to-bottom-btn',
    },
    classExt: {
      panelVisible: 'panel-visible',
      buttonHidden: 'button-hidden',
    }
  };

  /**
   * Constants for magic values used throughout the script.
   */
  const CONSTANTS = {
    INJECTION_INTERVAL_MS: 500,
    HIGHLIGHT_DURATION_MS: 1500,
    HIGHLIGHT_FADE_OUT_MS: 300,
  };

  function truncateText(text, maxLength = 50) {
    if (!text || typeof text !== 'string') return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  }

  /**
   * Extract the unique Google AI Studio prompt/conversation ID from a URL.
   * Returns '' for new_chat or non-prompt URLs.
   */
  function getPromptId(rawUrl) {
    try {
      const targetUrl = typeof rawUrl === 'string' && rawUrl.trim()
        ? rawUrl.trim()
        : (global.location ? global.location.href : '');
      if (!targetUrl) return '';
      const parsed = new URL(targetUrl, 'https://aistudio.google.com');
      const match = parsed.pathname.match(/\/prompts\/([^/?#]+)/i);
      if (!match || !match[1]) return '';
      const id = decodeURIComponent(match[1]).trim();
      if (!id || id.toLowerCase() === 'new_chat') return '';
      return id;
    } catch (e) {
      return '';
    }
  }

  /**
   * Detect the active browser/page locale variant ('zh_TW', 'zh', 'ja', 'ko', or 'en') for i18n fallbacks.
   */
  function getLocaleVariant() {
    const candidates = [];
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
        candidates.push(chrome.i18n.getUILanguage());
      }
      if (typeof navigator !== 'undefined' && navigator.language) {
        candidates.push(navigator.language);
      }
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
        candidates.push(document.documentElement.lang);
      }
    } catch (e) {
      // Ignore locale detection errors
    }

    for (const raw of candidates) {
      if (typeof raw !== 'string' || !raw.trim()) continue;
      const lang = raw.trim().toLowerCase();
      if (lang.startsWith('zh')) {
        if (lang.includes('tw') || lang.includes('hk') || lang.includes('mo') || lang.includes('hant')) {
          return 'zh_TW';
        }
        return 'zh';
      }
      if (lang.startsWith('ja')) {
        return 'ja';
      }
      if (lang.startsWith('ko')) {
        return 'ko';
      }
      return 'en';
    }
    return 'en';
  }

  let currentTooltip = null;

  function showTooltip(targetElement, text) {
    if (currentTooltip) {
      currentTooltip.remove();
    }
    const tooltip = document.createElement('div');
    tooltip.className = 'custom-tooltip-text';
    tooltip.textContent = text;
    document.body.appendChild(tooltip);
    currentTooltip = tooltip;

    const targetRect = targetElement.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();

    let top = targetRect.bottom + 8;
    let left = targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2);

    if (top + tooltipRect.height > window.innerHeight) {
      top = targetRect.top - tooltipRect.height - 8;
    }
    if (left < 0) {
      left = 5;
    }
    if (left + tooltipRect.width > window.innerWidth) {
      left = window.innerWidth - tooltipRect.width - 5;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.position = 'fixed';

    setTimeout(() => {
      if (tooltip) tooltip.style.opacity = '1';
    }, 10);
  }

  function hideTooltip() {
    if (currentTooltip) {
      const tooltipToRemove = currentTooltip;
      currentTooltip = null;
      tooltipToRemove.style.opacity = '0';
      setTimeout(() => {
        tooltipToRemove.remove();
      }, 150);
    }
  }

  function createToolbarButton(id, iconName, tooltipText, onClick, variant = 'icon-borderless', customSvg = null) {
    const button = document.createElement('button');
    button.id = id;
    button.setAttribute('ms-button', '');
    button.setAttribute('variant', variant);
    button.setAttribute('iconname', iconName);
    button.classList.add('mat-mdc-tooltip-trigger');

    if (variant === 'icon-primary') {
      button.classList.add('ms-button-primary', 'ms-button-icon');
    } else {
      button.classList.add('ms-button-borderless', 'ms-button-icon');
    }

    if (customSvg) {
      button.innerHTML = customSvg;
    } else {
      const icon = document.createElement('span');
      icon.className = 'material-symbols-outlined notranslate ms-button-icon-symbol';
      icon.textContent = iconName;
      button.appendChild(icon);
    }

    // Store dynamic tooltip text in dataset to avoid native title overlap
    button.dataset.tooltip = tooltipText || '';
    button.addEventListener('mouseenter', () => {
      // Suppress static custom tooltip while the button displays its own loading progress card
      if (button.classList.contains('is-loading')) return;
      const tip = button.dataset.tooltip || tooltipText;
      if (tip) showTooltip(button, tip);
    });
    button.addEventListener('mouseleave', hideTooltip);
    button.addEventListener('blur', hideTooltip);
    button.addEventListener('click', hideTooltip);
    button.addEventListener('click', onClick);

    return button;
  }

  function isDescendantElement(parent, child, boundary) {
    let cur = child ? child.parentElement : null;
    while (cur) {
      if (cur === parent) return true;
      if (boundary && cur === boundary) break;
      cur = cur.parentElement;
    }
    return false;
  }

  function closestWithinBoundary(el, selector, boundary) {
    if (!el || typeof el.closest !== 'function') return null;
    const found = el.closest(selector);
    if (!found) return null;
    if (!boundary || found === boundary || isDescendantElement(boundary, found)) {
      return found;
    }
    return null;
  }

  function isTurnContentImage(img) {
    if (!img) return false;
    if (
      (img.classList && (img.classList.contains('user-icon') || img.classList.contains('avatar'))) ||
      (img.src && (img.src.includes('googleusercontent.com/a/') || img.src.includes('watermark.png'))) ||
      (img.alt && img.alt.trim().toLowerCase() === 'thinking')
    ) {
      return false;
    }
    return true;
  }

  /**
   * Query all currently rendered user chat turn DOM elements.
   */
  function getUserTurnElements() {
    const result = [];
    const chatTurns = document.querySelectorAll(SELECTORS.query.chatTurn);
    for (const chatTurn of chatTurns) {
      const container = chatTurn.querySelector(SELECTORS.query.chatTurnContainer);
      if (container && container.classList.contains(SELECTORS.class.userTurn)) {
        result.push(chatTurn);
      }
    }
    return result;
  }

  /**
   * Extract Google account email from DOM candidates (matching gemi-boost).
   */
  function extractUserAccount() {
    try {
      const candidates = Array.from(
        document.querySelectorAll(
          'button[aria-label*="@"], a[aria-label*="@"], [data-identifier*="@"], [data-email*="@"], [aria-label*="Google 账号"], [aria-label*="Google 帳戶"], [aria-label*="Google アカウント"], [aria-label*="Google 계정"], [aria-label*="Google Account"]'
        )
      );

      for (const el of candidates) {
        const text = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('data-identifier') || ''} ${el.getAttribute('data-email') || ''} ${el.title || ''}`;
        const match = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (match) {
          return match[1];
        }
      }

      const userIcons = Array.from(document.querySelectorAll('img.user-icon, [class*="avatar"] img'));
      for (const img of userIcons) {
        const match = (img.alt || img.title || '').match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (match) {
          return match[1];
        }
      }
    } catch (e) {
      console.warn('Failed to extract user account email:', e);
    }
    return '';
  }


  // Shared high-z-index frosted-glass action toast (used by Markdown, Obsidian, and fallback paths)
  const actionToasts = new Map();

  function createToastEl(tag, options = {}, children = null) {
    const el = document.createElement(tag);
    if (options.id) el.id = options.id;
    if (options.className) el.className = options.className;
    if (options.text !== undefined) el.textContent = String(options.text);
    if (options.attrs) {
      Object.keys(options.attrs).forEach((k) => {
        const v = options.attrs[k];
        if (v !== undefined && v !== null) el.setAttribute(k, String(v));
      });
    }
    if (children !== null && children !== undefined) {
      const list = Array.isArray(children) ? children : [children];
      list.forEach((child) => {
        if (child) el.appendChild(child);
      });
    }
    return el;
  }

  function createToastSvgIcon(iconName, overrides = {}) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const defs = {
      close: {
        viewBox: '0 0 24 24',
        width: '13',
        height: '13',
        fill: 'currentColor',
        shapes: [{ d: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z' }]
      },
      check: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'currentColor',
        shapes: [{ d: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' }]
      },
      vaultDoor: {
        viewBox: '0 0 20 20',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.5',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { d: 'M6.5 4.2H4a1 1 0 00-1 1v9.6a1 1 0 001 1h2.5' },
          { d: 'M7.6 2.6l7.5 1.9a1.1 1.1 0 01.85 1.07v8.86a1.1 1.1 0 01-.85 1.07l-7.5 1.9a.75.75 0 01-.95-.73V3.33a.75.75 0 01.95-.73z' },
          { tag: 'circle', cx: '11.3', cy: '9.2', r: '1.0' },
          { d: 'M11.3 10.5v2.1' }
        ]
      },
      warningTriangle: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.9',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { d: 'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z' },
          { d: 'M12 9v4' },
          { tag: 'circle', cx: '12', cy: '17', r: '0.9', fill: 'currentColor', stroke: 'none' }
        ]
      },
      externalLink: {
        viewBox: '0 0 24 24',
        width: '11',
        height: '11',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { d: 'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6' },
          { d: 'M15 3h6v6' },
          { d: 'M10 14L21 3' }
        ]
      }
    };
    const def = defs[iconName];
    if (!def) return null;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', overrides.viewBox || def.viewBox);
    svg.setAttribute('width', overrides.width || def.width);
    svg.setAttribute('height', overrides.height || def.height);
    svg.setAttribute('fill', overrides.fill || def.fill || 'none');
    svg.setAttribute('aria-hidden', 'true');
    if (def.stroke) svg.setAttribute('stroke', def.stroke);
    if (def['stroke-width']) svg.setAttribute('stroke-width', def['stroke-width']);
    if (def['stroke-linecap']) svg.setAttribute('stroke-linecap', def['stroke-linecap']);
    if (def['stroke-linejoin']) svg.setAttribute('stroke-linejoin', def['stroke-linejoin']);
    def.shapes.forEach((shape) => {
      const node = document.createElementNS(SVG_NS, shape.tag || 'path');
      Object.keys(shape).forEach((k) => {
        if (k !== 'tag') node.setAttribute(k, String(shape[k]));
      });
      svg.appendChild(node);
    });
    return svg;
  }

  function getToastCloseLabel(customLabel) {
    if (customLabel) return String(customLabel);
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getMessage === 'function') {
        const msg = chrome.i18n.getMessage('closeTitle');
        if (msg) return msg;
      }
    } catch (e) {}
    return 'Close';
  }

  function hideActionToast(id = 'aise-obsidian-action-toast', immediate = false) {
    const existingEntry = actionToasts.get(id);
    if (existingEntry && existingEntry.timer) {
      clearTimeout(existingEntry.timer);
    }
    actionToasts.delete(id);
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    if (!el || !el.parentNode) return;
    if (immediate) {
      el.parentNode.removeChild(el);
      return;
    }
    el.classList.add('is-closing');
    setTimeout(() => {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 180);
  }

  function hideAllActionToasts(immediate = true, exceptId = null) {
    const handledIds = new Set();
    Array.from(actionToasts.keys()).forEach((existingId) => {
      if (exceptId && existingId === exceptId) return;
      handledIds.add(existingId);
      hideActionToast(existingId, immediate);
    });
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.aise-action-toast').forEach((node) => {
        if (exceptId && node.id === exceptId) return;
        if (!immediate && node.id && handledIds.has(node.id)) return;
        if (immediate) {
          if (node.parentNode) {
            node.parentNode.removeChild(node);
          }
          return;
        }
        if (node.classList && node.classList.contains('is-closing')) return;
        if (node.classList) node.classList.add('is-closing');
        setTimeout(() => {
          if (node.parentNode) {
            node.parentNode.removeChild(node);
          }
        }, 180);
      });
    }
  }

  function showActionToast(options = {}) {
    const {
      id = 'aise-obsidian-action-toast',
      tone = 'neutral',
      accent = 'obsidian',
      layout = 'default',
      iconName = '',
      message = '',
      subMessage = '',
      linkText = '',
      onLinkClick = null,
      leftAction = null,
      actions = [],
      durationMs = 0,
      closeLabel = '',
      exclusive = true
    } = options;
    if (typeof document === 'undefined' || !document.body || !message) return null;

    if (exclusive !== false) {
      hideAllActionToasts(true, id);
    }

    const prevEntry = actionToasts.get(id);
    if (prevEntry && prevEntry.timer) {
      clearTimeout(prevEntry.timer);
    }
    const prevEl = document.getElementById(id);
    if (prevEl && prevEl.parentNode) {
      prevEl.parentNode.removeChild(prevEl);
    }

    const normalizedActions = Array.isArray(actions) ? actions : [];
    const hasLinkClick = Boolean(linkText && typeof onLinkClick === 'function');
    const hasLeftAction = Boolean(leftAction && leftAction.label && typeof leftAction.onClick === 'function');
    const isCompactCard = layout === 'compact';
    const isCapsule = !isCompactCard && !subMessage && !hasLinkClick && !hasLeftAction && normalizedActions.length <= 1;

    const iconEl = iconName
      ? createToastEl(
          'span',
          { className: 'aise-action-toast-icon', attrs: { 'aria-hidden': 'true' } },
          createToastSvgIcon(iconName, { width: '16', height: '16' })
        )
      : null;

    const resolvedCloseLabel = getToastCloseLabel(closeLabel);
    const closeBtn = createToastEl(
      'button',
      {
        className: 'aise-action-toast-close',
        attrs: {
          type: 'button',
          title: resolvedCloseLabel,
          'aria-label': resolvedCloseLabel
        }
      },
      createToastSvgIcon('close', { width: '13', height: '13' })
    );
    closeBtn.addEventListener('click', () => hideActionToast(id));

    const toastClasses = ['aise-action-toast', `is-tone-${tone}`];
    if (accent === 'zip') {
      toastClasses.push('is-accent-zip');
    }
    const rootChildren = [];

    if (isCompactCard) {
      toastClasses.push('is-compact-card');
      if (iconEl) rootChildren.push(iconEl);
      const compactBodyChildren = [
        createToastEl('div', { className: 'aise-action-toast-title', text: message })
      ];
      if (subMessage) {
        compactBodyChildren.push(
          createToastEl('div', {
            className: 'aise-action-toast-sub',
            text: subMessage,
            attrs: { title: subMessage }
          })
        );
      }
      rootChildren.push(createToastEl('div', { className: 'aise-action-toast-body' }, compactBodyChildren));
      const rightChildren = [];
      normalizedActions.forEach((act) => {
        const btnClass =
          act.variant === 'primary'
            ? 'aise-action-toast-btn is-primary'
            : act.variant === 'outlined'
              ? 'aise-action-toast-btn is-outlined'
              : 'aise-action-toast-btn is-secondary';
        const btn = createToastEl('button', {
          className: btnClass,
          text: act.label || '',
          attrs: { type: 'button' }
        });
        btn.addEventListener('click', () => {
          if (typeof act.onClick === 'function') {
            act.onClick(() => hideActionToast(id));
          } else {
            hideActionToast(id);
          }
        });
        rightChildren.push(btn);
      });
      rightChildren.push(closeBtn);
      rootChildren.push(createToastEl('div', { className: 'aise-action-toast-right' }, rightChildren));
    } else if (isCapsule) {
      toastClasses.push('is-capsule');
      if (normalizedActions.length === 1) {
        toastClasses.push('has-action');
      }
      if (iconEl) rootChildren.push(iconEl);
      rootChildren.push(
        createToastEl('span', {
          className: 'aise-action-toast-title',
          text: message,
          attrs: { title: message }
        })
      );
      if (normalizedActions.length === 1) {
        const act = normalizedActions[0];
        rootChildren.push(
          createToastEl('span', {
            className: 'aise-action-toast-sep',
            attrs: { 'aria-hidden': 'true' }
          })
        );
        const capsuleBtn = createToastEl('button', {
          className: 'aise-action-toast-capsule-btn',
          text: act.label || '',
          attrs: { type: 'button' }
        });
        capsuleBtn.addEventListener('click', () => {
          if (typeof act.onClick === 'function') {
            act.onClick(() => hideActionToast(id));
          } else {
            hideActionToast(id);
          }
        });
        rootChildren.push(capsuleBtn);
      }
      rootChildren.push(closeBtn);
    } else {
      const bodyChildren = [
        createToastEl('div', { className: 'aise-action-toast-title', text: message })
      ];
      if (subMessage) {
        bodyChildren.push(createToastEl('div', { className: 'aise-action-toast-sub', text: subMessage }));
      }
      rootChildren.push(
        createToastEl('div', { className: 'aise-action-toast-top' }, [
          iconEl,
          createToastEl('div', { className: 'aise-action-toast-body' }, bodyChildren),
          closeBtn
        ])
      );

      if (hasLinkClick || hasLeftAction || normalizedActions.length > 0) {
        const footerChildren = [];
        if (hasLeftAction) {
          const leftVariantClass =
            leftAction.variant === 'primary'
              ? 'is-primary'
              : leftAction.variant === 'secondary'
                ? 'is-secondary'
                : 'is-outlined';
          const leftBtn = createToastEl('button', {
            className: `aise-action-toast-btn ${leftVariantClass}`,
            text: leftAction.label,
            attrs: { type: 'button' }
          });
          leftBtn.addEventListener('click', () => {
            leftAction.onClick(() => hideActionToast(id));
          });
          footerChildren.push(leftBtn);
        } else if (hasLinkClick) {
          const linkBtn = createToastEl(
            'button',
            {
              className: 'aise-action-toast-link',
              attrs: { type: 'button' }
            },
            [
              createToastEl('span', { text: linkText }),
              createToastSvgIcon('externalLink', { width: '11', height: '11' })
            ]
          );
          linkBtn.addEventListener('click', () => onLinkClick());
          footerChildren.push(linkBtn);
        } else {
          footerChildren.push(createToastEl('span'));
        }

        if (normalizedActions.length > 0) {
          const actionButtons = normalizedActions.map((act) => {
            const btnClass =
              act.variant === 'primary'
                ? 'aise-action-toast-btn is-primary'
                : act.variant === 'outlined'
                  ? 'aise-action-toast-btn is-outlined'
                  : 'aise-action-toast-btn is-secondary';
            const btn = createToastEl('button', {
              className: btnClass,
              text: act.label || '',
              attrs: { type: 'button' }
            });
            btn.addEventListener('click', () => {
              if (typeof act.onClick === 'function') {
                act.onClick(() => hideActionToast(id));
              } else {
                hideActionToast(id);
              }
            });
            return btn;
          });
          footerChildren.push(createToastEl('div', { className: 'aise-action-toast-actions' }, actionButtons));
        }

        rootChildren.push(createToastEl('div', { className: 'aise-action-toast-footer' }, footerChildren));
      }
    }

    const toastEl = createToastEl(
      'div',
      {
        id,
        className: toastClasses.join(' '),
        attrs: { role: 'status', 'aria-live': 'polite' }
      },
      rootChildren
    );

    const entry = { timer: null };
    const clearTimer = () => {
      if (entry.timer) {
        clearTimeout(entry.timer);
        entry.timer = null;
      }
    };
    const startTimer = () => {
      clearTimer();
      if (durationMs > 0) {
        entry.timer = setTimeout(() => {
          hideActionToast(id);
        }, durationMs);
      }
    };

    if (durationMs > 0) {
      toastEl.addEventListener('mouseenter', clearTimer);
      toastEl.addEventListener('mouseleave', startTimer);
      toastEl.addEventListener('focusin', clearTimer);
      toastEl.addEventListener('focusout', (e) => {
        if (!toastEl.contains(e.relatedTarget)) {
          startTimer();
        }
      });
    }

    actionToasts.set(id, entry);
    document.body.appendChild(toastEl);
    startTimer();
    return toastEl;
  }

  global.__AIStudioEnhancer__.Utils = {
    SELECTORS,
    CONSTANTS,
    truncateText,
    getPromptId,
    getLocaleVariant,
    showTooltip,
    hideTooltip,
    showActionToast,
    hideActionToast,
    hideAllActionToasts,
    createToolbarButton,
    isDescendantElement,
    closestWithinBoundary,
    isTurnContentImage,
    getUserTurnElements,
    extractUserAccount
  };

})(window);
