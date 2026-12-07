<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Chat outline, Markdown, Obsidian export & notifications for Google AI Studio</b></p>
  <p>English · <a href="README_zh-CN.md">简体中文</a> · <a href="README_zh-TW.md">繁體中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer** is a browser extension built for Google AI Studio (available for Google Chrome and Microsoft Edge). It delivers a floating sidebar outline for long conversation navigation, structured Markdown export, seamless 1-click Obsidian sync, terminal-like prompt history recall, and background completion alerts—elevating your conversation archiving, knowledge management, and daily workflows.

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## Features

### 1. Conversation Outline and Quick Navigation

A collapsable sidebar outline to eliminate endless scrolling through multi-turn chats.

* **Sidebar Outline Panel:** Click the list icon in the toolbar to slide out the outline, displaying chronological user prompt previews.
* **Intelligent Attachment Badges:** Accurately identifies and badges file attachments, including `[Image]`, `[PDF File]`, `[Markdown File]`, `[Audio File]`, `[YouTube Video]`, and generic documents `[Document]`.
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

### 2. Markdown Export

Export full conversations into well-structured, standardized `.md` files with support for code blocks, tables, LaTeX math, and attachment badges.

* **One-Click Download:** Click the download icon in the toolbar to save a `.md` file named after your conversation title.
* **Smart Heading Demotion:** To avoid polluting outline trees in Typora, VS Code, or Obsidian, headings inside AI responses are dynamically demoted to level 3 (`###`) and below. Comments inside code blocks remain strictly intact.
* **Customizable Export Fields:** Toggle the following items in the extension settings popup:
  * Prompt sequence numbers (e.g. `## 1. User Prompt`)
  * Model thought reasoning process
  * Original chat URL
  * Active Google account email
* **Compact Attachment Grouping:** Prompts containing multiple images or file attachments are grouped and formatted cleanly per round.

> <details>
> <summary><b>Watch Full Demo</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; Click to expand</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. 1-Click Export to Obsidian

Directly transfer conversations into your local Obsidian vault via the official Obsidian URI protocol without manual copy-pasting or file creation.

* **Official URI Protocol Dispatch:** Uses `obsidian://new` to communicate with the local Obsidian desktop client. Oversized conversations automatically use a fast clipboard transit route to prevent URL truncation.
* **Custom Destination Folder:** Specify any target folder (e.g. `AI Studio` or `Work/AI`); non-existent subfolders are automatically created by Obsidian.
* **Quick History Chips:** Automatically remembers recently used folders. Click any chip to fill the input instantly.
* **Default Folder and Silent Export:** Check "Set as default folder and do not ask again" in the modal or popup settings to export directly on subsequent clicks.
* **Target Vault Selection:** Configure a specific Vault name in settings, or leave blank to write into your currently active Obsidian vault.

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

* **Generation Completion Alert:** Sends an OS desktop alert when generation finishes. Clicking the notification focuses the corresponding tab.
* **Smart Do-Not-Disturb:** Only triggers when the tab is blurred (e.g. switched tabs, minimized, or working on another monitor). It will never interrupt you while actively looking at the page.
* **Conversation Title Context:** Includes the current conversation title so you know which task finished when juggling multiple chats.

---

### 6. Personalization Settings Center

Click the extension icon in your browser toolbar to open the configuration popup with instant auto-saving.

* **Export Preferences:** Toggle thought process, original link, account email, and prompt sequence numbers.
* **Notification Control:** Toggle background generation completion alerts.
* **Obsidian Preferences:** Toggle folder prompt before export, configure default destination folder, and specify target Vault name.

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

* **Google Chrome:** Visit the [Chrome Web Store](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo) and click **"Add to Chrome"**.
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

* **Why does "Export to Obsidian" not open Obsidian?**
  1-Click Obsidian export requires the Obsidian desktop application installed on your machine. On the first export, your browser may prompt for permission to open the `obsidian://` protocol; click "Allow".
* **Browser Compatibility:**
  Officially supports **Google Chrome** and **Microsoft Edge**, and works on most other Chromium-based browsers (e.g. Brave). Official compatibility for Firefox, Safari, or other non-Chromium browsers is not yet supported.
* **Google AI Studio Interface Changes:**
  The extension depends on Google AI Studio's DOM structure and network responses. Major UI redesigns by Google may affect button placement or outline parsing. If this occurs, please open an Issue and we will update promptly.

---

## Contributing

Contributions, bug reports, and feature requests are welcome! Feel free to open an **Issue** or submit a **Pull Request**.

---

## License

The source code of this project is licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).

**Brand & Visual Assets Exception:** The **AI Studio Enhancer** name, logo, and all design assets under `icons/` are **All Rights Reserved** (see [`icons/LICENSE`](icons/LICENSE)). They may not be used in publicly distributed forks, derivative projects, or store listings without prior permission; please replace them with your own branding when distributing derivative works.
