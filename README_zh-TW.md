<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Google AI Studio 對話目錄、Markdown/ZIP 下載、Obsidian 本機保管庫匯出、提問回溯與背景回覆通知</b></p>
  <p><a href="README.md">English</a> · <a href="README_zh-CN.md">简体中文</a> · 繁體中文 · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_zh_tw"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer** 是專為 Google AI Studio 設計的瀏覽器擴充功能（支援 Google Chrome 與 Microsoft Edge），提供長對話側邊欄目錄導覽、結構化 Markdown 與附件 ZIP 完整打包下載、Obsidian 本機保管庫一鍵匯出、終端機式提問回溯以及背景回覆通知等功能，全面提升對話整理、知識管理與日常工作流體驗。

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## 功能特色

### 1. 長對話目錄與快速導覽

在對話右側提供可隨時收合的浮動大綱目錄，免去在冗長多輪對話中反覆捲動翻找提問的困擾。

* **側邊欄目錄面板：** 點選工具列的清單圖示即可展開側邊欄，依時間順序列出所有使用者提問的摘要預覽。
* **智慧附件標示：** 自動辨識並標示各類附件，包含 `[IMG]`、`[VIDEO]`、`[PDF]`、`[MD]`、`[DOC]`、`[XLSX]`、`[PPT]`、`[YT]`（滑鼠懸停可檢視 YouTube 原始連結）、`[FOLDER]` 以及一般檔案 `[FILE]`。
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

### 2. Markdown 與完整 ZIP 下載（圖片、音訊、影片與檔案）

一鍵將完整對話匯出為結構清晰、排版工整的 `.md` 檔案，或將對話連同**圖片、音訊、影片、PDF、程式碼與 Google 雲端硬碟檔案**打包為本機 `.zip` 壓縮檔，完整保留程式碼區塊、表格與 LaTeX 數學公式。

* **一鍵打包下載：** 點選工具列的下載圖示即可匯出。預設開啟 **打包附件（ZIP）**（可於設定中隨時關閉），無須額外權限即可自動下載並打包圖片、音訊、影片、PDF、文件及 Google 雲端硬碟檔案（Google 文件、試算表、簡報自動匯出為 `.docx`、`.xlsx`、`.pptx`）至 `<標題>.zip`；純文字對話會自動略過打包，直接下載單一 `.md` 檔案。
* **即時進度與可取消匯出：** 下載附件時顯示即時進度卡片，支援隨時點選取消，並針對 Google 雲端硬碟暫時性網路波動自動重試。
* **標題層級自動降階：** 為避免 AI 回覆中的多層標題打亂 Typora、VS Code 或 Obsidian 的大綱結構，會自動將回覆內的標題調整為第三層（`###`）以下，同時嚴格保留程式碼區塊內的 `#` 註解不被誤改。
* **彈性匯出偏好設定：** 可於擴充功能設定視窗中自由開啟或關閉以下匯出項目：
  * **提問序號**（例如 `## 1. 使用者提問`）
  * **思考過程**（模型的思考與推理過程）
  * **對話連結**（原始對話連結）
  * **帳戶電子郵件**（目前的 Google 帳戶電子郵件）
  * **打包附件（ZIP）**
* **清楚的檔案上限（本機儲存 vs. 連結保留）：** 為維持瀏覽器流暢運作，單一檔案上限為 **80 MB**、單次打包附件總量上限為 **400 MB**（超限項目會略過並清楚標註）。YouTube 影片保留為可點擊的原始連結。

> <details>
> <summary><b>查看完整操作示範</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; 點擊展開影片</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. Obsidian 一鍵匯出（直存本機保管庫與 Obsidian ZIP）

既可快速傳送純文字筆記，也能將完整對話連同**圖片、音訊、影片、PDF 與 Google 雲端硬碟附件**直接寫入本機 Obsidian 保管庫（Vault）。

* **三種無縫匯出模式：**
  * **直接儲存至本機保管庫（推薦）：** 綁定一次本機 Obsidian 保管庫資料夾後，預設開啟**匯出附件**，直接將 `<筆記>.md` 與 `./assets/<筆記>/` 寫入指定子資料夾，並支援一鍵點選**在 Obsidian 中開啟**。綁定本機資料夾後，純文字對話也會直接儲存至該保管庫。
  * **Obsidian ZIP（解壓即用）：** 專為 macOS iCloud 保管庫、受保護系統資料夾或不支援直接寫入資料夾的瀏覽器設計。與一般 ZIP（外層包裹 `<標題>/`）不同，Obsidian ZIP 解壓縮至目標筆記資料夾即可直接使用，結構與直存保管庫完全相同。（若對話無附件且未綁定本機資料夾，會略過單檔打包並改由 `obsidian://new` 傳送。）
  * **`obsidian://` URI（純文字）：** 關閉**匯出附件**（或對話無附件）且未綁定本機資料夾時使用，透過官方 `obsidian://new` 剪貼簿通道（需 Obsidian 1.7.2+）免設定傳送，並可於設定中指定目標保管庫名稱（保留空白則建立於目前開啟的保管庫）。
* **重複筆記處理策略（更新 vs. 副本）：** 已儲存對話預設於 YAML Frontmatter 記錄 `chat_id`。直存本機保管庫時，重複匯出至相同資料夾會自動辨識既有筆記是否屬於同一對話——選擇**更新**（原地覆寫 `<筆記>.md`）或**副本**（自動加上 ` (2)`、` (3)` 保留歷史快照）。若您已在 Obsidian 中自行加入筆記、標籤或 `[[雙向連結]]`，建議選擇**副本**或變更標題以免覆蓋。不同對話即使同名，也會一律儲存為編號副本，不會互相覆寫。
* **自訂標題、資料夾與靜默匯出：** 匯出視窗可自訂筆記標題、目標資料夾（例如 `AI Studio` 或 `Work/AI`）與最近使用的資料夾標籤；勾選**「記住設定，下次不再詢問」**（或在設定中關閉**每次匯出前詢問**），往後即可一鍵靜默匯出。
* **內建離線匯出指南：** 點選 **Obsidian 設定**旁的 `?` 圖示（或降級提示上的**瞭解更多**），隨時離線檢視資料夾結構、權限說明與常見問題排查。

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

* **回覆完成通知：** 模型完成整段回覆後發送系統原生通知，點選通知即可直接切回對應的瀏覽器視窗與對話分頁。
* **智慧勿擾機制：** 僅在使用者離開目前頁面（例如切換至其他分頁、最小化視窗或於其他螢幕作業）時才會觸發，正在瀏覽頁面時絕不會跳出通知打擾。
* **對話標題辨識：** 通知內容會顯示目前的對話標題，同時開啟多個分頁工作時也能一目了然。

---

### 6. 個人化設定中心

點選瀏覽器工具列中的擴充功能圖示即可開啟設定視窗，所有變更皆會即時自動儲存（支援繁體中文、简体中文、English、日本語與 한국어）。

* **匯出偏好設定：** 自由開啟或關閉思考過程、對話連結、帳戶電子郵件、提問序號與**打包附件（ZIP）**（預設開啟）。
* **通知設定：** 隨時開啟或關閉背景回覆通知。
* **Obsidian 設定：** 切換**每次匯出前詢問**與**匯出附件**（預設開啟）、設定預設目標資料夾、管理本機保管庫綁定或切換 Obsidian ZIP 模式、指定 URI 模式保管庫名稱、設定**已有筆記時**（`更新` / `副本`）策略，並透過 `?` 開啟內建離線匯出指南。
* **意見回饋與開源連結：** 彈窗頁尾支援一鍵複製聯絡信箱（`cx2dev@outlook.com`）或直接前往 GitHub 儲存庫。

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

* **Google Chrome：** 前往 [Chrome 線上應用程式商店](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_zh_tw)，點選 **「加到 Chrome」**（Add to Chrome）。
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
* **macOS iCloud 保管庫或受保護的系統資料夾無法直接寫入怎麼辦？**
  Chromium 安全性原則會限制瀏覽器擴充功能直接寫入 iCloud Drive 或受保護的系統資料夾。無須搬移保管庫，直接點選通知上的**本次下載 ZIP** 或**以後預設用 ZIP**，將生成的 Obsidian ZIP 解壓縮至目標筆記資料夾即可得到完全相同的結果。
* **為什麼部分大型檔案、雲端附件或 YouTube 影片沒有打包進去？**
  單一檔案超過 **80 MB** 或單次總附件超過 **400 MB** 時會自動略過並於內文標註。若提示雲端附件尚未就緒或 Google 雲端硬碟登入過期，請先捲動檢視對話中的附件或重新整理頁面後重試匯出（Obsidian 模式下選用**更新**即可自動補齊缺失附件）。YouTube 影片預設保留為可點擊的原始連結。
* **點選「匯出至 Obsidian」或「在 Obsidian 中開啟」沒有開啟應用程式？**
  請確認本機已安裝 **Obsidian 桌面版應用程式（v1.7.2 或更新版本）**，且瀏覽器未封鎖 `obsidian://` 協定提示；使用直存本機保管庫模式時，請確認該保管庫資料夾至少已在 Obsidian 用戶端中開啟註冊過一次。
* **關於暫時對話（Temporary Chat）模式：**
  在 Google AI Studio 的 **Temporary Chat** 模式下，擴充功能不會注入介面，也不會於本機持久化儲存 Google 雲端硬碟附件中繼資料。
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
