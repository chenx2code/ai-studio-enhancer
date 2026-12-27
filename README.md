<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Chat outline, Markdown/ZIP download, Obsidian Vault export, prompt history & notifications for Google AI Studio</b></p>
  <p>English · <a href="README_zh-CN.md">简体中文</a> · <a href="README_zh-TW.md">繁體中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_en"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer** is a browser extension built for Google AI Studio (available for Google Chrome and Microsoft Edge). It delivers a floating sidebar outline for long conversation navigation, structured Markdown and complete ZIP downloads with bundled attachments, 1-click Obsidian Vault export, terminal-like prompt history recall, and background completion alerts—elevating your conversation archiving, knowledge management, and daily workflows.

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## Features

### 1. Conversation Outline and Quick Navigation

A collapsible sidebar outline to eliminate endless scrolling through multi-turn chats.

* **Sidebar Outline Panel:** Click the list icon in the toolbar to slide out the outline, displaying chronological user prompt previews.
* **Intelligent Attachment Badges:** Accurately identifies and badges file attachments with short uppercase tags such as `[IMG]`, `[VIDEO]`, `[PDF]`, `[MD]`, `[DOC]`, `[XLSX]`, `[PPT]`, `[YT]` (YouTube video with URL tooltip), `[FOLDER]`, and generic `[FILE]`.
* **Smooth High-Speed Cruise & Stabilization:** Click any outline entry to smoothly scroll to the target turn with blue highlight feedback and landing stabilization.
* **Scroll-to-Bottom Floating Button:** When reviewing past turns, a floating button appears automatically in the lower right. Click it to return immediately to the latest response.
* **Keyboard Accessibility:** Use the Tab key to cycle through outline items, and press Enter or Space to jump.

> <details>
> <summary><b>Watch Full Demo</b> &nbsp;<code>0:25</code> &nbsp;·&nbsp; Click to expand</summary>
>
> https://github.com/user-attachments/assets/ea16fde3-ffd6-4485-937b-f260c0f063e9
>
> </details>

---

### 2. Markdown & Complete ZIP Download (Images, Audio, Video & Files)

Download clean `.md` files—or package your full conversation alongside **uploaded images, audio, videos, PDFs, code, and Google Drive files** into a local `.zip` archive—with full support for code blocks, tables, and LaTeX math.

* **One-Click Bundled Download:** Click the download icon in the toolbar to save your conversation. With **Bundle attachments (ZIP)** enabled by default (toggleable in settings), AI Studio Enhancer downloads and bundles images, audio, videos, PDFs, documents, and Google Drive files (automatically exporting Google Docs, Sheets, and Slides as `.docx`, `.xlsx`, and `.pptx`) into `<Title>.zip` with zero extra permissions. Text-only conversations automatically skip zipping and download a single `.md` file.
* **Live Progress & Cancellable Exports:** Displays a live export progress card while downloading attachments, with one-click cancellation and automatic retries for transient Google Drive errors.
* **Smart Heading Demotion:** To avoid polluting outline trees in Typora, VS Code, or Obsidian, headings inside AI responses are dynamically demoted to level 3 (`###`) and below. `#` comments inside code blocks remain strictly intact.
* **Customizable Export Fields:** Toggle the following items in the extension settings popup:
  * Prompt sequence numbers (e.g. `## 1. User Prompt`)
  * Model thought reasoning process
  * Original chat URL
  * Active Google account email
  * **Bundle attachments (ZIP)**
* **Clear Boundaries (Saved Locally vs. Linked):** Individual files are capped at **80 MB** and total attachments per archive at **400 MB** to keep the browser responsive (oversized items are skipped with a clear notice). YouTube videos are preserved as clickable links.

> <details>
> <summary><b>Watch Full Demo</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; Click to expand</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. 1-Click Export to Obsidian (Save Directly to Vault & Obsidian ZIP)

Send plain-text notes quickly or archive full conversations—including **images, audio, videos, PDFs, and Google Drive attachments**—straight into your local Obsidian Vault.

* **Three Seamless Export Modes:**
  * **Save Directly to Vault (Recommended):** Bind your local Obsidian Vault folder once to save `<Note>.md` and `./assets/<Note>/` (with **Attachments** enabled by default) directly into your chosen subfolder, with one-click **Open in Obsidian**. When a local folder is bound, plain-text conversations also save directly into your Vault.
  * **Obsidian ZIP (Extract & Drop):** Designed for macOS iCloud Vaults, protected system folders, or browsers without direct folder saving. Unlike regular ZIP downloads (which wrap files inside a `<Title>/` folder), an Obsidian ZIP extracts straight into your target note folder with no manual reorganization needed, producing the exact same layout as saving directly to your Vault. (When a chat has no attachments and no local folder is bound, single-file zipping is skipped and the note transfers via `obsidian://new`.)
  * **`obsidian://` URI (Plain Text):** Used when **Attachments** is unchecked—or when a chat has no attachments—and no local folder is bound. Sends Markdown via the official `obsidian://new` clipboard route (Obsidian 1.7.2+) with zero setup, and lets you specify a target Vault name in settings (leave blank for the active Vault).
* **Duplicate Policy (Update vs. Copy):** Saved conversations record `chat_id` in YAML Frontmatter. When saving directly to a local Vault, re-exporting to the same folder automatically recognizes whether an existing note belongs to the same conversation—choose **Update** (overwrites `<Note>.md` in place) or **Copy** (appends ` (2)`, ` (3)` to keep older snapshots). If you have already added manual notes, custom tags, or `[[backlinks]]` in Obsidian, choose **Copy** or rename the title to avoid overwriting your edits. Different conversations that share the same title are always saved as numbered copies so they never overwrite each other.
* **Custom Title, Folder & Silent Export:** Customize the note title, destination folder (e.g. `AI Studio` or `Work/AI`), and recent folder chips in the export dialog. Check **"Remember settings and don't ask again"** (or turn off **"Ask before each export"** in settings) for one-click silent exports.
* **Built-In Export Guide:** Click the `?` icon next to **Obsidian Settings** (or **Learn more** on any fallback notice) to view folder layouts, permissions, and troubleshooting anytime—no internet connection required.

> <details>
> <summary><b>Watch Full Demo</b> &nbsp;<code>0:22</code> &nbsp;·&nbsp; Click to expand</summary>
>
> https://github.com/user-attachments/assets/c9f30f30-e1d1-4c28-a439-1bb026cef5a0
>
> </details>

---

### 4. Terminal-like Prompt History Navigation

Brings the terminal's intuitive `ArrowUp` / `ArrowDown` command recall into the prompt input box.

* **Fast Cycling:** Press the up arrow in the input box to cycle backward through previous prompts, and the down arrow to cycle forward.
* **Anti-Interference Design:** History mode triggers **only** when your text cursor is at index 0 (the absolute start of the input box). Typing, pressing left/right arrow keys, or clicking the mouse will immediately exit history mode to avoid disrupting multi-line editing.
* **Draft Preservation:** If you have typed unsubmitted text, it is automatically cached as a draft when entering history mode. Cycle back to the bottom with `ArrowDown` to restore your draft intact.

---

### 5. Smart Background Desktop Notifications

Free yourself to switch tabs during long generations. Receive native desktop notifications as soon as the model finishes.

* **Generation Completion Alert:** Sends an OS desktop alert when generation finishes. Clicking the notification focuses the corresponding browser window and tab.
* **Smart Do-Not-Disturb:** Only triggers when the tab is blurred (e.g. switched tabs, minimized, or working on another monitor). It will never interrupt you while actively looking at the page.
* **Conversation Title Context:** Includes the current conversation title so you know which task finished when juggling multiple chats.

---

### 6. Personalization Settings Center

Click the extension icon in your browser toolbar to open the configuration popup with instant auto-saving (localized in English, Simplified Chinese, Traditional Chinese, Japanese, and Korean).

* **Export Preferences:** Toggle thought process, original link, account email, prompt sequence numbers, and **Bundle attachments (ZIP)** (enabled by default).
* **Notification Control:** Toggle background generation completion alerts.
* **Obsidian Settings:** Toggle **Ask before each export** and **Attachments** (enabled by default), configure the default destination folder, manage local Vault folder binding or Obsidian ZIP mode, specify a target Vault name for URI mode (leave blank for the active Vault), set the default **When note exists** (`Update` / `Copy`) policy, and open the built-in offline export guide via `?`.
* **Feedback & Repository:** Copy the support email (`cx2dev@outlook.com`) with one click or jump straight to the GitHub repository from the popup footer.

> <details>
> <summary><b>Watch Full Demo</b> &nbsp;<code>0:11</code> &nbsp;·&nbsp; Click to expand</summary>
>
> https://github.com/user-attachments/assets/89bf6814-e9eb-4359-b51a-203464d3181c
>
> </details>

---

## Installation

This extension officially supports **Google Chrome** and **Microsoft Edge**, and is compatible with other Chromium-based browsers (e.g. Brave, Arc).

### Method 1: Official Extension Stores (Recommended)

The easiest way to install, offering **automatic background updates** without needing Developer Mode:

* **Google Chrome:** Visit the [Chrome Web Store](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_en) and click **"Add to Chrome"**.
* **Microsoft Edge:** Visit [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep) and click **"Get"**.

After installing, click the Extensions (puzzle piece) icon in your browser toolbar and pin **Chat Outline for Google AI Studio...** for quick access.

---

### Method 2: Manual Installation from Release (Offline)

If you cannot access the official extension stores or prefer installing manually:

1. **Download the ZIP Archive:**
   Go to the [Releases page](https://github.com/chenx2code/ai-studio-enhancer/releases), locate the latest release, and download `ai-studio-enhancer-vX.X.X.zip`.
2. **Extract Files:**
   Extract the downloaded `.zip` file into a permanent local folder (do not delete or move this folder after installing).
3. **Load in Browser:**
   * Open Chrome (`chrome://extensions/`) or Edge (`edge://extensions/`).
   * Enable the **"Developer mode"** toggle.
   * Click the **"Load unpacked"** button.
   * Select the extracted folder containing `manifest.json`.
4. **Pin to Toolbar:**
   Click the puzzle icon (Extensions) in your browser's toolbar, locate **Chat Outline for Google AI Studio...**, and click the pin icon to keep settings readily accessible.

---

### Method 3: Load from Source Code (Developers)

1. **Clone the Repository:**
   ```bash
   git clone https://github.com/chenx2code/ai-studio-enhancer.git
   ```
2. **Load Extension:**
   Follow step 3 from Method 2 to load the cloned root directory in `chrome://extensions/` (or `edge://extensions/`).

---

## FAQ & Known Limitations

* **Why does the export button not respond or say conversation not saved?**
  Google AI Studio automatically syncs conversation data to Google Drive in real time. This extension relies on the internal data stream triggered by this auto-save mechanism to capture the complete, lossless conversation history. If you just sent a prompt, wait 1–3 seconds until the cloud save indicator appears near the top (e.g. "Saved to Drive" / cloud icon) before exporting or refreshing the outline.
* **What if my macOS iCloud Vault or a protected system folder cannot be saved to directly?**
  Chromium security policies block browser extensions from writing directly into iCloud Drive or protected system folders. There is no need to move your Vault—click **Download ZIP once** or **Always use ZIP** on the notification, then extract the Obsidian ZIP straight into your note folder for the exact same result.
* **Why were some large files, Drive attachments, or YouTube videos not bundled?**
  Individual files larger than **80 MB** or total attachments exceeding **400 MB** are skipped and marked with a notice. If Google Drive attachments show as not ready or session expired, scroll to an attachment or refresh the page and re-export—with **Update** selected in Obsidian, missing attachments are filled in automatically. YouTube videos are preserved as clickable links rather than downloaded.
* **Why does "Export to Obsidian" or "Open in Obsidian" not open Obsidian?**
  Make sure the **Obsidian desktop application (v1.7.2 or later)** is installed, your browser did not block the `obsidian://` protocol prompt, and—when saving directly to a local Vault—the Vault folder has been opened in Obsidian at least once.
* **Temporary Chat Mode:**
  In Google AI Studio's **Temporary Chat** mode, the extension intentionally skips UI injection and does not persist Drive file metadata locally.
* **Browser Compatibility:**
  Officially supports **Google Chrome** and **Microsoft Edge**, and works on most other Chromium-based browsers (e.g. Brave, Arc). Official compatibility for Firefox, Safari, or other non-Chromium browsers is not yet supported.
* **Google AI Studio Interface Changes:**
  The extension depends on Google AI Studio's DOM structure and network responses. Major UI redesigns by Google may affect button placement or outline parsing. If this occurs, please open an Issue and we will update promptly.

---

## Contributing

Contributions, bug reports, and feature requests are welcome! Feel free to open an **Issue** or submit a **Pull Request**.

---

## License

The source code of this project is licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).

**Brand & Visual Assets Exception:** The **AI Studio Enhancer** name, logo, and all design assets under `icons/` are **All Rights Reserved** (see [`icons/LICENSE`](icons/LICENSE)). They may not be used in publicly distributed forks, derivative projects, or store listings without prior permission; please replace them with your own branding when distributing derivative works.
