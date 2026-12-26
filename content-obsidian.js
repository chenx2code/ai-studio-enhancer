// content-obsidian.js
// Handles full conversation export to Obsidian:
// - Direct Vault Write via File System Access API + IndexedDB handle persistence
// - Full attachment bundling reusing M1 interceptor.js + content-assets.js + Drive warmup
// - Obsidian ZIP fallback (flat archive) and obsidian://new URI fallback

(function (global) {
  'use strict';
  global.__AIStudioEnhancer__ = global.__AIStudioEnhancer__ || {};

  const State = global.__AIStudioEnhancer__.State;
  const Utils = global.__AIStudioEnhancer__.Utils;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const DEFAULT_SETTINGS = {
    includeThoughts: false,
    includeLink: false,
    includeAccount: false,
    includePromptNumber: true,
    obsidianFolder: 'AI Studio',
    obsidianVault: '',
    obsidianSilent: true,
    obsidianPromptFolder: true,
    obsidianFolderHistory: ['AI Studio'],
    obsidianBundleAssets: true,
    obsidianZipFallback: false,
    obsidianVaultDirName: '',
    obsidianDuplicatePolicy: 'overwrite'
  };

  const I18N_STRINGS = {
    zh: {
      obsidianIdle: '导出至 Obsidian',
      obsidianLoading: '正在导出至 Obsidian...',
      obsidianSuccess: '已导出至 Obsidian',
      obsidianSuccessWithPath: '已导出至 Obsidian ($1)',
      obsidianModalTitle: '导出至 Obsidian',
      obsidianModalTitleForced: '导出附件至 Obsidian',
      obsidianModalFolderLabel: '笔记文件夹',
      obsidianModalFolderPlaceholder: '例如：AI Studio 或 Work/AI',
      obsidianModalTitleLabel: '标题',
      obsidianModalRecentLabel: '最近使用：',
      obsidianModalSetDefault: '记住设置，下次不再询问',
      obsidianVaultTitle: 'Obsidian 仓库',
      obsidianVaultDesc: '留空则导出至当前活动仓库',
      obsidianVaultRestoreBtn: '连接仓库',
      obsidianModalIncludeAtt: '包含附件',
      obsidianModalSelectVaultPlaceholder: '选择你的仓库文件夹',
      obsidianModalPickFolder: '选择目录',
      obsidianModalChangeFolder: '更换',
      obsidianModalZipStatus: 'Obsidian ZIP 压缩包',
      obsidianModalExportZip: '导出 ZIP',
      obsidianDirectWriteUnsupportedToast: '当前浏览器不支持直接写入本地目录，已改用 Obsidian ZIP 导出。',
      obsidianSavedToVault: '已保存至 $1',
      obsidianUpdatedInVault: '已更新至 $1',
      obsidianSavedTitle: '笔记已保存',
      obsidianUpdatedTitle: '笔记已更新',
      obsidianConflictSameChatHint: '此文件夹中已存在该对话的同名笔记',
      obsidianConflictNameCollisionHint: '已存在同名笔记，将自动存为副本',
      obsidianModalBtnUpdate: '更新笔记',
      obsidianModalBtnUpdateAlt: '更新已有',
      obsidianModalBtnSaveCopy: '存为副本',
      obsidianOpenInApp: '在 Obsidian 中打开',
      obsidianFallbackReasonUnsupported: '当前浏览器不支持直接写入 Obsidian 仓库',
      obsidianFallbackReasonSecurity: '浏览器限制访问该目录（如 iCloud 或系统受保护目录）',
      obsidianFallbackReasonNotFound: '之前绑定的仓库文件夹已被移动或删除',
      obsidianFallbackReasonNotAllowed: '未授予该仓库文件夹的写入权限',
      obsidianFallbackReasonAbort: '未选择仓库目录（如使用 iCloud 等受限目录可能无法直接选中）',
      obsidianFallbackReasonUnknown: '无法直接保存到 Obsidian 仓库',
      obsidianFallbackSubMessage: '可改用 Obsidian ZIP 导出，解压到仓库对应文件夹即可获得相同效果。',
      obsidianFallbackRetry: '重试导出',
      obsidianFallbackZipOnce: '本次下载 ZIP',
      obsidianFallbackAlwaysZip: '以后默认用 ZIP',
      obsidianFallbackLearnMore: '了解更多',
      exportCancelAria: '取消导出',
      exportPackingZip: '正在打包 ZIP…',
      initializingDriveSession: '正在初始化 Drive 会话...',
      cancelBtn: '取消',
      confirmExportBtn: '导出',
      noDataToastTitle: '暂无可导出的对话内容',
      noDataToastSub: '请先发送消息，或等待页面加载完成后刷新重试。',
      exportWarnRefreshBtn: '刷新页面',
      closeTitle: '关闭'
    },
    zh_TW: {
      obsidianIdle: '匯出至 Obsidian',
      obsidianLoading: '正在匯出至 Obsidian...',
      obsidianSuccess: '已匯出至 Obsidian',
      obsidianSuccessWithPath: '已匯出至 Obsidian ($1)',
      obsidianModalTitle: '匯出至 Obsidian',
      obsidianModalTitleForced: '匯出附件至 Obsidian',
      obsidianModalFolderLabel: '筆記資料夾',
      obsidianModalFolderPlaceholder: '例如：AI Studio 或 Work/AI',
      obsidianModalTitleLabel: '標題',
      obsidianModalRecentLabel: '最近使用：',
      obsidianModalSetDefault: '記住設定，下次不再詢問',
      obsidianVaultTitle: 'Obsidian 保管庫',
      obsidianVaultDesc: '留空則匯出至目前使用中的保管庫',
      obsidianVaultRestoreBtn: '連接保管庫',
      obsidianModalIncludeAtt: '包含附件',
      obsidianModalSelectVaultPlaceholder: '選擇你的保管庫資料夾',
      obsidianModalPickFolder: '選擇資料夾',
      obsidianModalChangeFolder: '更換',
      obsidianModalZipStatus: 'Obsidian ZIP 壓縮檔',
      obsidianModalExportZip: '匯出 ZIP',
      obsidianDirectWriteUnsupportedToast: '目前瀏覽器不支援直接寫入本機資料夾，已改用 Obsidian ZIP 匯出。',
      obsidianSavedToVault: '已儲存至 $1',
      obsidianUpdatedInVault: '已更新至 $1',
      obsidianSavedTitle: '筆記已儲存',
      obsidianUpdatedTitle: '筆記已更新',
      obsidianConflictSameChatHint: '此資料夾中已存在此對話的同名筆記',
      obsidianConflictNameCollisionHint: '已存在同名筆記，將自動存為副本',
      obsidianModalBtnUpdate: '更新筆記',
      obsidianModalBtnUpdateAlt: '更新既有',
      obsidianModalBtnSaveCopy: '存為副本',
      obsidianOpenInApp: '在 Obsidian 中開啟',
      obsidianFallbackReasonUnsupported: '目前瀏覽器不支援直接寫入 Obsidian 保管庫',
      obsidianFallbackReasonSecurity: '瀏覽器限制存取此資料夾（如 iCloud 或系統受保護目錄）',
      obsidianFallbackReasonNotFound: '先前綁定的保管庫資料夾已被移動或刪除',
      obsidianFallbackReasonNotAllowed: '未授予此保管庫資料夾的寫入權限',
      obsidianFallbackReasonAbort: '未選擇保管庫資料夾（如使用 iCloud 等受限目錄可能無法直接選取）',
      obsidianFallbackReasonUnknown: '無法直接儲存至 Obsidian 保管庫',
      obsidianFallbackSubMessage: '可改用 Obsidian ZIP 匯出，解壓縮到保管庫對應資料夾即可獲得相同效果。',
      obsidianFallbackRetry: '重試匯出',
      obsidianFallbackZipOnce: '本次下載 ZIP',
      obsidianFallbackAlwaysZip: '以後預設用 ZIP',
      obsidianFallbackLearnMore: '查看指南',
      exportCancelAria: '取消匯出',
      exportPackingZip: '正在打包 ZIP…',
      initializingDriveSession: '正在初始化 Drive 工作階段...',
      cancelBtn: '取消',
      confirmExportBtn: '匯出',
      noDataToastTitle: '暫無可匯出的對話內容',
      noDataToastSub: '請先傳送訊息，或等待頁面載入完成後重新整理重試。',
      exportWarnRefreshBtn: '重新整理',
      closeTitle: '關閉'
    },
    ja: {
      obsidianIdle: 'Obsidian にエクスポート',
      obsidianLoading: 'Obsidian にエクスポート中…',
      obsidianSuccess: 'Obsidian にエクスポートしました',
      obsidianSuccessWithPath: 'Obsidian にエクスポートしました ($1)',
      obsidianModalTitle: 'Obsidian にエクスポート',
      obsidianModalTitleForced: '添付ファイルを Obsidian にエクスポート',
      obsidianModalFolderLabel: '保存先フォルダ',
      obsidianModalFolderPlaceholder: '例：AI Studio または Work/AI',
      obsidianModalTitleLabel: 'タイトル',
      obsidianModalRecentLabel: '最近使ったフォルダ：',
      obsidianModalSetDefault: '設定を記憶して次回から確認しない',
      obsidianVaultTitle: 'Obsidian Vault',
      obsidianVaultDesc: '空欄の場合はアクティブな Vault を使用',
      obsidianVaultRestoreBtn: 'Vault を接続',
      obsidianModalIncludeAtt: '添付ファイルを含める',
      obsidianModalSelectVaultPlaceholder: 'Vault フォルダを選択',
      obsidianModalPickFolder: 'フォルダを選択',
      obsidianModalChangeFolder: '変更',
      obsidianModalZipStatus: 'Obsidian ZIP パッケージ',
      obsidianModalExportZip: 'ZIP を出力',
      obsidianDirectWriteUnsupportedToast: 'このブラウザはローカルフォルダへの直接保存に対応していないため、Obsidian ZIP でエクスポートしました。',
      obsidianSavedToVault: '$1 に保存しました',
      obsidianUpdatedInVault: '$1 を更新しました',
      obsidianSavedTitle: 'ノートを保存しました',
      obsidianUpdatedTitle: 'ノートを更新しました',
      obsidianConflictSameChatHint: 'この会話の同名ノートが既に存在します',
      obsidianConflictNameCollisionHint: '同名のノートが既に存在するためコピーとして保存されます',
      obsidianModalBtnUpdate: 'ノートを更新',
      obsidianModalBtnUpdateAlt: '既存を更新',
      obsidianModalBtnSaveCopy: 'コピーを保存',
      obsidianOpenInApp: 'Obsidian で開く',
      obsidianFallbackReasonUnsupported: 'このブラウザは Obsidian 保管庫への直接書き込みに対応していません',
      obsidianFallbackReasonSecurity: 'ブラウザのセキュリティ制限によりこのフォルダにアクセスできません（iCloud やシステムディレクトリなど）',
      obsidianFallbackReasonNotFound: '連携済みの Vault フォルダが移動または削除されました',
      obsidianFallbackReasonNotAllowed: 'Vault フォルダへの書き込み権限が拒否されました',
      obsidianFallbackReasonAbort: 'Vault フォルダが選択されませんでした（iCloud などの保護フォルダは選択できない場合があります）',
      obsidianFallbackReasonUnknown: 'Obsidian Vault に直接保存できませんでした',
      obsidianFallbackSubMessage: '代わりに Obsidian ZIP を使用してください。Vault に展開すると同じ結果になります。',
      obsidianFallbackRetry: 'エクスポートを再試行',
      obsidianFallbackZipOnce: '今回のみ ZIP で保存',
      obsidianFallbackAlwaysZip: '今後は常に ZIP を使用',
      obsidianFallbackLearnMore: 'ガイドを見る',
      exportCancelAria: 'エクスポートをキャンセル',
      exportPackingZip: 'ZIP を作成中…',
      initializingDriveSession: 'Drive セッションを初期化中...',
      cancelBtn: 'キャンセル',
      confirmExportBtn: 'エクスポート',
      noDataToastTitle: 'エクスポートできる会話がありません',
      noDataToastSub: '先にメッセージを送信するか、読み込み完了後にページを更新して再試行してください。',
      exportWarnRefreshBtn: '再読み込み',
      closeTitle: '閉じる'
    },
    ko: {
      obsidianIdle: 'Obsidian으로 내보내기',
      obsidianLoading: 'Obsidian으로 내보내는 중...',
      obsidianSuccess: 'Obsidian으로 내보냈습니다',
      obsidianSuccessWithPath: 'Obsidian으로 내보냈습니다 ($1)',
      obsidianModalTitle: 'Obsidian으로 내보내기',
      obsidianModalTitleForced: '첨부 파일을 Obsidian으로 내보내기',
      obsidianModalFolderLabel: '노트 폴더',
      obsidianModalFolderPlaceholder: '예: AI Studio 또는 Work/AI',
      obsidianModalTitleLabel: '제목',
      obsidianModalRecentLabel: '최근 폴더:',
      obsidianModalSetDefault: '설정을 기억하고 다시 묻지 않기',
      obsidianVaultTitle: 'Obsidian Vault',
      obsidianVaultDesc: '비워 두면 활성 Vault 사용',
      obsidianVaultRestoreBtn: 'Vault 연결',
      obsidianModalIncludeAtt: '첨부 파일 포함',
      obsidianModalSelectVaultPlaceholder: 'Vault 폴더 선택',
      obsidianModalPickFolder: '폴더 선택',
      obsidianModalChangeFolder: '변경',
      obsidianModalZipStatus: 'Obsidian ZIP 패키지',
      obsidianModalExportZip: 'ZIP 내보내기',
      obsidianDirectWriteUnsupportedToast: '이 브라우저는 로컬 폴더 직접 저장을 지원하지 않아 Obsidian ZIP으로 내보냈습니다.',
      obsidianSavedToVault: '$1에 저장됨',
      obsidianUpdatedInVault: '$1에서 업데이트됨',
      obsidianSavedTitle: '노트가 저장되었습니다',
      obsidianUpdatedTitle: '노트가 업데이트되었습니다',
      obsidianConflictSameChatHint: '이 폴더에 같은 제목의 현재 대화 노트가 이미 있습니다',
      obsidianConflictNameCollisionHint: '같은 이름의 노트가 있어 사본으로 저장됩니다',
      obsidianModalBtnUpdate: '노트 업데이트',
      obsidianModalBtnUpdateAlt: '기존 업데이트',
      obsidianModalBtnSaveCopy: '사본 저장',
      obsidianOpenInApp: 'Obsidian에서 열기',
      obsidianFallbackReasonUnsupported: '이 브라우저는 Obsidian 보관함 직접 쓰기를 지원하지 않습니다',
      obsidianFallbackReasonSecurity: '브라우저 보안 정책으로 인해 이 폴더에 접근할 수 없습니다(iCloud 또는 시스템 폴더 등)',
      obsidianFallbackReasonNotFound: '연결된 Vault 폴더가 이동되거나 삭제되었습니다',
      obsidianFallbackReasonNotAllowed: 'Vault 폴더에 대한 쓰기 권한이 거부되었습니다',
      obsidianFallbackReasonAbort: 'Vault 폴더가 선택되지 않았습니다(iCloud 등 보호된 폴더는 선택할 수 없을 수 있습니다)',
      obsidianFallbackReasonUnknown: 'Obsidian Vault에 직접 저장하지 못했습니다',
      obsidianFallbackSubMessage: '대신 Obsidian ZIP을 사용하세요. Vault 폴더에 압축을 풀면 동일한 결과를 얻을 수 있습니다.',
      obsidianFallbackRetry: '다시 내보내기',
      obsidianFallbackZipOnce: '이번만 ZIP 다운로드',
      obsidianFallbackAlwaysZip: '항상 ZIP 사용',
      obsidianFallbackLearnMore: '자세히 알아보기',
      exportCancelAria: '내보내기 취소',
      exportPackingZip: 'ZIP 파일 생성 중…',
      initializingDriveSession: 'Drive 세션 초기화 중...',
      cancelBtn: '취소',
      confirmExportBtn: '내보내기',
      noDataToastTitle: '내보낼 대화 내용이 없습니다',
      noDataToastSub: '먼저 메시지를 보내거나 페이지 로딩이 끝난 뒤 새로고침하여 다시 시도하세요.',
      exportWarnRefreshBtn: '새로고침',
      closeTitle: '닫기'
    },
    en: {
      obsidianIdle: 'Export to Obsidian',
      obsidianLoading: 'Exporting to Obsidian...',
      obsidianSuccess: 'Exported to Obsidian',
      obsidianSuccessWithPath: 'Exported to Obsidian ($1)',
      obsidianModalTitle: 'Export to Obsidian',
      obsidianModalTitleForced: 'Export Attachments to Obsidian',
      obsidianModalFolderLabel: 'Note folder',
      obsidianModalFolderPlaceholder: 'e.g., AI Studio or Work/AI',
      obsidianModalTitleLabel: 'Title',
      obsidianModalRecentLabel: 'Recent:',
      obsidianModalSetDefault: "Remember settings and don't ask again",
      obsidianVaultTitle: 'Obsidian Vault',
      obsidianVaultDesc: 'Leave blank for active vault',
      obsidianVaultRestoreBtn: 'Connect vault',
      obsidianModalIncludeAtt: 'Include attachments',
      obsidianModalSelectVaultPlaceholder: 'Select your vault folder',
      obsidianModalPickFolder: 'Select folder',
      obsidianModalChangeFolder: 'Change',
      obsidianModalZipStatus: 'Obsidian ZIP package',
      obsidianModalExportZip: 'Export ZIP',
      obsidianDirectWriteUnsupportedToast: "Direct folder save isn't supported in this browser — exported as Obsidian ZIP.",
      obsidianSavedToVault: 'Saved to $1',
      obsidianUpdatedInVault: 'Updated in $1',
      obsidianSavedTitle: 'Note saved',
      obsidianUpdatedTitle: 'Note updated',
      obsidianConflictSameChatHint: 'This chat is already saved here with this title',
      obsidianConflictNameCollisionHint: 'A note with this name exists — will save as a copy',
      obsidianModalBtnUpdate: 'Update note',
      obsidianModalBtnUpdateAlt: 'Update existing',
      obsidianModalBtnSaveCopy: 'Save copy',
      obsidianOpenInApp: 'Open in Obsidian',
      obsidianFallbackReasonUnsupported: "This browser doesn't support direct Vault writes",
      obsidianFallbackReasonSecurity: 'Browser blocked access to this folder (e.g. iCloud or system directory)',
      obsidianFallbackReasonNotFound: 'The bound Vault folder was moved or deleted',
      obsidianFallbackReasonNotAllowed: 'Permission to save to this Vault folder was denied',
      obsidianFallbackReasonAbort: 'No Vault selected (restricted folders like iCloud may be unavailable)',
      obsidianFallbackReasonUnknown: "Couldn't save to your Obsidian Vault",
      obsidianFallbackSubMessage: 'Use Obsidian ZIP instead — extract into your Vault for the exact same result.',
      obsidianFallbackRetry: 'Retry export',
      obsidianFallbackZipOnce: 'Download ZIP once',
      obsidianFallbackAlwaysZip: 'Always use ZIP',
      obsidianFallbackLearnMore: 'Learn more',
      exportCancelAria: 'Cancel export',
      exportPackingZip: 'Building ZIP archive…',
      initializingDriveSession: 'Initializing Drive session...',
      cancelBtn: 'Cancel',
      confirmExportBtn: 'Export',
      noDataToastTitle: 'No conversation content to export',
      noDataToastSub: 'Send a message first, or refresh once the chat finishes loading.',
      exportWarnRefreshBtn: 'Refresh',
      closeTitle: 'Close'
    }
  };

  let activeExport = null;
  let isPreparingExport = false;
  let activeModalCloser = null;
  let exportSeq = 0;
  let exportEpoch = 0;
  let successResetTimer = null;
  const actionToasts = new Map();

  // Read a localized string from chrome.i18n first, falling back to the provided template
  function getLocaleMsg(key, substitutions, fallback) {
    let msg = '';
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getMessage === 'function') {
        msg = chrome.i18n.getMessage(key, substitutions) || '';
      }
    } catch (e) {
      // Ignore chrome.i18n lookup errors and use fallback
    }
    if (msg) return msg;
    let out = String(fallback || '');
    if (Array.isArray(substitutions)) {
      substitutions.forEach((val, idx) => {
        out = out.replace(new RegExp(`\\$${idx + 1}`, 'g'), String(val));
      });
    } else if (substitutions !== undefined && substitutions !== null) {
      out = out.replace(/\$1/g, String(substitutions));
    }
    return out;
  }

  function getStrings() {
    const localeKey = Utils && typeof Utils.getLocaleVariant === 'function' ? Utils.getLocaleVariant() : 'en';
    const fb = I18N_STRINGS[localeKey] || I18N_STRINGS.en;
    const t = (key, fallbackKey) => getLocaleMsg(key, undefined, fb[fallbackKey || key] || I18N_STRINGS.en[fallbackKey || key] || '');
    return {
      obsidianIdle: getLocaleMsg('tooltipObsidian', undefined, fb.obsidianIdle),
      obsidianLoading: t('obsidianLoading'),
      obsidianSuccess: t('obsidianSuccess'),
      obsidianSuccessWithPath: (path) => getLocaleMsg('obsidianSuccessWithPath', [String(path || '')], fb.obsidianSuccessWithPath),
      obsidianModalTitle: t('obsidianModalTitle'),
      obsidianModalTitleForced: t('obsidianModalTitleForced'),
      obsidianModalFolderLabel: t('obsidianModalFolderLabel'),
      obsidianModalFolderPlaceholder: t('obsidianModalFolderPlaceholder'),
      obsidianModalTitleLabel: t('obsidianModalTitleLabel'),
      obsidianModalRecentLabel: t('obsidianModalRecentLabel'),
      obsidianModalSetDefault: t('obsidianModalSetDefault'),
      obsidianVaultTitle: t('obsidianVaultTitle'),
      obsidianVaultDesc: t('obsidianVaultDesc'),
      obsidianVaultRestoreBtn: t('obsidianVaultRestoreBtn'),
      obsidianModalIncludeAtt: t('obsidianModalIncludeAtt'),
      obsidianModalSelectVaultPlaceholder: t('obsidianModalSelectVaultPlaceholder'),
      obsidianModalPickFolder: t('obsidianModalPickFolder'),
      obsidianModalChangeFolder: t('obsidianModalChangeFolder'),
      obsidianModalZipStatus: t('obsidianModalZipStatus'),
      obsidianModalExportZip: t('obsidianModalExportZip'),
      obsidianDirectWriteUnsupportedToast: t('obsidianDirectWriteUnsupportedToast'),
      obsidianSavedToVault: (path) => getLocaleMsg('obsidianSavedToVault', [String(path || '')], fb.obsidianSavedToVault),
      obsidianUpdatedInVault: (path) => getLocaleMsg('obsidianUpdatedInVault', [String(path || '')], fb.obsidianUpdatedInVault),
      obsidianSavedTitle: t('obsidianSavedTitle'),
      obsidianUpdatedTitle: t('obsidianUpdatedTitle'),
      obsidianConflictSameChatHint: t('obsidianConflictSameChatHint'),
      obsidianConflictNameCollisionHint: t('obsidianConflictNameCollisionHint'),
      obsidianModalBtnUpdate: t('obsidianModalBtnUpdate'),
      obsidianModalBtnUpdateAlt: t('obsidianModalBtnUpdateAlt'),
      obsidianModalBtnSaveCopy: t('obsidianModalBtnSaveCopy'),
      obsidianOpenInApp: t('obsidianOpenInApp'),
      obsidianFallbackReasonUnsupported: t('obsidianFallbackReasonUnsupported'),
      obsidianFallbackReasonSecurity: t('obsidianFallbackReasonSecurity'),
      obsidianFallbackReasonNotFound: t('obsidianFallbackReasonNotFound'),
      obsidianFallbackReasonNotAllowed: t('obsidianFallbackReasonNotAllowed'),
      obsidianFallbackReasonAbort: t('obsidianFallbackReasonAbort'),
      obsidianFallbackReasonUnknown: t('obsidianFallbackReasonUnknown'),
      obsidianFallbackSubMessage: t('obsidianFallbackSubMessage'),
      obsidianFallbackRetry: t('obsidianFallbackRetry'),
      obsidianFallbackZipOnce: t('obsidianFallbackZipOnce'),
      obsidianFallbackAlwaysZip: t('obsidianFallbackAlwaysZip'),
      obsidianFallbackLearnMore: t('obsidianFallbackLearnMore'),
      exportCancelAria: t('exportCancelAria'),
      exportPackingZip: t('exportPackingZip'),
      initializingDriveSession: t('initializingDriveSession'),
      cancelBtn: t('cancelBtn'),
      confirmExportBtn: t('confirmExportBtn'),
      noDataToastTitle: t('noDataToastTitle'),
      noDataToastSub: t('noDataToastSub'),
      exportWarnRefreshBtn: t('exportWarnRefreshBtn'),
      closeTitle: t('closeTitle')
    };
  }

  // Safe DOM element builder (strictly zero innerHTML)
  function createEl(tag, options = {}, children = null) {
    const el = document.createElement(tag);
    if (options.id) el.id = options.id;
    if (options.className) el.className = options.className;
    if (options.text !== undefined) el.textContent = String(options.text);
    if (options.style) {
      Object.assign(el.style, options.style);
    }
    if (options.dataset) {
      Object.keys(options.dataset).forEach((k) => {
        el.dataset[k] = String(options.dataset[k]);
      });
    }
    if (options.attrs) {
      Object.keys(options.attrs).forEach((k) => {
        const v = options.attrs[k];
        if (v !== undefined && v !== null) {
          el.setAttribute(k, String(v));
        }
      });
    }
    if (children !== null && children !== undefined) {
      const list = Array.isArray(children) ? children : [children];
      for (let i = 0; i < list.length; i++) {
        const child = list[i];
        if (child === null || child === undefined) continue;
        if (typeof child === 'string') {
          el.appendChild(document.createTextNode(child));
        } else {
          el.appendChild(child);
        }
      }
    }
    return el;
  }

  function createSvgIcon(name, attrs = {}) {
    const specs = {
      obsidian: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'currentColor',
        shapes: [
          { d: 'M9.643 14.012c.615-.183 1.605-.465 2.745-.534-.684-1.725-.849-3.235-.716-4.579.153-1.552.7-2.847 1.234-3.95.114-.235.223-.454.328-.664.149-.297.289-.577.42-.86.217-.47.378-.885.46-1.27.08-.38.08-.719-.014-1.044-.095-.325-.297-.675-.681-1.06a1.6 1.6 0 00-1.475.36l-4.95 4.453a1.602 1.602 0 00-.512.952l-.427 2.83c.67.592 2.327 2.317 3.335 4.71.09.213.174.432.253.656zM5.855 9.937c-.024.1-.057.197-.099.29L3.14 16.058a1.602 1.602 0 00.313 1.772l4.117 4.24c2.102-3.102 1.795-6.02.835-8.3-.728-1.73-1.832-3.083-2.55-3.833z' },
          { d: 'M8.52 22.57c.073.01.146.018.22.02.781.023 2.095.091 3.16.288.87.16 2.593.642 4.011 1.056 1.082.316 2.197-.548 2.354-1.664.115-.814.33-1.735.725-2.58l-.009.004c-.67-1.87-1.523-3.077-2.417-3.847a5.294 5.294 0 00-2.777-1.258c-1.541-.216-2.952.189-3.841.45.532 2.218.368 4.828-1.425 7.53z' },
          { d: 'M19.676 18.538a69.072 69.072 0 001.858-2.952.811.811 0 00-.061-.901c-.516-.684-1.504-2.075-2.042-3.362-.554-1.323-.636-3.378-.64-4.378a1.708 1.708 0 00-.359-1.051L15.235 1.83a3.757 3.757 0 01-.076.545c-.107.503-.307 1.004-.536 1.498-.135.29-.29.601-.446.915-.105.21-.21.42-.31.626-.517 1.068-.998 2.227-1.132 3.59-.125 1.262.046 2.73.814 4.484.128.01.257.025.386.043a6.364 6.364 0 013.327 1.506c.916.79 1.743 1.921 2.414 3.5z' }
        ]
      },
      close: {
        viewBox: '0 0 24 24',
        width: '18',
        height: '18',
        fill: 'currentColor',
        shapes: [
          { d: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z' }
        ]
      },
      check: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'currentColor',
        shapes: [
          { d: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' }
        ]
      },
      modalFile: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' },
          { d: 'M14 2v6h6' },
          { d: 'M16 13H8' },
          { d: 'M16 17H8' }
        ]
      },
      modalFolder: {
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z' }
        ]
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
      infoCircle: {
        viewBox: '0 0 24 24',
        width: '14',
        height: '14',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.9',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        shapes: [
          { tag: 'circle', cx: '12', cy: '12', r: '9.5' },
          { d: 'M12 11v5' },
          { tag: 'circle', cx: '12', cy: '7.8', r: '0.9', fill: 'currentColor', stroke: 'none' }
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

    const spec = specs[name] || specs.obsidian;
    const svg = document.createElementNS(SVG_NS, 'svg');
    const mergedAttrs = {
      viewBox: spec.viewBox,
      width: spec.width,
      height: spec.height,
      fill: spec.fill,
      'aria-hidden': 'true',
      ...attrs
    };
    if (spec.stroke) mergedAttrs.stroke = spec.stroke;
    if (spec['stroke-width']) mergedAttrs['stroke-width'] = spec['stroke-width'];
    if (spec['stroke-linecap']) mergedAttrs['stroke-linecap'] = spec['stroke-linecap'];
    if (spec['stroke-linejoin']) mergedAttrs['stroke-linejoin'] = spec['stroke-linejoin'];

    Object.keys(mergedAttrs).forEach((k) => {
      if (mergedAttrs[k] !== undefined && mergedAttrs[k] !== null) {
        svg.setAttribute(k, String(mergedAttrs[k]));
      }
    });

    for (let i = 0; i < spec.shapes.length; i++) {
      const shape = spec.shapes[i];
      const node = document.createElementNS(SVG_NS, shape.tag || 'path');
      Object.keys(shape).forEach((k) => {
        if (k === 'tag') return;
        node.setAttribute(k, String(shape[k]));
      });
      svg.appendChild(node);
    }
    return svg;
  }

  // Get official Obsidian gemstone logo SVG markup (used by content.js toolbar button injection)
  function getObsidianIconSvg() {
    return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M9.643 14.012c.615-.183 1.605-.465 2.745-.534-.684-1.725-.849-3.235-.716-4.579.153-1.552.7-2.847 1.234-3.95.114-.235.223-.454.328-.664.149-.297.289-.577.42-.86.217-.47.378-.885.46-1.27.08-.38.08-.719-.014-1.044-.095-.325-.297-.675-.681-1.06a1.6 1.6 0 00-1.475.36l-4.95 4.453a1.602 1.602 0 00-.512.952l-.427 2.83c.67.592 2.327 2.317 3.335 4.71.09.213.174.432.253.656zM5.855 9.937c-.024.1-.057.197-.099.29L3.14 16.058a1.602 1.602 0 00.313 1.772l4.117 4.24c2.102-3.102 1.795-6.02.835-8.3-.728-1.73-1.832-3.083-2.55-3.833z"/>
      <path d="M8.52 22.57c.073.01.146.018.22.02.781.023 2.095.091 3.16.288.87.16 2.593.642 4.011 1.056 1.082.316 2.197-.548 2.354-1.664.115-.814.33-1.735.725-2.58l-.009.004c-.67-1.87-1.523-3.077-2.417-3.847a5.294 5.294 0 00-2.777-1.258c-1.541-.216-2.952.189-3.841.45.532 2.218.368 4.828-1.425 7.53z"/>
      <path d="M19.676 18.538a69.072 69.072 0 001.858-2.952.811.811 0 00-.061-.901c-.516-.684-1.504-2.075-2.042-3.362-.554-1.323-.636-3.378-.64-4.378a1.708 1.708 0 00-.359-1.051L15.235 1.83a3.757 3.757 0 01-.076.545c-.107.503-.307 1.004-.536 1.498-.135.29-.29.601-.446.915-.105.21-.21.42-.31.626-.517 1.068-.998 2.227-1.132 3.59-.125 1.262.046 2.73.814 4.484.128.01.257.025.386.043a6.364 6.364 0 013.327 1.506c.916.79 1.743 1.921 2.414 3.5z"/>
    </svg>`;
  }

  // Load Obsidian export preferences from chrome.storage.local
  function loadExportSettings(callback) {
    const keys = Object.keys(DEFAULT_SETTINGS);

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      try {
        chrome.storage.local.get(keys, (res) => {
          if (!res) return callback({ ...DEFAULT_SETTINGS });
          callback({
            includeThoughts: res.includeThoughts !== undefined ? !!res.includeThoughts : DEFAULT_SETTINGS.includeThoughts,
            includeLink: res.includeLink !== undefined ? !!res.includeLink : DEFAULT_SETTINGS.includeLink,
            includeAccount: res.includeAccount !== undefined ? !!res.includeAccount : DEFAULT_SETTINGS.includeAccount,
            includePromptNumber: res.includePromptNumber !== undefined ? !!res.includePromptNumber : DEFAULT_SETTINGS.includePromptNumber,
            obsidianFolder: res.obsidianFolder !== undefined ? String(res.obsidianFolder) : DEFAULT_SETTINGS.obsidianFolder,
            obsidianVault: res.obsidianVault !== undefined ? String(res.obsidianVault) : DEFAULT_SETTINGS.obsidianVault,
            obsidianSilent: res.obsidianSilent !== undefined ? !!res.obsidianSilent : DEFAULT_SETTINGS.obsidianSilent,
            obsidianPromptFolder: res.obsidianPromptFolder !== undefined ? !!res.obsidianPromptFolder : DEFAULT_SETTINGS.obsidianPromptFolder,
            obsidianFolderHistory: Array.isArray(res.obsidianFolderHistory) ? res.obsidianFolderHistory.slice() : DEFAULT_SETTINGS.obsidianFolderHistory.slice(),
            obsidianBundleAssets: res.obsidianBundleAssets !== undefined ? !!res.obsidianBundleAssets : DEFAULT_SETTINGS.obsidianBundleAssets,
            obsidianZipFallback: res.obsidianZipFallback !== undefined ? !!res.obsidianZipFallback : DEFAULT_SETTINGS.obsidianZipFallback,
            obsidianVaultDirName: typeof res.obsidianVaultDirName === 'string' ? res.obsidianVaultDirName : DEFAULT_SETTINGS.obsidianVaultDirName,
            obsidianDuplicatePolicy: res.obsidianDuplicatePolicy === 'copy' ? 'copy' : 'overwrite'
          });
        });
        return;
      } catch (e) {
        // Fall through to defaults
      }
    }
    callback({ ...DEFAULT_SETTINGS });
  }

  // Save Obsidian export preferences
  function saveExportSettings(settings, callback) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      try {
        chrome.storage.local.set(settings, () => {
          if (callback) callback();
        });
        return;
      } catch (e) {
        // Ignore storage errors
      }
    }
    if (callback) callback();
  }

  // Record folder to recent history (up to 5 folders, deduplicated)
  function addObsidianFolderHistory(folder, callback) {
    if (!folder || typeof folder !== 'string') {
      if (callback) callback();
      return;
    }
    const cleanFolder = sanitizeFolderPath(folder);
    if (!cleanFolder) {
      if (callback) callback();
      return;
    }

    loadExportSettings((settings) => {
      let history = Array.isArray(settings.obsidianFolderHistory) ? settings.obsidianFolderHistory.slice() : ['AI Studio'];
      history = [cleanFolder, ...history.filter((f) => f.toLowerCase() !== cleanFolder.toLowerCase())].slice(0, 5);
      saveExportSettings({ obsidianFolderHistory: history }, callback);
    });
  }

  // Sanitize Obsidian folder path per segment while preserving nested slashes and spaces
  function sanitizeFolderPath(rawFolder) {
    if (typeof rawFolder !== 'string') return '';
    const normalized = rawFolder.replace(/\\/g, '/');
    const segments = normalized
      .split('/')
      .map((seg) =>
        seg
          .replace(/[:*?"<>|\x00-\x1f\x7f]/g, '_')
          .replace(/^[\s.]+|[\s.]+$/g, '')
      )
      .filter((seg) => seg && seg !== '.' && seg !== '..');
    return segments.join('/');
  }

  // Compute collision-safe Obsidian note base name capped at 85 chars (surrogate-pair safe)
  function getObsidianNoteBase(rawTitle) {
    const Markdown = global.__AIStudioEnhancer__.Markdown;
    const Zip = global.__AIStudioEnhancer__.Zip;
    const fallbackTitle = getLocaleMsg('promptTitleDefault', undefined, 'Conversation') || 'Conversation';
    const baseFromSanitize = (
      Markdown && typeof Markdown.sanitizeFilename === 'function'
        ? Markdown.sanitizeFilename(rawTitle)
        : String(rawTitle || fallbackTitle)
    ).replace(/\.md$/i, '');

    let clean = '';
    if (Zip && typeof Zip.sanitizePathSegment === 'function') {
      clean = Zip.sanitizePathSegment(baseFromSanitize, 85, fallbackTitle);
    } else {
      let end = Math.min(baseFromSanitize.length, 85);
      if (end > 0 && end < baseFromSanitize.length) {
        const lastCode = baseFromSanitize.charCodeAt(end - 1);
        if (lastCode >= 0xD800 && lastCode <= 0xDBFF) end -= 1;
      }
      clean = baseFromSanitize.slice(0, end).replace(/^[\s.]+|[\s.]+$/g, '');
    }
    return clean || fallbackTitle;
  }

  // Read enough leading bytes from a Markdown file to cover full YAML Frontmatter (handles BOM & >2KB headers)
  async function readFrontmatterHead(file) {
    if (!file || typeof file.slice !== 'function') return '';
    const size = typeof file.size === 'number' && Number.isFinite(file.size) ? file.size : 4096;
    const initialLen = Math.min(size, 4096);
    let text = (await file.slice(0, initialLen).text()).replace(/^\uFEFF/, '');
    if (!/^---\r?\n/.test(text)) return text;
    if (/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.test(text)) return text;
    if (size > initialLen) {
      const nextLen = Math.min(size, 32768);
      text = (await file.slice(0, nextLen).text()).replace(/^\uFEFF/, '');
      if (/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.test(text) || size <= nextLen) return text;
      const maxLen = Math.min(size, 131072);
      text = (await file.slice(0, maxLen).text()).replace(/^\uFEFF/, '');
    }
    return text;
  }

  // Extract chat_id (or fallback prompt ID from source URL) strictly from leading YAML Frontmatter
  function parseFrontmatterChatId(headText) {
    if (typeof headText !== 'string' || !headText) return '';
    const cleaned = headText.replace(/^\uFEFF/, '');
    const fmMatch = cleaned.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!fmMatch) return '';
    const fmBody = fmMatch[1];

    const parseYamlScalar = (raw) => {
      const trimmed = raw.trim();
      if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
        try {
          return String(JSON.parse(trimmed)).trim();
        } catch (e) {}
      }
      return trimmed.replace(/^['"]|['"]$/g, '').trim();
    };

    const chatIdMatch = fmBody.match(/^chat_id:[ \t]*(.+)$/m);
    if (chatIdMatch) {
      return parseYamlScalar(chatIdMatch[1]);
    }
    const sourceMatch = fmBody.match(/^source:[ \t]*(.+)$/m);
    if (sourceMatch && Utils && typeof Utils.getPromptId === 'function') {
      const src = parseYamlScalar(sourceMatch[1]);
      return Utils.getPromptId(src) || '';
    }
    return '';
  }

  // Read-only probe for modal preview: never creates folders or writes files
  async function probeObsidianNoteConflict(dirHandle, folder, rawTitle, chatId) {
    if (!dirHandle) return { status: 'none' };
    const cleanFolder = sanitizeFolderPath(folder);
    const safeNoteBase = getObsidianNoteBase(rawTitle);

    let targetDir = dirHandle;
    const segments = String(cleanFolder || '').split('/').filter(Boolean);
    for (const seg of segments) {
      try {
        targetDir = await targetDir.getDirectoryHandle(seg, { create: false });
      } catch (err) {
        if (err && err.name === 'NotFoundError') {
          return { status: 'none', safeNoteBase };
        }
        throw err;
      }
    }

    let hasBaseCollision = false;
    let sameChatBase = null;
    let firstFreeBase = null;

    for (let attempt = 1; attempt <= 999; attempt++) {
      const candidate = attempt === 1 ? safeNoteBase : `${safeNoteBase} (${attempt})`;
      let fileHandle = null;
      try {
        fileHandle = await targetDir.getFileHandle(`${candidate}.md`, { create: false });
      } catch (err) {
        if (err && err.name === 'NotFoundError') {
          firstFreeBase = candidate;
          break;
        }
        throw err;
      }

      if (attempt === 1) hasBaseCollision = true;
      const file = await fileHandle.getFile();
      const headText = await readFrontmatterHead(file);
      const existingChatId = parseFrontmatterChatId(headText);
      if (chatId && existingChatId && existingChatId === chatId) {
        sameChatBase = candidate;
        break;
      }
    }

    if (sameChatBase) {
      return {
        status: 'same_chat',
        matchedFilename: `${sameChatBase}.md`,
        safeNoteBase
      };
    }
    if (hasBaseCollision) {
      return {
        status: 'name_collision',
        existingFilename: `${safeNoteBase}.md`,
        copyFilename: `${firstFreeBase || `${safeNoteBase} (${Date.now()})`}.md`,
        safeNoteBase
      };
    }
    return { status: 'none', safeNoteBase };
  }

  const TRANSIENT_FS_ERROR_NAMES = new Set([
    'InvalidStateError',
    'NoModificationAllowedError',
    'NotReadableError',
    'UnknownError'
  ]);
  const FATAL_VAULT_ERROR_NAMES = new Set([
    'NotFoundError',
    'NotAllowedError',
    'SecurityError'
  ]);

  function isTransientFsError(err) {
    return Boolean(err && TRANSIENT_FS_ERROR_NAMES.has(err.name));
  }

  function isFatalVaultError(err) {
    return Boolean(err && FATAL_VAULT_ERROR_NAMES.has(err.name));
  }

  function delayWithAbort(ms, shouldAbort) {
    return new Promise((resolve) => {
      if (typeof shouldAbort === 'function' && shouldAbort()) {
        resolve();
        return;
      }
      setTimeout(resolve, ms);
    });
  }

  // Probe vault folder before resolving assets so finalNoteBase matches both <Note>.md and assets/<Note>/
  async function resolveUniqueObsidianNoteBase(dirHandle, folder, safeNoteBase, chatId, duplicatePolicy = 'overwrite') {
    const segments = String(folder || '').split('/').filter(Boolean);
    const resolveTargetDir = async () => {
      let cur = dirHandle;
      for (const seg of segments) {
        try {
          cur = await cur.getDirectoryHandle(seg, { create: false });
        } catch (err) {
          if (err && err.name === 'NotFoundError') {
            return null;
          }
          throw err;
        }
      }
      return cur;
    };

    let targetDir = await resolveTargetDir();
    if (!targetDir) {
      return { finalNoteBase: safeNoteBase, isUpdate: false };
    }

    for (let attempt = 1; attempt <= 999; attempt++) {
      const candidate = attempt === 1 ? safeNoteBase : `${safeNoteBase} (${attempt})`;
      let fileHandle = null;
      try {
        fileHandle = await targetDir.getFileHandle(`${candidate}.md`, { create: false });
      } catch (err) {
        if (err && err.name === 'NotFoundError') {
          return { finalNoteBase: candidate, isUpdate: false };
        }
        throw err;
      }

      let headText = '';
      for (let readAttempt = 1; readAttempt <= 2; readAttempt++) {
        try {
          let freshHandle = fileHandle;
          if (readAttempt > 1) {
            const refreshedDir = await resolveTargetDir();
            if (!refreshedDir) {
              return { finalNoteBase: candidate, isUpdate: false };
            }
            targetDir = refreshedDir;
            try {
              freshHandle = await targetDir.getFileHandle(`${candidate}.md`, { create: false });
            } catch (reopenErr) {
              if (reopenErr && reopenErr.name === 'NotFoundError') {
                // File disappeared during transient retry; slot is now free, do not clear Vault binding
                return { finalNoteBase: candidate, isUpdate: false };
              }
              throw reopenErr;
            }
          }
          const file = await freshHandle.getFile();
          headText = await readFrontmatterHead(file);
          break;
        } catch (readErr) {
          if (isTransientFsError(readErr) && readAttempt < 2) {
            await delayWithAbort(150);
            continue;
          }
          if (isTransientFsError(readErr)) {
            console.warn('[AI Studio Enhancer] Skipping unreadable existing note during conflict probe:', `${candidate}.md`, readErr);
            headText = '';
            break;
          }
          throw readErr;
        }
      }

      const existingChatId = parseFrontmatterChatId(headText);
      if (chatId && existingChatId && existingChatId === chatId) {
        if (duplicatePolicy !== 'copy') {
          return { finalNoteBase: candidate, isUpdate: true };
        }
      }
    }
    return { finalNoteBase: `${safeNoteBase} (${Date.now()})`, isUpdate: false };
  }

  // Write assets first and the Markdown note last so Obsidian never indexes dangling links mid-write.
  // Retries transient File System Access errors (e.g. InvalidStateError) with fresh handles, isolates single-asset failures,
  // and best-effort cleans up newly created asset files if aborted or if the note write itself fails.
  async function writeObsidianBundleToVault(dirHandle, folder, finalNoteBase, markdown, assetEntries, options = {}) {
    const shouldAbort = options && typeof options.shouldAbort === 'function' ? options.shouldAbort : null;
    const onAssetWriteFailed = options && typeof options.onAssetWriteFailed === 'function' ? options.onAssetWriteFailed : null;
    const resolveMarkdown = options && typeof options.resolveMarkdown === 'function' ? options.resolveMarkdown : null;
    const isAborted = () => Boolean(shouldAbort && shouldAbort());
    if (isAborted()) return false;

    const createdFiles = [];
    const rollbackCreatedFiles = async () => {
      for (let i = createdFiles.length - 1; i >= 0; i--) {
        const { parentDir, fileName } = createdFiles[i];
        try {
          if (parentDir && typeof parentDir.removeEntry === 'function') {
            await parentDir.removeEntry(fileName);
          }
        } catch (e) {}
      }
      createdFiles.length = 0;
    };

    const ensureSubdir = async (root, relPath) => {
      let cur = root;
      const parts = String(relPath || '').split('/').filter(Boolean);
      for (const seg of parts) {
        if (isAborted()) return null;
        cur = await cur.getDirectoryHandle(seg, { create: true });
      }
      return cur;
    };

    const fileExists = async (dir, fileName) => {
      try {
        await dir.getFileHandle(fileName, { create: false });
        return true;
      } catch (e) {
        return !(e && e.name === 'NotFoundError');
      }
    };

    const writeFileWithRetry = async ({ relDir = '', fileName, data, trackCreated = false, maxAttempts = 3 }) => {
      let recordedCreation = false;
      let createdRecord = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (isAborted()) return { aborted: true, createdRecord };
        let writable = null;
        try {
          // Always resolve handles fresh from dirHandle on retry to recover from stale Chromium FileSystemAccess state
          const targetDir = await ensureSubdir(dirHandle, folder);
          if (!targetDir || isAborted()) return { aborted: true, createdRecord };
          const parentDir = relDir ? await ensureSubdir(targetDir, relDir) : targetDir;
          if (!parentDir || isAborted()) return { aborted: true, createdRecord };

          if (trackCreated && !recordedCreation) {
            const existedBefore = await fileExists(parentDir, fileName);
            const fileHandle = await parentDir.getFileHandle(fileName, { create: true });
            if (!existedBefore) {
              createdRecord = { parentDir, fileName };
              createdFiles.push(createdRecord);
              recordedCreation = true;
            }
            if (isAborted()) return { aborted: true, createdRecord };
            writable = await fileHandle.createWritable();
          } else {
            if (createdRecord) {
              createdRecord.parentDir = parentDir;
            }
            const fileHandle = await parentDir.getFileHandle(fileName, { create: true });
            if (isAborted()) return { aborted: true, createdRecord };
            writable = await fileHandle.createWritable();
          }

          await writable.write(data);
          await writable.close();
          writable = null;
          return { aborted: false, createdRecord };
        } catch (err) {
          if (writable) {
            try { await writable.abort(); } catch (e) {}
            writable = null;
          }
          if (isAborted()) return { aborted: true, createdRecord };
          if (isTransientFsError(err) && attempt < maxAttempts) {
            await delayWithAbort(150 * attempt, isAborted);
            continue;
          }
          throw err;
        }
      }
      return { aborted: true, createdRecord };
    };

    try {
      const failedAssetPaths = new Set();
      if (Array.isArray(assetEntries) && assetEntries.length > 0) {
        for (const entry of assetEntries) {
          if (isAborted()) {
            await rollbackCreatedFiles();
            return false;
          }
          const cleanPath = String(entry.path || '').replace(/^\/+/, '');
          const slashIdx = cleanPath.lastIndexOf('/');
          const relDir = slashIdx > 0 ? cleanPath.slice(0, slashIdx) : '';
          const fileName = slashIdx >= 0 ? cleanPath.slice(slashIdx + 1) : cleanPath;
          if (!fileName) continue;

          const createdCountBefore = createdFiles.length;
          try {
            const res = await writeFileWithRetry({
              relDir,
              fileName,
              data: entry.data,
              trackCreated: true,
              maxAttempts: 3
            });
            if (res.aborted || isAborted()) {
              await rollbackCreatedFiles();
              return false;
            }
          } catch (assetErr) {
            if (isAborted()) {
              await rollbackCreatedFiles();
              return false;
            }
            if (isFatalVaultError(assetErr)) {
              throw assetErr;
            }
            // Isolate single-asset write errors so the Markdown note and other assets still save cleanly
            console.warn('[AI Studio Enhancer] Skipped Obsidian asset write:', fileName, assetErr);
            failedAssetPaths.add(cleanPath);
            if (createdFiles.length > createdCountBefore) {
              const rec = createdFiles.pop();
              try {
                if (rec && rec.parentDir && typeof rec.parentDir.removeEntry === 'function') {
                  await rec.parentDir.removeEntry(rec.fileName);
                }
              } catch (e) {}
            }
            if (onAssetWriteFailed) {
              onAssetWriteFailed(entry, assetErr);
            }
          }
        }
      }

      if (isAborted()) {
        await rollbackCreatedFiles();
        return false;
      }

      const finalMarkdown =
        failedAssetPaths.size > 0 && resolveMarkdown
          ? resolveMarkdown(failedAssetPaths)
          : markdown;

      const noteRes = await writeFileWithRetry({
        relDir: '',
        fileName: `${finalNoteBase}.md`,
        data: finalMarkdown,
        trackCreated: false,
        maxAttempts: 3
      });
      if (noteRes.aborted || isAborted()) {
        await rollbackCreatedFiles();
        return false;
      }
      return true;
    } catch (err) {
      await rollbackCreatedFiles();
      throw err;
    }
  }

  // Safely write text to system clipboard with fallback
  async function writeToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (err) {
        console.warn('[AI Studio Enhancer] navigator.clipboard.writeText failed, falling back to textarea execCommand:', err);
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.setAttribute('readonly', '');
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const successful = document.execCommand('copy');
    document.body.removeChild(textarea);

    if (!successful) {
      throw new Error('Failed to copy Markdown content to clipboard.');
    }
  }

  // Build official Obsidian URI using RFC 3986 percent-encoding (%20 for spaces)
  // Supports both buildObsidianUri('open', [['vault', v], ['file', f]]) and legacy buildObsidianUri({ file, ... })
  function buildObsidianUri(actionOrParams, paramEntries) {
    let action = 'new';
    let entries = [];
    if (typeof actionOrParams === 'string') {
      action = actionOrParams || 'new';
      entries = Array.isArray(paramEntries) ? paramEntries : [];
    } else if (actionOrParams && typeof actionOrParams === 'object') {
      action = 'new';
      entries = Object.keys(actionOrParams).map((k) => [k, actionOrParams[k]]);
    }

    const query = entries
      .filter((entry) => Array.isArray(entry) && entry.length === 2 && entry[1] !== undefined && entry[1] !== null && entry[1] !== '')
      .map(([key, val]) => `${encodeURIComponent(String(key))}=${encodeURIComponent(String(val))}`)
      .join('&');
    return query ? `obsidian://${action}?${query}` : `obsidian://${action}`;
  }

  // Trigger Obsidian URI dispatch via hidden link click
  function triggerObsidianUri(uri) {
    const a = document.createElement('a');
    a.href = uri;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) {
        document.body.removeChild(a);
      }
    }, 150);
  }

  function replaceButtonContent(btn, node) {
    if (!btn || !node) return;
    if (typeof btn.replaceChildren === 'function') {
      btn.replaceChildren(node);
    } else {
      while (btn.firstChild) btn.removeChild(btn.firstChild);
      btn.appendChild(node);
    }
  }

  // Update Obsidian export button three-state UI (idle / spin-to-cancel / success) without innerHTML
  function setObsidianButtonState(state, tooltip) {
    const btn = document.getElementById(Utils.SELECTORS.id.obsidianButton);
    if (!btn) return;

    const strings = getStrings();
    const Markdown = global.__AIStudioEnhancer__.Markdown;
    const nextGroup = state === 'success' ? 'success' : state === 'loading' ? 'spin' : 'idle';
    const prevGroup = (btn.dataset && btn.dataset.aiseVisualGroup) || 'idle';

    btn.dataset.state = state;

    if (nextGroup === 'spin') {
      if (successResetTimer) {
        clearTimeout(successResetTimer);
        successResetTimer = null;
      }
      if (Utils && typeof Utils.hideTooltip === 'function') Utils.hideTooltip();
      if (Markdown && typeof Markdown.bindExportButtonInteractions === 'function') {
        Markdown.bindExportButtonInteractions(btn);
      }
      btn.classList.remove('is-success');
      btn.classList.add('is-loading');
      // Remove native title so the browser tooltip never overlaps the purple progress card
      if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
      btn.setAttribute('aria-label', strings.exportCancelAria);
      btn.setAttribute('aria-busy', 'true');
      if (prevGroup !== 'spin') {
        const spinnerNode = Markdown && typeof Markdown.createCancellableSpinnerNode === 'function'
          ? Markdown.createCancellableSpinnerNode()
          : createSvgIcon('obsidian');
        replaceButtonContent(btn, spinnerNode);
        if (btn.dataset) btn.dataset.aiseVisualGroup = 'spin';
      }
      return;
    }

    if (nextGroup === 'success') {
      btn.classList.remove('is-loading');
      btn.classList.add('is-success');
      const tip = tooltip || strings.obsidianSuccess;
      if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
      if (btn.dataset) btn.dataset.tooltip = tip;
      btn.setAttribute('aria-label', tip);
      btn.setAttribute('aria-busy', 'false');
      if (prevGroup !== 'success') {
        const checkNode = Markdown && typeof Markdown.createCheckIconNode === 'function'
          ? Markdown.createCheckIconNode()
          : createSvgIcon('check');
        replaceButtonContent(btn, checkNode);
        if (btn.dataset) btn.dataset.aiseVisualGroup = 'success';
      }
      return;
    }

    // Idle state
    btn.classList.remove('is-loading', 'is-success');
    const tip = tooltip || strings.obsidianIdle;
    if (typeof btn.removeAttribute === 'function') btn.removeAttribute('title');
    if (btn.dataset) btn.dataset.tooltip = tip;
    btn.setAttribute('aria-label', tip);
    btn.setAttribute('aria-busy', 'false');
    if (prevGroup !== 'idle') {
      replaceButtonContent(btn, createSvgIcon('obsidian'));
      if (btn.dataset) btn.dataset.aiseVisualGroup = 'idle';
    }
  }

  // Dismiss an active action toast cleanly
  function hideActionToast(id = 'aise-obsidian-action-toast', immediate = false) {
    const existingEntry = actionToasts.get(id);
    if (existingEntry && existingEntry.timer) {
      clearTimeout(existingEntry.timer);
    }
    actionToasts.delete(id);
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

  // Show a non-blocking high-z-index action toast above overlays and modals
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
      durationMs = 0
    } = options;
    if (!document.body || !message) return null;

    const strings = getStrings();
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
      ? createEl(
          'span',
          { className: 'aise-action-toast-icon', attrs: { 'aria-hidden': 'true' } },
          createSvgIcon(iconName, { width: '16', height: '16' })
        )
      : null;

    const closeBtn = createEl(
      'button',
      {
        className: 'aise-action-toast-close',
        attrs: {
          type: 'button',
          title: strings.closeTitle,
          'aria-label': strings.closeTitle
        }
      },
      createSvgIcon('close', { width: '13', height: '13' })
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
        createEl('div', { className: 'aise-action-toast-title', text: message })
      ];
      if (subMessage) {
        compactBodyChildren.push(
          createEl('div', {
            className: 'aise-action-toast-sub',
            text: subMessage,
            attrs: { title: subMessage }
          })
        );
      }
      rootChildren.push(createEl('div', { className: 'aise-action-toast-body' }, compactBodyChildren));
      const rightChildren = [];
      normalizedActions.forEach((act) => {
        const btnClass =
          act.variant === 'primary'
            ? 'aise-action-toast-btn is-primary'
            : act.variant === 'outlined'
              ? 'aise-action-toast-btn is-outlined'
              : 'aise-action-toast-btn is-secondary';
        const btn = createEl('button', {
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
      rootChildren.push(createEl('div', { className: 'aise-action-toast-right' }, rightChildren));
    } else if (isCapsule) {
      toastClasses.push('is-capsule');
      if (normalizedActions.length === 1) {
        toastClasses.push('has-action');
      }
      if (iconEl) rootChildren.push(iconEl);
      rootChildren.push(
        createEl('span', {
          className: 'aise-action-toast-title',
          text: message,
          attrs: { title: message }
        })
      );
      if (normalizedActions.length === 1) {
        const act = normalizedActions[0];
        rootChildren.push(
          createEl('span', {
            className: 'aise-action-toast-sep',
            attrs: { 'aria-hidden': 'true' }
          })
        );
        const capsuleBtn = createEl('button', {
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
        createEl('div', { className: 'aise-action-toast-title', text: message })
      ];
      if (subMessage) {
        bodyChildren.push(createEl('div', { className: 'aise-action-toast-sub', text: subMessage }));
      }
      rootChildren.push(
        createEl('div', { className: 'aise-action-toast-top' }, [
          iconEl,
          createEl('div', { className: 'aise-action-toast-body' }, bodyChildren),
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
          const leftBtn = createEl('button', {
            className: `aise-action-toast-btn ${leftVariantClass}`,
            text: leftAction.label,
            attrs: { type: 'button' }
          });
          leftBtn.addEventListener('click', () => {
            leftAction.onClick(() => hideActionToast(id));
          });
          footerChildren.push(leftBtn);
        } else if (hasLinkClick) {
          const linkBtn = createEl(
            'button',
            {
              className: 'aise-action-toast-link',
              attrs: { type: 'button' }
            },
            [
              createEl('span', { text: linkText }),
              createSvgIcon('externalLink', { width: '11', height: '11' })
            ]
          );
          linkBtn.addEventListener('click', () => onLinkClick());
          footerChildren.push(linkBtn);
        } else {
          footerChildren.push(createEl('span'));
        }

        if (normalizedActions.length > 0) {
          const actionButtons = normalizedActions.map((act) => {
            const btnClass =
              act.variant === 'primary'
                ? 'aise-action-toast-btn is-primary'
                : act.variant === 'outlined'
                  ? 'aise-action-toast-btn is-outlined'
                  : 'aise-action-toast-btn is-secondary';
            const btn = createEl('button', {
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
          footerChildren.push(createEl('div', { className: 'aise-action-toast-actions' }, actionButtons));
        }

        rootChildren.push(createEl('div', { className: 'aise-action-toast-footer' }, footerChildren));
      }
    }

    const toastEl = createEl(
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

  function showObsidianSavedToast({ pathLabel = '', isUpdate = false, onOpen } = {}) {
    hideActionToast('aise-obsidian-fallback-toast', true);
    hideActionToast('aise-obsidian-unsupported-toast', true);
    hideActionToast('aise-export-warning-toast', true);
    hideActionToast('aise-no-data-toast', true);
    const strings = getStrings();
    return showActionToast({
      id: 'aise-obsidian-saved-toast',
      tone: 'success',
      layout: 'compact',
      iconName: 'check',
      message: isUpdate
        ? strings.obsidianUpdatedTitle
        : strings.obsidianSavedTitle,
      subMessage: pathLabel || '',
      durationMs: 6000,
      actions: typeof onOpen === 'function'
        ? [
            {
              label: strings.obsidianOpenInApp,
              variant: 'primary',
              onClick: (dismiss) => {
                dismiss();
                onOpen();
              }
            }
          ]
        : []
    });
  }

  function showObsidianFallbackToast({ reason = 'unknown', onRetry, onZipOnce, onAlwaysZip } = {}) {
    hideActionToast('aise-obsidian-saved-toast', true);
    hideActionToast('aise-obsidian-unsupported-toast', true);
    hideActionToast('aise-export-warning-toast', true);
    hideActionToast('aise-no-data-toast', true);
    const strings = getStrings();
    const reasonMap = {
      unsupported: strings.obsidianFallbackReasonUnsupported,
      security: strings.obsidianFallbackReasonSecurity,
      not_found: strings.obsidianFallbackReasonNotFound,
      not_allowed: strings.obsidianFallbackReasonNotAllowed,
      abort: strings.obsidianFallbackReasonAbort,
      unknown: strings.obsidianFallbackReasonUnknown
    };
    const titleMessage = reasonMap[reason] || strings.obsidianFallbackReasonUnknown;

    return showActionToast({
      id: 'aise-obsidian-fallback-toast',
      iconName: 'warningTriangle',
      tone: 'warning',
      message: titleMessage,
      subMessage: strings.obsidianFallbackSubMessage,
      linkText: strings.obsidianFallbackLearnMore,
      onLinkClick: () => {
        try {
          if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id && typeof chrome.runtime.sendMessage === 'function') {
            chrome.runtime.sendMessage({ type: 'OPEN_OBSIDIAN_GUIDE', reason }, () => {
              void chrome.runtime.lastError;
            });
          }
        } catch (e) {}
      },
      durationMs: 0,
      actions:
        reason === 'unknown' && typeof onRetry === 'function'
          ? [
              ...(typeof onZipOnce === 'function'
                ? [
                    {
                      label: strings.obsidianFallbackZipOnce,
                      variant: 'outlined',
                      onClick: (dismiss) => {
                        dismiss();
                        onZipOnce();
                      }
                    }
                  ]
                : []),
              {
                label: strings.obsidianFallbackRetry,
                variant: 'primary',
                onClick: (dismiss) => {
                  dismiss();
                  onRetry();
                }
              }
            ]
          : [
              ...(typeof onAlwaysZip === 'function'
                ? [
                    {
                      label: strings.obsidianFallbackAlwaysZip,
                      variant: 'outlined',
                      onClick: (dismiss) => {
                        dismiss();
                        onAlwaysZip();
                      }
                    }
                  ]
                : []),
              ...(typeof onZipOnce === 'function'
                ? [
                    {
                      label: strings.obsidianFallbackZipOnce,
                      variant: 'primary',
                      onClick: (dismiss) => {
                        dismiss();
                        onZipOnce();
                      }
                    }
                  ]
                : [])
            ]
    });
  }

  function showNoDataToast(accent = 'obsidian') {
    hideActionToast('aise-obsidian-saved-toast', true);
    hideActionToast('aise-obsidian-fallback-toast', true);
    hideActionToast('aise-obsidian-unsupported-toast', true);
    hideActionToast('aise-export-warning-toast', true);
    const strings = getStrings();
    return showActionToast({
      id: 'aise-no-data-toast',
      tone: 'warning',
      accent: accent === 'zip' ? 'zip' : 'obsidian',
      iconName: 'warningTriangle',
      message: strings.noDataToastTitle,
      subMessage: strings.noDataToastSub,
      durationMs: 6000,
      actions: [
        {
          label: strings.exportWarnRefreshBtn,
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

  function showObsidianUnsupportedZipToast() {
    hideActionToast('aise-obsidian-saved-toast', true);
    hideActionToast('aise-obsidian-fallback-toast', true);
    hideActionToast('aise-export-warning-toast', true);
    hideActionToast('aise-no-data-toast', true);
    const strings = getStrings();
    return showActionToast({
      id: 'aise-obsidian-unsupported-toast',
      tone: 'neutral',
      iconName: 'vaultDoor',
      message: strings.obsidianDirectWriteUnsupportedToast,
      durationMs: 6000
    });
  }

  // Show Material Design 3 interactive modal for Obsidian export (full or 3-layer forced fallback)
  function showObsidianModal(options = {}) {
    const {
      mode = 'full',
      title = '',
      defaultFolder = 'AI Studio',
      historyFolders = [],
      vaultName = '',
      bundleAssets = true,
      zipFallback = false,
      isDirectSupported = true,
      duplicatePolicy = 'overwrite',
      initialHandle = null,
      initialPermState = 'none',
      onProbeConflict,
      onPickVault,
      onRequestPermission,
      onSwitchToZipOnce,
      onSwitchToAlwaysZip,
      onConfirm,
      onCancel
    } = options;
    const strings = getStrings();
    const isFallbackMode = mode === 'fallback';

    if (typeof activeModalCloser === 'function') {
      activeModalCloser();
    }
    const existing = document.getElementById('enhancer-obsidian-modal');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    hideActionToast('aise-obsidian-fallback-toast');

    let isBundle = isFallbackMode ? true : !!bundleAssets;
    let isZip = isFallbackMode ? false : (!!zipFallback || (!isDirectSupported && isBundle));
    let stagedHandle = initialHandle || null;
    let permState = initialPermState || (stagedHandle ? 'prompt' : 'none');
    let isBusy = false;

    const defaultPolicy = duplicatePolicy === 'copy' ? 'copy' : 'overwrite';
    let primaryPolicy = defaultPolicy;
    let altPolicy = defaultPolicy === 'copy' ? 'overwrite' : 'copy';
    let conflictState = { status: 'none' };
    let probeSeq = 0;
    let probeTimer = null;

    let titleInput = null;
    let folderInput = null;
    let vaultInput = null;
    let bundleCheckbox = null;
    let setDefaultCheckbox = null;

    if (!isFallbackMode) {
      titleInput = createEl('input', {
        id: 'enhancer-input-title',
        className: 'enhancer-modal-input',
        attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off' }
      });
      titleInput.value = title || '';

      folderInput = createEl('input', {
        id: 'enhancer-input-folder',
        className: 'enhancer-modal-input',
        attrs: {
          type: 'text',
          placeholder: strings.obsidianModalFolderPlaceholder,
          spellcheck: 'false',
          autocomplete: 'off'
        }
      });
      folderInput.value = defaultFolder || 'AI Studio';

      vaultInput = createEl('input', {
        id: 'enhancer-input-vault',
        className: 'enhancer-modal-input',
        attrs: {
          type: 'text',
          placeholder: strings.obsidianVaultDesc,
          spellcheck: 'false',
          autocomplete: 'off'
        }
      });
      vaultInput.value = vaultName || '';

      bundleCheckbox = createEl('input', {
        id: 'enhancer-input-bundle',
        className: 'enhancer-modal-checkbox',
        attrs: { type: 'checkbox' }
      });
      bundleCheckbox.checked = isBundle;

      setDefaultCheckbox = createEl('input', {
        id: 'enhancer-input-setdefault',
        className: 'enhancer-modal-checkbox',
        attrs: { type: 'checkbox' }
      });
    }

    const vaultBoxValue = createEl('span', { className: 'enhancer-modal-vault-text' });
    const vaultActionBtn = createEl('button', {
      className: 'enhancer-modal-vault-action-btn',
      attrs: { type: 'button' }
    });
    const vaultBox = createEl('div', { className: 'enhancer-modal-input-box enhancer-modal-vault-box' }, [
      createSvgIcon('vaultDoor', { width: '16', height: '16' }),
      vaultInput,
      vaultBoxValue,
      vaultActionBtn
    ]);

    const conflictHintText = createEl('span', { className: 'enhancer-modal-conflict-text' });
    const conflictHint = createEl('div', { className: 'enhancer-modal-conflict-hint is-hidden' }, [
      createSvgIcon('infoCircle', { width: '14', height: '14' }),
      conflictHintText
    ]);

    const closeBtn = createEl(
      'button',
      {
        className: 'enhancer-modal-close',
        attrs: { type: 'button', 'aria-label': strings.closeTitle }
      },
      createSvgIcon('close')
    );

    const altActionBtn = createEl('button', {
      className: 'enhancer-modal-btn enhancer-modal-btn-secondary is-hidden',
      attrs: { type: 'button' }
    });

    const cancelBtn = createEl('button', {
      className: 'enhancer-modal-btn enhancer-modal-btn-secondary',
      text: strings.cancelBtn,
      attrs: { type: 'button' }
    });

    const confirmBtn = createEl('button', {
      className: 'enhancer-modal-btn enhancer-modal-btn-confirm',
      text: strings.confirmExportBtn,
      attrs: { type: 'button' }
    });

    const getLiveValues = () => {
      if (isFallbackMode) {
        return {
          title: title || '',
          folder: defaultFolder || 'AI Studio',
          vaultName: vaultName || ''
        };
      }
      return {
        title: titleInput ? titleInput.value.trim() || title : title,
        folder: folderInput ? folderInput.value.trim() || 'AI Studio' : 'AI Studio',
        vaultName: vaultInput ? vaultInput.value.trim() : ''
      };
    };

    const updateConflictHintUI = () => {
      if (conflictState.status === 'same_chat') {
        conflictHintText.textContent = strings.obsidianConflictSameChatHint;
        conflictHint.title = conflictState.matchedFilename || '';
        conflictHint.classList.remove('is-hidden');
      } else if (conflictState.status === 'name_collision') {
        conflictHintText.textContent = strings.obsidianConflictNameCollisionHint;
        conflictHint.title = conflictState.copyFilename || '';
        conflictHint.classList.remove('is-hidden');
      } else {
        conflictHintText.textContent = '';
        conflictHint.title = '';
        conflictHint.classList.add('is-hidden');
      }
    };

    const footerRight = createEl('div', { className: 'enhancer-modal-footer-right' }, [cancelBtn, confirmBtn]);
    const modalFooter = createEl('div', { className: 'enhancer-modal-footer' }, [altActionBtn, footerRight]);

    const updateFooterButtons = () => {
      if (isBundle && isZip) {
        altActionBtn.classList.add('is-hidden');
        modalFooter.classList.remove('has-alt-action');
        primaryPolicy = defaultPolicy;
        altPolicy = defaultPolicy === 'copy' ? 'overwrite' : 'copy';
        confirmBtn.textContent = strings.obsidianModalExportZip;
        return;
      }

      if (conflictState.status === 'same_chat') {
        if (defaultPolicy === 'copy') {
          primaryPolicy = 'copy';
          altPolicy = 'overwrite';
          confirmBtn.textContent = strings.obsidianModalBtnSaveCopy;
          altActionBtn.textContent = strings.obsidianModalBtnUpdateAlt;
        } else {
          primaryPolicy = 'overwrite';
          altPolicy = 'copy';
          confirmBtn.textContent = strings.obsidianModalBtnUpdate;
          altActionBtn.textContent = strings.obsidianModalBtnSaveCopy;
        }
        altActionBtn.classList.remove('is-hidden');
        modalFooter.classList.add('has-alt-action');
        return;
      }

      altActionBtn.classList.add('is-hidden');
      modalFooter.classList.remove('has-alt-action');
      primaryPolicy = defaultPolicy;
      altPolicy = defaultPolicy === 'copy' ? 'overwrite' : 'copy';
      confirmBtn.textContent = strings.confirmExportBtn;
    };

    let vaultLabelEl = null;

    const updateVaultFieldUI = () => {
      vaultBox.classList.remove('is-bound');
      if (vaultInput) vaultInput.classList.add('is-hidden');
      vaultBoxValue.classList.add('is-hidden');
      vaultActionBtn.classList.add('is-hidden');

      if (!isBundle) {
        if (!isZip && stagedHandle && permState !== 'denied') {
          vaultBox.classList.add('is-bound');
          vaultBoxValue.textContent = stagedHandle.name;
          vaultBoxValue.title = stagedHandle.name;
          vaultBoxValue.classList.remove('is-hidden', 'is-placeholder');
          vaultActionBtn.textContent = strings.obsidianModalChangeFolder;
          vaultActionBtn.dataset.action = 'pick';
          vaultActionBtn.classList.remove('is-hidden');
        } else if (vaultInput) {
          vaultInput.classList.remove('is-hidden');
        }
      } else if (isZip) {
        vaultBox.classList.add('is-bound');
        vaultBoxValue.textContent = strings.obsidianModalZipStatus;
        vaultBoxValue.title = strings.obsidianModalZipStatus;
        vaultBoxValue.classList.remove('is-hidden', 'is-placeholder');
        if (isDirectSupported) {
          vaultActionBtn.textContent = strings.obsidianVaultRestoreBtn;
          vaultActionBtn.dataset.action = 'restore';
          vaultActionBtn.classList.remove('is-hidden');
        }
      } else if (stagedHandle && permState !== 'denied') {
        vaultBox.classList.add('is-bound');
        vaultBoxValue.textContent = stagedHandle.name;
        vaultBoxValue.title = stagedHandle.name;
        vaultBoxValue.classList.remove('is-hidden', 'is-placeholder');
        vaultActionBtn.textContent = strings.obsidianModalChangeFolder;
        vaultActionBtn.dataset.action = 'pick';
        vaultActionBtn.classList.remove('is-hidden');
      } else {
        vaultBoxValue.textContent = strings.obsidianModalSelectVaultPlaceholder;
        vaultBoxValue.title = '';
        vaultBoxValue.classList.remove('is-hidden');
        vaultBoxValue.classList.add('is-placeholder');
        vaultActionBtn.textContent = strings.obsidianModalPickFolder;
        vaultActionBtn.dataset.action = 'pick';
        vaultActionBtn.classList.remove('is-hidden');
      }

      if (vaultLabelEl) {
        const showingVaultInput = !isBundle && !(!isZip && stagedHandle && permState !== 'denied');
        if (showingVaultInput) {
          vaultLabelEl.setAttribute('for', 'enhancer-input-vault');
        } else {
          vaultLabelEl.removeAttribute('for');
        }
      }

      const missingDirectHandle = isBundle && !isZip && (!stagedHandle || permState === 'denied');
      confirmBtn.disabled = isBusy || missingDirectHandle;
      altActionBtn.disabled = isBusy || missingDirectHandle;
      updateFooterButtons();
    };

    const modalHeader = createEl('div', { className: 'enhancer-modal-header' }, [
      createEl('div', { className: 'enhancer-modal-brand' }, [
        createEl('span', { className: 'enhancer-modal-icon' }, createSvgIcon('obsidian', { width: '18', height: '18' })),
        createEl('span', {
          id: 'enhancer-modal-title',
          className: 'enhancer-modal-title',
          text: isFallbackMode ? strings.obsidianModalTitleForced : strings.obsidianModalTitle
        })
      ]),
      closeBtn
    ]);

    let closed = false;
    let focusTimer = null;
    let chipButtons = [];

    const syncActiveFolderChip = () => {
      if (!folderInput || chipButtons.length === 0) return;
      const current = folderInput.value.trim().toLowerCase();
      chipButtons.forEach((chip) => {
        const target = (chip.dataset.folder || '').trim().toLowerCase();
        chip.classList.toggle('is-active', Boolean(current && target === current));
      });
    };

    const runConflictProbeNow = async () => {
      if (closed) return;
      if (
        isFallbackMode ||
        isZip ||
        !stagedHandle ||
        permState !== 'granted' ||
        typeof onProbeConflict !== 'function'
      ) {
        ++probeSeq;
        conflictState = { status: 'none' };
        updateConflictHintUI();
        updateFooterButtons();
        return;
      }

      const seq = ++probeSeq;
      const live = getLiveValues();
      try {
        const res = await onProbeConflict({
          dirHandle: stagedHandle,
          folder: live.folder,
          title: live.title
        });
        if (closed || seq !== probeSeq) return;
        conflictState = res && res.status ? res : { status: 'none' };
      } catch (err) {
        if (closed || seq !== probeSeq) return;
        conflictState = { status: 'none' };
      }
      updateConflictHintUI();
      updateFooterButtons();
    };

    const scheduleConflictProbe = (immediate = false) => {
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      if (immediate) {
        runConflictProbeNow();
        return;
      }
      probeTimer = setTimeout(() => {
        probeTimer = null;
        runConflictProbeNow();
      }, 180);
    };

    const bodyChildren = [];
    if (!isFallbackMode) {
      const seenFolders = new Set();
      const foldersToDisplay = [defaultFolder, ...(Array.isArray(historyFolders) ? historyFolders : [])]
        .map((f) => (typeof f === 'string' ? f.trim() : ''))
        .filter((f) => {
          if (!f) return false;
          const key = f.toLowerCase();
          if (seenFolders.has(key)) return false;
          seenFolders.add(key);
          return true;
        })
        .slice(0, 5);

      let chipsRow = null;
      if (foldersToDisplay.length > 1) {
        chipButtons = foldersToDisplay.map((f) => {
          const chip = createEl('button', {
            className: 'enhancer-modal-chip',
            text: f,
            attrs: { type: 'button', title: f },
            dataset: { folder: f }
          });
          chip.addEventListener('click', () => {
            const target = chip.dataset.folder;
            if (target && folderInput) {
              folderInput.value = target;
              syncActiveFolderChip();
              scheduleConflictProbe(true);
              folderInput.focus();
            }
          });
          return chip;
        });

        chipsRow = createEl('div', { className: 'enhancer-modal-chips-row' }, [
          createEl('div', { className: 'enhancer-modal-chips-list' }, chipButtons)
        ]);
      }

      bodyChildren.push(
        createEl('div', { className: 'enhancer-modal-field' }, [
          createEl('label', {
            className: 'enhancer-modal-label',
            text: strings.obsidianModalTitleLabel,
            attrs: { for: 'enhancer-input-title' }
          }),
          createEl('div', { className: 'enhancer-modal-input-box' }, [
            createSvgIcon('modalFile', { width: '16', height: '16' }),
            titleInput
          ])
        ]),
        createEl('div', { className: 'enhancer-modal-field', style: { marginTop: '14px' } }, [
          createEl('label', {
            className: 'enhancer-modal-label',
            text: strings.obsidianModalFolderLabel,
            attrs: { for: 'enhancer-input-folder' }
          }),
          createEl('div', { className: 'enhancer-modal-input-box' }, [
            createSvgIcon('modalFolder', { width: '16', height: '16' }),
            folderInput
          ])
        ]),
        chipsRow
      );
    }

    if (!isFallbackMode) {
      vaultLabelEl = createEl('label', {
        className: 'enhancer-modal-label',
        text: strings.obsidianVaultTitle,
        attrs: { for: isBundle ? undefined : 'enhancer-input-vault' }
      });
    }

    const vaultLabelRow = isFallbackMode
      ? createEl('div', { className: 'enhancer-modal-label-row' }, [
          createEl('span', { className: 'enhancer-modal-label', text: strings.obsidianVaultTitle })
        ])
      : createEl('div', { className: 'enhancer-modal-label-row' }, [
          vaultLabelEl,
          createEl('label', { className: 'enhancer-modal-inline-check' }, [
            bundleCheckbox,
            createEl('span', { text: strings.obsidianModalIncludeAtt })
          ])
        ]);

    bodyChildren.push(
      createEl(
        'div',
        {
          className: 'enhancer-modal-field',
          style: isFallbackMode ? undefined : { marginTop: '14px' }
        },
        [vaultLabelRow, vaultBox]
      ),
      conflictHint
    );

    if (!isFallbackMode && setDefaultCheckbox) {
      bodyChildren.push(
        createEl('label', { className: 'enhancer-modal-checkbox-row' }, [
          setDefaultCheckbox,
          createEl('span', { className: 'enhancer-modal-checkbox-label', text: strings.obsidianModalSetDefault })
        ])
      );
    }

    const modalBody = createEl('div', { className: 'enhancer-modal-body' }, bodyChildren);

    const modalCard = createEl(
      'div',
      {
        className: 'enhancer-modal-card',
        attrs: {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'enhancer-modal-title',
          tabindex: '-1'
        }
      },
      [modalHeader, modalBody, modalFooter]
    );

    const overlay = createEl('div', { id: 'enhancer-obsidian-modal', className: 'enhancer-modal-overlay' }, modalCard);
    document.body.appendChild(overlay);
    syncActiveFolderChip();
    updateVaultFieldUI();
    updateConflictHintUI();
    scheduleConflictProbe(true);

    const closeModal = () => {
      if (closed) return;
      closed = true;
      if (activeModalCloser === closeModal) {
        activeModalCloser = null;
      }
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      if (focusTimer) {
        clearTimeout(focusTimer);
        focusTimer = null;
      }
      probeSeq++;
      document.removeEventListener('keydown', handleKeyDown);
      overlay.classList.add('is-closing');
      setTimeout(() => {
        if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
      }, 180);
    };
    activeModalCloser = closeModal;

    const isMacPlatform = () => {
      if (typeof navigator === 'undefined') return false;
      const uaPlatform = navigator.userAgentData && navigator.userAgentData.platform;
      if (typeof uaPlatform === 'string' && uaPlatform) {
        return uaPlatform.toLowerCase().includes('mac');
      }
      return /mac/i.test(navigator.platform || navigator.userAgent || '');
    };

    const showFallbackToastFromModal = (reason = 'unknown') => {
      showObsidianFallbackToast({
        reason,
        onZipOnce: () => {
          const live = getLiveValues();
          closeModal();
          if (onSwitchToZipOnce) onSwitchToZipOnce(live);
        },
        onAlwaysZip: () => {
          const live = getLiveValues();
          closeModal();
          if (onSwitchToAlwaysZip) onSwitchToAlwaysZip(live);
        }
      });
    };

    if (titleInput) {
      titleInput.addEventListener('input', () => {
        scheduleConflictProbe(false);
      });
    }

    if (folderInput) {
      folderInput.addEventListener('input', () => {
        syncActiveFolderChip();
        scheduleConflictProbe(false);
      });
    }

    if (bundleCheckbox) {
      bundleCheckbox.addEventListener('change', () => {
        isBundle = bundleCheckbox.checked;
        if (!isBundle) {
          hideActionToast('aise-obsidian-fallback-toast');
          if (!isDirectSupported && !zipFallback) {
            isZip = false;
          }
        } else if (!isDirectSupported) {
          isZip = true;
        }
        updateVaultFieldUI();
        scheduleConflictProbe(true);
      });
    }

    const runVaultPicker = async ({ exitZipOnPick = false } = {}) => {
      if (typeof onPickVault !== 'function') return;
      const hadValidBoundVault = Boolean(stagedHandle && permState !== 'denied');
      let pickedNewVault = false;
      isBusy = true;
      updateVaultFieldUI();
      try {
        const result = await onPickVault();
        if (closed) return;
        const pickedHandle = result && result.kind === 'directory' ? result : (result && result.handle) || null;
        if (pickedHandle) {
          stagedHandle = pickedHandle;
          permState = 'granted';
          pickedNewVault = true;
          conflictState = { status: 'none' };
          updateConflictHintUI();
          if (exitZipOnPick) {
            isZip = false;
          }
          hideActionToast('aise-obsidian-fallback-toast', true);
        } else {
          const reason = (result && result.reason) || 'unknown';
          if (reason === 'abort') {
            if (!hadValidBoundVault && isMacPlatform()) {
              showFallbackToastFromModal('abort');
            }
          } else {
            showFallbackToastFromModal(reason);
          }
        }
      } catch (err) {
        if (!closed) {
          const name = err && err.name;
          if (name === 'AbortError') {
            if (!hadValidBoundVault && isMacPlatform()) {
              showFallbackToastFromModal('abort');
            }
          } else {
            const reason =
              name === 'SecurityError' ? 'security' :
              name === 'NotAllowedError' ? 'not_allowed' :
              'unknown';
            showFallbackToastFromModal(reason);
          }
        }
      } finally {
        isBusy = false;
        if (!closed) {
          updateVaultFieldUI();
          if (pickedNewVault) {
            scheduleConflictProbe(true);
          }
        }
      }
    };

    vaultActionBtn.addEventListener('click', async () => {
      if (isBusy) return;
      if (vaultActionBtn.dataset.action === 'restore') {
        if (stagedHandle && permState !== 'denied') {
          isZip = false;
          hideActionToast('aise-obsidian-fallback-toast', true);
          updateVaultFieldUI();
          scheduleConflictProbe(true);
          return;
        }
        await runVaultPicker({ exitZipOnPick: true });
        return;
      }
      await runVaultPicker();
    });

    const handleConfirm = async (chosenPolicy = primaryPolicy) => {
      if (confirmBtn.disabled || isBusy) return;
      const effectivePolicy = chosenPolicy === 'copy' ? 'copy' : 'overwrite';
      let effectiveHandle = !isZip ? stagedHandle : null;

      if (!isZip && stagedHandle && permState !== 'granted') {
        if (typeof onRequestPermission === 'function') {
          isBusy = true;
          updateVaultFieldUI();
          try {
            const granted = await onRequestPermission(stagedHandle);
            if (closed) return;
            if (!granted) {
              const vaultStore = State && State.ObsidianVault;
              const nextState = vaultStore && typeof vaultStore.getPermissionState === 'function'
                ? await vaultStore.getPermissionState(stagedHandle)
                : 'denied';
              if (closed) return;
              permState = nextState === 'prompt' ? 'prompt' : 'denied';
              isBusy = false;
              if (isBundle) {
                updateVaultFieldUI();
                showFallbackToastFromModal('not_allowed');
                return;
              }
              effectiveHandle = null;
            } else {
              permState = 'granted';
              effectiveHandle = stagedHandle;
            }
          } catch (err) {
            isBusy = false;
            if (closed) return;
            if (isBundle) {
              updateVaultFieldUI();
              showFallbackToastFromModal('not_allowed');
              return;
            }
            effectiveHandle = null;
          }
          isBusy = false;
        } else if (!isBundle) {
          effectiveHandle = null;
        }
      }

      const live = getLiveValues();
      const dontAskAgain = setDefaultCheckbox ? setDefaultCheckbox.checked : false;
      hideActionToast('aise-obsidian-fallback-toast');
      closeModal();
      if (onConfirm) {
        onConfirm({
          folder: live.folder,
          title: live.title,
          vaultName: live.vaultName,
          bundleAssets: isBundle,
          zipFallback: isZip,
          duplicatePolicy: effectivePolicy,
          dontAskAgain,
          setAsDefault: dontAskAgain,
          dirHandle: effectiveHandle
        });
      }
    };

    const handleCancel = () => {
      hideActionToast('aise-obsidian-fallback-toast');
      closeModal();
      if (onCancel) onCancel();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      } else if (e.key === 'Tab') {
        const focusables = typeof modalCard.querySelectorAll === 'function'
          ? Array.from(modalCard.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'))
              .filter((el) => !el.classList || !el.classList.contains('is-hidden'))
          : [];
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          const activeEl = document.activeElement;
          if (e.shiftKey) {
            if (!modalCard.contains(activeEl) || activeEl === first || activeEl === modalCard) {
              e.preventDefault();
              last.focus();
            }
          } else if (!modalCard.contains(activeEl) || activeEl === last) {
            e.preventDefault();
            first.focus();
          }
        }
      } else if (e.key === 'Enter') {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.target && typeof modalCard.contains === 'function' && !modalCard.contains(e.target)) {
          return;
        }
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        const inputType = e.target && typeof e.target.getAttribute === 'function'
          ? (e.target.getAttribute('type') || '').toLowerCase()
          : '';
        if (tag === 'button' || tag === 'a' || tag === 'textarea' || (tag === 'input' && inputType === 'checkbox')) {
          return;
        }
        if (confirmBtn.disabled || isBusy) {
          return;
        }
        e.preventDefault();
        handleConfirm(primaryPolicy);
      }
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        handleCancel();
      }
    });

    closeBtn.addEventListener('click', handleCancel);
    cancelBtn.addEventListener('click', handleCancel);
    confirmBtn.addEventListener('click', () => handleConfirm(primaryPolicy));
    altActionBtn.addEventListener('click', () => handleConfirm(altPolicy));

    document.addEventListener('keydown', handleKeyDown);

    const focusModalContainer = () => {
      if (closed) return;
      if (typeof modalCard.contains === 'function' && modalCard.contains(document.activeElement)) {
        return;
      }
      try {
        modalCard.focus({ preventScroll: true });
      } catch (err) {
        modalCard.focus();
      }
    };

    focusModalContainer();
    focusTimer = setTimeout(() => {
      focusTimer = null;
      focusModalContainer();
    }, 60);
  }

  // Immediately abort any running Obsidian export and dismiss open Obsidian modal/toast
  function abortActiveExport() {
    exportEpoch += 1;
    if (successResetTimer) {
      clearTimeout(successResetTimer);
      successResetTimer = null;
    }
    if (typeof activeModalCloser === 'function') {
      activeModalCloser();
    }
    hideActionToast('aise-obsidian-fallback-toast', true);
    hideActionToast('aise-export-warning-toast', true);
    hideActionToast('aise-no-data-toast', true);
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
    const Markdown = global.__AIStudioEnhancer__.Markdown;
    if (Markdown && typeof Markdown.hideExportProgressCard === 'function') {
      Markdown.hideExportProgressCard({ clearState: true, target: 'obsidian' });
    }
    setObsidianButtonState('idle');
    return hadActive;
  }

  function isCurrentlyExporting() {
    return Boolean(activeExport || isPreparingExport);
  }

  // Handle vault write failure: clear handle/dir name only when binding is genuinely invalid, then offer Retry / ZIP fallback
  async function handleVaultWriteFailure(settings, exportContext = {}, { reason = 'unknown', clearBinding = false, retryOptions = null } = {}) {
    const isIncognito = typeof chrome !== 'undefined' && Boolean(chrome.extension && chrome.extension.inIncognitoContext);
    const vaultStore = State && State.ObsidianVault;
    if (clearBinding) {
      try {
        if (vaultStore && typeof vaultStore.clearHandle === 'function') {
          await vaultStore.clearHandle();
        }
      } catch (e) {}
      if (!isIncognito) {
        await new Promise((resolve) => {
          saveExportSettings({ obsidianVaultDirName: '' }, resolve);
        });
      }
    }

    const originUrl = typeof exportContext.startUrl === 'string' && exportContext.startUrl
      ? exportContext.startUrl
      : (typeof window !== 'undefined' && window.location ? window.location.href : '');
    const isSameOriginRoute = () =>
      !originUrl || typeof window === 'undefined' || !window.location || window.location.href === originUrl;

    showObsidianFallbackToast({
      reason,
      onRetry:
        reason === 'unknown' && retryOptions
          ? async () => {
              if (!isSameOriginRoute()) return;
              let nextHandle = retryOptions.vaultHandle || null;
              if (vaultStore && typeof vaultStore.getHandle === 'function') {
                try {
                  const freshHandle = await vaultStore.getHandle();
                  if (freshHandle && typeof vaultStore.getPermissionState === 'function') {
                    const perm = await vaultStore.getPermissionState(freshHandle);
                    if (perm === 'granted') {
                      nextHandle = freshHandle;
                    }
                  }
                } catch (e) {}
              }
              if (!isSameOriginRoute()) return;
              exportToObsidian({ ...retryOptions, vaultHandle: nextHandle });
            }
          : undefined,
      onZipOnce: () => {
        if (!isSameOriginRoute()) return;
        exportToObsidian({
          title: exportContext.title,
          folder: exportContext.folder,
          bundleAssets: true,
          zipFallback: true,
          forceZipOnce: true
        });
      },
      onAlwaysZip: async () => {
        if (!isSameOriginRoute()) return;
        const nextUpdate = {
          obsidianBundleAssets: true,
          obsidianZipFallback: true
        };
        if (clearBinding && !isIncognito) {
          nextUpdate.obsidianVaultDirName = '';
        }
        await new Promise((resolve) => saveExportSettings(nextUpdate, resolve));
        if (!isSameOriginRoute()) return;
        exportToObsidian({
          title: exportContext.title,
          folder: exportContext.folder,
          bundleAssets: true,
          zipFallback: true
        });
      }
    });
  }

  // Export conversation to Obsidian (Direct Vault Write, Obsidian ZIP fallback, or obsidian://new URI)
  async function exportToObsidian(options = {}) {
    if (activeExport) {
      abortActiveExport();
      return;
    }

    const Markdown = global.__AIStudioEnhancer__.Markdown;
    if (Markdown && typeof Markdown.isExporting === 'function' && Markdown.isExporting()) {
      return;
    }

    const conversationHistory = State.getHistory();
    const promptTitle = State.getTitle();

    if (!conversationHistory || conversationHistory.length === 0) {
      showNoDataToast('obsidian');
      return;
    }

    const Assets = global.__AIStudioEnhancer__.Assets;
    const Zip = global.__AIStudioEnhancer__.Zip;

    const exportId = `aise_obs_${Date.now()}_${++exportSeq}`;
    const runEpoch = ++exportEpoch;
    const abortController = new AbortController();
    const startUrl = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const isAborted = () =>
      abortController.signal.aborted ||
      exportEpoch !== runEpoch ||
      (typeof window !== 'undefined' && window.location && window.location.href !== startUrl);
    activeExport = { abortController, exportId };

    const uiStrings = getStrings();
    // Enter loading state without popping the progress card on fast plain-text exports
    setObsidianButtonState('loading', uiStrings.obsidianLoading);

    let collector = null;
    let sessionStarted = false;
    let didSucceed = false;

    const markSuccess = (pathOrFilename) => {
      didSucceed = true;
      if (Markdown && typeof Markdown.hideExportProgressCard === 'function') {
        Markdown.hideExportProgressCard({ clearState: true, target: 'obsidian' });
      }
      setObsidianButtonState('success', uiStrings.obsidianSuccessWithPath(pathOrFilename));
      if (successResetTimer) clearTimeout(successResetTimer);
      successResetTimer = setTimeout(() => {
        successResetTimer = null;
        if (exportEpoch === runEpoch) {
          setObsidianButtonState('idle');
        }
      }, 1500);
    };

    try {
      const settings = await new Promise((resolve) => loadExportSettings(resolve));
      if (isAborted()) return;

      const chatId = Utils && typeof Utils.getPromptId === 'function' ? Utils.getPromptId(startUrl) : '';
      const useBundleAssets = options.forceZipOnce
        ? true
        : (options.bundleAssets !== undefined ? !!options.bundleAssets : !!settings.obsidianBundleAssets);
      let useZipFallback = options.forceZipOnce || options.unsupportedDirectWrite
        ? true
        : (options.zipFallback !== undefined ? !!options.zipFallback : !!settings.obsidianZipFallback);
      let vaultHandle = !useZipFallback ? (options.vaultHandle || null) : null;
      if (useBundleAssets && !vaultHandle) {
        useZipFallback = true;
      }

      const clearInvalidVaultBindingIfNeeded = async (errName) => {
        if (errName !== 'NotFoundError' && errName !== 'NotAllowedError') return;
        const isIncognito = typeof chrome !== 'undefined' && Boolean(chrome.extension && chrome.extension.inIncognitoContext);
        try {
          if (State && State.ObsidianVault && typeof State.ObsidianVault.clearHandle === 'function') {
            await State.ObsidianVault.clearHandle();
          }
        } catch (e) {}
        if (!isIncognito) {
          await new Promise((resolve) => {
            saveExportSettings({ obsidianVaultDirName: '' }, resolve);
          });
        }
      };

      const rawTitle = options.title !== undefined && String(options.title).trim()
        ? String(options.title).trim()
        : promptTitle;
      const rawFolder = options.folder !== undefined
        ? String(options.folder)
        : (typeof settings.obsidianFolder === 'string' ? settings.obsidianFolder : 'AI Studio');
      const folder = sanitizeFolderPath(rawFolder);
      const safeNoteBase = getObsidianNoteBase(rawTitle);

      const duplicatePolicy =
        options.duplicatePolicy === 'copy'
          ? 'copy'
          : options.duplicatePolicy === 'overwrite'
            ? 'overwrite'
            : (settings.obsidianDuplicatePolicy === 'copy' ? 'copy' : 'overwrite');

      // 1. Pre-resolve unique note base in Vault so <Note>.md and assets/<Note>/ stay 1-to-1 aligned
      let finalNoteBase = safeNoteBase;
      let isUpdate = false;
      const rawForcedNoteBase = typeof options.forcedNoteBase === 'string' ? options.forcedNoteBase.trim() : '';
      const isValidForcedNoteBase =
        rawForcedNoteBase.length > 0 &&
        rawForcedNoteBase.length <= 120 &&
        rawForcedNoteBase !== '.' &&
        rawForcedNoteBase !== '..' &&
        !/[<>:"/\\|?*\x00-\x1F]/.test(rawForcedNoteBase);
      if (vaultHandle && isValidForcedNoteBase) {
        finalNoteBase = rawForcedNoteBase;
        isUpdate = true;
      } else if (vaultHandle) {
        try {
          const resolved = await resolveUniqueObsidianNoteBase(
            vaultHandle,
            folder,
            safeNoteBase,
            chatId,
            duplicatePolicy
          );
          finalNoteBase = resolved.finalNoteBase;
          isUpdate = !!resolved.isUpdate;
        } catch (fsErr) {
          if (isAborted()) return;
          const name = fsErr && fsErr.name;
          if (!useBundleAssets) {
            // Plain-text mode: never trigger ZIP fallback; clear invalid binding and fall back to URI
            await clearInvalidVaultBindingIfNeeded(name);
            vaultHandle = null;
            finalNoteBase = safeNoteBase;
            isUpdate = false;
          } else {
            if (name === 'NotFoundError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'not_found', clearBinding: true });
            } else if (name === 'NotAllowedError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'not_allowed', clearBinding: true });
            } else if (name === 'SecurityError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'security', clearBinding: false });
            } else {
              console.error('[AI Studio Enhancer] Obsidian vault write error (resolve_note_base):', fsErr);
              await handleVaultWriteFailure(
                settings,
                { title: rawTitle, folder, startUrl },
                {
                  reason: 'unknown',
                  clearBinding: false,
                  retryOptions: {
                    title: rawTitle,
                    folder,
                    vault: options.vault,
                    bundleAssets: useBundleAssets,
                    zipFallback: false,
                    duplicatePolicy,
                    vaultHandle
                  }
                }
              );
            }
            return;
          }
        }
        if (isAborted()) return;
      }

      // 2. Assemble Markdown with YAML Frontmatter and optional AssetCollector
      const shouldCollectAssets = Boolean(useBundleAssets && Assets && Zip && typeof Assets.AssetCollector === 'function');
      collector = shouldCollectAssets ? new Assets.AssetCollector() : null;

      if (collector && typeof Assets.beginExportSession === 'function') {
        Assets.beginExportSession(exportId);
        sessionStarted = true;
      }

      const rawMarkdown = Markdown.assembleMarkdown(conversationHistory, rawTitle, {
        includeThoughts: settings.includeThoughts,
        includeLink: settings.includeLink,
        includeAccount: settings.includeAccount,
        includePromptNumber: settings.includePromptNumber,
        forObsidian: true,
        chatId,
        assetCollector: collector
      });

      let markdown = rawMarkdown;
      let assetEntries = [];
      let rewriteFailedAssets = null;
      let skippedTotal = 0;
      let successCount = 0;
      let reasonCounts = {};

      // 3. Download collected assets (reusing Drive warmup + concurrent download pool)
      if (collector && collector.tasks.length > 0) {
        const totalTasks = collector.tasks.length;
        const hasDriveTasks = collector.tasks.some((t) => t.sourceType === 'drive');

        if (hasDriveTasks && typeof Markdown.warmupDriveSessionIfNeeded === 'function') {
          await Markdown.warmupDriveSessionIfNeeded(
            collector,
            conversationHistory.length,
            abortController.signal,
            (statusKey) => {
              if (isAborted()) return;
              Markdown.updateExportProgress?.({
                text: getLocaleMsg(statusKey, undefined, uiStrings.initializingDriveSession),
                indeterminate: true,
                target: 'obsidian'
              });
            }
          );
          if (isAborted()) return;
        }

        const formatProgressText = (done, total, bytes) =>
          typeof Markdown.formatDownloadingAssetsText === 'function'
            ? Markdown.formatDownloadingAssetsText(done, total, bytes)
            : `Downloading assets (${done}/${total})...`;

        Markdown.updateExportProgress?.({
          text: formatProgressText(0, totalTasks, 0),
          done: 0,
          total: totalTasks,
          indeterminate: false,
          target: 'obsidian'
        });

        await collector.downloadAll({
          exportId,
          signal: abortController.signal,
          onProgress: (info) => {
            if (isAborted()) return;
            Markdown.updateExportProgress?.({
              text: formatProgressText(info.completed, info.total, info.totalBytes),
              done: info.completed,
              total: info.total,
              indeterminate: false,
              target: 'obsidian'
            });
          }
        });

        if (isAborted()) return;

        const finalized = collector.finalizeMarkdown(rawMarkdown, {
          assetDir: `assets/${finalNoteBase}`,
          profile: 'obsidian'
        });
        markdown = finalized.markdown;
        assetEntries = Array.isArray(finalized.assetEntries) ? finalized.assetEntries : [];
        rewriteFailedAssets = typeof finalized.rewriteFailedAssets === 'function' ? finalized.rewriteFailedAssets : null;
        successCount = finalized.successCount || 0;
        skippedTotal = (finalized.skippedCount || 0) + (finalized.failedCount || 0);
        reasonCounts = finalized.reasonCounts || {};
      }

      if (isAborted()) return;

      const mdFilename = `${finalNoteBase}.md`;
      const notePath = folder ? `${folder}/${finalNoteBase}` : finalNoteBase;

      let allAssetsFailed = Boolean(useBundleAssets && successCount === 0 && skippedTotal > 0);

      // 4A. Direct Vault Write mode
      if (vaultHandle) {
        try {
          if (assetEntries.length > 0) {
            Markdown.updateExportProgress?.({
              text: uiStrings.obsidianLoading,
              indeterminate: true,
              target: 'obsidian'
            });
          }
          let failedVaultOccurrences = 0;
          const wrote = await writeObsidianBundleToVault(
            vaultHandle,
            folder,
            finalNoteBase,
            markdown,
            assetEntries,
            {
              shouldAbort: isAborted,
              onAssetWriteFailed: (entry) => {
                if (!rewriteFailedAssets) {
                  failedVaultOccurrences += (entry && entry.occurrenceCount > 0 ? entry.occurrenceCount : 1);
                }
              },
              resolveMarkdown: (failedPaths) => {
                if (!rewriteFailedAssets) return markdown;
                const rewritten = rewriteFailedAssets(failedPaths, 'VAULT_WRITE_FAILED');
                failedVaultOccurrences = rewritten.failedOccurrences || 0;
                return rewritten.markdown;
              }
            }
          );
          if (!wrote || isAborted()) return;

          if (failedVaultOccurrences > 0) {
            successCount = Math.max(0, successCount - failedVaultOccurrences);
            skippedTotal += failedVaultOccurrences;
            reasonCounts.VAULT_ASSET_WRITE_ERROR = (reasonCounts.VAULT_ASSET_WRITE_ERROR || 0) + failedVaultOccurrences;
            allAssetsFailed = Boolean(useBundleAssets && successCount === 0 && skippedTotal > 0);
          }

          if (exportEpoch === runEpoch) {
            const pathLabel = folder ? `${vaultHandle.name}/${folder}` : vaultHandle.name;
            const openUri = buildObsidianUri('open', [
              ['vault', vaultHandle.name],
              ['file', notePath]
            ]);
            const isSameRouteNow = () =>
              !startUrl || typeof window === 'undefined' || !window.location || window.location.href === startUrl;

            if (skippedTotal > 0 && typeof Markdown.notifySkipped === 'function') {
              const retryBaseOptions = {
                title: rawTitle,
                folder,
                vault: options.vault,
                bundleAssets: useBundleAssets,
                zipFallback: false,
                duplicatePolicy,
                forcedNoteBase: finalNoteBase,
                vaultHandle
              };
              Markdown.notifySkipped(successCount, skippedTotal, reasonCounts, {
                mode: 'vault',
                savedAsZip: false,
                onOpenInObsidian: () => triggerObsidianUri(openUri),
                onRetry: async () => {
                  if (!isSameRouteNow()) return;
                  let nextHandle = retryBaseOptions.vaultHandle || null;
                  const vaultStore = State && State.ObsidianVault;
                  if (vaultStore && typeof vaultStore.getHandle === 'function') {
                    try {
                      const freshHandle = await vaultStore.getHandle();
                      if (freshHandle && typeof vaultStore.getPermissionState === 'function') {
                        const perm = await vaultStore.getPermissionState(freshHandle);
                        if (perm === 'granted') nextHandle = freshHandle;
                      }
                    } catch (e) {}
                  }
                  if (!isSameRouteNow()) return;
                  exportToObsidian({ ...retryBaseOptions, vaultHandle: nextHandle });
                },
                onDownloadZip: () => {
                  if (!isSameRouteNow()) return;
                  exportToObsidian({
                    title: rawTitle,
                    folder,
                    bundleAssets: true,
                    zipFallback: true,
                    forceZipOnce: true
                  });
                }
              });
            } else {
              showObsidianSavedToast({
                pathLabel,
                isUpdate,
                onOpen: () => triggerObsidianUri(openUri)
              });
            }
            if (!allAssetsFailed) {
              markSuccess(notePath);
            } else {
              didSucceed = false;
            }
          }
          return;
        } catch (writeErr) {
          if (isAborted()) return;
          const name = writeErr && writeErr.name;
          if (!useBundleAssets) {
            await clearInvalidVaultBindingIfNeeded(name);
            vaultHandle = null;
          } else {
            if (name === 'NotFoundError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'not_found', clearBinding: true });
            } else if (name === 'NotAllowedError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'not_allowed', clearBinding: true });
            } else if (name === 'SecurityError') {
              await handleVaultWriteFailure(settings, { title: rawTitle, folder }, { reason: 'security', clearBinding: false });
            } else {
              console.error('[AI Studio Enhancer] Obsidian vault write error (write_bundle):', writeErr);
              await handleVaultWriteFailure(
                settings,
                { title: rawTitle, folder, startUrl },
                {
                  reason: 'unknown',
                  clearBinding: false,
                  retryOptions: {
                    title: rawTitle,
                    folder,
                    vault: options.vault,
                    bundleAssets: useBundleAssets,
                    zipFallback: false,
                    duplicatePolicy,
                    vaultHandle
                  }
                }
              );
            }
            return;
          }
        }
      }

      // 4B. Obsidian ZIP fallback mode (flat structure without outer wrapper folder) when attachments exist
      if (useBundleAssets && useZipFallback && assetEntries.length > 0) {
        Markdown.updateExportProgress?.({
          text: uiStrings.exportPackingZip,
          indeterminate: true,
          target: 'obsidian'
        });
        await new Promise((r) => setTimeout(r, 0));
        if (isAborted()) return;

        const builder = Zip.createZipBuilder();
        builder.addFile(mdFilename, markdown);
        for (let i = 0; i < assetEntries.length; i++) {
          builder.addFile(assetEntries[i].path, assetEntries[i].data);
        }
        const zipFilename = `${finalNoteBase}.zip`;
        const zipBlob = builder.buildBlob();
        if (isAborted()) return;

        Markdown.triggerBlobDownload(zipBlob, zipFilename);

        if (skippedTotal > 0 && typeof Markdown.notifySkipped === 'function') {
          const isSameRouteNow = () =>
            !startUrl || typeof window === 'undefined' || !window.location || window.location.href === startUrl;
          Markdown.notifySkipped(successCount, skippedTotal, reasonCounts, {
            mode: 'zip',
            savedAsZip: true,
            onRetry: () => {
              if (!isSameRouteNow()) return;
              exportToObsidian({
                title: rawTitle,
                folder,
                bundleAssets: true,
                zipFallback: true,
                forceZipOnce: !!options.forceZipOnce,
                unsupportedDirectWrite: !!options.unsupportedDirectWrite
              });
            }
          });
        } else if (options.unsupportedDirectWrite) {
          showObsidianUnsupportedZipToast();
        }
        markSuccess(zipFilename);
        return;
      }

      // 4C. Plain-text Obsidian URI mode (also used when attachment mode has 0 downloadable assets)
      await writeToClipboard(markdown);
      if (isAborted()) return;

      if (skippedTotal > 0 && typeof Markdown.notifySkipped === 'function') {
        const isSameRouteNow = () =>
          !startUrl || typeof window === 'undefined' || !window.location || window.location.href === startUrl;
        Markdown.notifySkipped(successCount, skippedTotal, reasonCounts, {
          mode: 'obsidian_uri',
          savedAsZip: false,
          onRetry: () => {
            if (!isSameRouteNow()) return;
            exportToObsidian({
              title: rawTitle,
              folder,
              vault: options.vault,
              bundleAssets: useBundleAssets,
              zipFallback: useZipFallback,
              forceZipOnce: !!options.forceZipOnce,
              unsupportedDirectWrite: !!options.unsupportedDirectWrite
            });
          }
        });
      }

      const paramEntries = [
        ['file', notePath],
        ['clipboard', 'true']
      ];
      const targetVault = options.vault !== undefined ? options.vault : settings.obsidianVault;
      if (targetVault && String(targetVault).trim()) {
        paramEntries.push(['vault', String(targetVault).trim()]);
      }
      if (settings.obsidianSilent !== false) {
        paramEntries.push(['silent', 'true']);
      }

      const obsidianUri = buildObsidianUri('new', paramEntries);
      if (isAborted()) return;
      triggerObsidianUri(obsidianUri);

      if (!allAssetsFailed) {
        markSuccess(notePath);
      } else {
        didSucceed = false;
      }
    } catch (err) {
      if (exportEpoch === runEpoch) {
        console.error('[AI Studio Enhancer] Error during Obsidian export:', err);
        setObsidianButtonState('idle');
      }
    } finally {
      if (collector && typeof collector.release === 'function') {
        collector.release();
      }
      if (sessionStarted && Assets && typeof Assets.endExportSession === 'function') {
        Assets.endExportSession(exportId);
      }
      if (exportEpoch === runEpoch) {
        activeExport = null;
        if (Markdown && typeof Markdown.hideExportProgressCard === 'function') {
          Markdown.hideExportProgressCard({ clearState: true, target: 'obsidian' });
        }
        if (!didSucceed) {
          setObsidianButtonState('idle');
        }
      }
    }
  }

  // Trigger conversation export flow (full decision matrix with Vault binding, modal, and fallbacks)
  function handleObsidianExport() {
    if (activeExport) {
      abortActiveExport();
      return;
    }
    if (isPreparingExport) return;

    const Markdown = global.__AIStudioEnhancer__.Markdown;
    if (Markdown && typeof Markdown.isExporting === 'function' && Markdown.isExporting()) {
      return;
    }

    const conversationHistory = State.getHistory();
    if (!conversationHistory || conversationHistory.length === 0) {
      showNoDataToast('obsidian');
      return;
    }

    const startUrl = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const requestChatId = Utils && typeof Utils.getPromptId === 'function' ? Utils.getPromptId(startUrl) : '';
    const isSameRouteContext = () =>
      typeof window === 'undefined' || !window.location || window.location.href === startUrl;

    isPreparingExport = true;
    loadExportSettings(async (settings) => {
      try {
      if (!isSameRouteContext()) return;

      const vaultStore = State && State.ObsidianVault;
      const isDirectSupported = Boolean(vaultStore && vaultStore.isSupported());
      const isIncognito = typeof chrome !== 'undefined' && Boolean(chrome.extension && chrome.extension.inIncognitoContext);

      let activeSettings = settings || { ...DEFAULT_SETTINGS };
      let dirHandle = null;
      let permState = 'none';

      const shouldProbeVault =
        isDirectSupported &&
        vaultStore &&
        (!activeSettings.obsidianZipFallback || activeSettings.obsidianPromptFolder);

      if (shouldProbeVault) {
        if (!activeSettings.obsidianVaultDirName) {
          await vaultStore.clearHandle();
          dirHandle = null;
          permState = 'none';
        } else {
          dirHandle = await vaultStore.getHandle();
          if (!dirHandle) {
            if (!isIncognito) {
              activeSettings = { ...activeSettings, obsidianVaultDirName: '' };
              await new Promise((resolve) => saveExportSettings({ obsidianVaultDirName: '' }, resolve));
            }
            permState = 'none';
          } else {
            permState = await vaultStore.getPermissionState(dirHandle);
          }
        }
      }

      if (!isSameRouteContext()) return;

      const saveSettingsAsync = (nextObj) =>
        new Promise((resolve) => saveExportSettings(nextObj, resolve));

      const loadFreshSettingsAsync = () =>
        new Promise((resolve) => loadExportSettings((fresh) => resolve(fresh || activeSettings)));

      const pickVaultDirectory = async () => {
        if (!vaultStore || !vaultStore.isSupported()) {
          return { handle: null, reason: 'unknown' };
        }
        try {
          const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
          return { handle, reason: null };
        } catch (err) {
          const name = err && err.name;
          let reason = 'unknown';
          if (name === 'SecurityError') reason = 'security';
          else if (name === 'NotAllowedError') reason = 'not_allowed';
          else if (name === 'AbortError') reason = 'abort';
          return { handle: null, reason };
        }
      };

      const requestVaultPermission = async (handle) => {
        if (!vaultStore || !handle) return false;
        return vaultStore.verifyPermission(handle, true);
      };

      const persistAndExport = async ({
        title: chosenTitle,
        folder: chosenFolder,
        vaultName: chosenVault,
        bundleAssets,
        zipFallback,
        duplicatePolicy: chosenPolicy,
        dontAskAgain,
        dirHandle: confirmedHandle
      }) => {
        if (!isSameRouteContext()) return;
        const freshSettings = await loadFreshSettingsAsync();
        if (!isSameRouteContext()) return;

        const cleanFolder = sanitizeFolderPath(chosenFolder || freshSettings.obsidianFolder || 'AI Studio') || 'AI Studio';
        let history = Array.isArray(freshSettings.obsidianFolderHistory)
          ? freshSettings.obsidianFolderHistory.slice()
          : ['AI Studio'];
        history = [cleanFolder, ...history.filter((f) => f.toLowerCase() !== cleanFolder.toLowerCase())].slice(0, 5);

        let nextVaultDirName = typeof freshSettings.obsidianVaultDirName === 'string'
          ? freshSettings.obsidianVaultDirName
          : '';

        if (!zipFallback && confirmedHandle && vaultStore) {
          const saved = await vaultStore.saveHandle(confirmedHandle);
          if (saved) {
            nextVaultDirName = confirmedHandle.name || nextVaultDirName;
          }
        } else if (bundleAssets && !zipFallback && !confirmedHandle) {
          if (vaultStore) {
            await vaultStore.clearHandle();
          }
          nextVaultDirName = '';
        }

        const existingSavedPolicy = freshSettings.obsidianDuplicatePolicy === 'copy' ? 'copy' : 'overwrite';
        const effectivePolicy =
          chosenPolicy === 'copy' || chosenPolicy === 'overwrite'
            ? chosenPolicy
            : existingSavedPolicy;
        const nextSavedPolicy = dontAskAgain ? effectivePolicy : existingSavedPolicy;

        const updatedSettings = {
          obsidianBundleAssets: !!bundleAssets,
          obsidianZipFallback: !!zipFallback,
          obsidianFolder: cleanFolder,
          obsidianFolderHistory: history,
          obsidianVault: chosenVault !== undefined ? String(chosenVault) : (freshSettings.obsidianVault || ''),
          obsidianDuplicatePolicy: nextSavedPolicy,
          obsidianPromptFolder: dontAskAgain ? false : freshSettings.obsidianPromptFolder
        };
        if (!isIncognito) {
          updatedSettings.obsidianVaultDirName = nextVaultDirName;
        }

        await saveSettingsAsync(updatedSettings);
        if (!isSameRouteContext()) return;

        exportToObsidian({
          title: chosenTitle,
          folder: cleanFolder,
          vault: updatedSettings.obsidianVault,
          bundleAssets: !!bundleAssets,
          zipFallback: !!zipFallback,
          duplicatePolicy: effectivePolicy,
          vaultHandle: !zipFallback && confirmedHandle ? confirmedHandle : null
        });
      };

      const handleSwitchToZipOnce = ({ title: liveTitle, folder: liveFolder }) => {
        if (!isSameRouteContext()) return;
        exportToObsidian({
          title: liveTitle,
          folder: liveFolder,
          bundleAssets: true,
          zipFallback: true,
          forceZipOnce: true
        });
      };

      const handleSwitchToAlwaysZip = async ({ title: liveTitle, folder: liveFolder }) => {
        if (!isSameRouteContext()) return;
        const freshSettings = await loadFreshSettingsAsync();
        if (!isSameRouteContext()) return;
        const cleanFolder = sanitizeFolderPath(liveFolder || freshSettings.obsidianFolder || 'AI Studio') || 'AI Studio';
        let history = Array.isArray(freshSettings.obsidianFolderHistory)
          ? freshSettings.obsidianFolderHistory.slice()
          : ['AI Studio'];
        history = [cleanFolder, ...history.filter((f) => f.toLowerCase() !== cleanFolder.toLowerCase())].slice(0, 5);

        await saveSettingsAsync({
          obsidianBundleAssets: true,
          obsidianZipFallback: true,
          obsidianFolder: cleanFolder,
          obsidianFolderHistory: history
        });
        if (!isSameRouteContext()) return;

        exportToObsidian({
          title: liveTitle,
          folder: cleanFolder,
          bundleAssets: true,
          zipFallback: true
        });
      };

      const title = State.getTitle() || '';
      const savedPolicy = activeSettings.obsidianDuplicatePolicy === 'copy' ? 'copy' : 'overwrite';

      // 1. Prompt mode enabled -> open full modal
      if (activeSettings.obsidianPromptFolder) {
        const defaultFolder =
          activeSettings.obsidianFolder ||
          (activeSettings.obsidianFolderHistory && activeSettings.obsidianFolderHistory[0]) ||
          'AI Studio';
        const historyFolders = activeSettings.obsidianFolderHistory || [];

        showObsidianModal({
          mode: 'full',
          title,
          defaultFolder,
          historyFolders,
          vaultName: activeSettings.obsidianVault || '',
          bundleAssets: !!activeSettings.obsidianBundleAssets,
          zipFallback: !!activeSettings.obsidianZipFallback,
          isDirectSupported,
          duplicatePolicy: savedPolicy,
          initialHandle: permState === 'denied' ? null : dirHandle,
          initialPermState: permState === 'denied' ? 'none' : permState,
          onProbeConflict: async ({ dirHandle: probeHandle, folder: probeFolder, title: probeTitle }) => {
            return probeObsidianNoteConflict(probeHandle, probeFolder, probeTitle, requestChatId);
          },
          onPickVault: pickVaultDirectory,
          onRequestPermission: requestVaultPermission,
          onSwitchToZipOnce: handleSwitchToZipOnce,
          onSwitchToAlwaysZip: handleSwitchToAlwaysZip,
          onConfirm: persistAndExport
        });
        return;
      }

      // 2. Prompt mode disabled -> decision matrix
      if (!activeSettings.obsidianBundleAssets) {
        if (isDirectSupported && !activeSettings.obsidianZipFallback && dirHandle && permState === 'granted') {
          exportToObsidian({
            bundleAssets: false,
            zipFallback: false,
            duplicatePolicy: savedPolicy,
            vaultHandle: dirHandle
          });
        } else {
          exportToObsidian({ bundleAssets: false });
        }
        return;
      }

      if (activeSettings.obsidianZipFallback) {
        exportToObsidian({ bundleAssets: true, zipFallback: true });
        return;
      }

      if (!isDirectSupported) {
        const defaultFolder =
          activeSettings.obsidianFolder ||
          (activeSettings.obsidianFolderHistory && activeSettings.obsidianFolderHistory[0]) ||
          'AI Studio';
        showObsidianFallbackToast({
          reason: 'unsupported',
          onZipOnce: () => {
            if (!isSameRouteContext()) return;
            handleSwitchToZipOnce({ title, folder: defaultFolder });
          },
          onAlwaysZip: () => {
            if (!isSameRouteContext()) return;
            handleSwitchToAlwaysZip({ title, folder: defaultFolder });
          }
        });
        return;
      }

      if (dirHandle && permState === 'granted') {
        exportToObsidian({
          bundleAssets: true,
          zipFallback: false,
          duplicatePolicy: savedPolicy,
          vaultHandle: dirHandle
        });
        return;
      }

      // 3. Forced 3-layer fallback modal when attachment export is enabled without granted handle
      showObsidianModal({
        mode: 'fallback',
        title,
        defaultFolder: activeSettings.obsidianFolder || 'AI Studio',
        bundleAssets: true,
        zipFallback: false,
        duplicatePolicy: savedPolicy,
        initialHandle: permState === 'denied' ? null : dirHandle,
        initialPermState: permState === 'denied' ? 'none' : permState,
        onPickVault: pickVaultDirectory,
        onRequestPermission: requestVaultPermission,
        onSwitchToZipOnce: handleSwitchToZipOnce,
        onSwitchToAlwaysZip: handleSwitchToAlwaysZip,
        onConfirm: persistAndExport
      });
      } finally {
        isPreparingExport = false;
      }
    });
  }

  global.__AIStudioEnhancer__.Obsidian = {
    buildObsidianUri,
    sanitizeFolderPath,
    getObsidianNoteBase,
    parseFrontmatterChatId,
    probeObsidianNoteConflict,
    resolveUniqueObsidianNoteBase,
    writeObsidianBundleToVault,
    exportToObsidian,
    abortActiveExport,
    isCurrentlyExporting,
    handleObsidianExport,
    showObsidianModal,
    showObsidianSavedToast,
    showObsidianFallbackToast,
    showObsidianUnsupportedZipToast,
    showNoDataToast,
    showActionToast,
    hideActionToast,
    setObsidianButtonState,
    getObsidianIconSvg,
    loadExportSettings,
    saveExportSettings,
    addObsidianFolderHistory
  };

})(window);
