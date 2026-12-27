# Privacy Policy for AI Studio Enhancer

Last updated: December 27, 2026

## 1. Introduction
**AI Studio Enhancer** (*Chat Outline for Google AI Studio: Markdown/Obsidian Export & Notifications*) is committed to protecting your privacy. This extension is designed as a local-first productivity tool for Google AI Studio (`https://aistudio.google.com/*`). We firmly believe in complete transparency and user privacy.

## 2. Data Collection and Usage
**AI Studio Enhancer does NOT collect, store on external servers, sell, or transmit any personal information, sensitive data, browsing history, or user activity to developer-operated or third-party servers.**

Specifically:
- **No Remote Data Collection**: We do not track, collect, or monitor your prompts, AI responses, attachments, model outputs, account details, or personal communications on any server.
- **No Remote Telemetry**: We do not use any external analytics services, telemetry trackers, advertising frameworks, or third-party tracking scripts.
- **No External Servers**: The extension has no developer-operated backend server and never sends your data to any third party. The only network requests initiated by the extension are optional, user-triggered Google Drive API downloads directly to Google's official endpoints to bundle attachments from your active Google AI Studio conversation locally.

## 3. Permissions Used and Why
The extension requests only the minimum set of permissions necessary to function:

- **Host Access (`https://aistudio.google.com/*`)**:
  - Used strictly to inject content scripts into Google AI Studio to render the collapsible conversation navigation outline, support terminal-like prompt history recall, passively inspect Google AI Studio page responses and the page's own Google Drive v3 metadata responses (`content.googleapis.com` / `www.googleapis.com` / `clients6.googleapis.com`) in memory on your device to build lossless conversation data and recover attachment filenames, extract conversation text and attachments (plus optional page metadata such as the chat URL, model thought process, or displayed Google account email only when explicitly enabled by the user in export settings) for local Markdown/ZIP download and 1-click Obsidian export, and detect when prompt generation completes.
  - **Local Attachment Bundling (Google Drive — On-Demand, User-Initiated)**: The page-context script passively captures your active Google AI Studio page's existing Google Drive session token from the page's own Drive requests (or reads it on demand from `window.gapi` during export) strictly inside an in-memory closure (never persisted to storage, never exposed outside the page closure, and never sent to any third-party server). Only when you explicitly trigger a Markdown/ZIP download or Obsidian export with attachment bundling enabled does it reuse that token to fetch only Drive files belonging to the active conversation (enforced by an active-conversation file ID allowlist) directly from Google Drive (`content.googleapis.com` / `www.googleapis.com`) so they can be packaged locally into your `.zip` archive or bound Obsidian Vault.
  - **Obsidian Export Modes**: For saved conversations, Obsidian exports record the conversation's `chat_id` in local YAML frontmatter by default to support Update vs. Copy duplicate detection (while the full `source` URL and Google account email remain strictly opt-in). Depending on your settings, exporting to Obsidian uses one of three local-only paths: (1) saving `<Note>.md` (and `./assets/<Note>/` when attachments exist) directly into a single local Obsidian Vault folder that you explicitly select and authorize via the browser's File System Access API (checking for existing note filenames, reading only the leading YAML frontmatter—initially up to 4 KB, or up to 128 KB if a frontmatter header extends further—of matching notes inside the target note folder to detect duplicate `chat_id` or `source` URL values for Update vs. Copy, and invoking the local `obsidian://open` URI protocol when you click **Open in Obsidian**), (2) generating a local Obsidian ZIP download in browser memory, or (3) writing the generated Markdown to your local system clipboard and invoking the local `obsidian://new` URI protocol so your desktop Obsidian app can create the note directly on your device.
  - All extracted content, bundled attachments, and metadata remain strictly on your local device and are never logged remotely or transmitted to any developer-operated or third-party server.
  - Other than fetching your active conversation's Google Drive attachments directly from Google's official Drive API endpoints when you explicitly trigger an export with attachments enabled, the extension never accesses other websites, domains, unrelated tabs' contents, or local directories beyond what you explicitly authorize.

- **Local Folder Access (Browser File System Access API — Optional, User-Initiated)**:
  - Never requested automatically and requires no extra manifest permission. Activated only when you explicitly pick your Obsidian Vault folder through the browser's native folder picker and approve folder access.
  - Access is strictly limited by the browser to the single folder you select. The folder handle is stored exclusively on your device in browser `IndexedDB` (`aise_obsidian_vault`) for `aistudio.google.com` so you do not have to re-pick your Vault on every export, and is never transmitted anywhere.
  - You can revoke or clear this binding at any time by clicking `×` next to the Vault name in AI Studio Enhancer settings (which immediately clears the saved binding record and removes the stored `IndexedDB` folder handle the next time you trigger an Obsidian export in Google AI Studio), or immediately revoke access via **File editing** permission (and remove the stored handle immediately by clearing site data) for `aistudio.google.com` in your browser's site settings.

- **`storage` Permission**:
  - Used solely with `chrome.storage.local` (with a browser `localStorage` fallback in the settings popup if extension storage is unavailable, plus `localStorage` in the built-in offline Obsidian guide page solely for your display language and light/dark theme preference) to store:
    - Your extension preferences (such as notification toggles, Markdown/ZIP download options, Obsidian export preferences, duplicate policy, bound Vault display name, and up to 5 recently used Obsidian folders).
    - A bounded local cache of Google Drive attachment metadata (`aseDriveFileCache_v1`, keyed by Google Drive File ID and storing only file name, MIME type, file extension, source priority, and timestamp—no file contents, conversation text, or authentication tokens) so attachment labels resolve faster across reloads. In Google AI Studio's **Temporary Chat** mode, the extension does not inject its UI and does not persist Drive metadata to this cache.
  - No data is synchronized across devices via cloud accounts (`chrome.storage.sync` is not used) or sent to any external server.

- **`notifications` Permission**:
  - Used to display a native desktop notification (including the current conversation title) when a background prompt generation completes in Google AI Studio, alerting you that your response is ready and focusing the corresponding browser window and tab when clicked.

## 4. Data Retention and Deletion
All preferences, Drive attachment metadata caches, and any optional Obsidian folder handle are stored exclusively on your device. In-memory session media and the active page's Google Drive session token exist only in browser memory and are discarded when the tab is closed or reloaded. The local Drive metadata cache is automatically bounded and pruned (maximum 3,000 entries, 180-day expiration). You can unbind your Obsidian folder anytime from AI Studio Enhancer settings (`×`, with the stored `IndexedDB` handle removed on the next Obsidian export flow), or immediately delete all stored preferences, folder handles, and cached metadata by clearing extension storage and `aistudio.google.com` site data in your browser or uninstalling the extension.

## 5. Third-Party Sharing
We do not sell, trade, license, or share any user data with third parties.

## 6. Security
Because all processing (generating conversation outlines, compiling Markdown and ZIP archives, saving directly to your user-selected Obsidian folder, or transferring notes to your local Obsidian app) occurs entirely within your local browser environment, your data never leaves your computer except for the optional, user-triggered Google Drive attachment downloads directly from Google's official Drive API endpoints described above (which send only your active page session token and target Drive File IDs to download attachments—never uploading your prompts or conversation text).

## 7. Changes to This Policy
If we make any changes to this Privacy Policy, the updated version will be posted here with an updated "Last updated" date.

## 8. Contact
If you have any questions or feedback regarding this Privacy Policy or the extension, please open an issue on our GitHub repository or contact us by email:
- GitHub Issues: [https://github.com/chenx2code/ai-studio-enhancer/issues](https://github.com/chenx2code/ai-studio-enhancer/issues)
- Email: [cx2dev@outlook.com](mailto:cx2dev@outlook.com)
