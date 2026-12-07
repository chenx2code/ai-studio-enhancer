<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Google AI Studio の会話目次・Markdown ダウンロード・Obsidian エクスポート・完了通知</b></p>
  <p><a href="README.md">English</a> · <a href="README_zh-CN.md">简体中文</a> · <a href="README_zh-TW.md">繁體中文</a> · 日本語 · <a href="README_ko.md">한국어</a></p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer** は、Google AI Studio の使い勝手を高めるブラウザ拡張機能（Google Chrome / Microsoft Edge 対応）です。長い会話を見渡せるサイドバー目次（アウトライン）、構造化された Markdown ダウンロード、Obsidian 保管庫へのワンクリックエクスポート、ターミナル風のプロンプト履歴呼び出し、バックグラウンドでの回答完了通知を備え、会話の整理・ナレッジ管理・日々のワークフローを快適にします。

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## 主な機能

### 1. 長い会話の目次とクイックナビゲーション

会話の右側に折りたたみ可能なサイドバー目次を表示し、長いマルチターン会話で過去のプロンプトを探してスクロールし続ける手間を解消します。

* **サイドバー目次パネル：** ツールバーのリストアイコンをクリックするとサイドバーが開き、すべてのユーザープロンプトの概要が時系列で一覧表示されます。
* **添付ファイルの自動バッジ表示：** `[Image]`、`[PDF File]`、`[Markdown File]`、`[Audio File]`、`[YouTube Video]`、一般的な `[Document]` などの添付種別を自動判別して表示します。
* **スムーズスクロールと安定した位置合わせ：** 目次の項目をクリックすると該当の会話へ滑らかにスクロールし、青いハイライトで対象箇所をわかりやすく示します。仮想スクロール環境でも位置ズレを抑えて安定表示します。
* **「最下部へスクロール」フローティングボタン：** 過去の会話を読み返している際、右下にフローティングボタンが自動表示されます。ワンクリックで最新の回答へ戻れます。
* **キーボード操作に対応：** `Tab` キーで目次項目を移動し、`Enter` または `Space` キーで該当の会話へ素早くジャンプできます。

> <details>
> <summary><b>詳細な操作デモを見る</b> &nbsp;<code>0:25</code> &nbsp;·&nbsp; クリックして展開</summary>
>
> https://github.com/user-attachments/assets/ea16fde3-ffd6-4485-937b-f260c0f063e9
>
> </details>

---

### 2. Markdown ダウンロード

会話全体を、構造が整った標準的な `.md` ファイルとして書き出します。コードブロック、テーブル、LaTeX 数式、添付ファイル情報を崩さず保持します。

* **ワンクリックダウンロード：** ツールバーのダウンロードアイコンをクリックすると、会話タイトルをファイル名にした Markdown ファイルをそのまま保存できます。
* **見出しレベルの自動調整：** Typora、VS Code、Obsidian などでアウトライン構造が崩れないよう、AI の回答内に含まれる見出しを自動的にレベル 3（`###`）以下へ調整します。コードブロック内の `#` コメントは変更せず保護します。
* **柔軟なエクスポート設定：** 拡張機能のポップアップ設定から、以下の項目の出力を自由にオン／オフできます。
  * **プロンプト番号**（例：`## 1. ユーザープロンプト`）
  * **思考プロセス**（モデルの思考・推論プロセス）
  * **会話リンク**（元の会話 URL）
  * **メールアドレス**（現在の Google アカウントのメールアドレス）
* **見やすい添付ファイル整理：** 複数の画像やファイルが添付されたプロンプトも、やり取りごとにコンパクトに整理して出力します。

> <details>
> <summary><b>詳細な操作デモを見る</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; クリックして展開</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. Obsidian へのワンクリックエクスポート

公式の Obsidian URI スキームを使い、手動でのコピペやファイル作成なしで現在の会話をローカルの Obsidian 保管庫（Vault）へ直接書き出します。

* **公式 URI スキーム連携：** `obsidian://new` を通じてローカルの Obsidian デスクトップアプリへ直接送信します。長大な会話では自動的にクリップボード経由の高速転送へ切り替え、URL 文字数制限による途中切れを防ぎます。
* **保存先フォルダの自由指定：** 任意の保存先パス（例：`AI Studio` や `Work/AI`）を指定できます。存在しないサブフォルダも Obsidian 側で自動作成されます。
* **最近使ったフォルダ：** 過去に使用した保存先フォルダを自動記憶し、チップをクリックするだけで入力欄へ素早く反映できます。
* **デフォルト設定と確認なしエクスポート：** ダイアログまたは設定画面で「デフォルトフォルダに設定して次回から確認しない」を有効にすると、以降はツールバーのアイコンをクリックするだけで直接エクスポートできます。
* **保管庫（Vault）の指定：** 設定画面で特定の保管庫名を指定できます。空欄の場合は現在開いている保管庫に保存されます。

> <details>
> <summary><b>詳細な操作デモを見る</b> &nbsp;<code>0:22</code> &nbsp;·&nbsp; クリックして展開</summary>
>
> https://github.com/user-attachments/assets/c9f30f30-e1d1-4c28-a439-1bb026cef5a0
>
> </details>

---

### 4. ターミナル風のプロンプト履歴呼び出し

コマンドラインでおなじみの `↑` / `↓`（`ArrowUp` / `ArrowDown`）キーによる履歴操作を、Google AI Studio の入力欄へ導入します。

* **素早い履歴切り替え：** 入力欄で上矢印キー（`↑`）を押すと過去のプロンプトをさかのぼり、下矢印キー（`↓`）で新しい履歴へ進めます。
* **誤作動を防ぐトリガー設計：** カーソルが入力欄の先頭（位置 0）にあるときに `ArrowUp` を押した場合**のみ**履歴モードが起動します。文字入力、左右矢印キーでの移動、マウスクリックを行うと即座に履歴モードを終了するため、複数行の通常編集を邪魔しません。
* **未送信の下書き保護：** 入力欄に送信前のテキストがある状態で履歴モードに入ると、内容は自動で下書きとして退避されます。`ArrowDown` で末尾に戻れば下書きをそのまま復元できます。

---

### 5. スマートなバックグラウンド回答完了通知

長文生成や時間のかかる推論タスクの実行中も、安心して別タブで作業を進められます。回答が完了すると OS のネイティブ通知でお知らせします。

* **回答完了通知：** モデルの回答生成が完了するとデスクトップ通知を表示します。通知をクリックすると該当の会話タブへ即座に切り替わります。
* **作業を邪魔しないスマート通知制御：** 別タブで作業中、ウィンドウの最小化中、または別モニターで作業中など、ページが非アクティブなときのみ通知します。現在ページを閲覧している最中に割り込むことはありません。
* **会話タイトル表示：** 通知に現在の会話タイトルが含まれるため、複数の会話を並行して進めていてもどのタスクが完了したかひと目で分かります。

---

### 6. カスタマイズ設定パネル

ブラウザのツールバーにある拡張機能アイコンをクリックすると設定ポップアップが開き、変更はすべてリアルタイムで自動保存されます。

* **エクスポート設定：** 「思考プロセス」「会話リンク」「メールアドレス」「プロンプト番号」の出力を切り替えられます。
* **通知設定：** バックグラウンド時の「回答完了通知」のオン／オフを切り替えられます。
* **Obsidian 設定：** 「保存先フォルダを毎回確認」の切り替え、「デフォルト保存先フォルダ」と「保管庫（Vault）名」の設定が行えます。

> <details>
> <summary><b>詳細な操作デモを見る</b> &nbsp;<code>0:11</code> &nbsp;·&nbsp; クリックして展開</summary>
>
> https://github.com/user-attachments/assets/89bf6814-e9eb-4359-b51a-203464d3181c
>
> </details>

---

## インストール方法

本拡張機能は **Google Chrome** および **Microsoft Edge** に公式対応しており、その他の Chromium ベースブラウザ（Brave、Arc など）でも動作します。

### 方法 1：公式ストアからインストール（推奨）

デベロッパーモードを有効にする必要がなく、ストア経由の**自動アップデート**にも対応する最も簡単な方法です。

* **Google Chrome：** [Chrome ウェブストア](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo) にアクセスし、**「Chrome に追加」**をクリックします。
* **Microsoft Edge：** [Microsoft Edge アドオン](https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep) にアクセスし、**「入手」**をクリックします。

インストール後、ブラウザのツールバーにある拡張機能アイコン（パズルピース）をクリックし、**Google AI Studio 目次・...**（青い＋アイコン）をピン留めしておくと、いつでも素早く設定を開けます。

---

### 方法 2：Release から手動インストール（オフライン環境など）

公式ストアへアクセスできない環境や、手動でバージョン管理を行いたい場合は ZIP パッケージから導入できます。

1. **ZIP ファイルをダウンロード：**
   [Releases ページ](https://github.com/chenx2code/ai-studio-enhancer/releases) から最新バージョンの `ai-studio-enhancer-vX.X.X.zip` をダウンロードします。
2. **ファイルを展開（解凍）：**
   ダウンロードした `.zip` ファイルをローカルの任意のフォルダへ展開します（インストール後、このフォルダを移動・削除しないでください）。
3. **ブラウザに読み込む：**
   * Chrome（`chrome://extensions/`）または Edge（`edge://extensions/`）を開きます。
   * Chrome は右上の **「デベロッパー モード」**、Edge は左側メニューの **「開発者モード」** をオンにします。
   * Chrome は **「パッケージ化されていない拡張機能を読み込む」**、Edge は **「展開して読み込み」** ボタンをクリックします。
   * 手順 2 で展開したフォルダ（直下に `manifest.json` があるフォルダ）を選択します。
4. **ツールバーにピン留め：**
   ツールバーの拡張機能アイコン（パズルピース）をクリックし、**Google AI Studio 目次・...** のピンアイコンをクリックして固定します。

---

### 方法 3：ソースコードから読み込む（開発者向け）

1. **リポジトリをクローン：**
   ```bash
   git clone https://github.com/chenx2code/ai-studio-enhancer.git
   ```
2. **拡張機能を読み込む：**
   「方法 2」の手順 3 と同様に、`chrome://extensions/`（または `edge://extensions/`）からクローンしたプロジェクトのルートフォルダを選択して読み込みます。

---

## よくある質問と既知の制限事項

* **エクスポートボタンが反応しない、または会話が保存されていないと表示されるのはなぜですか？**
  Google AI Studio は会話データをリアルタイムで Google ドライブへ自動同期しています。本拡張機能は、この自動保存時に発生する内部データストリームを利用して欠落のない完全な会話履歴を取得します。プロンプトを送信した直後は、画面上部にクラウド保存の表示（`"Saved to Drive"` やクラウドアイコン）が出るまで 1〜3 秒ほど待ってから、エクスポートまたは目次の再読み込みを行ってください。
* **「Obsidian にエクスポート」をクリックしても Obsidian が起動しないのはなぜですか？**
  ワンクリックエクスポートを使用するには、PC に Obsidian デスクトップアプリがインストールされている必要があります。初回実行時、ブラウザから `obsidian://` プロトコルを開く許可を求める確認ダイアログが表示された場合は、「Obsidian を開く」または「許可」をクリックしてください。
* **対応ブラウザについて：**
  **Google Chrome** と **Microsoft Edge** を公式サポートしており、Brave や Arc など多くの Chromium ベースブラウザでも利用できます。Firefox や Safari などの非 Chromium ブラウザには現時点で公式対応していません。
* **Google AI Studio の仕様変更による影響について：**
  本拡張機能は Google AI Studio のフロントエンド DOM 構造およびネットワーク応答に依存しています。Google 側による大幅な UI 刷新が行われた場合、ボタン配置や目次の解析に影響が出る可能性があります。不具合を見つけた際は、Issue にてお知らせいただければ速やかに対応します。

---

## コントリビューション

バグ報告、機能要望、プルリクエストを歓迎します。**Issue** の作成や **Pull Request** の送信をどうぞお気軽にお寄せください。

---

## ライセンス

本プロジェクトのソースコードは [GNU General Public License v3.0 (GPL-3.0)](LICENSE) の下で公開されています。

**ブランドおよびビジュアルアセットの例外規定：** **AI Studio Enhancer** の名称、ロゴ、および `icons/` ディレクトリ内のすべてのデザインアセットは **All Rights Reserved（著作権留保）** とし、GPL-3.0 の対象外です（詳細は [`icons/LICENSE`](icons/LICENSE) をご覧ください）。事前の書面による許可なく、公開フォーク、派生プロジェクト、または拡張機能ストアへの公開に使用することはできません。派生物を配布する場合は、ご自身のブランド名とアイコンに差し替えてください。
