function parseNonNegativeInt(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return NaN;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : NaN;
}

function createNotification(notificationId, options) {
  try {
    const maybePromise = chrome.notifications.create(notificationId, options, () => {
      const err = chrome.runtime?.lastError;
      if (err) {
        console.error('Failed to create notification:', err);
      }
    });
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch((err) => {
        console.error('Failed to create notification:', err);
      });
    }
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

async function clearNotification(notificationId) {
  try {
    const maybePromise = chrome.notifications.clear(notificationId, () => {
      void chrome.runtime?.lastError;
    });
    if (maybePromise && typeof maybePromise.catch === 'function') {
      await maybePromise.catch(() => {});
    }
  } catch {
    // Ignore notification clear errors.
  }
}

async function focusWindow(targetWindowId) {
  if (!Number.isInteger(targetWindowId) || targetWindowId < 0) {
    return;
  }

  let updateInfo = { focused: true };
  if (typeof chrome.windows?.get === 'function') {
    try {
      const win = await chrome.windows.get(targetWindowId);
      if (win?.state === 'minimized') {
        updateInfo = { state: 'normal', focused: true };
      }
    } catch {
      // Ignore window inspection errors and still attempt to focus.
    }
  }

  try {
    await chrome.windows.update(targetWindowId, updateInfo);
  } catch {
    // Ignore window focus errors.
  }
}

function showCompletionNotification(request, sender) {
  let messageBody =
    chrome.i18n.getMessage('notificationMessage') ||
    'Google AI Studio has finished generating a response.';

  const chatTitle = typeof request.chatTitle === 'string' ? request.chatTitle.trim() : '';
  if (chatTitle) {
    messageBody = `[${chatTitle}]\n${messageBody}`;
  }

  const tabId =
    Number.isInteger(sender?.tab?.id) && sender.tab.id >= 0 ? sender.tab.id : '';
  const windowId =
    Number.isInteger(sender?.tab?.windowId) && sender.tab.windowId >= 0
      ? sender.tab.windowId
      : '';
  const notificationId = `aistudio-complete:${tabId}:${windowId}:${Date.now()}`;

  createNotification(notificationId, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: chrome.i18n.getMessage('notificationTitle') || 'Generation Complete',
    message: messageBody,
    priority: 2
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (sender && chrome.runtime?.id && sender.id && sender.id !== chrome.runtime.id) {
    return;
  }

  if (request && request.type === 'OPEN_OBSIDIAN_GUIDE') {
    const allowedReasons = new Set(['unsupported', 'security', 'not_found', 'not_allowed', 'abort', 'unknown']);
    const reason = allowedReasons.has(request.reason) ? request.reason : '';
    const hashMap = {
      unsupported: '#faq-unsupported',
      security: '#faq-icloud',
      abort: '#faq-icloud',
      not_found: '#faq-moved',
      not_allowed: '#faq-permissions',
      unknown: '#faq-open'
    };
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    const hash = hashMap[reason] || '';
    const url = chrome.runtime.getURL(`obsidian-guide.html${query}${hash}`);
    chrome.tabs.create({ url }).then(
      () => sendResponse({ ok: true }),
      () => sendResponse({ ok: false })
    );
    return true;
  }

  if (request?.type === 'GENERATION_COMPLETE') {
    showCompletionNotification(request, sender);
  }
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  if (typeof notificationId !== 'string' || !notificationId.startsWith('aistudio-complete:')) {
    return;
  }

  const [, tabIdStr = '', windowIdStr = ''] = notificationId.split(':');
  const tabId = parseNonNegativeInt(tabIdStr);
  const windowId = parseNonNegativeInt(windowIdStr);

  try {
    if (Number.isInteger(tabId) && tabId >= 0) {
      try {
        // Verify the source tab still exists and use its current windowId in case it was moved.
        const tab = await chrome.tabs.get(tabId);
        if (tab) {
          const targetWindowId =
            Number.isInteger(tab.windowId) && tab.windowId >= 0 ? tab.windowId : windowId;
          await focusWindow(targetWindowId);
          try {
            await chrome.tabs.update(tabId, { active: true });
          } catch {
            // Ignore tab activation errors.
          }
        }
      } catch {
        // Tab no longer exists; skip focusing any window or activating the tab.
      }
    } else if (Number.isInteger(windowId) && windowId >= 0) {
      await focusWindow(windowId);
    }
  } finally {
    await clearNotification(notificationId);
  }
});
