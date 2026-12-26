// obsidian-guide.js
// Built-in Obsidian export guide with strict zero-innerHTML DOM construction,
// 5-language localization, theme switching, ScrollSpy TOC, and contextual error routing.

(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SUPPORTED_LANGS = ['en', 'zh_CN', 'zh_TW', 'ja', 'ko'];
  const LANG_STORAGE_KEY = 'aise_guide_lang';
  const THEME_STORAGE_KEY = 'aise_guide_theme';
  const CONTACT_EMAIL = 'cx2dev@outlook.com';

  const LANG_META = {
    en: { label: 'English', htmlLang: 'en' },
    zh_CN: { label: '简体中文', htmlLang: 'zh-CN' },
    zh_TW: { label: '繁體中文', htmlLang: 'zh-TW' },
    ja: { label: '日本語', htmlLang: 'ja' },
    ko: { label: '한국어', htmlLang: 'ko' }
  };

  const REASON_TO_FAQ = {
    unsupported: 'faq-unsupported',
    security: 'faq-icloud',
    abort: 'faq-icloud',
    not_found: 'faq-moved',
    not_allowed: 'faq-permissions',
    unknown: 'faq-open'
  };

  // Safe localStorage helpers
  function safeStorageGet(key) {
    try {
      return window.localStorage ? window.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {}
  }

  function safeStorageRemove(key) {
    try {
      if (window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {}
  }

  function normalizeLang(raw) {
    if (!raw || typeof raw !== 'string') return 'en';
    const clean = raw.trim().replace(/_/g, '-');
    const lower = clean.toLowerCase();
    if (lower === 'zh-tw' || lower === 'zh-hk' || lower === 'zh-mo' || lower.startsWith('zh-hant')) {
      return 'zh_TW';
    }
    if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-sg' || lower.startsWith('zh-hans') || lower.startsWith('zh-')) {
      return 'zh_CN';
    }
    if (lower.startsWith('ja')) return 'ja';
    if (lower.startsWith('ko')) return 'ko';
    return 'en';
  }

  function detectInitialLang() {
    const saved = safeStorageGet(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      return saved;
    }
    let browserLang = '';
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
        browserLang = chrome.i18n.getUILanguage() || '';
      }
    } catch (e) {}
    if (!browserLang && typeof navigator !== 'undefined') {
      browserLang = navigator.language || '';
    }
    return normalizeLang(browserLang);
  }

  function getSystemDarkPreference() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (e) {
      return false;
    }
  }

  function getSavedThemeOverride() {
    const saved = safeStorageGet(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  }

  function resolveEffectiveTheme() {
    const override = getSavedThemeOverride();
    if (override) return override;
    return getSystemDarkPreference() ? 'dark' : 'light';
  }

  function applyThemeToRoot() {
    const override = getSavedThemeOverride();
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (override === 'light' || override === 'dark') {
      document.documentElement.setAttribute('data-theme', override);
      if (meta) meta.setAttribute('content', override);
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (meta) meta.setAttribute('content', 'light dark');
    }
  }

  // Apply initial language and theme immediately in <head> to prevent FOUC
  let currentLang = detectInitialLang();
  document.documentElement.lang = LANG_META[currentLang].htmlLang;
  applyThemeToRoot();

  // DOM creation helpers (strictly zero innerHTML / outerHTML)
  function createEl(tag, options = {}, children = null) {
    const el = document.createElement(tag);
    if (options.className) el.className = options.className;
    if (options.id) el.id = options.id;
    if (options.text !== undefined) el.textContent = options.text;
    if (options.attrs) {
      for (const [k, v] of Object.entries(options.attrs)) {
        if (v !== undefined && v !== null) {
          el.setAttribute(k, String(v));
        }
      }
    }
    if (children !== null && children !== undefined) {
      const list = Array.isArray(children) ? children : [children];
      for (const child of list) {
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

  function createSvg(attrs, shapes) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [k, v] of Object.entries(attrs)) {
      svg.setAttribute(k, String(v));
    }
    for (const shape of shapes) {
      const node = document.createElementNS(SVG_NS, shape.tag || 'path');
      for (const [k, v] of Object.entries(shape)) {
        if (k === 'tag') continue;
        node.setAttribute(k, String(v));
      }
      svg.appendChild(node);
    }
    return svg;
  }

  // Parse inline **bold** and `code` spans safely into DOM nodes without HTML parsing
  function appendRichText(parent, text) {
    const str = String(text || '');
    const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;
    while ((match = tokenRe.exec(str)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        const strong = createEl('strong');
        appendRichText(strong, token.slice(2, -2));
        parent.appendChild(strong);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parent.appendChild(createEl('code', { text: token.slice(1, -1) }));
      }
      lastIndex = tokenRe.lastIndex;
    }
    if (lastIndex < str.length) {
      parent.appendChild(document.createTextNode(str.slice(lastIndex)));
    }
    return parent;
  }

  function createRichEl(tag, text, options = {}) {
    const el = createEl(tag, options);
    appendRichText(el, text);
    return el;
  }

  // Complete 5-language guide content (user-facing copy only; zero dev jargon)
  const CONTENT = {
    en: {
      docTitle: 'Obsidian Export Guide — AI Studio Enhancer',
      crumbTitle: 'Obsidian Guide',
      tocHeading: 'On this page',
      tocAriaLabel: 'Table of contents',
      langSwitchAria: 'Select language',
      themeToDarkAria: 'Switch to dark theme',
      themeToLightAria: 'Switch to light theme',
      copyEmailAria: 'Copy email address',
      copyToastText: 'Copied: cx2dev@outlook.com',
      feedbackLabel: 'Still stuck? Contact',
      bannerJumpLabel: 'Jump to fix',
      bannerCloseAria: 'Dismiss notice',
      reasonNotices: {
        unsupported: 'This browser does not support writing directly to a local Vault folder — use Obsidian ZIP instead.',
        security: 'Browser security policy blocked access to the selected folder.',
        abort: 'No Vault folder was selected (protected folders like iCloud may be unavailable).',
        not_found: 'The previously bound Vault folder was moved or deleted.',
        not_allowed: 'Permission to write to the bound Vault folder was denied.',
        unknown: 'Saving directly to your Obsidian Vault encountered an unexpected error.'
      },
      heroTitle: 'Obsidian Export Guide',
      heroSubtitle:
        'Save Google AI Studio conversations — including images, audio, video, and attached files — directly from your browser into a local Obsidian Vault.',
      sections: [
        {
          id: 'quickstart',
          tocTitle: 'Quick start',
          heading: '1. Quick start',
          steps: [
            'Open any saved conversation in **Google AI Studio** and click the **Obsidian** icon in the top-right toolbar.',
            'Confirm the note title and destination folder (default: `AI Studio`). **Include attachments** is enabled by default to save images, audio, video, and attached files offline — click **Connect vault** to bind your local Obsidian Vault folder once. Uncheck **Include attachments** for fast plain-text export.',
            'Click **Export**. After saving directly to a bound Vault, click **Open in Obsidian** in the top notification to view your note immediately. Check **Remember settings and don\'t ask again** in the export dialog (or turn off **Ask before each export** in AI Studio Enhancer settings) for one-click silent exports.'
          ]
        },
        {
          id: 'modes',
          tocTitle: 'Export modes & structure',
          heading: '2. Export modes & folder structure',
          intro: 'AI Studio Enhancer supports three export paths depending on whether attachments are included and whether a local Vault folder is bound:',
          tableHeaders: ['Mode', 'Best for', 'Output'],
          tableRows: [
            [
              '**Save Directly to Vault**',
              'Desktop Chromium browsers with a local Vault folder bound',
              'Writes `<Note>.md` and `./assets/<Note>/` directly into your chosen Vault folder, with one-click **Open in Obsidian**.'
            ],
            [
              '**Obsidian ZIP**',
              'macOS iCloud Vaults, protected folders, or browsers without folder write support',
              'Downloads `<Note>.zip` with no outer wrapper folder. Extract it straight into your target note folder for the exact same result.'
            ],
            [
              '**`obsidian://` URI**',
              'Plain-text notes without local folder binding',
              'Copies Markdown with YAML Frontmatter to the clipboard and opens Obsidian via `obsidian://new` (Obsidian 1.7.2+).'
            ]
          ],
          treeCaption: 'Both Save Directly to Vault and Obsidian ZIP organize files inside your note folder (e.g., `AI Studio/`) cleanly:',
          treeCode:
            '<Obsidian Vault>/\n' +
            '└── AI Studio/\n' +
            '    ├── <Note Title>.md\n' +
            '    └── assets/\n' +
            '        └── <Note Title>/\n' +
            '            ├── turn01_img01.png\n' +
            '            ├── turn02_video01.mp4\n' +
            '            ├── report.pdf\n' +
            '            └── audio_clip.mp3',
          treeNote:
            'Unlike the top toolbar\'s generic Markdown ZIP export (which wraps files inside a `<Note Title>/` root folder), an **Obsidian ZIP** places `<Note Title>.md` and `assets/<Note Title>/` at the archive root so dropping the extracted files into `<Obsidian Vault>/<Note folder>/` works immediately.'
        },
        {
          id: 'duplicates',
          tocTitle: 'Duplicate policy',
          heading: '3. Duplicate note policy (Update vs. Copy)',
          paragraphs: [
            'Obsidian exports of saved conversations embed `chat_id` in the note\'s YAML Frontmatter (unsaved `new_chat` drafts omit it). When saving directly to a bound local Vault, re-exporting into the same note folder automatically recognizes whether an existing `<Note>.md` belongs to the current conversation or a different one.',
            'Choose your default behavior in AI Studio Enhancer settings under **When note exists** (`Update` / `Copy`), or switch per export in the export dialog:'
          ],
          bullets: [
            '**Update**: Overwrites `<Note>.md` in place with the latest turns from Google AI Studio so you don\'t accumulate duplicate files.',
            '**Copy**: Automatically appends ` (2)`, ` (3)` to both `<Note> (2).md` and `assets/<Note> (2)/`, keeping older snapshots intact. Different conversations that happen to share the same title are also automatically saved as numbered copies so they never overwrite each other.',
            '**Rename title**: Changing the **Title** field in the export dialog always creates a separate note under the new name.'
          ],
          calloutSummary: 'Important note before using Update on edited notes',
          calloutBody:
            '**Update replaces the entire `<Note>.md` file in place.** If you have already added handwritten notes, custom tags, or `[[backlinks]]` inside Obsidian, choose **Copy** or change the note title before exporting so your manual edits are not overwritten.'
        },
        {
          id: 'attachments',
          tocTitle: 'Attachments & limits',
          heading: '4. Attachments, Drive files & size limits',
          bullets: [
            '**Inline images, audio & video**: Inline media embedded in Google AI Studio turns is decoded directly in the page and saved inside `assets/<Note>/`, using native Obsidian embed syntax (`![...](./assets/<Note>/...)`) — no extra browser permissions required.',
            '**Google Drive attachments**: Drive files attached to your conversation are downloaded automatically using your active Google AI Studio / Drive session. Google Docs, Sheets, and Slides are exported to `.docx`, `.xlsx`, and `.pptx` where supported; other Google Workspace types are skipped with a clear notice.',
            '**YouTube video links**: YouTube videos referenced in prompts are preserved as clickable Markdown links (`> [YouTube Video](...)`).',
            '**Attachment size limits**: To keep your browser responsive, individual attachments are capped at **80 MB** and total attachments per export at **400 MB** (both Save Directly to Vault and Obsidian ZIP). Oversized items are skipped with a fallback notice.'
          ]
        },
        {
          id: 'troubleshooting',
          tocTitle: 'Troubleshooting',
          heading: '5. Frequently asked questions & troubleshooting',
          faqs: [
            {
              id: 'faq-unsupported',
              q: 'Why does my browser not support saving directly to an Obsidian Vault?',
              bullets: [
                '**Requires the File System Access API**: Saving directly to a local folder relies on the browser\'s `showDirectoryPicker` API, which is supported in desktop Chromium browsers such as **Google Chrome** and **Microsoft Edge**, but is unavailable in browsers that omit or disable it (such as Firefox, Safari, or certain privacy-hardened browsers).',
                '**How to export seamlessly**: Click **Download ZIP once** or **Always use ZIP** on the notice — extracting the Obsidian ZIP into your Vault folder gives the exact same Markdown note and attachment layout. If you want one-click direct writes, use desktop Chrome or Edge.'
              ]
            },
            {
              id: 'faq-icloud',
              q: 'Why is my macOS iCloud Vault or Windows system folder blocked?',
              paragraphs: [
                'Chromium browsers enforce strict security restrictions on protected locations — including macOS iCloud Drive (`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/`), the `~/Library` hierarchy, Windows system/program directories, and drive roots. On macOS, iCloud folders may also appear greyed out when choosing a folder.'
              ],
              bullets: [
                '**Option A — Keep iCloud sync**: Do not move your Vault just for browser extensions. Click **Download ZIP once** or **Always use ZIP** on the notification, then extract the **Obsidian ZIP** straight into your iCloud Vault note folder.',
                '**Option B — Save directly to a local Vault**: If you do not rely on iCloud Drive sync (or chose a protected Windows folder/drive root), place or move your Vault into a normal local subfolder (such as `~/Documents/Obsidian/MyVault`) and re-bind it.'
              ]
            },
            {
              id: 'faq-moved',
              q: 'What if my bound Vault folder was moved, deleted, or I want to switch Vaults?',
              paragraphs: [
                'When a bound folder is missing, AI Studio Enhancer automatically clears the stale binding and offers **Obsidian ZIP** so your current export still completes cleanly.',
                'To switch to another Vault folder anytime, click `×` next to the Vault name in **AI Studio Enhancer settings**, or click **Change** in the Obsidian export dialog and pick the new folder.'
              ]
            },
            {
              id: 'faq-permissions',
              q: 'How do folder permissions work after restarts, denials, or in Incognito?',
              bullets: [
                '**Chrome 122+ persistent permissions**: Once granted, Chrome normally remembers read/write access to your Vault across browser restarts, or shows a quick re-authorization prompt without making you re-pick the folder.',
                '**If permission was denied**: If a write fails due to denied permission, AI Studio Enhancer clears the invalid binding automatically; if denied during the folder authorization prompt in the export dialog, you can directly re-select a folder on the next export (or click `×` in AI Studio Enhancer settings to clear the saved name).',
                '**If the browser stops prompting**: Open `aistudio.google.com`, click the **View site information** icon at the far left of the address bar, and switch **File editing** back to **Allow**.',
                '**Incognito & silent plain-text restarts**: Incognito windows do not share persistent folder permissions from normal windows. Also, if both **Ask before each export** and **Attachments** are turned off, a browser restart without active folder permission will quietly fall back to the `obsidian://` URI route instead of interrupting you with a prompt.'
              ]
            },
            {
              id: 'faq-images',
              q: 'Why were some attachments or Drive files skipped?',
              bullets: [
                '**Drive session expired or not ready**: Scroll to an attachment turn in Google AI Studio or refresh the page, then retry the export so the active Drive session token can be captured.',
                '**Size limits**: Individual attachments larger than **80 MB** or exports exceeding **400 MB** total are skipped with a fallback notice so the browser remains responsive.',
                '**Unsupported Google Workspace files**: Native Google Apps files that cannot be exported to standard Office formats (outside Docs/Sheets/Slides) are skipped with a notice.'
              ]
            },
            {
              id: 'faq-empty',
              q: 'Does AI Studio Enhancer create empty `assets/` folders or 1-file ZIPs when a chat has no attachments?',
              paragraphs: [
                'No. When a conversation has no downloadable attachments: **Save Directly to Vault** saves `<Note>.md` cleanly without creating an empty `assets/` folder; **Obsidian ZIP** and unbound exports skip building a 1-file ZIP and transfer the note directly via `obsidian://`.'
              ]
            },
            {
              id: 'faq-open',
              q: 'Why does "Open in Obsidian" not respond, or what causes other write errors?',
              bullets: [
                '**Open in Obsidian has no response**: Make sure the Obsidian desktop app is installed, your browser did not block the external `obsidian://` prompt, and **this exact Vault folder has been opened in Obsidian at least once** (AI Studio Enhancer matches the Vault by its folder name).',
                '**Other write failures**: Disk full, a file locked by another app, or OS-level read-only permissions can trigger a general write error. Use **Download ZIP once** or **Always use ZIP** on the notification to save everything safely.'
              ]
            }
          ]
        }
      ]
    },
    zh_CN: {
      docTitle: 'Obsidian 导出指南 — AI Studio Enhancer',
      crumbTitle: 'Obsidian 导出指南',
      tocHeading: '本页目录',
      tocAriaLabel: '页面目录',
      langSwitchAria: '切换语言',
      themeToDarkAria: '切换到深色模式',
      themeToLightAria: '切换到浅色模式',
      copyEmailAria: '复制邮箱地址',
      copyToastText: '已复制：cx2dev@outlook.com',
      feedbackLabel: '问题未解决？联系',
      bannerJumpLabel: '定位到排查项',
      bannerCloseAria: '关闭提示',
      reasonNotices: {
        unsupported: '当前浏览器不支持直接写入本地仓库文件夹，请改用 Obsidian ZIP 导出。',
        security: '当前目录受浏览器安全策略限制，无法直接写入。',
        abort: '未选择仓库目录（如使用 iCloud 等受限目录可能无法直接选中）。',
        not_found: '之前绑定的 Obsidian 仓库文件夹已被移动或删除。',
        not_allowed: '浏览器未授予该仓库文件夹的写入权限。',
        unknown: '直接写入 Obsidian 仓库时发生异常，可改用 Obsidian ZIP 完成导出。'
      },
      heroTitle: 'Obsidian 导出指南',
      heroSubtitle:
        '将 Google AI Studio 对话（含图片、音视频与文件附件）在浏览器本地保存到 Obsidian Vault。',
      sections: [
        {
          id: 'quickstart',
          tocTitle: '快速开始',
          heading: '1. 快速开始',
          steps: [
            '在 **Google AI Studio** 对话页面，点击右上角工具栏中的 **Obsidian** 图标。',
            '在导出窗口确认笔记标题与目标文件夹（默认 `AI Studio`）。默认已勾选**包含附件**以离线保存图片、音视频与文件附件，首次点击**关联仓库**绑定本地 Obsidian 仓库根目录即可；若只需保存纯文本，取消勾选即可。',
            '点击**导出**。直接保存到本地仓库后，可点击顶部提示条中的**在 Obsidian 中打开**立即查看；勾选导出窗口中的**记住设置，下次不再询问**（或在 AI Studio Enhancer 扩展设置关闭**每次导出前询问**），即可一键静默导出。'
          ]
        },
        {
          id: 'modes',
          tocTitle: '导出方式与结构',
          heading: '2. 导出方式与目录结构',
          intro: '根据是否导出附件以及是否绑定本地仓库目录，AI Studio Enhancer 提供三种导出方式：',
          tableHeaders: ['方式', '适用场景', '导出结果'],
          tableRows: [
            [
              '**直接保存至本地仓库**',
              '桌面端 Chromium 浏览器，已绑定本地普通仓库目录',
              '直接写入 `<Note>.md` 与 `./assets/<Note>/` 到目标文件夹，支持一键**在 Obsidian 中打开**。'
            ],
            [
              '**Obsidian ZIP**',
              'macOS iCloud 仓库、系统受限目录或不支持直接保存至本地目录的浏览器',
              '下载不套外层目录的 `<Note>.zip`，解压后直接拖入目标笔记文件夹即可，无需手动整理层级，效果与直接保存到仓库一致。'
            ],
            [
              '**`obsidian://` URI**',
              '纯文本导出且未绑定本地仓库目录',
              '通过剪贴板中转写入带 YAML Frontmatter 的 Markdown，并唤起 Obsidian（需 Obsidian 1.7.2+）。'
            ]
          ],
          treeCaption: '直接保存至本地仓库与 Obsidian ZIP 都会将笔记与附件整洁归档到你的笔记文件夹（如 `AI Studio/`）中：',
          treeCode:
            '<Obsidian Vault>/\n' +
            '└── AI Studio/\n' +
            '    ├── <Note Title>.md\n' +
            '    └── assets/\n' +
            '        └── <Note Title>/\n' +
            '            ├── turn01_img01.png\n' +
            '            ├── turn02_video01.mp4\n' +
            '            ├── report.pdf\n' +
            '            └── audio_clip.mp3',
          treeNote:
            '与顶部工具栏常规「下载 Markdown (ZIP)」不同，**Obsidian ZIP** 不套外层同名文件夹（压缩包根目录直接是 `<Note Title>.md` 和 `assets/<Note Title>/`），解压后直接拖进 `<Obsidian Vault>/<笔记文件夹>/` 即可匹配路径。'
        },
        {
          id: 'duplicates',
          tocTitle: '重复导出策略',
          heading: '3. 重复导出策略（更新 vs 副本）',
          paragraphs: [
            '已保存对话的 Obsidian 导出会在笔记的 YAML Frontmatter 中记录 `chat_id`（未保存的 `new_chat` 草稿不会写入）。直接保存至本地仓库时，再次导出到同一文件夹会自动识别 `<Note>.md` 是否属于当前对话。',
            '你可以在 AI Studio Enhancer 扩展设置的**已有笔记时**中设置默认策略（**更新** / **副本**），或在每次导出窗口中单独选择：'
          ],
          bullets: [
            '**更新**：在同一位置覆盖写入 `<Note>.md`，让笔记始终保持最新对话状态，避免产生重复文件。',
            '**副本**：自动在文件名与附件目录后追加 ` (2)`、` (3)`（即 `<Note> (2).md` 与 `assets/<Note> (2)/`），保留历史版本；如果同目录下恰好存在其他对话的同名笔记，也会自动按副本编号隔离，绝不会误覆盖。',
            '**改标题另存**：在导出窗口中修改**标题**，也会直接保存为独立的新笔记。'
          ],
          calloutSummary: '使用「更新」前请注意手动批注保护',
          calloutBody:
            '**「更新」会原地全量覆写 `<Note>.md` 正文。**如果你已经在 Obsidian 中为该笔记补充了手写批注、自定义标签或双链，请在导出前改选**副本**或修改标题，以免个人批注被覆盖。'
        },
        {
          id: 'attachments',
          tocTitle: '附件与体积上限',
          heading: '4. 附件、Drive 文件与体积上限',
          bullets: [
            '**内联图片与音视频**：Google AI Studio 对话中的内联图片、音频与视频会直接在页面内解码并保存到 `assets/<Note>/`，在笔记中使用 Obsidian 原生嵌入语法（`![...](./assets/<Note>/...)`），无需额外扩展权限。',
            '**Google Drive 附件**：对话中挂载的 Google Drive 文件会自动复用当前页面 Drive 会话下载；支持的 Google Docs / Sheets / Slides 会自动导出为 `.docx` / `.xlsx` / `.pptx`，其余不支持的云端类型会安全跳过并保留提示。',
            '**YouTube 视频链接**：提问中附带的 YouTube 视频会在笔记中保留为可点击的 Markdown 链接（`> [YouTube Video](...)`）。',
            '**附件体积上限**：为避免浏览器内存溢出，单个附件上限为 **80 MB**，单次导出累计附件上限为 **400 MB**（直接保存至本地仓库与 Obsidian ZIP 均适用）；超出部分会自动跳过并在笔记中保留降级提示。'
          ]
        },
        {
          id: 'troubleshooting',
          tocTitle: '常见问题排查',
          heading: '5. 常见问题与故障排查',
          faqs: [
            {
              id: 'faq-unsupported',
              q: '为什么当前浏览器不支持直接写入 Obsidian 仓库？',
              bullets: [
                '**依赖浏览器本地目录写入 API**：直接写入本地仓库需要浏览器提供 `showDirectoryPicker`（File System Access API），桌面版 **Google Chrome** 与 **Microsoft Edge** 原生支持；部分浏览器（如 Firefox、Safari，或禁用了该 API 的隐私浏览器）暂不支持。',
                '**推荐做法**：直接在提示卡片中选择**本次下载 ZIP**或**以后默认用 ZIP**，解压到仓库目录即可获得完全相同的笔记与附件结构；如需一键直写仓库，可改用桌面版 Chrome 或 Edge。'
              ]
            },
            {
              id: 'faq-icloud',
              q: '为什么 macOS iCloud 仓库或 Windows 系统目录无法直接写入？',
              paragraphs: [
                'Chromium 内核浏览器会对受保护路径执行严格的安全拦截策略，包括 macOS iCloud Drive（`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/`）、`~/Library` 层级、Windows 系统/程序目录及磁盘根目录。在 macOS 选择目录时，iCloud 文件夹也可能会呈灰不可选。'
              ],
              bullets: [
                '**选择 A — 保留 iCloud 多端同步**：不要为了扩展去迁移 iCloud 仓库。在提示条中点击**本次下载 ZIP**或**以后默认用 ZIP**，将 Obsidian ZIP 解压后直接拖入 iCloud 仓库对应的笔记文件夹即可。',
                '**选择 B — 启用本地仓库直接保存**：如果不依赖 iCloud 同步（或之前选择了 Windows 受保护根目录），可将仓库建在或移至普通本地子目录（如 `~/Documents/Obsidian/MyVault`）再绑定。'
              ]
            },
            {
              id: 'faq-moved',
              q: '绑定的仓库文件夹被移动、删除，或想更换仓库怎么办？',
              paragraphs: [
                '当检测到原绑定目录不存在时，AI Studio Enhancer 会自动清除旧绑定，并通过提示条引导你使用 Obsidian ZIP 完成本次导出。',
                '如需主动换绑其他仓库，可在 **AI Studio Enhancer 扩展设置**中点击已绑定仓库名称旁的 `×`，或在导出窗口中点击**更换**重新选择文件夹。'
              ]
            },
            {
              id: 'faq-permissions',
              q: '文件夹写入权限在重启、拒绝授权或无痕模式下如何表现？',
              bullets: [
                '**Chrome 122+ 持久化权限**：成功绑定目录后，浏览器重启通常会自动记住读写权限，或在导出时弹出轻量级原地确认提示，无需重新浏览目录。',
                '**权限被拒后**：写入阶段触发权限拒绝时插件会自动清除旧绑定；若是在导出窗口内弹出的授权框中点了拒绝，下次导出可在窗口内直接重选目录（或在 AI Studio Enhancer 扩展设置点 `×` 清除旧绑定）。',
                '**浏览器不再弹窗时**：打开 `aistudio.google.com`，点击地址栏最左侧的「查看网站信息」图标，将**文件编辑**权限改回允许。',
                '**无痕模式与静默纯文本重启降级**：无痕窗口不共享常规窗口的目录访问权限与持久化权限；此外，若同时关闭了**每次导出前询问**与**导出附件**，浏览器重启后若尚未重新获得目录授权，将静默降级走 `obsidian://` 协议，不会打断你的静默导出流程。'
              ]
            },
            {
              id: 'faq-images',
              q: '为什么部分附件或 Drive 文件被跳过？',
              bullets: [
                '**Drive 会话未就绪或已过期**：在 Google AI Studio 页面中滚动到包含附件的对话轮次，或刷新页面后重试导出，即可重新获取有效的 Drive 会话令牌。',
                '**体积上限保护**：单个附件超过 **80 MB**，或单次导出累计附件体积超过 **400 MB** 时，超出部分将被跳过并保留降级说明，以防浏览器内存溢出。',
                '**不支持的 Google Workspace 文件**：除支持自动导出的 Docs / Sheets / Slides 外，其他无法导出的原生 Google Workspace 文件会跳过并保留提示。'
              ]
            },
            {
              id: 'faq-empty',
              q: '对话里没有任何附件时，会建空 `assets/` 目录或生成只有 1 个 `.md` 的 ZIP 吗？',
              paragraphs: [
                '不会。若当前对话没有可下载的附件：在**直接保存至本地仓库**模式下仅保存 `<Note>.md`，不会创建空的 `assets/` 文件夹；在 **Obsidian ZIP** 或未绑定模式下会直接跳过打包，改用 `obsidian://` 直接生成笔记，不产生单文件 ZIP。'
              ]
            },
            {
              id: 'faq-open',
              q: '点击「在 Obsidian 中打开」无响应，或遇到其他写入失败怎么办？',
              bullets: [
                '**点击「在 Obsidian 中打开」无响应**：请确认桌面版 Obsidian 已安装、浏览器未拦截 `obsidian://` 外部协议弹窗，并且**该仓库文件夹至少已在 Obsidian 客户端中打开注册过一次**（AI Studio Enhancer 按文件夹名称匹配对应仓库）。',
                '**其他写入失败**：磁盘空间不足、目标文件被其他程序占用或系统只读权限等异常会触发通用兜底提示，点击提示条中的**本次下载 ZIP**或**以后默认用 ZIP**即可安全导出。'
              ]
            }
          ]
        }
      ]
    },
    zh_TW: {
      docTitle: 'Obsidian 匯出指南 — AI Studio Enhancer',
      crumbTitle: 'Obsidian 匯出指南',
      tocHeading: '本頁目錄',
      tocAriaLabel: '頁面目錄',
      langSwitchAria: '切換語言',
      themeToDarkAria: '切換至深色模式',
      themeToLightAria: '切換至淺色模式',
      copyEmailAria: '複製電子郵件地址',
      copyToastText: '已複製：cx2dev@outlook.com',
      feedbackLabel: '問題未解決？聯繫',
      bannerJumpLabel: '定位到排查項目',
      bannerCloseAria: '關閉提示',
      reasonNotices: {
        unsupported: '目前瀏覽器不支援直接寫入本機保管庫資料夾，請改用 Obsidian ZIP 匯出。',
        security: '目前資料夾受瀏覽器安全原則限制，無法直接寫入。',
        abort: '未選擇保管庫資料夾（如使用 iCloud 等受限目錄可能無法直接選取）。',
        not_found: '先前綁定的 Obsidian 保管庫資料夾已被移動或刪除。',
        not_allowed: '瀏覽器未授予此保管庫資料夾的寫入權限。',
        unknown: '直接寫入 Obsidian 保管庫時發生異常，可改用 Obsidian ZIP 完成匯出。'
      },
      heroTitle: 'Obsidian 匯出指南',
      heroSubtitle:
        '將 Google AI Studio 對話（含圖片、音訊、影片與檔案附件）在瀏覽器本機儲存至 Obsidian 保管庫。',
      sections: [
        {
          id: 'quickstart',
          tocTitle: '快速開始',
          heading: '1. 快速開始',
          steps: [
            '在 **Google AI Studio** 對話頁面，點擊右上角工具列中的 **Obsidian** 圖示。',
            '在匯出視窗確認筆記標題與目標資料夾（預設 `AI Studio`）。預設已勾選**包含附件**以離線儲存圖片、音訊、影片與檔案附件，首次點擊**連結保管庫**綁定本機 Obsidian 保管庫根目錄即可；若僅需純文字匯出，取消勾選即可。',
            '點擊**匯出**。直接儲存至本機保管庫後，可點擊頂部提示條上的**在 Obsidian 中開啟**立即檢視；勾選匯出視窗中的**記住設定，下次不再詢問**（或在 AI Studio Enhancer 擴充功能設定關閉**每次匯出前詢問**），即可一鍵靜默匯出。'
          ]
        },
        {
          id: 'modes',
          tocTitle: '匯出方式與結構',
          heading: '2. 匯出方式與目錄結構',
          intro: '依是否匯出附件及是否已綁定本機保管庫資料夾，AI Studio Enhancer 提供三種匯出方式：',
          tableHeaders: ['方式', '適用情境', '匯出結果'],
          tableRows: [
            [
              '**直接儲存至本機保管庫**',
              '桌面端 Chromium 瀏覽器，已綁定一般本機保管庫資料夾',
              '直接寫入 `<Note>.md` 與 `./assets/<Note>/` 至目標資料夾，支援一鍵**在 Obsidian 中開啟**。'
            ],
            [
              '**Obsidian ZIP**',
              'macOS iCloud 保管庫、系統受限目錄或不支援直接儲存至本機資料夾的瀏覽器',
              '下載不包外層資料夾的 `<Note>.zip`，解壓縮後直接拖入目標筆記資料夾即可，無須手動整理層級，效果與直接儲存至保管庫一致。'
            ],
            [
              '**`obsidian://` URI**',
              '純文字匯出且未綁定本機保管庫資料夾',
              '透過剪貼簿中轉寫入含 YAML Frontmatter 的 Markdown，並開啟 Obsidian（需 Obsidian 1.7.2+）。'
            ]
          ],
          treeCaption: '直接儲存至本機保管庫與 Obsidian ZIP 都會將筆記與附件整潔歸檔至目標筆記資料夾（如 `AI Studio/`）：',
          treeCode:
            '<Obsidian Vault>/\n' +
            '└── AI Studio/\n' +
            '    ├── <Note Title>.md\n' +
            '    └── assets/\n' +
            '        └── <Note Title>/\n' +
            '            ├── turn01_img01.png\n' +
            '            ├── turn02_video01.mp4\n' +
            '            ├── report.pdf\n' +
            '            └── audio_clip.mp3',
          treeNote:
            '不同於工具列一般「下載 Markdown (ZIP)」，**Obsidian ZIP** 不包外層同名資料夾（壓縮檔根目錄即為 `<Note Title>.md` 與 `assets/<Note Title>/`），解壓縮後直接拖進 `<Obsidian Vault>/<筆記資料夾>/` 即可直接使用。'
        },
        {
          id: 'duplicates',
          tocTitle: '重複匯出策略',
          heading: '3. 重複匯出策略（更新 vs 副本）',
          paragraphs: [
            '已儲存對話的 Obsidian 匯出會在筆記的 YAML Frontmatter 中記錄 `chat_id`（未儲存的 `new_chat` 草稿不會寫入）。直接儲存至本機保管庫時，再次匯出至同一資料夾會自動判斷 `<Note>.md` 是否屬於目前對話。',
            '你可在 AI Studio Enhancer 擴充功能設定的**已有筆記時**選擇預設策略（**更新** / **副本**），或在匯出視窗中單次切換：'
          ],
          bullets: [
            '**更新**：在原地覆寫 `<Note>.md`，讓筆記持續維持最新內容，不累積重複檔案。',
            '**副本**：自動於檔名與附件目錄後方加上 ` (2)`、` (3)`（如 `<Note> (2).md` 與 `assets/<Note> (2)/`），保留舊版快照；若同資料夾恰巧有其他對話的同名筆記，也會自動以副本編號區隔，不會誤覆寫。',
            '**變更標題另存**：在匯出視窗更改**標題**，同樣會存成獨立的新筆記。'
          ],
          calloutSummary: '使用「更新」前請留意手動批註保護',
          calloutBody:
            '**「更新」會原地完整覆寫 `<Note>.md` 內容。**若你已在 Obsidian 中為該筆記新增手寫批註、標籤或雙向連結，匯出前請改選**副本**或修改標題，避免手動編輯被覆蓋。'
        },
        {
          id: 'attachments',
          tocTitle: '附件與大小上限',
          heading: '4. 附件、Drive 檔案與大小上限',
          bullets: [
            '**內嵌圖片與音訊／影片**：Google AI Studio 對話中的內嵌圖片、音訊與影片會直接在頁面內解碼並儲存至 `assets/<Note>/`，於筆記中使用 Obsidian 原生嵌入語法（`![...](./assets/<Note>/...)`），無須額外擴充功能權限。',
            '**Google Drive 附件**：對話中掛載的 Google Drive 檔案會自動重用目前頁面的 Drive 工作階段下載；支援的 Google Docs / Sheets / Slides 會自動匯出為 `.docx` / `.xlsx` / `.pptx`，其餘不支援的雲端檔案類型會安全略過並保留提示。',
            '**YouTube 影片連結**：提問中附帶的 YouTube 影片會在筆記中保留為可點擊的 Markdown 連結（`> [YouTube Video](...)`）。',
            '**附件大小上限**：為避免瀏覽器記憶體溢位，單一附件上限為 **80 MB**，單次匯出累計附件上限為 **400 MB**（直接儲存至本機保管庫與 Obsidian ZIP 皆適用）；超出項目會自動略過並於筆記中保留降級提示。'
          ]
        },
        {
          id: 'troubleshooting',
          tocTitle: '常見問題排查',
          heading: '5. 常見問題與故障排查',
          faqs: [
            {
              id: 'faq-unsupported',
              q: '為什麼目前瀏覽器不支援直接寫入 Obsidian 保管庫？',
              bullets: [
                '**依賴瀏覽器本機資料夾寫入 API**：直接寫入本機保管庫需要瀏覽器支援 `showDirectoryPicker`（File System Access API），桌面版 **Google Chrome** 與 **Microsoft Edge** 原生支援；部分瀏覽器（如 Firefox、Safari，或停用該 API 的隱私瀏覽器）暫不支援。',
                '**建議做法**：直接在提示卡片點選**本次下載 ZIP**或**以後預設用 ZIP**，解壓縮至保管庫資料夾即可獲得完全相同的筆記與附件結構；如需一鍵直寫，可改用桌面版 Chrome 或 Edge。'
              ]
            },
            {
              id: 'faq-icloud',
              q: '為何 macOS iCloud 保管庫或 Windows 系統目錄無法直接寫入？',
              paragraphs: [
                'Chromium 核心瀏覽器會對受保護路徑套用嚴格的安全原則，涵蓋 macOS iCloud 雲碟（`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/`）、`~/Library` 階層、Windows 系統/程式目錄及磁碟根目錄。在 macOS 選取目錄時，iCloud 資料夾也可能會呈現灰色無法選取。'
              ],
              bullets: [
                '**選項 A — 保留 iCloud 多裝置同步**：無需為了擴充功能搬移保管庫。於提示條點擊**本次下載 ZIP** 或**以後預設用 ZIP**，將 Obsidian ZIP 解壓縮後直接拖入 iCloud 保管庫的筆記資料夾即可。',
                '**選項 B — 啟用本機保管庫直接儲存**：若不依賴 iCloud 同步（或誤選了 Windows 受保護根目錄），將保管庫建於或移至一般本機子目錄（如 `~/Documents/Obsidian/MyVault`）即可重新綁定並直接儲存。'
              ]
            },
            {
              id: 'faq-moved',
              q: '綁定的保管庫資料夾被移動、刪除，或想更換保管庫怎麼辦？',
              paragraphs: [
                '偵測到原綁定資料夾遺失時，AI Studio Enhancer 會自動清除失效綁定，並透過提示條提供 Obsidian ZIP 備援下載。',
                '若要主動更換保管庫，可在 **AI Studio Enhancer 擴充功能設定**點擊保管庫名稱旁的 `×`，或在匯出視窗點擊**更換**另選資料夾。'
              ]
            },
            {
              id: 'faq-permissions',
              q: '資料夾權限在重啟、拒絕授權或無痕視窗下如何運作？',
              bullets: [
                '**Chrome 122+ 持久化權限**：成功綁定目錄後，瀏覽器重啟通常會記住讀寫權限，或在匯出時顯示一鍵重新授權提示，不需再次瀏覽尋找資料夾。',
                '**權限遭拒後**：寫入階段遇到權限遭拒時會自動清除舊綁定；若是在匯出視窗內跳出的系統授權提示中按下拒絕，下次匯出可直接於匯出視窗重選目錄（或至 AI Studio Enhancer 擴充功能設定點 `×` 清除舊綁定）。',
                '**瀏覽器不再跳出授權提示時**：前往 `aistudio.google.com`，點擊網址列最左側的「查看網站資訊」圖示，將**檔案編輯**改回允許。',
                '**無痕模式與靜默純文字重啟降級**：無痕視窗不會沿用一般視窗的資料夾存取權限；另外若同時關閉**每次匯出前詢問**與**匯出附件**，瀏覽器重啟後若尚未重新授予目錄權限，會自動靜默改走 `obsidian://` 協議，不會彈窗打斷。'
              ]
            },
            {
              id: 'faq-images',
              q: '為什麼部分附件或 Drive 檔案會被略過？',
              bullets: [
                '**Drive 工作階段未就緒或已過期**：在 Google AI Studio 頁面中捲動至包含附件的對話輪次，或重新整理頁面後再重試匯出，即可重新取得有效的 Drive 工作階段權杖。',
                '**檔案大小上限**：單一附件超過 **80 MB**，或單次匯出總體積超過 **400 MB** 時，超出項目會被略過並保留降級說明。',
                '**不支援的 Google Workspace 檔案**：除支援自動匯出的 Docs / Sheets / Slides 外，其餘無法匯出的原生 Google Workspace 檔案會略過並保留提示。'
              ]
            },
            {
              id: 'faq-empty',
              q: '對話沒有任何附件時，會建空的 `assets/` 資料夾或產生單檔 ZIP 嗎？',
              paragraphs: [
                '不會。若對話沒有可下載附件：**直接儲存至本機保管庫**僅儲存 `<Note>.md` 而不會建立空的 `assets/` 目錄；**Obsidian ZIP** 或未綁定模式則會略過打包，改由 `obsidian://` 直接傳送筆記。'
              ]
            },
            {
              id: 'faq-open',
              q: '點擊「在 Obsidian 中開啟」沒反應，或遇到其他寫入錯誤怎麼辦？',
              bullets: [
                '**在 Obsidian 中開啟無反應**：請確認已安裝桌面版 Obsidian、瀏覽器未封鎖 `obsidian://` 外部通訊協定提示，且**該保管庫資料夾至少已在 Obsidian 用戶端開啟註冊過一次**（AI Studio Enhancer 依資料夾名稱對應保管庫）。',
                '**其他寫入失敗**：磁碟空間不足、檔案正被其他程式鎖定或系統唯讀權限等情況，皆可透過提示條上的**本次下載 ZIP** 或**以後預設用 ZIP** 安全完成匯出。'
              ]
            }
          ]
        }
      ]
    },
    ja: {
      docTitle: 'Obsidian エクスポートガイド — AI Studio Enhancer',
      crumbTitle: 'Obsidian ガイド',
      tocHeading: '目次',
      tocAriaLabel: 'ページ内目次',
      langSwitchAria: '言語を切り替え',
      themeToDarkAria: 'ダークテーマに切り替え',
      themeToLightAria: 'ライトテーマに切り替え',
      copyEmailAria: 'メールアドレスをコピー',
      copyToastText: 'コピーしました: cx2dev@outlook.com',
      feedbackLabel: '解決しない場合はお問い合わせ',
      bannerJumpLabel: '対処法へ移動',
      bannerCloseAria: '通知を閉じる',
      reasonNotices: {
        unsupported: 'このブラウザはローカル保管庫フォルダへの直接書き込みに対応していません。Obsidian ZIP をご利用ください。',
        security: 'ブラウザのセキュリティ制限により、選択したフォルダへのアクセスがブロックされました。',
        abort: '保管庫フォルダが選択されませんでした（iCloud などの制限領域は選択できない場合があります）。',
        not_found: '紐付け済みの Obsidian 保管庫フォルダが移動または削除されました。',
        not_allowed: '保管庫フォルダへの書き込み権限が拒否されました。',
        unknown: 'Obsidian 保管庫への直接保存中に予期しないエラーが発生しました。'
      },
      heroTitle: 'Obsidian エクスポートガイド',
      heroSubtitle:
        'Google AI Studio の会話（画像・音声・動画・添付ファイルを含む）をブラウザからローカルの Obsidian 保管庫へ保存します。',
      sections: [
        {
          id: 'quickstart',
          tocTitle: 'クイックスタート',
          heading: '1. クイックスタート',
          steps: [
            '**Google AI Studio** の会話ページで、右上ツールバーの **Obsidian** アイコンをクリックします。',
            'エクスポート画面でノートタイトルと保存先フォルダ（既定：`AI Studio`）を確認します。画像・音声・動画・添付ファイルをオフライン保存するため、既定で**添付ファイルを含める**がオンになっています。**保管庫を連携**からローカルの Obsidian 保管庫フォルダを一度紐付けてください（テキストのみの場合はチェックを外してください）。',
            '**エクスポート**をクリックします。ローカル保管庫への直接保存後は、上部通知バーの **Obsidian で開く** からすぐに確認できます。**設定を記憶して次回から確認しない**にチェックを入れる（または AI Studio Enhancer 拡張設定で**エクスポート前に確認**をオフにする）とワンクリックで静かに保存できます。'
          ]
        },
        {
          id: 'modes',
          tocTitle: '出力方式と構造',
          heading: '2. エクスポート方式とフォルダ構造',
          intro: '添付ファイルの有無とローカル保管庫フォルダの紐付け状況に応じて、3 つの方式でエクスポートできます：',
          tableHeaders: ['方式', '適した利用シーン', '出力結果'],
          tableRows: [
            [
              '**ローカル保管庫へ直接保存**',
              'デスクトップ版 Chromium ブラウザで通常のローカル保管庫を紐付け済みの場合',
              '選択したフォルダへ `<Note>.md` と `./assets/<Note>/` を直接保存し、**Obsidian で開く** が利用できます。'
            ],
            [
              '**Obsidian ZIP**',
              'macOS iCloud 保管庫、システム保護フォルダ、または直接保存非対応ブラウザ',
              '外枠フォルダのない `<Note>.zip` をダウンロードします。解凍してそのまま保存先フォルダへ入れるだけで直接保存と同じ結果になります。'
            ],
            [
              '**`obsidian://` URI**',
              'フォルダ紐付けなしのプレーンテキスト保存',
              'YAML Frontmatter 付き Markdown をクリップボード経由で渡し、`obsidian://new` で開きます（Obsidian 1.7.2+）。'
            ]
          ],
          treeCaption: 'ローカル保管庫への直接保存と Obsidian ZIP のどちらも、指定したノートフォルダ（例：`AI Studio/`）内に整理して出力します：',
          treeCode:
            '<Obsidian Vault>/\n' +
            '└── AI Studio/\n' +
            '    ├── <Note Title>.md\n' +
            '    └── assets/\n' +
            '        └── <Note Title>/\n' +
            '            ├── turn01_img01.png\n' +
            '            ├── turn02_video01.mp4\n' +
            '            ├── report.pdf\n' +
            '            └── audio_clip.mp3',
          treeNote:
            '上部ツールバー通常の「Markdown ZIP」と異なり、**Obsidian ZIP** は外側の同名ルートフォルダを作らず、アーカイブ直下に `<Note Title>.md` と `assets/<Note Title>/` をそのまま配置する構成です。解凍して `<Obsidian Vault>/<ノートフォルダ>/` へ入れるだけでリンクがそのまま機能します。'
        },
        {
          id: 'duplicates',
          tocTitle: '重複時のポリシー',
          heading: '3. 重複エクスポート時のポリシー（更新 vs コピー）',
          paragraphs: [
            '保存済み会話の Obsidian エクスポートでは、ノートの YAML Frontmatter に `chat_id` が記録されます（未保存の `new_chat` 下書きには付与されません）。ローカル保管庫へ直接保存する際、同じノートフォルダへ再エクスポートすると既存の `<Note>.md` が同一会話かどうかを自動判定します。',
            'AI Studio Enhancer 拡張設定の**既存ノートがある場合**（**更新** / **コピー**）、またはエクスポート画面のボタンから動作を選べます：'
          ],
          bullets: [
            '**更新**：既存の `<Note>.md` を最新の会話内容で上書きし、重複ファイルを増やさずに保ちます。',
            '**コピー**：`<Note> (2).md` と `assets/<Note> (2)/` のように自動で連番を付けて別名保存します。別の会話が偶然同じタイトルだった場合も、上書きせず自動で連番コピーを作成します。',
            '**タイトル変更で別保存**：エクスポート画面で**タイトル**を書き換えて保存すると、常に新しいノートとして保存されます。'
          ],
          calloutSummary: '「更新」を使う際の手書きメモ保護について',
          calloutBody:
            '**「更新」は `<Note>.md` の内容をその場で全面上書きします。**すでに Obsidian 側で追記メモ・独自タグ・バックリンクなどを加えている場合は、上書きを防ぐため**コピー**を選ぶかタイトルを変更してください。'
        },
        {
          id: 'attachments',
          tocTitle: '添付ファイルと制限',
          heading: '4. 添付ファイル・Drive ファイルとサイズ上限',
          bullets: [
            '**インライン画像・音声・動画**：Google AI Studio の会話に含まれるインラインメディアはページ内で直接デコードされ、`assets/<Note>/` に保存されます。ノート内では Obsidian 標準の埋め込み記法（`![...](./assets/<Note>/...)`）を使用し、追加の拡張機能権限は不要です。',
            '**Google Drive 添付ファイル**：会話に添付された Google Drive ファイルは現在の Drive セッションを再利用して自動ダウンロードされます。対応する Google ドキュメント・スプレッドシート・スライドは `.docx` / `.xlsx` / `.pptx` に自動変換され、非対応の Workspace ファイルは注記付きでスキップされます。',
            '**YouTube 動画リンク**：プロンプトに添付された YouTube 動画はクリック可能な Markdown リンク（`> [YouTube Video](...)`）として保持されます。',
            '**添付ファイルのサイズ上限**：ブラウザの動作を安定させるため、1 ファイルあたり **80 MB**、1 回のエクスポート合計 **400 MB** まで対応しています（直接保存・Obsidian ZIP 共通）。上限を超えるファイルはスキップされ、フォールバック注記が残ります。'
          ]
        },
        {
          id: 'troubleshooting',
          tocTitle: 'トラブルシューティング',
          heading: '5. よくある質問とトラブルシューティング',
          faqs: [
            {
              id: 'faq-unsupported',
              q: 'なぜ現在のブラウザは Obsidian 保管庫への直接保存に対応していないのですか？',
              bullets: [
                '**File System Access API が必要です**：ローカルフォルダへの直接保存にはブラウザの `showDirectoryPicker` API が必要です。デスクトップ版 **Google Chrome** や **Microsoft Edge** で利用できますが、Firefox・Safari や API を無効化したブラウザでは利用できません。',
                '**おすすめの対処法**：通知カードの**今回のみ ZIP で保存**または**今後は常に ZIP を使用**を選択してください。Obsidian ZIP を保管庫フォルダに展開するだけで全く同じ構成になります。ワンクリック直接保存を使いたい場合はデスクトップ版 Chrome または Edge をご利用ください。'
              ]
            },
            {
              id: 'faq-icloud',
              q: 'macOS の iCloud 保管庫や Windows のシステムフォルダに書き込めないのはなぜですか？',
              paragraphs: [
                'Chromium 系ブラウザはセキュリティ方針により、macOS の iCloud Drive（`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/`）や `~/Library` 配下、Windows のシステム/プログラムフォルダやドライブ直下への書き込みを制限します。macOS ではピッカー上で iCloud フォルダがグレーアウトする場合もあります。'
              ],
              bullets: [
                '**選択肢 A — iCloud 同期を維持する**：拡張機能のために保管庫を移動する必要はありません。通知バーの**今回のみ ZIP で保存**または**今後は常に ZIP を使用**を選び、Obsidian ZIP を解凍して iCloud 保管庫のノートフォルダへ入れてください。',
                '**選択肢 B — ローカル保管庫へ直接保存する**：iCloud 同期が不要な場合（または Windows の保護されたルートを指定していた場合）は、`~/Documents/Obsidian/MyVault` などの一般的なローカルサブフォルダに保管庫を配置して紐付け直してください。'
              ]
            },
            {
              id: 'faq-moved',
              q: '紐付けた保管庫フォルダを移動・削除した場合や変更したい場合は？',
              paragraphs: [
                '元のフォルダが見つからない場合、AI Studio Enhancer は古い紐付けを自動解除し、通知バーから Obsidian ZIP でそのまま保存できるようにします。',
                '別の保管庫へ切り替えたいときは、**AI Studio Enhancer 拡張設定**で保管庫名の横にある `×` を押すか、エクスポート画面で**変更**をクリックして再選択してください。'
              ]
            },
            {
              id: 'faq-permissions',
              q: 'ブラウザ再起動後や権限拒否後、シークレットモードでの権限の扱いは？',
              bullets: [
                '**Chrome 122+ の永続権限**：一度許可したローカル保管庫フォルダは、再起動後も権限が記憶されるか、フォルダを選び直さずに再認可ダイアログだけで復帰できます。',
                '**権限が拒否された場合**：書き込み時に拒否されると古い紐付けは自動クリアされます。エクスポート画面内の確認ダイアログで拒否した場合は、次回エクスポート画面でそのまま再選択できます（AI Studio Enhancer 拡張設定の `×` でも解除可能です）。',
                '**ブラウザが再確認を出さなくなった場合**：`aistudio.google.com` のアドレスバー左端にある「サイト情報を表示」アイコンから、**ファイル編集**を「許可」に戻してください。',
                '**シークレットモードとサイレント・テキスト保存のフォールバック**：シークレットウィンドウは通常ウィンドウの権限を引き継ぎません。また、**エクスポート前に確認**と**添付ファイル**の両方がオフの状態でブラウザを再起動し未許可だった場合は、操作を妨げないよう自動的に `obsidian://` URI 方式へフォールバックします。'
              ]
            },
            {
              id: 'faq-images',
              q: '一部の添付ファイルや Drive ファイルがスキップされる理由は？',
              bullets: [
                '**Drive セッションの期限切れ・未初期化**：Google AI Studio で添付ファイルを含むターンまでスクロールするか、ページを再読み込みしてから再度エクスポートしてください。',
                '**サイズ上限**：1 ファイル **80 MB** 超、または 1 回のエクスポート合計 **400 MB** を超える添付ファイルはブラウザ保護のためスキップされ、フォールバック注記が残ります。',
                '**非対応の Google Workspace ファイル**：Docs / Sheets / Slides 以外の自動エクスポート非対応の Google Workspace ファイルは注記付きでスキップされます。'
              ]
            },
            {
              id: 'faq-empty',
              q: '添付ファイルが 0 件のとき、空の `assets/` や 1 ファイルだけの ZIP が作られますか？',
              paragraphs: [
                'いいえ。ダウンロード可能な添付ファイルがない場合、直接保存では空の `assets/` フォルダを作らず `<Note>.md` のみを書き込み、Obsidian ZIP や未紐付け時は ZIP を生成せず `obsidian://` で直接ノートを作成します。'
              ]
            },
            {
              id: 'faq-open',
              q: '「Obsidian で開く」が反応しない場合や、その他の書き込みエラーが出た場合は？',
              bullets: [
                '**Obsidian で開く が反応しない**：デスクトップ版 Obsidian がインストールされているか、ブラウザが `obsidian://` 起動確認をブロックしていないか、そして**その保管庫フォルダを Obsidian アプリ側で一度以上開いて登録済みか**（フォルダ名で照合します）をご確認ください。',
                '**その他の書き込みエラー**：ディスク容量不足、他アプリによるファイルロック、OS 側の読み取り専用制限などが原因の場合は、通知バーの**今回のみ ZIP で保存**または**今後は常に ZIP を使用**から安全に出力できます。'
              ]
            }
          ]
        }
      ]
    },
    ko: {
      docTitle: 'Obsidian 내보내기 가이드 — AI Studio Enhancer',
      crumbTitle: 'Obsidian 가이드',
      tocHeading: '이 페이지 목차',
      tocAriaLabel: '페이지 목차',
      langSwitchAria: '언어 선택',
      themeToDarkAria: '다크 테마로 전환',
      themeToLightAria: '라이트 테마로 전환',
      copyEmailAria: '이메일 주소 복사',
      copyToastText: '복사됨: cx2dev@outlook.com',
      feedbackLabel: '해결되지 않았나요? 문의',
      bannerJumpLabel: '해결 방법으로 이동',
      bannerCloseAria: '알림 닫기',
      reasonNotices: {
        unsupported: '이 브라우저는 로컬 보관함 폴더 직접 쓰기를 지원하지 않습니다. Obsidian ZIP을 사용해 주세요.',
        security: '브라우저 보안 정책으로 인해 선택한 폴더 접근이 차단되었습니다.',
        abort: '보관함 폴더를 선택하지 않았습니다(iCloud 등 제한된 폴더는 선택할 수 없을 수 있습니다).',
        not_found: '이전에 연결된 Obsidian 보관함 폴더가 이동되었거나 삭제되었습니다.',
        not_allowed: '연결된 보관함 폴더에 대한 쓰기 권한이 거부되었습니다.',
        unknown: 'Obsidian 보관함에 직접 저장하는 중 예기치 않은 오류가 발생했습니다.'
      },
      heroTitle: 'Obsidian 내보내기 가이드',
      heroSubtitle:
        'Google AI Studio 대화(이미지, 오디오, 동영상 및 첨부 파일 포함)를 브라우저에서 로컬 Obsidian 보관함으로 안전하게 저장하세요.',
      sections: [
        {
          id: 'quickstart',
          tocTitle: '빠른 시작',
          heading: '1. 빠른 시작',
          steps: [
            '**Google AI Studio** 대화 페이지에서 오른쪽 상단 툴바의 **Obsidian** 아이콘을 클릭합니다.',
            '내보내기 창에서 노트 제목과 저장 폴더(기본값: `AI Studio`)를 확인합니다. 이미지, 오디오, 동영상 및 첨부 파일을 오프라인으로 저장하도록 **첨부파일 포함**이 기본으로 체크되어 있으니 **보관함 연결**을 눌러 로컬 Obsidian 보관함 폴더를 한 번 연결하세요(텍스트만 저장하려면 체크를 해제하면 됩니다).',
            '**내보내기**를 클릭합니다. 연결된 보관함에 직접 저장된 후에는 상단 알림의 **Obsidian에서 열기**를 눌러 바로 확인할 수 있습니다. 내보내기 창에서 **설정을 기억하고 다시 묻지 않기**를 체크하거나 AI Studio Enhancer 확장 설정에서 **내보내기 전 매번 확인**을 끄면 다음부터 한 번에 무음 내보내기가 실행됩니다.'
          ]
        },
        {
          id: 'modes',
          tocTitle: '내보내기 방식과 구조',
          heading: '2. 내보내기 방식 및 폴더 구조',
          intro: '첨부파일 포함 여부와 로컬 보관함 연결 상태에 따라 세 가지 방식으로 동작합니다:',
          tableHeaders: ['방식', '권장 상황', '출력 결과'],
          tableRows: [
            [
              '**로컬 보관함에 직접 저장**',
              '데스크톱 Chromium 브라우저에서 일반 로컬 보관함 폴더를 연결한 경우',
              '선택한 폴더에 `<Note>.md`와 `./assets/<Note>/`를 직접 저장하며, 원클릭 **Obsidian에서 열기**를 지원합니다.'
            ],
            [
              '**Obsidian ZIP**',
              'macOS iCloud 보관함, 시스템 보호 폴더 또는 로컬 폴더 직접 저장 미지원 브라우저',
              '바깥쪽 추가 폴더 없는 `<Note>.zip`을 다운로드합니다. 압축 해제 후 대상 노트 폴더에 그대로 넣으면 직접 저장과 동일하게 동작합니다.'
            ],
            [
              '**`obsidian://` URI**',
              '로컬 폴더 연결 없는 순수 텍스트 내보내기',
              'YAML Frontmatter가 포함된 Markdown을 클립보드로 전달해 `obsidian://new`로 엽니다(Obsidian 1.7.2+).'
            ]
          ],
          treeCaption: '로컬 보관함에 직접 저장과 Obsidian ZIP 모두 지정한 노트 폴더(예: `AI Studio/`) 안에 깔끔하게 정리됩니다:',
          treeCode:
            '<Obsidian Vault>/\n' +
            '└── AI Studio/\n' +
            '    ├── <Note Title>.md\n' +
            '    └── assets/\n' +
            '        └── <Note Title>/\n' +
            '            ├── turn01_img01.png\n' +
            '            ├── turn02_video01.mp4\n' +
            '            ├── report.pdf\n' +
            '            └── audio_clip.mp3',
          treeNote:
            '상단 툴바의 일반 Markdown ZIP과 달리 **Obsidian ZIP**은 바깥쪽 동명 폴더 없이 루트에 바로 `<Note Title>.md`와 `assets/<Note Title>/`를 담는 구조입니다. 압축을 풀어 `<Obsidian Vault>/<노트 폴더>/`에 그대로 넣으면 경로가 즉시 연결됩니다.'
        },
        {
          id: 'duplicates',
          tocTitle: '중복 처리 정책',
          heading: '3. 중복 내보내기 정책 (업데이트 vs 사본)',
          paragraphs: [
            '저장된 대화의 Obsidian 내보내기에서는 노트의 YAML Frontmatter에 `chat_id`가 기록됩니다(저장되지 않은 `new_chat` 초안에는 포함되지 않습니다). 로컬 보관함에 직접 저장할 때 같은 폴더로 다시 내보내면 기존 `<Note>.md`가 현재 대화인지 자동으로 판별합니다.',
            'AI Studio Enhancer 확장 설정의 **기존 노트가 있을 때**(`업데이트` / `사본`)에서 기본 동작을 정하거나, 내보내기 창에서 매번 선택할 수 있습니다:'
          ],
          bullets: [
            '**업데이트**: 기존 `<Note>.md`를 최신 대화 내용으로 제자리에서 덮어써 중복 파일을 남기지 않습니다.',
            '**사본**: 파일명과 첨부 폴더 뒤에 ` (2)`, ` (3)`을 자동으로 붙여(`<Note> (2).md`, `assets/<Note> (2)/`) 이전 기록을 보존합니다. 다른 대화가 우연히 같은 제목을 사용하더라도 자동으로 사본 번호를 붙여 덮어쓰기를 방지합니다.',
            '**제목 변경 저장**: 내보내기 창에서 **제목**을 수정하면 항상 새 노트로 별도 저장됩니다.'
          ],
          calloutSummary: '업데이트 사용 전 수동 메모 보호 안내',
          calloutBody:
            '**업데이트는 `<Note>.md` 파일 전체를 제자리에서 덮어씁니다.** 이미 Obsidian에서 수동 메모, 태그, 백링크 등을 추가했다면 편집 내용이 사라지지 않도록 **사본**을 선택하거나 제목을 변경한 뒤 내보내세요.'
        },
        {
          id: 'attachments',
          tocTitle: '첨부파일 및 제한',
          heading: '4. 첨부파일, Drive 파일 및 용량 제한',
          bullets: [
            '**인라인 이미지·오디오·동영상**: Google AI Studio 대화에 포함된 인라인 미디어는 페이지 내에서 직접 디코딩되어 `assets/<Note>/`에 저장되며, 노트에서는 Obsidian 기본 임베드 문법(`![...](./assets/<Note>/...)`)을 사용합니다. 추가 확장 프로그램 권한이 필요하지 않습니다.',
            '**Google Drive 첨부 파일**: 대화에 첨부된 Google Drive 파일은 현재 페이지의 Drive 세션을 재사용해 자동으로 다운로드됩니다. 지원되는 Google Docs / Sheets / Slides는 `.docx` / `.xlsx` / `.pptx`로 자동 변환되며, 지원되지 않는 Workspace 파일은 안내 문구와 함께 건너뜁니다.',
            '**YouTube 동영상 링크**: 프롬프트에 첨부된 YouTube 동영상은 클릭 가능한 Markdown 링크(`> [YouTube Video](...)`)로 유지됩니다.',
            '**첨부파일 용량 제한**: 브라우저 메모리 안정성을 위해 단일 첨부파일은 최대 **80 MB**, 1회 내보내기 전체 첨부파일 합계는 최대 **400 MB**까지 지원됩니다(로컬 보관함에 직접 저장 및 Obsidian ZIP 공통). 제한을 초과한 항목은 건너뛰고 안내 문구가 남습니다.'
          ]
        },
        {
          id: 'troubleshooting',
          tocTitle: '문제 해결',
          heading: '5. 자주 묻는 질문 및 문제 해결',
          faqs: [
            {
              id: 'faq-unsupported',
              q: '현재 브라우저에서 Obsidian 보관함 직접 저장이 지원되지 않는 이유는 무엇인가요?',
              bullets: [
                '**File System Access API 필요**: 로컬 폴더 직접 저장은 브라우저의 `showDirectoryPicker` API를 사용합니다. 데스크톱 **Google Chrome** 및 **Microsoft Edge**에서 지원되며, Firefox·Safari 또는 해당 API가 비활성화된 브라우저에서는 사용할 수 없습니다.',
                '**권장 해결 방법**: 알림 카드에서 **이번만 ZIP 다운로드** 또는 **앞으로 항상 ZIP 사용**을 선택해 주세요. Obsidian ZIP 압축을 보관함 폴더에 풀면 동일한 노트와 첨부 파일 구조를 얻을 수 있습니다. 원클릭 직접 저장을 원하시면 데스크톱 Chrome 또는 Edge를 사용해 주세요.'
              ]
            },
            {
              id: 'faq-icloud',
              q: 'macOS iCloud 보관함이나 Windows 시스템 폴더에 직접 저장할 수 없는 이유는 무엇인가요?',
              paragraphs: [
                'Chromium 기반 브라우저는 보안 정책에 따라 macOS iCloud Drive(`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/`), `~/Library` 하위 경로, Windows 시스템/프로그램 폴더 및 드라이브 루트에 대한 직접 저장을 차단합니다. macOS에서는 폴더 선택 창에서 iCloud 폴더가 회색으로 비활성화될 수도 있습니다.'
              ],
              bullets: [
                '**선택 A — iCloud 동기화 유지**: 확장 프로그램 때문에 보관함을 옮길 필요가 없습니다. 알림에서 **이번만 ZIP 다운로드** 또는 **앞으로 항상 ZIP 사용**을 선택한 뒤, Obsidian ZIP을 압축 해제해 iCloud 보관함의 노트 폴더에 넣으세요.',
                '**선택 B — 로컬 보관함에 직접 저장 사용**: iCloud 동기화가 필요 없거나 Windows 보호 루트 폴더를 지정했던 경우, `~/Documents/Obsidian/MyVault` 같은 일반 로컬 하위 폴더로 보관함을 두어 다시 연결하세요.'
              ]
            },
            {
              id: 'faq-moved',
              q: '연결된 보관함 폴더를 이동·삭제했거나 다른 보관함으로 바꾸고 싶으면 어떻게 하나요?',
              paragraphs: [
                '원래 폴더를 찾을 수 없는 경우, AI Studio Enhancer가 기존 연결을 자동으로 해제하고 알림을 통해 Obsidian ZIP으로 안전하게 저장할 수 있도록 안내합니다.',
                '직접 보관함을 바꾸려면 **AI Studio Enhancer 확장 설정**에서 보관함 이름 옆의 `×`를 누르거나, 내보내기 창에서 **변경**을 클릭해 새 폴더를 선택하세요.'
              ]
            },
            {
              id: 'faq-permissions',
              q: '브라우저 재시작, 권한 거부 또는 시크릿 모드에서는 권한이 어떻게 동작하나요?',
              bullets: [
                '**Chrome 122+ 영구 권한**: 한 번 연결한 로컬 폴더는 브라우저 재시작 후에도 권한이 유지되거나, 폴더를 다시 찾지 않고 간단한 재승인 창만으로 복구됩니다.',
                '**권한이 거부된 경우**: 저장 중 권한 오류가 발생하면 기존 연결이 자동 해제됩니다. 내보내기 창의 권한 요청에서 거부한 경우에는 다음 내보내기 창에서 바로 폴더를 다시 선택할 수 있습니다(또는 AI Studio Enhancer 확장 설정의 `×`로 초기화 가능).',
                '**브라우저가 다시 묻지 않는 경우**: `aistudio.google.com` 주소창 맨 왼쪽의 "사이트 정보 보기" 아이콘을 클릭해 **파일 편집** 권한을 허용으로 되돌리세요.',
                '**시크릿 모드 및 무음 텍스트 재시작 폴백**: 시크릿 창은 일반 창의 폴더 권한을 공유하지 않습니다. 또한 **내보내기 전 매번 확인**과 **첨부파일**이 모두 꺼져 있는 상태에서 브라우저를 재시작해 권한이 활성화되지 않은 경우, 흐름을 방해하지 않고 자동으로 `obsidian://` URI 경로로 폴백합니다.'
              ]
            },
            {
              id: 'faq-images',
              q: '일부 첨부 파일이나 Drive 파일이 건너뛰어지는 이유는 무엇인가요?',
              bullets: [
                '**Drive 세션 만료 또는 미준비**: Google AI Studio에서 첨부 파일이 포함된 대화로 스크롤하거나 페이지를 새로고침한 뒤 다시 내보내기를 시도하세요.',
                '**용량 제한**: 단일 첨부파일 **80 MB** 초과 또는 1회 내보내기 전체 합계 **400 MB**를 초과하면 브라우저 안정성을 위해 건너뛰고 대체 안내 문구가 남습니다.',
                '**지원되지 않는 Google Workspace 파일**: 자동 변환을 지원하는 Docs / Sheets / Slides 외의 Google Workspace 파일은 안내 문구와 함께 건너뜁니다.'
              ]
            },
            {
              id: 'faq-empty',
              q: '첨부파일이 없는 대화를 내보낼 때 빈 `assets/` 폴더나 1개짜리 ZIP이 생성되나요?',
              paragraphs: [
                '아니요. 다운로드할 첨부파일이 없으면 **로컬 보관함에 직접 저장**에서는 빈 `assets/` 폴더 없이 `<Note>.md`만 저장하며, **Obsidian ZIP** 및 미연결 상태에서는 불필요한 단일 파일 ZIP을 만들지 않고 `obsidian://`로 노트를 바로 생성합니다.'
              ]
            },
            {
              id: 'faq-open',
              q: '"Obsidian에서 열기"가 반응하지 않거나 기타 쓰기 오류가 발생하면 어떻게 하나요?',
              bullets: [
                '**Obsidian에서 열기 무반응**: 데스크톱용 Obsidian이 설치되어 있는지, 브라우저가 `obsidian://` 프로토콜 실행 프롬프트를 차단하지 않았는지, 그리고 **해당 보관함 폴더를 Obsidian 앱에서 한 번 이상 열어 등록했는지**(폴더 이름으로 보관함을 찾습니다) 확인하세요.',
                '**기타 쓰기 오류**: 디스크 공간 부족, 다른 프로그램의 파일 잠금, OS 읽기 전용 권한 등이 원인일 수 있습니다. 알림의 **이번만 ZIP 다운로드** 또는 **앞으로 항상 ZIP 사용**을 눌러 안전하게 저장하세요.'
              ]
            }
          ]
        }
      ]
    }
  };

  function getDocStrings(lang) {
    return CONTENT[lang] || CONTENT.en;
  }

  // Runtime UI state preserved across re-renders
  let activeScrollRaf = null;
  let scrollSpyBound = false;
  let lastTriggerWasKeyboard = false;
  let toastTimer = null;
  let highlightTimer = null;
  let bannerDismissed = false;
  const openFaqIds = new Set();

  function getInitialReasonAndTarget() {
    const params = new URLSearchParams(window.location.search);
    const rawReason = params.get('reason') || '';
    const reason = Object.prototype.hasOwnProperty.call(REASON_TO_FAQ, rawReason) ? rawReason : '';
    const hashId = (window.location.hash || '').replace(/^#/, '');
    const targetId = reason ? REASON_TO_FAQ[reason] : (hashId.startsWith('faq-') ? hashId : '');
    return { reason, targetId };
  }

  const initialRoute = getInitialReasonAndTarget();
  if (initialRoute.targetId) {
    openFaqIds.add(initialRoute.targetId);
  }

  function renderThemeButtonIcon(btn, strings) {
    if (!btn) return;
    const effective = resolveEffectiveTheme();
    const isDark = effective === 'dark';
    const label = isDark ? strings.themeToLightAria : strings.themeToDarkAria;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);

    if (isDark) {
      // Sun icon to switch back to light
      btn.replaceChildren(
        createSvg(
          {
            viewBox: '0 0 24 24',
            width: '16',
            height: '16',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '1.9',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'aria-hidden': 'true'
          },
          [
            { tag: 'circle', cx: '12', cy: '12', r: '4' },
            { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' }
          ]
        )
      );
    } else {
      // Moon icon to switch to dark
      btn.replaceChildren(
        createSvg(
          {
            viewBox: '0 0 24 24',
            width: '16',
            height: '16',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '1.9',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'aria-hidden': 'true'
          },
          [{ d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z' }]
        )
      );
    }
  }

  function showToast(text) {
    const toast = document.getElementById('guideToast');
    if (!toast || !text) return;
    while (toast.firstChild) toast.removeChild(toast.firstChild);
    const iconWrap = document.createElement('span');
    iconWrap.className = 'guide-toast-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('fill', 'currentColor');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z');
    svg.appendChild(path);
    iconWrap.appendChild(svg);
    const label = document.createElement('span');
    label.textContent = text;
    toast.appendChild(iconWrap);
    toast.appendChild(label);
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2200);
  }

  function copyEmailToClipboard(strings) {
    const onDone = () => showToast(strings.copyToastText);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(CONTACT_EMAIL).then(onDone, () => {
        fallbackCopy(CONTACT_EMAIL, onDone);
      });
      return;
    }
    fallbackCopy(CONTACT_EMAIL, onDone);
  }

  function fallbackCopy(text, onDone) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok && onDone) onDone();
    } catch (e) {}
  }

  function focusAndHighlightTarget(targetId, smooth = true) {
    if (!targetId) return;
    const target = document.getElementById(targetId);
    if (!target) return;
    if (target.tagName && target.tagName.toLowerCase() === 'details') {
      target.open = true;
      openFaqIds.add(targetId);
    }
    target.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
      block: 'center'
    });
    target.classList.remove('is-highlighted');
    void target.offsetWidth;
    target.classList.add('is-highlighted');
    if (highlightTimer) clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      target.classList.remove('is-highlighted');
    }, 2800);
  }

  function updateActiveTocLink() {
    const article = document.getElementById('docArticle');
    const toc = document.getElementById('docToc');
    if (!article || !toc) return;

    const sections = Array.from(article.querySelectorAll('.doc-section[id]'));
    if (sections.length === 0) return;

    let activeId = sections[0].id;
    const docEl = document.documentElement;
    const atBottom =
      window.innerHeight + window.scrollY >= (docEl ? docEl.scrollHeight : document.body.scrollHeight) - 4;

    if (atBottom) {
      activeId = sections[sections.length - 1].id;
    } else {
      for (const sec of sections) {
        const heading = sec.querySelector('h2') || sec;
        const rect = heading.getBoundingClientRect();
        if (rect.top <= 160) {
          activeId = sec.id;
        } else {
          break;
        }
      }
    }

    toc.querySelectorAll('.toc-link').forEach((link) => {
      const matches = link.dataset.targetId === activeId;
      link.classList.toggle('is-active', matches);
      if (matches) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function bindScrollSpyOnce() {
    if (scrollSpyBound) return;
    scrollSpyBound = true;
    window.addEventListener(
      'scroll',
      () => {
        if (activeScrollRaf !== null) return;
        activeScrollRaf = window.requestAnimationFrame(() => {
          activeScrollRaf = null;
          updateActiveTocLink();
        });
      },
      { passive: true }
    );
  }

  function renderReasonBanner(strings) {
    const banner = document.getElementById('reasonBanner');
    if (!banner) return;
    if (!initialRoute.reason || bannerDismissed) {
      banner.hidden = true;
      banner.replaceChildren();
      return;
    }

    const noticeText = strings.reasonNotices[initialRoute.reason] || strings.reasonNotices.unknown;
    const warnIcon = createSvg(
      {
        class: 'reason-banner-icon',
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.9',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true'
      },
      [
        { d: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z' },
        { d: 'M12 9v4' },
        { d: 'M12 17h.01' }
      ]
    );

    const jumpBtn = createEl('button', {
      className: 'banner-jump-btn',
      text: strings.bannerJumpLabel,
      attrs: { type: 'button' }
    });
    jumpBtn.addEventListener('click', () => {
      focusAndHighlightTarget(initialRoute.targetId, true);
    });

    const closeBtn = createEl(
      'button',
      {
        className: 'banner-close-btn',
        attrs: {
          type: 'button',
          'aria-label': strings.bannerCloseAria,
          title: strings.bannerCloseAria
        }
      },
      createSvg(
        {
          viewBox: '0 0 24 24',
          width: '14',
          height: '14',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'aria-hidden': 'true'
        },
        [{ d: 'M18 6L6 18M6 6l12 12' }]
      )
    );
    closeBtn.addEventListener('click', () => {
      bannerDismissed = true;
      banner.hidden = true;
    });

    banner.replaceChildren(
      createEl('div', { className: 'reason-banner-body' }, [
        warnIcon,
        createEl('span', { className: 'reason-banner-text', text: noticeText })
      ]),
      createEl('div', { className: 'reason-banner-actions' }, [jumpBtn, closeBtn])
    );
    banner.hidden = false;
  }

  function renderGuideContent() {
    const strings = getDocStrings(currentLang);
    document.documentElement.lang = LANG_META[currentLang].htmlLang;
    document.title = strings.docTitle;

    const crumbEl = document.getElementById('headerCrumbTitle');
    if (crumbEl) crumbEl.textContent = strings.crumbTitle;

    const langTriggerBtn = document.getElementById('langTriggerBtn');
    const langTriggerLabel = document.getElementById('langTriggerLabel');
    if (langTriggerLabel) langTriggerLabel.textContent = LANG_META[currentLang].label;
    if (langTriggerBtn) {
      langTriggerBtn.setAttribute('aria-label', `${strings.langSwitchAria}: ${LANG_META[currentLang].label}`);
    }

    const themeBtn = document.getElementById('themeToggleBtn');
    renderThemeButtonIcon(themeBtn, strings);

    const copyBtn = document.getElementById('copyEmailBtn');
    if (copyBtn) {
      copyBtn.setAttribute('aria-label', strings.copyEmailAria);
      copyBtn.setAttribute('title', strings.copyEmailAria);
    }

    const feedbackLabelEl = document.getElementById('footerFeedbackLabel');
    if (feedbackLabelEl) {
      feedbackLabelEl.textContent = strings.feedbackLabel;
    }

    renderLangMenuItems();
    renderReasonBanner(strings);

    // Build TOC
    const tocNav = document.getElementById('docToc');
    if (tocNav) {
      tocNav.setAttribute('aria-label', strings.tocAriaLabel);
      const tocChildren = [createEl('div', { className: 'toc-heading', text: strings.tocHeading })];
      for (const sec of strings.sections) {
        const link = createEl('a', {
          className: 'toc-link',
          text: sec.tocTitle,
          attrs: { href: `#${sec.id}` }
        });
        link.dataset.targetId = sec.id;
        tocChildren.push(link);
      }
      tocNav.replaceChildren(...tocChildren);
    }

    // Build Article
    const article = document.getElementById('docArticle');
    if (!article) return;

    const articleNodes = [];

    // Hero
    articleNodes.push(
      createEl('header', { className: 'doc-hero' }, [
        createEl('h1', { text: strings.heroTitle }),
        createEl('p', { className: 'doc-subtitle', text: strings.heroSubtitle })
      ])
    );

    // 5 structured sections
    for (const sec of strings.sections) {
      const secChildren = [createEl('h2', { text: sec.heading })];

      if (sec.intro) {
        secChildren.push(createRichEl('p', sec.intro));
      }

      if (Array.isArray(sec.steps)) {
        const ol = createEl('ol');
        for (const step of sec.steps) {
          ol.appendChild(createRichEl('li', step));
        }
        secChildren.push(ol);
      }

      if (Array.isArray(sec.tableRows)) {
        const colGroup = createEl('colgroup', {}, [
          createEl('col', { className: 'col-mode' }),
          createEl('col', { className: 'col-scene' }),
          createEl('col', { className: 'col-out' })
        ]);
        const headRow = createEl('tr');
        for (const h of sec.tableHeaders) {
          headRow.appendChild(createRichEl('th', h, { attrs: { scope: 'col' } }));
        }
        const tbody = createEl('tbody');
        for (const row of sec.tableRows) {
          const tr = createEl('tr');
          for (const cell of row) {
            tr.appendChild(createRichEl('td', cell));
          }
          tbody.appendChild(tr);
        }
        secChildren.push(
          createEl('div', { className: 'doc-table-wrap' }, [
            createEl('table', { className: 'doc-table' }, [
              colGroup,
              createEl('thead', {}, headRow),
              tbody
            ])
          ])
        );
      }

      if (sec.treeCaption) {
        secChildren.push(createRichEl('p', sec.treeCaption));
      }
      if (sec.treeCode) {
        secChildren.push(createEl('pre', { className: 'doc-tree', text: sec.treeCode }));
      }
      if (sec.treeNote) {
        secChildren.push(createRichEl('p', sec.treeNote));
      }

      if (Array.isArray(sec.paragraphs)) {
        for (const p of sec.paragraphs) {
          secChildren.push(createRichEl('p', p));
        }
      }

      if (Array.isArray(sec.bullets)) {
        const ul = createEl('ul');
        for (const b of sec.bullets) {
          ul.appendChild(createRichEl('li', b));
        }
        secChildren.push(ul);
      }

      if (sec.calloutSummary && sec.calloutBody) {
        const details = createEl('details', { className: 'doc-details', attrs: { open: '' } }, [
          createEl('summary', { text: sec.calloutSummary }),
          createEl('div', { className: 'doc-details-body' }, createRichEl('p', sec.calloutBody))
        ]);
        secChildren.push(details);
      }

      if (Array.isArray(sec.faqs)) {
        const faqList = createEl('div', { className: 'faq-list' });
        for (const item of sec.faqs) {
          const details = createEl('details', {
            id: item.id,
            className: 'faq-item'
          });
          if (openFaqIds.has(item.id)) {
            details.open = true;
          }
          details.addEventListener('toggle', () => {
            if (details.open) {
              openFaqIds.add(item.id);
            } else {
              openFaqIds.delete(item.id);
            }
          });

          const summary = createEl('summary', {}, [
            createRichEl('span', item.q, { className: 'faq-q' }),
            createSvg(
              {
                class: 'faq-chevron',
                viewBox: '0 0 24 24',
                width: '16',
                height: '16',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': '2',
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                'aria-hidden': 'true'
              },
              [{ d: 'M6 9l6 6 6-6' }]
            )
          ]);

          const answer = createEl('div', { className: 'faq-answer' });
          if (Array.isArray(item.paragraphs)) {
            for (const p of item.paragraphs) {
              answer.appendChild(createRichEl('p', p));
            }
          }
          if (Array.isArray(item.bullets)) {
            const ul = createEl('ul');
            for (const b of item.bullets) {
              ul.appendChild(createRichEl('li', b));
            }
            answer.appendChild(ul);
          }

          details.appendChild(summary);
          details.appendChild(answer);
          faqList.appendChild(details);
        }
        secChildren.push(faqList);
      }

      articleNodes.push(createEl('section', { id: sec.id, className: 'doc-section' }, secChildren));
    }

    article.replaceChildren(...articleNodes);
    updateActiveTocLink();
  }

  function renderLangMenuItems() {
    const popover = document.getElementById('langPopover');
    if (!popover) return;
    const items = SUPPORTED_LANGS.map((code) => {
      const isSelected = code === currentLang;
      const btn = createEl(
        'button',
        {
          className: 'lang-option',
          attrs: {
            type: 'button',
            role: 'menuitemradio',
            'aria-checked': isSelected ? 'true' : 'false'
          }
        },
        [
          createEl('span', { text: LANG_META[code].label }),
          createSvg(
            {
              class: 'lang-option-check',
              viewBox: '0 0 24 24',
              width: '15',
              height: '15',
              fill: 'none',
              stroke: 'currentColor',
              'stroke-width': '2.2',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'aria-hidden': 'true'
            },
            [{ d: 'M5 13l4 4L19 7' }]
          )
        ]
      );
      btn.dataset.lang = code;
      return btn;
    });
    popover.replaceChildren(...items);
  }

  function openLangMenu(focusFirst = false) {
    const trigger = document.getElementById('langTriggerBtn');
    const popover = document.getElementById('langPopover');
    if (!trigger || !popover) return;
    popover.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    if (focusFirst) {
      const activeItem =
        popover.querySelector('.lang-option[aria-checked="true"]') ||
        popover.querySelector('.lang-option');
      if (activeItem) activeItem.focus();
    }
  }

  function closeLangMenu(restoreFocus = false) {
    lastTriggerWasKeyboard = false;
    const trigger = document.getElementById('langTriggerBtn');
    const popover = document.getElementById('langPopover');
    if (!trigger || !popover) return;
    if (popover.hidden) return;
    popover.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      trigger.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderGuideContent();
    bindScrollSpyOnce();

    // Auto-scroll and highlight target FAQ when arriving with ?reason=... or #faq-*
    if (initialRoute.targetId) {
      window.requestAnimationFrame(() => {
        focusAndHighlightTarget(initialRoute.targetId, false);
      });
    }

    const langMenuWrap = document.getElementById('langMenuWrap');
    const langTriggerBtn = document.getElementById('langTriggerBtn');
    const langPopover = document.getElementById('langPopover');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const copyEmailBtn = document.getElementById('copyEmailBtn');

    if (langTriggerBtn && langPopover) {
      langTriggerBtn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          lastTriggerWasKeyboard = true;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          openLangMenu(true);
        }
      });

      langTriggerBtn.addEventListener('pointerdown', () => {
        lastTriggerWasKeyboard = false;
      });

      langPopover.addEventListener('pointerdown', () => {
        lastTriggerWasKeyboard = false;
      });

      langTriggerBtn.addEventListener('click', () => {
        const isOpen = !langPopover.hidden;
        if (isOpen) {
          closeLangMenu(false);
        } else {
          openLangMenu(lastTriggerWasKeyboard);
          lastTriggerWasKeyboard = false;
        }
      });

      langPopover.addEventListener('click', (e) => {
        const option = e.target.closest ? e.target.closest('.lang-option') : null;
        if (!option) return;
        const chosen = option.dataset.lang;
        if (chosen && SUPPORTED_LANGS.includes(chosen) && chosen !== currentLang) {
          currentLang = chosen;
          safeStorageSet(LANG_STORAGE_KEY, chosen);
          renderGuideContent();
        }
        closeLangMenu(lastTriggerWasKeyboard);
      });

      langPopover.addEventListener('keydown', (e) => {
        const options = Array.from(langPopover.querySelectorAll('.lang-option'));
        if (options.length === 0) return;
        const idx = options.indexOf(document.activeElement);

        if (e.key === 'Escape') {
          e.preventDefault();
          closeLangMenu(true);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = options[(idx + 1) % options.length];
          if (next) next.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = options[(idx - 1 + options.length) % options.length];
          if (prev) prev.focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          options[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          options[options.length - 1].focus();
        } else if (e.key === 'Tab') {
          closeLangMenu(false);
        } else if (e.key === 'Enter' || e.key === ' ') {
          lastTriggerWasKeyboard = true;
        }
      });

      document.addEventListener('click', (e) => {
        if (!langPopover.hidden && langMenuWrap && !langMenuWrap.contains(e.target)) {
          closeLangMenu(false);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !langPopover.hidden) {
          e.preventDefault();
          closeLangMenu(true);
        }
      });
    }

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const currentEffective = resolveEffectiveTheme();
        const target = currentEffective === 'dark' ? 'light' : 'dark';
        const systemTheme = getSystemDarkPreference() ? 'dark' : 'light';
        if (target === systemTheme) {
          safeStorageRemove(THEME_STORAGE_KEY);
        } else {
          safeStorageSet(THEME_STORAGE_KEY, target);
        }
        applyThemeToRoot();
        renderThemeButtonIcon(themeToggleBtn, getDocStrings(currentLang));
      });
    }

    if (copyEmailBtn) {
      copyEmailBtn.addEventListener('click', () => {
        copyEmailToClipboard(getDocStrings(currentLang));
      });
    }

    if (window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onMediaChange = () => {
        if (!getSavedThemeOverride()) {
          applyThemeToRoot();
          renderThemeButtonIcon(themeToggleBtn, getDocStrings(currentLang));
        }
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onMediaChange);
      }
    }

    window.addEventListener('storage', (e) => {
      if (e.key === THEME_STORAGE_KEY) {
        applyThemeToRoot();
        renderThemeButtonIcon(themeToggleBtn, getDocStrings(currentLang));
      } else if (e.key === LANG_STORAGE_KEY && e.newValue && SUPPORTED_LANGS.includes(e.newValue)) {
        if (e.newValue !== currentLang) {
          currentLang = e.newValue;
          renderGuideContent();
        }
      }
    });

    window.addEventListener('hashchange', () => {
      const hashId = (window.location.hash || '').replace(/^#/, '');
      if (hashId && hashId.startsWith('faq-')) {
        focusAndHighlightTarget(hashId, true);
      }
    });
  });
})();
