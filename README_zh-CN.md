<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Google AI Studio 对话目录、Markdown/ZIP 下载、Obsidian 本地仓库导出、提问回溯与后台回复提醒</b></p>
  <p><a href="README.md">English</a> · 简体中文 · <a href="README_zh-TW.md">繁體中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_zh_cn"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

AI Studio Enhancer 是一款专为 Google AI Studio 设计的浏览器扩展（支持 Google Chrome 与 Microsoft Edge），提供长对话侧边栏目录导航、结构化 Markdown 与附件 ZIP 完整打包下载、Obsidian 本地仓库一键导出、终端式提问回溯以及后台回复提醒等功能，显著提升对话管理、内容沉淀与日常交互体验。

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## 功能特性

### 1. 长对话目录与快速定位

在对话右侧提供可随时收起的悬浮大纲目录，解决多轮长会话中来回滚动翻找 prompt 的痛点。

* **侧边栏目录面板：** 点击工具栏列表按钮展开侧边栏，按时间顺序列出所有用户提问的摘要预览。
* **智能附件标识：** 自动精准识别并标记各种附件类型，包括 `[IMG]`、`[VIDEO]`、`[PDF]`、`[MD]`、`[DOC]`、`[XLSX]`、`[PPT]`、`[YT]`（悬停可查看 YouTube 原链接）、`[FOLDER]` 以及通用文件 `[FILE]`。
* **平滑巡航与稳着陆定位：** 点击目录项即可平滑滚动至对应对话轮次，并带有蓝色高亮视觉反馈，确保精准着陆。
* **一键返回底部：** 向上翻阅历史内容时，右下角自动浮现“跳转到底部”按钮，单次点击立刻回到最新生成的回答处。
* **键盘无障碍导航：** 支持 Tab 键在目录项间切换，按 Enter 或空格键快速跳转。

> <details>
> <summary><b>查看完整操作演示</b> &nbsp;<code>0:25</code> &nbsp;·&nbsp; 点击展开视频</summary>
>
> https://github.com/user-attachments/assets/ea16fde3-ffd6-4485-937b-f260c0f063e9
>
> </details>

---

### 2. Markdown 与完整 ZIP 下载（图片、音视频与文件）

一键将长对话导出为结构清晰、排版规范的 `.md` 文件，或将对话连同**图片、音视频、PDF、代码及 Google Drive 文件**一起打包为本地 `.zip` 压缩包，完整支持代码块、表格与 LaTeX 数学公式。

* **一键打包下载：** 点击工具栏下载按钮即可导出。默认开启 **打包附件（ZIP）**（可在设置中随时关闭），无需额外授权即可自动将图片、音视频、PDF、文档以及 Google Drive 附件（Google Docs / Sheets / Slides 自动转为 `.docx` / `.xlsx` / `.pptx`）一并打包为 `<标题>.zip`；纯文本对话会自动跳过打包，直接下载单个 `.md` 文件。
* **实时导出进度与可取消操作：** 下载附件时显示实时进度卡片，支持随时点击取消，并对 Google Drive 临时网络波动自动重试。
* **大纲层级智能平移：** 为防止 AI 生成的多级标题破坏 Typora、VS Code 或 Obsidian 的大纲树，AI 回答中的各级标题自动降级至三级（`###`）及以下，代码块内的 `#` 注释严格保持原样。
* **灵活可配置选项：** 可在设置面板自由开关以下导出字段：
  * 提问轮次序号（如 `## 1. 用户提问`）
  * 模型的思考推理过程（Thought process）
  * 对话原网页链接
  * 当前 Google 账号邮箱
  * **打包附件（ZIP）**
* **清晰的大小边界（本地保存 vs. 链接保留）：** 为保证浏览器流畅响应，单文件上限 **80 MB**、单次打包附件总量上限 **400 MB**（超限项会跳过并在正文中明确标出）。YouTube 视频保留为可点击的原链接。

> <details>
> <summary><b>查看完整操作演示</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; 点击展开视频</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. Obsidian 一键导出（直存本地仓库与 Obsidian ZIP）

既支持纯文本快速发送，也支持将完整对话连同**图片、音视频、PDF 与 Google Drive 附件**直接沉淀到本地 Obsidian 知识库。

* **三种无缝导出模式：**
  * **直接保存至本地仓库（推荐）：** 一次性关联本地 Obsidian Vault 文件夹后，默认开启**导出附件**，直接将 `<笔记>.md` 与 `./assets/<笔记>/` 写入指定子目录，并支持一键点击**在 Obsidian 中打开**。绑定本地目录后，纯文本对话也会直接写入该仓库。
  * **Obsidian ZIP（解压即用）：** 专为 macOS iCloud 仓库、系统受保护目录或不支持本地目录写入 API 的浏览器设计。与普通 ZIP（外层包裹 `<标题>/`）不同，Obsidian ZIP 解压到目标笔记目录即可直接生效，目录结构与直存仓库完全一致。（若对话无附件且未绑定本地目录，会自动跳过单文件打包并改走 `obsidian://new`。）
  * **`obsidian://` URI（纯文本）：** 关闭**导出附件**（或对话无附件）且未绑定本地目录时使用，通过官方 `obsidian://new` 剪贴板通道（需 Obsidian 1.7.2+）免配置直传，支持在设置中指定目标 Vault 名称（留空则写入当前活动仓库）。
* **重复笔记策略（更新 vs. 副本）：** 已保存对话默认在 YAML Frontmatter 中记录 `chat_id`。直存本地仓库时，向同一目录再次导出会自动识别已有笔记是否属于同一对话——选择**更新**（原地覆写 `<笔记>.md`）或**副本**（自动追加 ` (2)`、` (3)` 保留历史快照）。如果你已在 Obsidian 中手动补充了批注、标签或 `[[双链]]`，建议选择**副本**或修改标题以免覆盖。不同对话即使重名，也会自动存为带编号的副本，绝不互相覆盖。
* **自定义标题、目录与静默导出：** 导出弹窗支持自定义笔记标题、目标文件夹（如 `AI Studio` 或 `Work/AI`）和快捷历史标签；勾选**“记住设置，下次不再询问”**（或在设置中关闭**每次导出前询问**）即可后续一键静默导出。
* **内置离线导出指南：** 点击 **Obsidian 设置**旁的 `?` 图标（或降级提示上的**了解更多**），随时离线查看目录结构、权限说明与常见问题排查。

> <details>
> <summary><b>查看完整操作演示</b> &nbsp;<code>0:22</code> &nbsp;·&nbsp; 点击展开视频</summary>
>
> https://github.com/user-attachments/assets/c9f30f30-e1d1-4c28-a439-1bb026cef5a0
>
> </details>

---

### 4. 终端式提问回溯

把终端命令行极度顺手的 `ArrowUp` / `ArrowDown` 体验带入 AI Studio 输入框，轻松调出曾经发过的 Prompt。

* **快速翻阅：** 在输入框中按下上箭头连续查看历史提问，按下箭头向前翻阅。
* **智能防误触：** 仅当光标位于输入框最前（索引 0）时按 `ArrowUp` 才会触发提问回溯模式；正常多行编辑、按左右键移动光标或鼠标点击时立刻自动退出，绝不干扰正常打字。
* **未发送草稿保护：** 若当前输入框已有未发出的内容，进入提问回溯模式时会被自动暂存为草稿；只需按 `ArrowDown` 回到底部即可完美还原草稿。

---

### 5. 智能后台回复提醒

在生成长文本或深度思考内容时放心切换标签页，AI 生成完毕后自动接收后台回复提醒。

* **生成完成提醒：** 当模型完成整段回复后发送后台回复提醒，点击提醒可直接切回对应浏览器窗口与标签页。
* **智能离开检测：** 仅在用户离开当前页面（如切换至其他标签页、最小化窗口或在其他屏幕工作）时才会触发，正视页面时绝不弹窗打扰。
* **会话标题感知：** 提醒卡片包含当前对话的标题，多开任务时一目了然。

---

### 6. 个性化设置中心

点击浏览器工具栏中的扩展图标，即可呼出设置面板，所有配置实时自动生效（支持简体中文、繁體中文、English、日本語、한국어）。

* **导出偏好控制：** 自由开关思考过程、对话原链接、账号邮箱、提问轮次序号与**打包附件（ZIP）**（默认开启）。
* **后台回复提醒开关：** 随时开启或关闭生成完成后的后台回复提醒。
* **Obsidian 行为配置：** 切换**每次导出前询问**与**导出附件**（默认开启）、配置默认目标文件夹、管理本地仓库关联或切换 Obsidian ZIP 模式、指定 URI 模式目标 Vault 名称、设置**已有笔记时**（`更新` / `副本`）策略，并可通过 `?` 打开内置离线导出指南。
* **反馈与开源入口：** 弹窗页脚支持一键复制反馈邮箱（`cx2dev@outlook.com`）或直达 GitHub 开源仓库。

> <details>
> <summary><b>查看完整操作演示</b> &nbsp;<code>0:11</code> &nbsp;·&nbsp; 点击展开视频</summary>
>
> https://github.com/user-attachments/assets/89bf6814-e9eb-4359-b51a-203464d3181c
>
> </details>

---

## 安装方法

本扩展官方支持 **Google Chrome** 与 **Microsoft Edge**，同时兼容其他主流 Chromium 内核浏览器（如 Brave、Arc 等）。

### 方法一：从官方应用商店安装（推荐）

最便捷的安装方式，无需开启开发者模式，且后续支持跟随商店**自动静默更新**：

* **Google Chrome：** 前往 [Chrome 网上应用店](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?utm_source=github&utm_medium=referral&utm_campaign=readme_zh_cn)，点击 **“添加至 Chrome”** (Add to Chrome)。
* **Microsoft Edge：** 前往 [Microsoft Edge 外接程序商店](https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep)，点击 **“获取”** (Get)。

安装完成后，在浏览器工具栏中点击拼图图标（扩展程序），找到 **Google AI Studio 对话目录...**（蓝底加号图标）并点击图钉固定，方便随时查看状态与配置。

---

### 方法二：从 Release 离线安装（无法访问商店时）

如果网络环境无法直接访问官方应用商店，可下载离线包手动安装：

1. **下载 ZIP 压缩包：**
   访问本项目的 [Releases 页面](https://github.com/chenx2code/ai-studio-enhancer/releases)，找到最新版本并下载 `ai-studio-enhancer-vX.X.X.zip`。
2. **解压文件：**
   将下载的 `.zip` 文件解压到一个固定的本地文件夹中（请勿解压后移动或删除该文件夹）。
3. **在浏览器中加载扩展：**
   * 打开 Chrome（`chrome://extensions/`）或 Edge（`edge://extensions/`）。
   * 打开页面右上角的**“开发者模式 (Developer mode)”**开关。
   * 点击**“加载已解压的扩展程序 (Load unpacked)”**按钮。
   * 在弹出的文件选择器中，选中刚解压出的文件夹（确保该目录下直接包含 `manifest.json`）。
4. **固定到工具栏：**
   点击浏览器右上角的拼图图标（扩展管理），找到 **Google AI Studio 对话目录...**（蓝底加号图标）并点击图钉，将其固定在浏览器工具栏以便随时打开设置。

---

### 方法三：从源码加载（开发者）

1. **克隆仓库：**
   ```bash
   git clone https://github.com/chenx2code/ai-studio-enhancer.git
   ```
2. **加载扩展：**
   参照“方法二”中的步骤 3，在 `chrome://extensions/`（或 `edge://extensions/`）中选择克隆下来的项目根目录即可。

---

## 常见问题与说明

* **为什么点击导出按钮没有反应或提示未保存？**
  Google AI Studio 会实时将对话内容自动同步至 Google Drive。本扩展依赖自动保存时触发的内部数据流来捕获完整、无损的对话历史。如果刚刚完成提问，请等待 1~3 秒直到页面顶部出现云端保存状态（如 "Saved to Drive" / 云端图标）后再点击导出或刷新目录。
* **macOS iCloud 仓库或系统受保护目录无法直接保存怎么办？**
  Chromium 安全策略会拦截浏览器扩展直接写入 iCloud Drive 或系统受保护目录。无需迁移仓库，直接点击提示条上的**本次下载 ZIP**或**以后默认用 ZIP**，将生成的 Obsidian ZIP 解压到目标笔记文件夹即可获得完全一致的效果。
* **为什么部分大文件、云端附件或 YouTube 视频没有打包进去？**
  单个文件超过 **80 MB** 或单次总附件超过 **400 MB** 时会自动跳过并在正文中标出。若提示云端附件尚未就绪或 Google Drive 会话过期，请先滚动查看对话里的附件或刷新页面后重试导出（Obsidian 模式下选择**更新**即可自动补全缺失附件）。YouTube 视频默认保留为可点击的原链接，不下载视频文件。
* **点击“导出至 Obsidian”或“在 Obsidian 中打开”没有唤起软件？**
  请确认本机已安装 **Obsidian 桌面客户端（v1.7.2 及以上）**，浏览器未拦截 `obsidian://` 外部协议提示；使用直存本地仓库模式时，请确保该仓库文件夹至少已在 Obsidian 客户端中打开注册过一次。
* **关于临时对话（Temporary Chat）模式：**
  在 Google AI Studio 的 **Temporary Chat** 模式下，扩展不会注入界面，也不会在本地持久化 Google Drive 附件元数据。
* **浏览器兼容性说明：**
  当前版本官方支持并适配 **Google Chrome** 与 **Microsoft Edge**（同时兼容大多数 Chromium 内核浏览器，如 Brave、Arc）；暂未对 Firefox、Safari 等非 Chromium 浏览器进行官方适配。
* **网页结构变动风险：**
  本扩展依赖 Google AI Studio 当前的前端 DOM 结构与内部网络响应。如果 Google 官方进行了重大界面改版，可能会导致部分按钮或目录定位失效。遇此情况欢迎提交 Issue，我们将第一时间跟进更新。

---

## 贡献

欢迎提交 Issue 报告问题或提出功能建议，也欢迎提交 Pull Request 共同改进本项目。

---

## 许可证

本项目的源代码基于 [GNU General Public License v3.0 (GPL-3.0)](LICENSE) 协议开源。

**品牌与视觉资产保留权利声明：** **AI Studio Enhancer** 品牌名称、Logo 以及 `icons/` 目录下的所有图标与设计资产**保留所有权利（All Rights Reserved）**，不包含在 GPL-3.0 授权范围内（详见 [`icons/LICENSE`](icons/LICENSE)）。未经事先书面许可，不得在公开发布的分支（Fork）、衍生作品或应用商店上架项目中使用；如基于 GPL-3.0 分发修改版或衍生版本，请替换为自己的名称与图标。
