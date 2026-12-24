(function (global) {
  'use strict';

  // Wait for namespace to be ready (it should be, since files are loaded in order)
  const Enhancer = global.__AIStudioEnhancer__;
  if (!Enhancer || !Enhancer.Utils || !Enhancer.State || !Enhancer.Attachments || !Enhancer.Markdown || !Enhancer.CatalogLocator || !Enhancer.CatalogNavigator || !Enhancer.Catalog || !Enhancer.Notification) {
    console.error('AI Studio Enhancer: Modules failed to load properly.');
    return;
  }

  const Utils = Enhancer.Utils;
  const State = Enhancer.State;
  const Markdown = Enhancer.Markdown;
  const Obsidian = Enhancer.Obsidian;
  const Catalog = Enhancer.Catalog;
  const Notification = Enhancer.Notification;
  const PromptHistoryNavigation = Enhancer.PromptHistoryNavigation;

  function isTemporaryChatMode() {
    const temporaryChatToggle = document.querySelector(Utils.SELECTORS.query.temporaryChatToggle);
    const isToggleActive = temporaryChatToggle && temporaryChatToggle.querySelector('button.ms-button-active');
    const isIndicatorPresent = document.querySelector(Utils.SELECTORS.query.temporaryChatIndicator);
    return Boolean(isToggleActive || isIndicatorPresent);
  }

  // Hydrate persistent Drive file metadata cache early at document_start
  if (typeof State.setDrivePersistenceValidator === 'function') {
    State.setDrivePersistenceValidator(() => !isTemporaryChatMode());
  }
  if (typeof State.initDriveMetadataCache === 'function') {
    State.initDriveMetadataCache(() => {
      if (Catalog && typeof Catalog.refreshCatalogFromDriveCache === 'function') {
        Catalog.refreshCatalogFromDriveCache();
      }
    });
  }

  /**
   * PART 1: Message Listener from MAIN-world Interceptor
   * (interceptor.js is injected synchronously via manifest world: "MAIN")
   */
  window.addEventListener('message', function (event) {
    if (event.source === window && event.data && event.data.type === 'FROM_INTERCEPTOR') {
      const data = event.data.payload;
      const apiKeyword = event.data.apiKeyword;

      try {
        if (apiKeyword === 'DRIVE_FILE_METADATA') {
          if (data && data.id && (data.name || data.mimeType) && typeof State.setDriveMetadata === 'function') {
            State.setDriveMetadata(
              data.id,
              {
                name: data.name || '',
                mimeType: data.mimeType || '',
                fileExtension: data.fileExtension || '',
                source: 'drive_api'
              },
              { persist: !isTemporaryChatMode() }
            );
            if (Catalog && typeof Catalog.refreshCatalogFromDriveCache === 'function') {
              Catalog.refreshCatalogFromDriveCache(data.id);
            }
          }
          return;
        }

        let turns = null;
        let promptData = null;

        if (apiKeyword === 'ResolveDriveResource' || apiKeyword === 'UpdatePrompt' || apiKeyword === 'CreatePrompt') {
          turns = data?.turns;
          promptData = data?.promptData;
        }

        // Update conversation history
        if (turns && Array.isArray(turns)) {
          State.setHistory(turns);
          Catalog.updateCatalogData(turns);
        }

        // Update prompt title
        if (promptData && promptData[0]) {
          State.setTitle(promptData[0]);
        }
      } catch (e) {
        console.error('AI Studio Enhancer: Error processing intercepted data:', e);
      }
    }
  });

  /**
   * PART 3: UI Injection Logic
   */
  let scrollBtnResizeObserver = null;
  let currentlyObservedContainer = null;

  function checkAndInjectButton() {
    const targetUrlPattern = /^https:\/\/aistudio\.google\.com\/prompts\/.+$/;
    const currentUrl = window.location.href;

    if (!targetUrlPattern.test(currentUrl)) {
      Markdown.abortActiveExport?.();
      Obsidian?.abortActiveExport?.();
      if (scrollBtnResizeObserver) {
        scrollBtnResizeObserver.disconnect();
        scrollBtnResizeObserver = null;
        currentlyObservedContainer = null;
      }
      Catalog.toggleCatalog(false);
      document.getElementById(Utils.SELECTORS.id.exportButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.obsidianButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.catalogButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.scrollToBottomButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.catalogPanel)?.remove();
      Catalog.cleanupDrawerScrim?.();
      return;
    }

    const toolbarRight = document.querySelector('.toolbar-right');
    if (!toolbarRight) return;

    if (isTemporaryChatMode()) {
      Markdown.abortActiveExport?.();
      Obsidian?.abortActiveExport?.();
      if (scrollBtnResizeObserver) {
        scrollBtnResizeObserver.disconnect();
        scrollBtnResizeObserver = null;
        currentlyObservedContainer = null;
      }
      Catalog.toggleCatalog(false);
      document.getElementById(Utils.SELECTORS.id.exportButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.obsidianButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.catalogButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.scrollToBottomButton)?.remove();
      document.getElementById(Utils.SELECTORS.id.catalogPanel)?.remove();
      Catalog.cleanupDrawerScrim?.();
      return;
    }

    // --- Inject Export Markdown Button ---
      if (!document.getElementById(Utils.SELECTORS.id.exportButton)) {
        const exportButton = Utils.createToolbarButton(
          Utils.SELECTORS.id.exportButton, 
          'download', 
          chrome.i18n.getMessage('tooltipDownloadMarkdown') || chrome.i18n.getMessage('tooltipCopyMarkdown'), 
          Markdown.exportToMarkdown, 
          'icon-borderless'
        );
        if (Markdown && typeof Markdown.bindExportButtonInteractions === 'function') {
          Markdown.bindExportButtonInteractions(exportButton);
        }
        const moreButton = toolbarRight.querySelector(Utils.SELECTORS.query.moreActionsButton);
        if (moreButton) moreButton.parentElement.insertBefore(exportButton, moreButton);
        else toolbarRight.appendChild(exportButton);
      }

      // --- Inject Obsidian Export Button ---
      if (Obsidian && !document.getElementById(Utils.SELECTORS.id.obsidianButton)) {
        const obsidianButton = Utils.createToolbarButton(
          Utils.SELECTORS.id.obsidianButton,
          'obsidian',
          chrome.i18n.getMessage('tooltipObsidian') || 'Export to Obsidian',
          Obsidian.handleObsidianExport,
          'icon-borderless',
          Obsidian.getObsidianIconSvg()
        );
        if (Markdown && typeof Markdown.bindExportButtonInteractions === 'function') {
          Markdown.bindExportButtonInteractions(obsidianButton);
        }
        const moreButton = toolbarRight.querySelector(Utils.SELECTORS.query.moreActionsButton);
        if (moreButton) moreButton.parentElement.insertBefore(obsidianButton, moreButton);
        else toolbarRight.appendChild(obsidianButton);
      }

      // --- Inject Catalog Button ---
      if (!document.getElementById(Utils.SELECTORS.id.catalogButton)) {
        const runSettingsButton = toolbarRight.querySelector(Utils.SELECTORS.query.runSettingsButton);
        const moreButton = toolbarRight.querySelector(Utils.SELECTORS.query.moreActionsButton);
        const overflowWrapper =
          Utils.closestWithinBoundary(moreButton, '.overflow-menu-wrapper', toolbarRight) ||
          toolbarRight.querySelector('.overflow-menu-wrapper');

        if (runSettingsButton || overflowWrapper || moreButton) {
          const catalogLabel = chrome.i18n.getMessage('tooltipCatalog') || 'Toggle conversation outline';
          const catalogIconSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <circle cx="4.5" cy="6" r="1.3"/>
            <rect x="8.5" y="5.1" width="12.5" height="1.8"/>
            <circle cx="4.5" cy="12" r="1.3"/>
            <rect x="8.5" y="11.1" width="12.5" height="1.8"/>
            <circle cx="4.5" cy="18" r="1.3"/>
            <rect x="8.5" y="17.1" width="12.5" height="1.8"/>
          </svg>`;
          const catalogButton = Utils.createToolbarButton(
            Utils.SELECTORS.id.catalogButton,
            'list',
            catalogLabel,
            () => { /* Handled by delegation */ },
            'icon-primary',
            catalogIconSvg
          );
          catalogButton.setAttribute('aria-label', catalogLabel);

          if (runSettingsButton) {
            runSettingsButton.before(catalogButton);
          } else if (overflowWrapper) {
            overflowWrapper.after(catalogButton);
          } else if (moreButton) {
            moreButton.after(catalogButton);
          }
        }
      }

      // --- Event Delegation Listener for Toolbar ---
      if (!toolbarRight.dataset.delegatedListener) {
        toolbarRight.dataset.delegatedListener = 'true';
        toolbarRight.addEventListener('click', (e) => {
          const target = e.target;
          
          if (target.closest(Utils.SELECTORS.query.runSettingsButton)) {
            if (Catalog.getCatalogVisible() && e.isTrusted) {
              e.preventDefault();
              e.stopPropagation();
              Catalog.toggleCatalog(false);
              setTimeout(() => {
                const runSettingsBtn = document.querySelector(Utils.SELECTORS.query.runSettingsButton);
                if (runSettingsBtn) runSettingsBtn.click();
              }, 150);
            }
          }
          else if (target.closest('#' + Utils.SELECTORS.id.catalogButton)) {
            const sidePanel = document.querySelector(Utils.SELECTORS.query.nativeSidePanel);
            const isNativePanelOpen = sidePanel && sidePanel.getBoundingClientRect().width > 0;
            
            if (isNativePanelOpen) {
              const runSettingsBtn = document.querySelector(Utils.SELECTORS.query.runSettingsButton);
              if (runSettingsBtn) runSettingsBtn.click();
              setTimeout(() => Catalog.toggleCatalog(), 150);
            } else {
              Catalog.toggleCatalog();
            }
          }
        }, true);
      }

      // --- Inject Catalog Panel ---
      const chunkEditor = document.querySelector(Utils.SELECTORS.query.chunkEditor);
      const existingPanel = document.getElementById(Utils.SELECTORS.id.catalogPanel);
      if (!existingPanel) {
        if (chunkEditor) {
          const panel = Catalog.createCatalogPanel();
          Catalog.mountCatalogPanel(panel, chunkEditor);
        }
      } else if (chunkEditor) {
        Catalog.syncPanelMount?.(existingPanel, chunkEditor);
      }

      // --- Inject Floating Scroll Button ---
      if (!document.getElementById(Utils.SELECTORS.id.scrollToBottomButton)) {
        const chunkEditor = document.querySelector(Utils.SELECTORS.query.chunkEditor);
        if (chunkEditor) {
          const scrollBtn = document.createElement('button');
          scrollBtn.id = Utils.SELECTORS.id.scrollToBottomButton;
          scrollBtn.className = 'button-hidden mat-mdc-tooltip-trigger'; 
          const icon = document.createElement('span');
          icon.className = 'material-symbols-outlined notranslate';
          icon.textContent = 'keyboard_arrow_down';
          scrollBtn.appendChild(icon);
          
          scrollBtn.addEventListener('click', () => {
            Utils.hideTooltip();
            Catalog.scrollToBottom();
            scrollBtn.classList.add('button-hidden');
            if (Catalog.getScrollStopTimer()) {
              clearTimeout(Catalog.getScrollStopTimer());
            }
            Catalog.setIsHoveringScrollButton(false);
          });
          
          scrollBtn.addEventListener('mouseenter', () => {
            Catalog.setIsHoveringScrollButton(true);
            Utils.showTooltip(scrollBtn, chrome.i18n.getMessage('tooltipScrollToBottom'));
            if (Catalog.getScrollStopTimer()) {
              clearTimeout(Catalog.getScrollStopTimer());
              Catalog.setScrollStopTimer(null);
            }
          });
          
          scrollBtn.addEventListener('mouseleave', () => {
            Catalog.setIsHoveringScrollButton(false);
            Utils.hideTooltip();
            
            const target = Catalog.getChatMainContainer();
            if (target) {
              const currentScrollTop = target.scrollTop;
              const currentScrollHeight = target.scrollHeight;
              const distanceToBottom = currentScrollHeight - currentScrollTop - target.clientHeight;
              if (distanceToBottom >= 150) {
                if (Catalog.getScrollStopTimer()) clearTimeout(Catalog.getScrollStopTimer());
                Catalog.setScrollStopTimer(setTimeout(() => {
                  scrollBtn.classList.add('button-hidden');
                }, 2500));
              }
            }
          });
          
          scrollBtn.addEventListener('blur', () => {
            Utils.hideTooltip();
          });
          
          document.body.appendChild(scrollBtn);
        }
      }

      // --- Dynamically Update Observers for Route Changes ---
      const targetContainer = Catalog.getChatMainContainer();
      if (targetContainer !== currentlyObservedContainer) {
        if (scrollBtnResizeObserver) {
          scrollBtnResizeObserver.disconnect();
          scrollBtnResizeObserver = null;
        }
        currentlyObservedContainer = targetContainer;
        if (targetContainer) {
          scrollBtnResizeObserver = new ResizeObserver(() => {
            Catalog.updateScrollButtonPosition();
            Catalog.updateScrollBtnOverlayVisibility();
          });
          scrollBtnResizeObserver.observe(targetContainer);
        }
      }
      Catalog.updateScrollButtonPosition();

      Catalog.checkAndObserveNativePanel();
  }

  /**
   * PART 4: Initialization & Global Observers
   */
  function initialize() {
    checkAndInjectButton();
    Catalog.setupConversationObserver();
    Catalog.setupWindowListeners();
    Notification.initObserver();
    if (PromptHistoryNavigation) PromptHistoryNavigation.initialize();

    const lastScrollTops = new WeakMap();
    const lastScrollHeights = new WeakMap();
    let ignoreScrollUntil = 0;
    
    let isScrolling = false;
    // Global scroll listener for the floating button
    window.addEventListener('scroll', (e) => {
      if (isScrolling) return;
      isScrolling = true;
      setTimeout(() => {
        isScrolling = false;
      }, 50); // Throttle to roughly 20fps

      const btn = document.getElementById(Utils.SELECTORS.id.scrollToBottomButton);
      if (!btn) return;
      
      let container = e.target;
      const isDoc = container === document || container === window || container === document.documentElement || container === document.body;
      
      if (!isDoc) {
        const containsChatTurns = typeof container.querySelector === 'function' && container.querySelector(Utils.SELECTORS.query.chatTurn) !== null;
        if (!containsChatTurns) return;
      }
      
      if (container === document || container.nodeType === Node.DOCUMENT_NODE) {
        container = document.documentElement;
      }
      
      if (container.scrollHeight > container.clientHeight + 20) {
        const currentScrollTop = container.scrollTop;
        const currentScrollHeight = container.scrollHeight;
        const distanceToBottom = currentScrollHeight - currentScrollTop - container.clientHeight;
        
        let lastScrollTop = lastScrollTops.get(container) || 0;
        const lastScrollHeight = lastScrollHeights.get(container) || currentScrollHeight;
        
        if (currentScrollHeight !== lastScrollHeight) {
          lastScrollTop += (currentScrollHeight - lastScrollHeight);
        }
        
        lastScrollTops.set(container, currentScrollTop);
        lastScrollHeights.set(container, currentScrollHeight);
        
        if (Date.now() < ignoreScrollUntil) return;
        
        if (distanceToBottom < 150) {
          if (Catalog.getScrollStopTimer()) clearTimeout(Catalog.getScrollStopTimer());
          btn.classList.add('button-hidden');
        } else {
          Catalog.updateScrollBtnOverlayVisibility();
          if (btn.style.display !== 'none') {
            btn.classList.remove('button-hidden');
            if (Catalog.getScrollStopTimer()) clearTimeout(Catalog.getScrollStopTimer());
            if (!Catalog.getIsHoveringScrollButton()) {
              Catalog.setScrollStopTimer(setTimeout(() => {
                btn.classList.add('button-hidden');
              }, 2500));
            }
          }
        }
      }
    }, true);

    let lastUrl = window.location.href;
    let debounceTimer;

    const observer = new MutationObserver((mutations) => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        Markdown.abortActiveExport?.();
        Obsidian?.abortActiveExport?.();
        Catalog.closeIfNarrow?.();
        Catalog.clearAttachmentCache?.();
        State.setCatalogData([]);
        checkAndInjectButton();
        return;
      }

      let hasAddedNodes = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes && mutation.addedNodes.length > 0) {
          hasAddedNodes = true;
          break;
        }
      }
      if (hasAddedNodes) {
        ignoreScrollUntil = Date.now() + 300;
      }

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        Catalog.updateScrollBtnOverlayVisibility();
        checkAndInjectButton();
        Notification.checkGenerationState(); 
      }, 150);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    document.addEventListener('mousedown', (e) => {
      const settingsBtn = e.target.closest(Utils.SELECTORS.query.runSettingsButton);
      if (settingsBtn) {
        const btn = document.getElementById(Utils.SELECTORS.id.scrollToBottomButton);
        if (btn) btn.style.display = 'none';
      }
    }, true);
  }

  // Boot up
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

})(window);