<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Google AI Studio 對話目錄、Markdown 下載、Obsidian 匯出與背景回覆通知</b></p>
  <p><a href="README.md">English</a> · <a href="README_zh-CN.md">简体中文</a> · 繁體中文 · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer** 是專為 Google AI Studio 設計的瀏覽器擴充功能（支援 Google Chrome 與 Microsoft Edge），提供長對話側邊欄目錄導覽、結構化 Markdown 下載、Obsidian 一鍵匯出、終端機式提問回溯以及背景回覆通知等功能，全面提升對話整理、知識管理與日常工作流體驗。

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## 功能特色

### 1. 長對話目錄與快速導覽

在對話右側提供可隨時收合的浮動大綱目錄，免去在冗長多輪對話中反覆捲動翻找提問的困擾。

* **側邊欄目錄面板：** 點選工具列的清單圖示即可展開側邊欄，依時間順序列出所有使用者提問的摘要預覽。
* **智慧附件標示：** 自動辨識並標示各類附件，包含 `[Image]`、`[PDF File]`、`[Markdown File]`、`[Audio File]`、`[YouTube Video]` 以及一般文件 `[Document]`。
* **流暢捲動與穩定定位：** 點選任一目錄項目即可平滑捲動至對應對話，並以藍色醒目提示標示定位，確保畫面穩定停在目標位置。
* **一鍵捲動至底部：** 向上查閱早期對話時，右下角會自動顯示「捲動至底部」浮動按鈕，按一下即可立刻回到最新一則回覆。
* **鍵盤無障礙導覽：** 支援使用 `Tab` 鍵在目錄項目間切換，按 `Enter` 或空白鍵即可快速前往目標對話。

> <details>
> <summary><b>查看完整操作示範</b> &nbsp;<code>0:25</code> &nbsp;·&nbsp; 點擊展開影片</summary>
>
> https://github.com/user-attachments/assets/ea16fde3-ffd6-4485-937b-f260c0f063e9
>
> </details>

---

### 2. Markdown 下載

一鍵將完整對話匯出為結構清晰、排版工整的 `.md` 檔案，完整保留程式碼區塊、表格、LaTeX 數學公式與附件資訊。

* **一鍵下載：** 點選工具列的下載圖示，直接下載以對話標題命名的 Markdown 檔案。
* **標題層級自動降階：** 為避免 AI 回覆中的多層標題打亂 Typora、VS Code 或 Obsidian 的大綱結構，會自動將回覆內的標題調整為第三層（`###`）以下，同時嚴格保留程式碼區塊內的 `#` 註解不被誤改。
* **彈性匯出偏好設定：** 可於擴充功能設定視窗中自由開啟或關閉以下匯出項目：
  * **提問序號**（例如 `## 1. 使用者提問`）
  * **思考過程**（模型的思考與推理過程）
  * **對話連結**（原始對話連結）
  * **帳戶電子郵件**（目前的 Google 帳戶電子郵件）
* **精簡的附件與圖片排版：** 同一則提問中包含多張圖片或檔案附件時，會自動歸類整理，讓匯出文件保持清爽易讀。

> <details>
> <summary><b>查看完整操作示範</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; 點擊展開影片</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. Obsidian 一鍵匯出

透過官方 Obsidian URI 協定將目前對話直接寫入本機 Obsidian 保管庫（Vault），省去手動複製貼上與建立筆記的繁瑣步驟。

* **官方 URI 協定整合：** 使用 `obsidian://new` 協定直接呼叫本機 Obsidian 桌面版應用程式；遇到超長對話時會自動切換為剪貼簿暫存傳遞機制，穩定防止內容因網址長度上限而被截斷。
* **自訂目標資料夾：** 匯出時可自由指定存放路徑（例如 `AI Studio` 或 `Work/AI`），尚未建立的多層子資料夾會由 Obsidian 自動建立。
* **最近使用的資料夾：** 自動記錄近期使用過的目標資料夾，點選標籤即可快速帶入欄位。
* **預設資料夾與免詢問匯出：** 於匯出視窗或設定中勾選「設為預設資料夾且不再詢問」，往後點選工具列圖示即可直接完成匯出。
* **指定保管庫（Vault）：** 可於設定中指定目標保管庫名稱；保留空白時建立於目前開啟的保管庫。

> <details>
> <summary><b>查看完整操作示範</b> &nbsp;<code>0:22</code> &nbsp;·&nbsp; 點擊展開影片</summary>
>
> https://github.com/user-attachments/assets/c9f30f30-e1d1-4c28-a439-1bb026cef5a0
>
> </details>

---

### 4. 終端機式提問回溯

將命令列中順手的 `↑` / `↓`（`ArrowUp` / `ArrowDown`）歷史指令體驗帶入 Google AI Studio 輸入框，隨時重複使用先前送出過的提示詞（Prompt）。

* **快速翻閱：** 在輸入框中按方向鍵上（`↑`）往前翻閱歷史提問，按方向鍵下（`↓`）往後切換。
* **避免誤觸設計：** 僅於游標位於輸入框最開頭（位置 0）時按 `ArrowUp` 才會觸發提問回溯模式；開始打字、按左右方向鍵移動游標或以滑鼠點選時會立即自動離開回溯模式，絕不干擾正常的多行文字編輯。
* **未送出草稿保護：** 若輸入框內已有尚未送出的內容，進入提問回溯模式時會自動暫存為草稿；只要按 `ArrowDown` 回到最底部即可完整還原。

---

### 5. 智慧背景回覆通知

等待長篇回覆或深度推理任務時，可放心切換至其他分頁處理工作，模型完成回覆後即自動發送背景通知提醒。

* **回覆完成通知：** 模型完成整段回覆後發送系統原生通知，點選通知即可直接切換回對應的對話分頁。
* **智慧勿擾機制：** 僅在使用者離開目前頁面（例如切換至其他分頁、最小化視窗或於其他螢幕作業）時才會觸發，正在瀏覽頁面時絕不會跳出通知打擾。
* **對話標題辨識：** 通知內容會顯示目前的對話標題，同時開啟多個分頁工作時也能一目了然。

---

### 6. 個人化設定中心

點選瀏覽器工具列中的擴充功能圖示即可開啟設定視窗，所有變更皆會即時自動儲存。

* **匯出偏好設定：** 自由開啟或關閉思考過程、對話連結、帳戶電子郵件與提問序號。
* **通知設定：** 隨時開啟或關閉背景回覆通知。
* **Obsidian 設定：** 切換是否在匯出前詢問目標資料夾、設定預設目標資料夾與保管庫（Vault）名稱。

> <details>
> <summary><b>查看完整操作示範</b> &nbsp;<code>0:11</code> &nbsp;·&nbsp; 點擊展開影片</summary>
>
> https://github.com/user-attachments/assets/89bf6814-e9eb-4359-b51a-203464d3181c
>
> </details>

---

## 安裝方式

本擴充功能官方支援 **Google Chrome** 與 **Microsoft Edge**，並相容其他主流 Chromium 核心瀏覽器（如 Brave、Arc 等）。

### 方法一：從官方應用程式商店安裝（推薦）

最便利的安裝方式，無須開啟開發人員模式，並支援隨商店**於背景自動更新**：

* **Google Chrome：** 前往 [Chrome 線上應用程式商店](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo)，點選 **「加到 Chrome」**（Add to Chrome）。
* **Microsoft Edge：** 前往 [Microsoft Edge 附加元件](https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep)，點選 **「取得」**（Get）。

安裝完成後，點選瀏覽器工具列右上角的拼圖圖示（擴充功能），找到 **Google AI Studio 對話目錄...**（藍底加號圖示）並將其釘選至工具列，方便隨時檢視狀態與調整設定。

---

### 方法二：從 Release 離線安裝（無法存取商店時）

若網路環境無法存取官方商店，或偏好手動管理版本，可下載離線壓縮檔安裝：

1. **下載 ZIP 壓縮檔：**
   前往本專案的 [Releases 頁面](https://github.com/chenx2code/ai-studio-enhancer/releases)，找到最新版本並下載 `ai-studio-enhancer-vX.X.X.zip`。
2. **解壓縮檔案：**
   將下載的 `.zip` 檔案解壓縮至本機的固定資料夾中（安裝後請勿移動或刪除該資料夾）。
3. **於瀏覽器中載入擴充功能：**
   * 開啟 Chrome（`chrome://extensions/`）或 Edge（`edge://extensions/`）。
   * 開啟 **「開發人員模式」**（Developer mode）開關（Chrome 位於右上角，Edge 位於左側欄）。
   * 點選 **「載入未封裝項目」**（Load unpacked；Microsoft Edge 介面顯示為「載入解壓縮」）按鈕。
   * 於檔案選取視窗中，選取剛解壓縮的資料夾（確認該資料夾內直接包含 `manifest.json`）。
4. **釘選至工具列：**
   點選瀏覽器右上角的拼圖圖示（擴充功能），找到 **Google AI Studio 對話目錄...**（藍底加號圖示）並按下釘選圖示，將其固定於工具列以便隨時開啟設定。

---

### 方法三：從原始碼載入（開發者）

1. **Clone 專案儲存庫：**
   ```bash
   git clone https://github.com/chenx2code/ai-studio-enhancer.git
   ```
2. **載入擴充功能：**
   參照「方法二」的步驟 3，於 `chrome://extensions/`（或 `edge://extensions/`）選取 Clone 下來的專案根目錄即可。

---

## 常見問題與已知限制

* **為什麼點選匯出按鈕沒有反應，或提示對話尚未儲存？**
  Google AI Studio 會即時將對話內容自動同步至 Google 雲端硬碟（Google Drive）。本擴充功能透過自動儲存機制觸發的內部資料流，擷取完整不遺漏的對話紀錄。若剛送出提問，請稍候 1–3 秒，待頁面上方出現雲端儲存狀態（例如「已儲存至雲端硬碟」/ `"Saved to Drive"` 或雲端圖示）後，再點選匯出或重新整理目錄。
* **點選「匯出至 Obsidian」後沒有開啟應用程式？**
  一鍵匯出功能須在本機預先安裝 Obsidian 桌面版應用程式。首次使用時，瀏覽器可能會跳出是否允許開啟 `obsidian://` 協定的確認視窗，點選「開啟 Obsidian」或「允許」即可。
* **瀏覽器相容性說明：**
  目前版本官方完整支援 **Google Chrome** 與 **Microsoft Edge**（同時相容多數 Chromium 核心瀏覽器，如 Brave、Arc）；尚未對 Firefox、Safari 等非 Chromium 瀏覽器提供官方支援。
* **Google AI Studio 介面改版影響：**
  本擴充功能仰賴 Google AI Studio 目前的前端 DOM 結構與網路回應。若 Google 官方進行大幅度介面改版，可能會影響部分按鈕位置或目錄解析。如遇此情況，歡迎提出 Issue，我們會盡快修復並更新。

---

## 參與貢獻

歡迎提出 **Issue** 回報問題或分享功能建議，也歡迎提交 **Pull Request** 共同改進本專案。

---

## 授權條款

本專案的原始碼依據 [GNU General Public License v3.0 (GPL-3.0)](LICENSE) 授權條款釋出。

**品牌與視覺資產保留權利聲明：** **AI Studio Enhancer** 品牌名稱、Logo 以及 `icons/` 目錄下的所有圖示與設計資產**保留所有權利（All Rights Reserved）**，不包含在 GPL-3.0 授權範圍內（詳見 [`icons/LICENSE`](icons/LICENSE)）。未經事先書面許可，不得在公開發布的分支（Fork）、衍生作品或應用程式商店上架專案中使用；若依據 GPL-3.0 散布修改版或衍生版本，請替換為您自己的名稱與圖示。
