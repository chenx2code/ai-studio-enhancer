// popup.js
// Handles reading, saving, and internationalizing AI Studio Enhancer settings in Google Material Design 3 style

const DEFAULT_SETTINGS = {
  includeThoughts: false,
  includeLink: false,
  includeAccount: false,
  includePromptNumber: true,
  bundleAssets: true,
  enableNotifications: true,
  obsidianFolder: 'AI Studio',
  obsidianVault: '',
  obsidianPromptFolder: true,
  obsidianBundleAssets: true,
  obsidianZipFallback: false,
  obsidianVaultDirName: '',
  obsidianDuplicatePolicy: 'overwrite'
};

const FEEDBACK_EMAIL = 'cx2dev@outlook.com';

// UI localization strings fallback
const I18N_STRINGS = {
  zh: {
    exportSectionTitle: '导出偏好',
    thoughtsTitle: '思考过程',
    thoughtsDesc: '导出模型的思考链与推理过程',
    linkTitle: '对话链接',
    linkDesc: '导出 Markdown 时附带原始对话链接',
    accountTitle: '账号邮箱',
    accountDesc: '导出 Markdown 时附带当前账号信息',
    promptNumberTitle: '提问序号',
    promptNumberDesc: '在导出的每个提问标题前添加轮次序号（如：## 1.）',
    bundleAssetsTitle: '打包附件（ZIP）',
    bundleAssetsDesc: '导出时将图片与文件一并打包为 ZIP（无附件时仍输出 .md）',
    bundleAssetsDescOff: '仅导出纯文本 Markdown (.md)',
    notificationSectionTitle: '通知提醒',
    notificationsTitle: '后台回复提醒',
    notificationsDesc: '生成完毕时发送通知（仅后台标签触发）',
    obsidianSectionTitle: 'Obsidian 设置',
    obsidianGuideTooltip: 'Obsidian 导出指南',
    obsidianPromptFolderTitle: '每次导出前询问',
    obsidianPromptFolderDesc: '关闭时直接使用下方配置',
    obsidianBundleAssetsTitle: '导出附件',
    obsidianBundleAssetsDesc: '保存图片、音视频与文件',
    obsidianFolderTitle: '笔记文件夹',
    obsidianFolderDesc: '仓库内的子文件夹路径',
    obsidianVaultTitle: 'Obsidian 仓库',
    obsidianVaultDesc: '留空则导出至当前活动仓库',
    obsidianVaultPlaceholder: '默认',
    obsidianVaultUnboundDesc: '首次导出时选择',
    obsidianVaultBoundDesc: '笔记与附件直接保存至此',
    obsidianVaultBoundPlainDesc: '笔记直接保存至此',
    obsidianVaultZipDesc: '当前使用 Obsidian ZIP 导出',
    obsidianVaultUnboundPill: '未设置',
    obsidianVaultClearTooltip: '解除绑定，下次导出重新选择目录',
    obsidianVaultRestoreBtn: '连接仓库',
    obsidianDuplicatePolicyTitle: '已有笔记时',
    obsidianDuplicatePolicyDesc: '同文件夹中已存在当前对话',
    obsidianPolicyOverwrite: '更新',
    obsidianPolicyCopy: '副本',
    autoSaveText: '更改已自动保存',
    savedFeedback: '设置已保存',
    repoLinkTitle: 'GitHub — 查看开源项目仓库',
    feedbackBtnTooltip: `反馈与联系 (${FEEDBACK_EMAIL})`,
    feedbackPopoverTitle: '反馈与联系',
    feedbackCopyBtn: '复制',
    feedbackCopiedBtn: '已复制',
    feedbackCopyFailed: '复制失败',
    closeTitle: '关闭'
  },
  en: {
    exportSectionTitle: 'Export Preferences',
    thoughtsTitle: 'Thinking process',
    thoughtsDesc: 'Export model reasoning and thoughts',
    linkTitle: 'Conversation link',
    linkDesc: 'Add original chat link to Markdown export',
    accountTitle: 'Account email',
    accountDesc: 'Add Google account email to Markdown header',
    promptNumberTitle: 'Prompt numbers',
    promptNumberDesc: 'Add sequence numbers (e.g. ## 1.) to prompt headings',
    bundleAssetsTitle: 'Bundle attachments (ZIP)',
    bundleAssetsDesc: 'Download images and files with Markdown in a ZIP archive',
    bundleAssetsDescOff: 'Export plain Markdown (.md) only',
    notificationSectionTitle: 'Notifications',
    notificationsTitle: 'Desktop notifications',
    notificationsDesc: 'Notify when generation is complete (background only)',
    obsidianSectionTitle: 'Obsidian Settings',
    obsidianGuideTooltip: 'Obsidian export guide',
    obsidianPromptFolderTitle: 'Ask before each export',
    obsidianPromptFolderDesc: 'Use settings below when off',
    obsidianBundleAssetsTitle: 'Attachments',
    obsidianBundleAssetsDesc: 'Save images, audio, videos & files',
    obsidianFolderTitle: 'Note folder',
    obsidianFolderDesc: 'Subfolder inside your vault',
    obsidianVaultTitle: 'Obsidian Vault',
    obsidianVaultDesc: 'Leave blank for active vault',
    obsidianVaultPlaceholder: 'Default',
    obsidianVaultUnboundDesc: 'Chosen on first export',
    obsidianVaultBoundDesc: 'Notes & attachments save here',
    obsidianVaultBoundPlainDesc: 'Notes save directly here',
    obsidianVaultZipDesc: 'Exporting as Obsidian ZIP',
    obsidianVaultUnboundPill: 'Not set',
    obsidianVaultClearTooltip: 'Clear binding to re-pick on next export',
    obsidianVaultRestoreBtn: 'Connect vault',
    obsidianDuplicatePolicyTitle: 'When note exists',
    obsidianDuplicatePolicyDesc: 'Same conversation in folder',
    obsidianPolicyOverwrite: 'Update',
    obsidianPolicyCopy: 'Copy',
    autoSaveText: 'Changes saved automatically',
    savedFeedback: 'Settings saved',
    repoLinkTitle: 'GitHub — View open-source repository',
    feedbackBtnTooltip: `Feedback & contact (${FEEDBACK_EMAIL})`,
    feedbackPopoverTitle: 'Feedback & contact',
    feedbackCopyBtn: 'Copy',
    feedbackCopiedBtn: 'Copied',
    feedbackCopyFailed: 'Copy failed',
    closeTitle: 'Close'
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const thoughtsToggle = document.getElementById('includeThoughts');
  const linkToggle = document.getElementById('includeLink');
  const accountToggle = document.getElementById('includeAccount');
  const promptNumberToggle = document.getElementById('includePromptNumber');
  const bundleAssetsToggle = document.getElementById('bundleAssets');
  const notificationsToggle = document.getElementById('enableNotifications');

  const obsidianSectionTitle = document.getElementById('obsidianSectionTitle');
  const obsidianGuideBtn = document.getElementById('obsidianGuideBtn');
  const obsidianPromptFolder = document.getElementById('obsidianPromptFolder');
  const obsidianPromptFolderTitle = document.getElementById('obsidianPromptFolderTitle');
  const obsidianPromptFolderDesc = document.getElementById('obsidianPromptFolderDesc');
  const obsidianBundleAssetsToggle = document.getElementById('obsidianBundleAssets');
  const obsidianBundleAssetsTitle = document.getElementById('obsidianBundleAssetsTitle');
  const obsidianBundleAssetsDesc = document.getElementById('obsidianBundleAssetsDesc');
  const obsidianVaultTitle = document.getElementById('obsidianVaultTitle');
  const obsidianVaultDesc = document.getElementById('obsidianVaultDesc');
  const obsidianVaultInputWrap = document.getElementById('obsidianVaultInputWrap');
  const obsidianVault = document.getElementById('obsidianVault');
  const obsidianVaultUnboundPill = document.getElementById('obsidianVaultUnboundPill');
  const obsidianVaultBoundChip = document.getElementById('obsidianVaultBoundChip');
  const obsidianVaultDirNameEl = document.getElementById('obsidianVaultDirName');
  const obsidianClearVaultBtn = document.getElementById('obsidianClearVaultBtn');
  const obsidianRestoreVaultBtn = document.getElementById('obsidianRestoreVaultBtn');
  const obsidianFolder = document.getElementById('obsidianFolder');
  const obsidianFolderTitle = document.getElementById('obsidianFolderTitle');
  const obsidianFolderDesc = document.getElementById('obsidianFolderDesc');
  const obsidianDuplicatePolicyTitle = document.getElementById('obsidianDuplicatePolicyTitle');
  const obsidianDuplicatePolicyDesc = document.getElementById('obsidianDuplicatePolicyDesc');
  const duplicatePolicyGroup = document.getElementById('obsidianDuplicatePolicyGroup');
  const duplicatePolicyBtns = duplicatePolicyGroup
    ? Array.from(duplicatePolicyGroup.querySelectorAll('.m3-segmented-btn'))
    : [];

  const versionChip = document.getElementById('versionChip');
  const exportSectionTitle = document.getElementById('exportSectionTitle');
  const thoughtsTitle = document.getElementById('thoughtsTitle');
  const thoughtsDesc = document.getElementById('thoughtsDesc');
  const linkTitle = document.getElementById('linkTitle');
  const linkDesc = document.getElementById('linkDesc');
  const accountTitle = document.getElementById('accountTitle');
  const accountDesc = document.getElementById('accountDesc');
  const promptNumberTitle = document.getElementById('promptNumberTitle');
  const promptNumberDesc = document.getElementById('promptNumberDesc');
  const bundleAssetsTitle = document.getElementById('bundleAssetsTitle');
  const bundleAssetsDesc = document.getElementById('bundleAssetsDesc');
  const notificationSectionTitle = document.getElementById('notificationSectionTitle');
  const notificationsTitle = document.getElementById('notificationsTitle');
  const notificationsDesc = document.getElementById('notificationsDesc');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  const repoLink = document.getElementById('repoLink');

  // Detect language and apply localization
  let isChinese = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      isChinese = navigator.language.toLowerCase().startsWith('zh');
    }
    if (!isChinese && typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.i18n?.getUILanguage) {
      isChinese = chrome.i18n.getUILanguage().toLowerCase().startsWith('zh');
    }
  } catch (e) {
    isChinese = (typeof navigator !== 'undefined' && navigator.language && navigator.language.toLowerCase().startsWith('zh')) || false;
  }

  const strings = isChinese ? I18N_STRINGS.zh : I18N_STRINGS.en;

  const getMsg = (key, fallback) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage) {
        const msg = chrome.i18n.getMessage(key);
        if (msg) return msg;
      }
    } catch (e) {}
    return fallback;
  };

  // Track non-input Obsidian state so toggling unrelated controls preserves it
  const preservedState = {
    obsidianZipFallback: false,
    obsidianVaultDirName: '',
    obsidianDuplicatePolicy: 'overwrite'
  };

  const updateBundleAssetsDesc = (enabled) => {
    if (!bundleAssetsDesc) return;
    const isEnabled = enabled !== false;
    const key = isEnabled ? 'settingBundleAssetsDesc' : 'settingBundleAssetsDescOff';
    const fallback = isEnabled ? strings.bundleAssetsDesc : strings.bundleAssetsDescOff;
    bundleAssetsDesc.textContent = getMsg(key, fallback);
  };

  const updateDuplicatePolicyUI = (policy) => {
    const normalized = policy === 'copy' ? 'copy' : 'overwrite';
    preservedState.obsidianDuplicatePolicy = normalized;
    duplicatePolicyBtns.forEach((btn) => {
      const isSelected = btn.dataset.policy === normalized;
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });
  };

  // Render Row 3 (Obsidian Vault) across 4 unified states
  const updateObsidianVaultRowState = () => {
    const isObsidianBundle = obsidianBundleAssetsToggle ? obsidianBundleAssetsToggle.checked : DEFAULT_SETTINGS.obsidianBundleAssets;
    const isZipFallback = !!preservedState.obsidianZipFallback;
    const boundDirName = (preservedState.obsidianVaultDirName || '').trim();

    if (obsidianVaultInputWrap) obsidianVaultInputWrap.classList.add('is-hidden');
    if (obsidianVaultUnboundPill) obsidianVaultUnboundPill.classList.add('is-hidden');
    if (obsidianVaultBoundChip) obsidianVaultBoundChip.classList.add('is-hidden');
    if (obsidianRestoreVaultBtn) obsidianRestoreVaultBtn.classList.add('is-hidden');

    // 1. Bound local Vault without ZIP fallback
    if (boundDirName && !isZipFallback) {
      if (obsidianVaultDesc) {
        obsidianVaultDesc.textContent = isObsidianBundle
          ? getMsg('obsidianVaultBoundDesc', strings.obsidianVaultBoundDesc)
          : getMsg('obsidianVaultBoundPlainDesc', strings.obsidianVaultBoundPlainDesc);
      }
      if (obsidianVaultDirNameEl) {
        obsidianVaultDirNameEl.textContent = boundDirName;
        obsidianVaultDirNameEl.title = boundDirName;
      }
      if (obsidianVaultBoundChip) obsidianVaultBoundChip.classList.remove('is-hidden');
      return;
    }

    // 2. Plain-text without bound local Vault: show URI vault name input
    if (!isObsidianBundle) {
      if (obsidianVaultDesc) {
        obsidianVaultDesc.textContent = getMsg('obsidianVaultDesc', strings.obsidianVaultDesc);
      }
      if (obsidianVaultInputWrap) obsidianVaultInputWrap.classList.remove('is-hidden');
      return;
    }

    // 3. Attachments + ZIP fallback mode: show Connect vault restore button
    if (isZipFallback) {
      if (obsidianVaultDesc) {
        obsidianVaultDesc.textContent = getMsg('obsidianVaultZipDesc', strings.obsidianVaultZipDesc);
      }
      if (obsidianRestoreVaultBtn) obsidianRestoreVaultBtn.classList.remove('is-hidden');
      return;
    }

    // 4. Attachments + no bound local Vault yet
    if (obsidianVaultDesc) {
      obsidianVaultDesc.textContent = getMsg('obsidianVaultUnboundDesc', strings.obsidianVaultUnboundDesc);
    }
    if (obsidianVaultUnboundPill) obsidianVaultUnboundPill.classList.remove('is-hidden');
  };

  // Apply localized labels
  if (exportSectionTitle) exportSectionTitle.textContent = getMsg('exportSectionTitle', strings.exportSectionTitle);
  if (thoughtsTitle) thoughtsTitle.textContent = getMsg('settingIncludeThoughtsTitle', strings.thoughtsTitle);
  if (thoughtsDesc) thoughtsDesc.textContent = getMsg('settingIncludeThoughtsDesc', strings.thoughtsDesc);
  if (linkTitle) linkTitle.textContent = getMsg('settingIncludeLinkTitle', strings.linkTitle);
  if (linkDesc) linkDesc.textContent = getMsg('settingIncludeLinkDesc', strings.linkDesc);
  if (accountTitle) accountTitle.textContent = getMsg('settingIncludeAccountTitle', strings.accountTitle);
  if (accountDesc) accountDesc.textContent = getMsg('settingIncludeAccountDesc', strings.accountDesc);
  if (promptNumberTitle) promptNumberTitle.textContent = getMsg('settingIncludePromptNumberTitle', strings.promptNumberTitle);
  if (promptNumberDesc) promptNumberDesc.textContent = getMsg('settingIncludePromptNumberDesc', strings.promptNumberDesc);
  if (bundleAssetsTitle) bundleAssetsTitle.textContent = getMsg('settingBundleAssetsTitle', strings.bundleAssetsTitle);
  updateBundleAssetsDesc(DEFAULT_SETTINGS.bundleAssets);
  if (notificationSectionTitle) notificationSectionTitle.textContent = getMsg('notificationSectionTitle', strings.notificationSectionTitle);
  if (notificationsTitle) notificationsTitle.textContent = getMsg('settingEnableNotificationsTitle', strings.notificationsTitle);
  if (notificationsDesc) notificationsDesc.textContent = getMsg('settingEnableNotificationsDesc', strings.notificationsDesc);

  if (obsidianSectionTitle) obsidianSectionTitle.textContent = getMsg('obsidianSectionTitle', strings.obsidianSectionTitle);
  if (obsidianGuideBtn) {
    const guideTip = getMsg('obsidianGuideTooltip', strings.obsidianGuideTooltip);
    obsidianGuideBtn.title = guideTip;
    obsidianGuideBtn.setAttribute('aria-label', guideTip);
  }
  if (obsidianPromptFolderTitle) obsidianPromptFolderTitle.textContent = getMsg('obsidianPromptFolderTitle', strings.obsidianPromptFolderTitle);
  if (obsidianPromptFolderDesc) obsidianPromptFolderDesc.textContent = getMsg('obsidianPromptFolderDesc', strings.obsidianPromptFolderDesc);
  if (obsidianBundleAssetsTitle) obsidianBundleAssetsTitle.textContent = getMsg('obsidianBundleAssetsTitle', strings.obsidianBundleAssetsTitle);
  if (obsidianBundleAssetsDesc) obsidianBundleAssetsDesc.textContent = getMsg('obsidianBundleAssetsDesc', strings.obsidianBundleAssetsDesc);
  if (obsidianVaultTitle) obsidianVaultTitle.textContent = getMsg('obsidianVaultTitle', strings.obsidianVaultTitle);
  if (obsidianVaultDesc) obsidianVaultDesc.textContent = getMsg('obsidianVaultDesc', strings.obsidianVaultDesc);
  if (obsidianVault) obsidianVault.placeholder = getMsg('obsidianVaultPlaceholder', strings.obsidianVaultPlaceholder);
  if (obsidianVaultUnboundPill) obsidianVaultUnboundPill.textContent = getMsg('obsidianVaultUnboundPill', strings.obsidianVaultUnboundPill);
  if (obsidianClearVaultBtn) {
    const clearTip = getMsg('obsidianVaultClearTooltip', strings.obsidianVaultClearTooltip);
    obsidianClearVaultBtn.title = clearTip;
    obsidianClearVaultBtn.setAttribute('aria-label', clearTip);
  }
  if (obsidianRestoreVaultBtn) obsidianRestoreVaultBtn.textContent = getMsg('obsidianVaultRestoreBtn', strings.obsidianVaultRestoreBtn);
  if (obsidianFolderTitle) obsidianFolderTitle.textContent = getMsg('obsidianFolderTitle', strings.obsidianFolderTitle);
  if (obsidianFolderDesc) obsidianFolderDesc.textContent = getMsg('obsidianFolderDesc', strings.obsidianFolderDesc);
  if (obsidianDuplicatePolicyTitle) obsidianDuplicatePolicyTitle.textContent = getMsg('obsidianDuplicatePolicyTitle', strings.obsidianDuplicatePolicyTitle);
  if (obsidianDuplicatePolicyDesc) obsidianDuplicatePolicyDesc.textContent = getMsg('obsidianDuplicatePolicyDesc', strings.obsidianDuplicatePolicyDesc);
  duplicatePolicyBtns.forEach((btn) => {
    if (btn.dataset.policy === 'copy') {
      btn.textContent = getMsg('obsidianPolicyCopy', strings.obsidianPolicyCopy);
    } else {
      btn.textContent = getMsg('obsidianPolicyOverwrite', strings.obsidianPolicyOverwrite);
    }
  });

  const autoSaveMsg = getMsg('autoSaveText', strings.autoSaveText);
  const savedFeedbackMsg = getMsg('savedFeedback', strings.savedFeedback);
  if (statusText) statusText.textContent = autoSaveMsg;
  if (repoLink) {
    const repoLinkTitle = getMsg('repoLinkTitle', strings.repoLinkTitle);
    repoLink.title = repoLinkTitle;
    repoLink.setAttribute('aria-label', repoLinkTitle);
  }

  // Retrieve version and homepage URL dynamically from extension manifest
  try {
    const manifest = typeof chrome !== 'undefined' && chrome.runtime?.getManifest ? chrome.runtime.getManifest() : null;
    if (versionChip && manifest && manifest.version) {
      versionChip.textContent = `v${manifest.version}`;
    }
    if (repoLink && manifest && typeof manifest.homepage_url === 'string' && /^https?:\/\//i.test(manifest.homepage_url)) {
      repoLink.href = manifest.homepage_url;
    }
  } catch (e) {
    // Keep default values from HTML
  }

  const applySettingsToUI = (result) => {
    const safe = result || {};
    if (thoughtsToggle) {
      thoughtsToggle.checked = safe.includeThoughts !== undefined ? !!safe.includeThoughts : DEFAULT_SETTINGS.includeThoughts;
    }
    if (linkToggle) {
      linkToggle.checked = safe.includeLink !== undefined ? !!safe.includeLink : DEFAULT_SETTINGS.includeLink;
    }
    if (accountToggle) {
      accountToggle.checked = safe.includeAccount !== undefined ? !!safe.includeAccount : DEFAULT_SETTINGS.includeAccount;
    }
    if (promptNumberToggle) {
      promptNumberToggle.checked = safe.includePromptNumber !== undefined ? !!safe.includePromptNumber : DEFAULT_SETTINGS.includePromptNumber;
    }
    const isBundle = safe.bundleAssets !== undefined ? !!safe.bundleAssets : DEFAULT_SETTINGS.bundleAssets;
    if (bundleAssetsToggle) bundleAssetsToggle.checked = isBundle;
    updateBundleAssetsDesc(isBundle);
    if (notificationsToggle) {
      notificationsToggle.checked = safe.enableNotifications !== undefined ? !!safe.enableNotifications : DEFAULT_SETTINGS.enableNotifications;
    }
    if (obsidianPromptFolder) {
      obsidianPromptFolder.checked = safe.obsidianPromptFolder !== undefined ? !!safe.obsidianPromptFolder : DEFAULT_SETTINGS.obsidianPromptFolder;
    }
    if (obsidianBundleAssetsToggle) {
      obsidianBundleAssetsToggle.checked = safe.obsidianBundleAssets !== undefined ? !!safe.obsidianBundleAssets : DEFAULT_SETTINGS.obsidianBundleAssets;
    }
    if (obsidianFolder && document.activeElement !== obsidianFolder) {
      obsidianFolder.value = safe.obsidianFolder !== undefined ? String(safe.obsidianFolder) : DEFAULT_SETTINGS.obsidianFolder;
    }
    if (obsidianVault && document.activeElement !== obsidianVault) {
      obsidianVault.value = safe.obsidianVault !== undefined ? String(safe.obsidianVault) : DEFAULT_SETTINGS.obsidianVault;
    }
    preservedState.obsidianZipFallback = safe.obsidianZipFallback !== undefined ? !!safe.obsidianZipFallback : DEFAULT_SETTINGS.obsidianZipFallback;
    preservedState.obsidianVaultDirName = typeof safe.obsidianVaultDirName === 'string' ? safe.obsidianVaultDirName : DEFAULT_SETTINGS.obsidianVaultDirName;
    updateDuplicatePolicyUI(safe.obsidianDuplicatePolicy || DEFAULT_SETTINGS.obsidianDuplicatePolicy);
    updateObsidianVaultRowState();
  };

  const STORAGE_KEYS = Object.keys(DEFAULT_SETTINGS);
  const allControls = [
    thoughtsToggle,
    linkToggle,
    accountToggle,
    promptNumberToggle,
    bundleAssetsToggle,
    notificationsToggle,
    obsidianPromptFolder,
    obsidianBundleAssetsToggle,
    obsidianClearVaultBtn,
    obsidianRestoreVaultBtn,
    obsidianFolder,
    obsidianVault,
    ...duplicatePolicyBtns
  ].filter(Boolean);
  const setControlsBootDisabled = (disabled) => {
    allControls.forEach((ctrl) => {
      ctrl.disabled = disabled;
    });
  };

  let initialLoadDone = !(typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local);
  if (!initialLoadDone) {
    setControlsBootDisabled(true);
  }

  // Load preferences from chrome.storage.local
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
      initialLoadDone = true;
      applySettingsToUI(result);
      setControlsBootDisabled(false);
    });

    if (chrome.storage.onChanged && typeof chrome.storage.onChanged.addListener === 'function') {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        const hasRelevant = STORAGE_KEYS.some((k) => Object.prototype.hasOwnProperty.call(changes, k));
        if (!hasRelevant) return;
        chrome.storage.local.get(STORAGE_KEYS, (result) => {
          applySettingsToUI(result);
        });
      });
    }
  } else {
    try {
      applySettingsToUI({
        includeThoughts: localStorage.getItem('includeThoughts') === 'true',
        includeLink: localStorage.getItem('includeLink') === 'true',
        includeAccount: localStorage.getItem('includeAccount') === 'true',
        includePromptNumber: localStorage.getItem('includePromptNumber') !== 'false',
        bundleAssets: localStorage.getItem('bundleAssets') !== 'false',
        enableNotifications: localStorage.getItem('enableNotifications') !== 'false',
        obsidianPromptFolder: localStorage.getItem('obsidianPromptFolder') !== 'false',
        obsidianBundleAssets: localStorage.getItem('obsidianBundleAssets') !== 'false',
        obsidianZipFallback: localStorage.getItem('obsidianZipFallback') === 'true',
        obsidianVaultDirName: localStorage.getItem('obsidianVaultDirName') || '',
        obsidianFolder: localStorage.getItem('obsidianFolder') || DEFAULT_SETTINGS.obsidianFolder,
        obsidianVault: localStorage.getItem('obsidianVault') || DEFAULT_SETTINGS.obsidianVault,
        obsidianDuplicatePolicy: localStorage.getItem('obsidianDuplicatePolicy') || DEFAULT_SETTINGS.obsidianDuplicatePolicy
      });
    } catch (e) {
      applySettingsToUI(DEFAULT_SETTINGS);
    }
  }

  // Save feedback timer handle
  let feedbackTimer = null;

  const showSavedFeedback = () => {
    if (!statusIndicator || !statusText) return;
    statusIndicator.classList.add('saved');
    statusText.textContent = savedFeedbackMsg;

    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      statusIndicator.classList.remove('saved');
      statusText.textContent = autoSaveMsg;
    }, 1500);
  };

  // Save preferences on change (defer until initial storage load completes to prevent overwriting preserved fields)
  const saveSettings = () => {
    if (!initialLoadDone) return;
    const newSettings = {
      includeThoughts: thoughtsToggle ? thoughtsToggle.checked : DEFAULT_SETTINGS.includeThoughts,
      includeLink: linkToggle ? linkToggle.checked : DEFAULT_SETTINGS.includeLink,
      includeAccount: accountToggle ? accountToggle.checked : DEFAULT_SETTINGS.includeAccount,
      includePromptNumber: promptNumberToggle ? promptNumberToggle.checked : DEFAULT_SETTINGS.includePromptNumber,
      bundleAssets: bundleAssetsToggle ? bundleAssetsToggle.checked : DEFAULT_SETTINGS.bundleAssets,
      enableNotifications: notificationsToggle ? notificationsToggle.checked : DEFAULT_SETTINGS.enableNotifications,
      obsidianPromptFolder: obsidianPromptFolder ? obsidianPromptFolder.checked : DEFAULT_SETTINGS.obsidianPromptFolder,
      obsidianBundleAssets: obsidianBundleAssetsToggle ? obsidianBundleAssetsToggle.checked : DEFAULT_SETTINGS.obsidianBundleAssets,
      obsidianZipFallback: !!preservedState.obsidianZipFallback,
      obsidianVaultDirName: preservedState.obsidianVaultDirName || '',
      obsidianFolder: obsidianFolder ? obsidianFolder.value.trim() || 'AI Studio' : 'AI Studio',
      obsidianVault: obsidianVault ? obsidianVault.value.trim() : '',
      obsidianDuplicatePolicy: preservedState.obsidianDuplicatePolicy === 'copy' ? 'copy' : 'overwrite'
    };

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set(newSettings, () => {
        showSavedFeedback();
      });
    } else {
      try {
        Object.keys(newSettings).forEach((k) => {
          localStorage.setItem(k, String(newSettings[k]));
        });
      } catch (e) {}
      showSavedFeedback();
    }
  };

  if (thoughtsToggle) thoughtsToggle.addEventListener('change', saveSettings);
  if (linkToggle) linkToggle.addEventListener('change', saveSettings);
  if (accountToggle) accountToggle.addEventListener('change', saveSettings);
  if (promptNumberToggle) promptNumberToggle.addEventListener('change', saveSettings);
  if (bundleAssetsToggle) {
    bundleAssetsToggle.addEventListener('change', () => {
      updateBundleAssetsDesc(bundleAssetsToggle.checked);
      saveSettings();
    });
  }
  if (notificationsToggle) notificationsToggle.addEventListener('change', saveSettings);

  if (obsidianPromptFolder) {
    obsidianPromptFolder.addEventListener('change', saveSettings);
  }
  if (obsidianBundleAssetsToggle) {
    obsidianBundleAssetsToggle.addEventListener('change', () => {
      updateObsidianVaultRowState();
      saveSettings();
    });
  }
  if (obsidianClearVaultBtn) {
    obsidianClearVaultBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      preservedState.obsidianVaultDirName = '';
      updateObsidianVaultRowState();
      saveSettings();
    });
  }
  if (obsidianRestoreVaultBtn) {
    obsidianRestoreVaultBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      preservedState.obsidianZipFallback = false;
      preservedState.obsidianVaultDirName = '';
      updateObsidianVaultRowState();
      saveSettings();
    });
  }
  if (obsidianFolder) {
    obsidianFolder.addEventListener('change', saveSettings);
    obsidianFolder.addEventListener('blur', saveSettings);
  }
  if (obsidianVault) {
    obsidianVault.addEventListener('change', saveSettings);
    obsidianVault.addEventListener('blur', saveSettings);
  }
  duplicatePolicyBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const policy = btn.dataset.policy === 'copy' ? 'copy' : 'overwrite';
      if (btn.getAttribute('aria-checked') === 'true') return;
      updateDuplicatePolicyUI(policy);
      saveSettings();
    });
    btn.addEventListener('keydown', (e) => {
      if (
        e.key !== 'ArrowLeft' &&
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowDown'
      ) {
        return;
      }
      if (duplicatePolicyBtns.length === 0) return;
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      const nextBtn = duplicatePolicyBtns[(idx + delta + duplicatePolicyBtns.length) % duplicatePolicyBtns.length];
      if (nextBtn) {
        const policy = nextBtn.dataset.policy === 'copy' ? 'copy' : 'overwrite';
        updateDuplicatePolicyUI(policy);
        nextBtn.focus();
        saveSettings();
      }
    });
  });
  if (obsidianGuideBtn) {
    obsidianGuideBtn.addEventListener('click', () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
          Promise.resolve(chrome.tabs.create({ url: chrome.runtime.getURL('obsidian-guide.html') })).catch(() => {});
        }
      } catch (e) {}
    });
  }

  // Feedback email popover (anchored above footer; isolated from #statusIndicator)
  const feedbackBtn = document.getElementById('feedbackBtn');
  const feedbackPopover = document.getElementById('feedbackPopover');
  const feedbackPopoverTitle = document.getElementById('feedbackPopoverTitle');
  const feedbackEmailText = document.getElementById('feedbackEmailText');
  const feedbackCloseBtn = document.getElementById('feedbackCloseBtn');
  const feedbackCopyBtn = document.getElementById('feedbackCopyBtn');
  const feedbackCopyStatus = document.getElementById('feedbackCopyStatus');

  const feedbackTooltipText = getMsg('feedbackBtnTooltip', strings.feedbackBtnTooltip);
  const feedbackTitleText = getMsg('feedbackPopoverTitle', strings.feedbackPopoverTitle);
  const feedbackCloseText = getMsg('closeTitle', strings.closeTitle);
  const feedbackCopyLabel = getMsg('feedbackCopyBtn', strings.feedbackCopyBtn);
  const feedbackCopiedLabel = getMsg('feedbackCopiedBtn', strings.feedbackCopiedBtn);
  const feedbackCopyFailedLabel = getMsg('feedbackCopyFailed', strings.feedbackCopyFailed);

  if (feedbackBtn) {
    feedbackBtn.title = feedbackTooltipText;
    feedbackBtn.setAttribute('aria-label', feedbackTitleText);
  }
  if (feedbackPopoverTitle) {
    feedbackPopoverTitle.textContent = feedbackTitleText;
  }
  if (feedbackEmailText) {
    feedbackEmailText.textContent = FEEDBACK_EMAIL;
  }
  if (feedbackCloseBtn) {
    feedbackCloseBtn.title = feedbackCloseText;
    feedbackCloseBtn.setAttribute('aria-label', feedbackCloseText);
  }
  if (feedbackCopyBtn) {
    feedbackCopyBtn.textContent = feedbackCopyLabel;
  }

  let isFeedbackOpen = false;
  let isCopyingFallback = false;
  let feedbackCopyTimer = null;

  const setFeedbackPopoverOpen = (open, restoreFocus = false) => {
    if (!feedbackPopover || !feedbackBtn) return;
    isFeedbackOpen = Boolean(open);
    if (!isFeedbackOpen && feedbackPopover.contains(document.activeElement)) {
      if (restoreFocus) {
        feedbackBtn.focus();
      } else if (typeof document.activeElement?.blur === 'function') {
        document.activeElement.blur();
      }
    }
    feedbackPopover.inert = !isFeedbackOpen;
    feedbackPopover.classList.toggle('is-open', isFeedbackOpen);
    feedbackPopover.setAttribute('aria-hidden', String(!isFeedbackOpen));
    feedbackBtn.setAttribute('aria-expanded', String(isFeedbackOpen));
    if (!isFeedbackOpen && restoreFocus && document.activeElement !== feedbackBtn) {
      feedbackBtn.focus();
    }
  };

  const selectFeedbackEmailText = () => {
    if (!feedbackEmailText || typeof window.getSelection !== 'function') return;
    try {
      const range = document.createRange();
      range.selectNodeContents(feedbackEmailText);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch (e) {}
  };

  const copyViaExecCommand = () => {
    const prevActive = document.activeElement;
    let ta = null;
    isCopyingFallback = true;
    try {
      ta = document.createElement('textarea');
      ta.value = FEEDBACK_EMAIL;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.select();
      return document.execCommand('copy');
    } catch (e) {
      return false;
    } finally {
      if (ta && ta.parentNode) {
        ta.parentNode.removeChild(ta);
      }
      if (prevActive && typeof prevActive.focus === 'function') {
        prevActive.focus();
      }
      isCopyingFallback = false;
    }
  };

  const copyFeedbackEmail = async () => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(FEEDBACK_EMAIL);
        return true;
      } catch (e) {
        // Fall through to execCommand fallback
      }
    }
    return copyViaExecCommand();
  };

  const announceCopyStatus = (message) => {
    if (!feedbackCopyStatus) return;
    feedbackCopyStatus.textContent = '';
    // Re-set on next frame so repeated announcements are picked up by screen readers
    requestAnimationFrame(() => {
      if (feedbackCopyStatus) {
        feedbackCopyStatus.textContent = message;
      }
    });
  };

  if (feedbackBtn && feedbackPopover) {
    feedbackBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setFeedbackPopoverOpen(!isFeedbackOpen);
    });

    if (feedbackCloseBtn) {
      feedbackCloseBtn.addEventListener('click', () => {
        setFeedbackPopoverOpen(false, true);
      });
    }

    if (feedbackCopyBtn) {
      feedbackCopyBtn.addEventListener('click', async () => {
        const ok = await copyFeedbackEmail();
        if (feedbackCopyTimer) clearTimeout(feedbackCopyTimer);
        if (ok) {
          feedbackCopyBtn.classList.remove('is-failed');
          feedbackCopyBtn.classList.add('is-copied');
          feedbackCopyBtn.textContent = feedbackCopiedLabel;
          announceCopyStatus(feedbackCopiedLabel);
        } else {
          feedbackCopyBtn.classList.remove('is-copied');
          feedbackCopyBtn.classList.add('is-failed');
          feedbackCopyBtn.textContent = feedbackCopyFailedLabel;
          selectFeedbackEmailText();
          announceCopyStatus(feedbackCopyFailedLabel);
        }
        feedbackCopyTimer = setTimeout(() => {
          feedbackCopyBtn.classList.remove('is-copied', 'is-failed');
          feedbackCopyBtn.textContent = feedbackCopyLabel;
          if (feedbackCopyStatus) feedbackCopyStatus.textContent = '';
          feedbackCopyTimer = null;
        }, ok ? 1800 : 2500);
      });
    }

    // Use capture phase so controls calling stopPropagation() (e.g. Obsidian vault buttons) still dismiss the popover
    document.addEventListener('click', (e) => {
      if (!isFeedbackOpen) return;
      if (!feedbackPopover.contains(e.target) && !feedbackBtn.contains(e.target)) {
        setFeedbackPopoverOpen(false);
      }
    }, true);

    // Close popover when keyboard focus moves outside both trigger and popover (e.g. Tab / Shift+Tab)
    document.addEventListener('focusin', (e) => {
      if (!isFeedbackOpen || isCopyingFallback) return;
      if (!feedbackPopover.contains(e.target) && !feedbackBtn.contains(e.target)) {
        setFeedbackPopoverOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isFeedbackOpen) {
        e.preventDefault();
        e.stopPropagation();
        setFeedbackPopoverOpen(false, true);
      }
    });
  }
});
