<div align="center">
  <img src="https://raw.githubusercontent.com/chenx2code/ai-studio-enhancer/master/icons/icon128.png" width="100" alt="AI Studio Enhancer Logo" />
  <h1>AI Studio Enhancer</h1>
  <p><b>Google AI Studio 대화 목차, Markdown 다운로드, Obsidian 내보내기 및 알림</b></p>
  <p><a href="README.md">English</a> · <a href="README_zh-CN.md">简体中文</a> · <a href="README_zh-TW.md">繁體中文</a> · <a href="README_ja.md">日本語</a> · 한국어</p>
  <p>
    <a href="https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo"><img src="https://badgen.net/chrome-web-store/v/ilomdejhlbkbfmmlakdgbnhbdjgdobmo?icon=chrome" alt="Chrome Web Store Version" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep"><img src="https://badgen.net/edge-addons/v/nckipahndddlakbhjiapfhkpmcaehfep?icon=https%3A%2F%2Fapi.iconify.design%2Fbi%2Fbrowser-edge.svg%3Fcolor%3Dwhite" alt="Microsoft Edge Add-ons Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3" /></a>
    <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Local--Only-green.svg" alt="Privacy: Local-Only" /></a>
  </p>
</div>

---

**AI Studio Enhancer**는 Google AI Studio(구글 AI 스튜디오)의 사용성을 높여 주는 브라우저 확장 프로그램입니다. Google Chrome과 Microsoft Edge를 공식 지원하며, 긴 대화를 한눈에 탐색할 수 있는 플로팅 사이드바 목차, 구조화된 Markdown 다운로드, 원클릭 Obsidian 내보내기, 터미널 스타일의 프롬프트 기록 재사용, 백그라운드 응답 완료 알림 기능을 제공해 대화 정리와 지식 관리, 일상 워크플로를 한층 쾌적하게 만들어 줍니다.

https://github.com/user-attachments/assets/e4fc7892-a351-4718-b590-1935acecbd1f

---

## 주요 기능

### 1. 대화 목차 및 빠른 탐색

대화 화면 오른쪽에 접고 펼 수 있는 사이드바 목차를 제공해, 긴 멀티턴 대화에서 이전 프롬프트를 찾느라 끝없이 스크롤하는 번거로움을 덜어 줍니다.

* **사이드바 목차 패널:** 툴바의 목록 아이콘을 클릭하면 사이드바가 열리며, 모든 사용자 프롬프트 미리보기가 시간순으로 표시됩니다.
* **스마트 첨부 파일 배지:** `[Image]`, `[PDF File]`, `[Markdown File]`, `[Audio File]`, `[YouTube Video]` 및 일반 문서 `[Document]` 등 첨부 파일 유형을 자동으로 인식해 배지로 표시합니다.
* **부드러운 스크롤과 정확한 위치 이동:** 목차 항목을 클릭하면 해당 대화로 부드럽게 스크롤되며, 파란색 강조 표시와 함께 가상 스크롤 환경에서도 위치가 어긋나지 않고 정확하게 자리 잡습니다.
* **'맨 아래로 스크롤' 플로팅 버튼:** 이전 대화를 살펴보기 위해 위로 스크롤하면 오른쪽 하단에 플로팅 버튼이 자동으로 나타납니다. 클릭 한 번으로 최신 응답 위치로 즉시 돌아올 수 있습니다.
* **키보드 접근성 지원:** `Tab` 키로 목차 항목을 탐색하고, `Enter` 또는 `Space` 키를 눌러 원하는 대화로 빠르게 이동할 수 있습니다.

> <details>
> <summary><b>전체 데모 영상 보기</b> &nbsp;<code>0:25</code> &nbsp;·&nbsp; 클릭하여 펼치기</summary>
>
> https://github.com/user-attachments/assets/ea16fde3-ffd6-4485-937b-f260c0f063e9
>
> </details>

---

### 2. Markdown 다운로드

전체 대화를 구조가 잘 잡힌 표준 `.md` 파일로 내보냅니다. 코드 블록, 표, LaTeX 수식, 첨부 파일 정보를 깨짐 없이 그대로 보존합니다.

* **원클릭 다운로드:** 툴바의 다운로드 아이콘을 클릭하면 대화 제목이 파일명으로 지정된 Markdown 파일을 바로 저장할 수 있습니다.
* **제목 수준 자동 조정:** Typora, VS Code, Obsidian에서 문서 아웃라인 구조가 흐트러지지 않도록 AI 응답 내부의 제목을 자동으로 3단계(`###`) 이하로 조정합니다. 코드 블록 내부의 `#` 주석은 변경하지 않고 그대로 유지합니다.
* **유연한 내보내기 설정:** 확장 프로그램 팝업 설정에서 다음 항목을 자유롭게 켜고 끌 수 있습니다.
  * '프롬프트 번호'(예: `## 1. 사용자 프롬프트`)
  * '사고 과정'(모델의 사고 및 추론 과정)
  * '대화 링크'(원본 대화 URL)
  * '계정 이메일'(현재 Google 계정 이메일)
* **깔끔한 첨부 파일 정리:** 여러 장의 이미지나 파일이 함께 첨부된 프롬프트도 질문별로 보기 좋게 묶어 정리합니다.

> <details>
> <summary><b>전체 데모 영상 보기</b> &nbsp;<code>0:17</code> &nbsp;·&nbsp; 클릭하여 펼치기</summary>
>
> https://github.com/user-attachments/assets/5f37b679-7d8b-43fd-a595-6e12fdd25da4
>
> </details>

---

### 3. Obsidian 원클릭 내보내기

공식 Obsidian URI 프로토콜을 활용해 일일이 복사해 붙여넣거나 파일을 직접 만들 필요 없이 현재 대화를 로컬 Obsidian 보관함(Vault)으로 바로 저장합니다.

* **공식 URI 프로토콜 연동:** `obsidian://new` 프로토콜을 통해 로컬 Obsidian 데스크톱 앱으로 대화를 직접 전달합니다. 대화가 매우 긴 경우에는 자동으로 클립보드 경유 방식으로 전환해 URL 길이 제한으로 인한 내용 잘림을 방지합니다.
* **저장 폴더 자유 지정:** 원하는 저장 경로(예: `AI Studio` 또는 `Work/AI`)를 지정할 수 있으며, 아직 존재하지 않는 하위 폴더도 Obsidian에서 자동으로 생성됩니다.
* **최근 폴더 빠른 선택:** 최근 사용한 저장 폴더를 자동으로 기억해 두며, 최근 폴더 항목을 클릭하는 것만으로 입력란에 바로 채워 넣을 수 있습니다.
* **기본 폴더 설정 및 바로 내보내기:** 내보내기 창에서 '기본 폴더로 설정하고 다시 묻지 않기'를 선택하거나 팝업 설정에서 '내보내기 전 저장 폴더 묻기'를 끄면, 이후 툴바 아이콘을 클릭할 때 확인 창 없이 즉시 내보낼 수 있습니다.
* **보관함(Vault) 지정:** 설정에서 특정 보관함 이름을 지정할 수 있으며, 비워 두면 현재 열려 있는 Obsidian 보관함에 바로 저장됩니다.

> <details>
> <summary><b>전체 데모 영상 보기</b> &nbsp;<code>0:22</code> &nbsp;·&nbsp; 클릭하여 펼치기</summary>
>
> https://github.com/user-attachments/assets/c9f30f30-e1d1-4c28-a439-1bb026cef5a0
>
> </details>

---

### 4. 터미널 스타일의 프롬프트 기록 탐색

터미널에서 위/아래 방향키(`↑`/`↓`, `ArrowUp`/`ArrowDown`)로 이전 명령어를 불러오는 것처럼, Google AI Studio 입력창에서도 이전 프롬프트를 손쉽게 불러올 수 있습니다.

* **빠른 기록 탐색:** 입력창에서 위 방향키(`↑`)를 누르면 이전 프롬프트를 차례로 불러오고, 아래 방향키(`↓`)를 누르면 다음 기록으로 이동합니다.
* **오작동 방지 설계:** 커서가 입력창 맨 앞(위치 0)에 있을 때 `ArrowUp` 키를 누른 경우**에만** 기록 탐색 모드가 작동합니다. 글자를 입력하거나 좌/우 방향키 이동, 마우스 클릭 시 즉시 기록 탐색 모드가 종료되어 여러 줄 편집을 방해하지 않습니다.
* **작성 중인 초안 보호:** 아직 전송하지 않은 내용이 입력창에 있는 상태에서 기록 탐색 모드로 들어가면 작성 중이던 텍스트가 자동으로 임시 보관됩니다. `ArrowDown` 키로 맨 끝까지 내려오면 초안이 그대로 복원됩니다.

---

### 5. 스마트 백그라운드 데스크톱 알림

긴 응답이나 깊은 추론 작업을 기다리는 동안 안심하고 다른 탭에서 작업할 수 있습니다. 모델 응답이 끝나면 OS 기본 데스크톱 알림으로 즉시 알려 줍니다.

* **응답 완료 알림:** 모델 응답이 완료되면 데스크톱 알림을 표시합니다. 알림을 클릭하면 해당 대화 탭으로 바로 이동합니다.
* **작업 방해 없는 스마트 알림 제어:** 다른 탭으로 전환하거나 창을 최소화한 경우, 혹은 다른 모니터에서 작업하는 등 현재 탭이 비활성화된 상태에서만 작동합니다. 페이지를 보고 있는 동안에는 알림으로 방해하지 않습니다.
* **대화 제목 표시:** 알림에 현재 대화 제목이 함께 표시되어 여러 대화를 동시에 진행할 때도 어떤 작업이 끝났는지 한눈에 파악할 수 있습니다.

---

### 6. 맞춤형 설정

브라우저 툴바의 확장 프로그램 아이콘을 클릭하면 설정 팝업이 열리며, 모든 변경 사항이 즉시 자동 저장됩니다.

* **내보내기 설정:** '사고 과정', '대화 링크', '계정 이메일', '프롬프트 번호' 포함 여부를 설정합니다.
* **알림 설정:** 백그라운드 응답 완료 시 '데스크톱 알림' 사용 여부를 켜고 끕니다.
* **Obsidian 설정:** '내보내기 전 저장 폴더 묻기' 전환, '기본 저장 폴더' 및 '보관함(Vault) 이름'을 지정합니다.

> <details>
> <summary><b>전체 데모 영상 보기</b> &nbsp;<code>0:11</code> &nbsp;·&nbsp; 클릭하여 펼치기</summary>
>
> https://github.com/user-attachments/assets/89bf6814-e9eb-4359-b51a-203464d3181c
>
> </details>

---

## 설치 방법

이 확장 프로그램은 **Google Chrome**과 **Microsoft Edge**를 공식 지원하며, Brave·Arc 등 다른 Chromium 기반 브라우저에서도 정상적으로 작동합니다.

### 방법 1: 공식 스토어에서 설치(권장)

개발자 모드를 켤 필요 없이 가장 간편하게 설치할 수 있으며, 스토어를 통한 **자동 백그라운드 업데이트**를 지원합니다.

* **Google Chrome:** [Chrome 웹 스토어](https://chromewebstore.google.com/detail/ilomdejhlbkbfmmlakdgbnhbdjgdobmo)로 이동해 **Chrome에 추가**를 클릭합니다.
* **Microsoft Edge:** [Microsoft Edge 추가 기능](https://microsoftedge.microsoft.com/addons/detail/nckipahndddlakbhjiapfhkpmcaehfep)으로 이동해 **가져오기**를 클릭합니다.

설치 후 브라우저 툴바 오른쪽 상단의 확장 프로그램(퍼즐 모양) 아이콘을 클릭하고, **Google AI Studio 대화 목차...**(파란색 플러스 아이콘)를 고정해 두면 언제든 빠르게 설정을 열 수 있습니다.

---

### 방법 2: Release에서 수동 설치(오프라인 환경)

공식 스토어에 접속할 수 없거나 수동으로 버전을 관리하려는 경우 ZIP 패키지로 직접 설치할 수 있습니다.

1. **ZIP 파일 다운로드:**
   [Releases 페이지](https://github.com/chenx2code/ai-studio-enhancer/releases)에서 최신 릴리스의 `ai-studio-enhancer-vX.X.X.zip` 파일을 다운로드합니다.
2. **압축 해제:**
   다운로드한 `.zip` 파일의 압축을 지정한 로컬 폴더에 풉니다(설치 후에는 해당 폴더를 이동하거나 삭제하지 마세요).
3. **브라우저에서 확장 프로그램 로드:**
   * Chrome(`chrome://extensions/`) 또는 Edge(`edge://extensions/`)를 엽니다.
   * **개발자 모드** 스위치를 켭니다(Chrome은 오른쪽 상단, Edge는 왼쪽 메뉴).
   * Chrome에서는 **'압축해제된 확장 프로그램을 로드합니다.'**, Edge에서는 **'압축 풀린 파일 로드'** 버튼을 클릭합니다.
   * 2단계에서 압축을 푼 폴더(`manifest.json` 파일이 들어 있는 폴더)를 선택합니다.
4. **툴바에 고정:**
   브라우저 툴바의 확장 프로그램(퍼즐 모양) 아이콘을 클릭하고 **Google AI Studio 대화 목차...** 옆의 고정(압정) 아이콘을 눌러 툴바에 고정합니다.

---

### 방법 3: 소스코드에서 직접 로드(개발자용)

1. **저장소 클론:**
   ```bash
   git clone https://github.com/chenx2code/ai-studio-enhancer.git
   ```
2. **확장 프로그램 로드:**
   방법 2의 3단계와 동일하게 `chrome://extensions/`(또는 `edge://extensions/`)에서 클론한 프로젝트 루트 폴더를 선택해 로드합니다.

---

## 자주 묻는 질문(FAQ) 및 알려진 제한 사항

* **내보내기 버튼을 눌러도 반응이 없거나 대화가 저장되지 않았다고 표시되는 이유는 무엇인가요?**
  Google AI Studio는 대화 데이터를 실시간으로 Google 드라이브에 자동 동기화합니다. 이 확장 프로그램은 자동 저장 시 발생하는 내부 데이터 스트림을 활용해 누락 없는 전체 대화 기록을 가져옵니다. 프롬프트를 방금 전송했다면 상단에 클라우드 저장 표시(예: '드라이브에 저장됨' / `"Saved to Drive"` 또는 클라우드 아이콘)가 나타날 때까지 1~3초 정도 기다린 뒤 내보내기를 다시 누르거나 목차를 새로고침해 주세요.
* **'Obsidian으로 내보내기'를 클릭했는데 Obsidian이 열리지 않나요?**
  원클릭 Obsidian 내보내기를 사용하려면 PC에 Obsidian 데스크톱 앱이 설치되어 있어야 합니다. 처음 사용할 때 브라우저에서 `obsidian://` 프로토콜 실행 권한을 묻는 창이 표시되면 'Obsidian 열기' 또는 '허용'을 클릭해 주세요.
* **브라우저 호환성 안내:**
  **Google Chrome**과 **Microsoft Edge**를 공식 지원하며 Brave, Arc 등 대부분의 Chromium 기반 브라우저에서도 정상적으로 작동합니다. Firefox, Safari 등 Chromium 기반이 아닌 브라우저는 아직 공식 지원하지 않습니다.
* **Google AI Studio UI 변경에 따른 영향:**
  이 확장 프로그램은 Google AI Studio의 프런트엔드 DOM 구조와 네트워크 응답을 기반으로 작동합니다. Google 측의 대규모 UI 개편이 이루어질 경우 버튼 위치나 목차 분석에 영향을 받을 수 있습니다. 문제가 발생할 경우 Issue를 남겨 주시면 빠르게 업데이트하겠습니다.

---

## 기여하기

버그 제보, 기능 제안, 코드 기여 모두 환영합니다. 언제든 **Issue**를 등록하거나 **Pull Request**를 보내 주세요.

---

## 라이선스

이 프로젝트의 소스 코드는 [GNU General Public License v3.0 (GPL-3.0)](LICENSE) 라이선스를 따릅니다.

**브랜드 및 시각 자산 예외 조항:** **AI Studio Enhancer** 이름, 로고 및 `icons/` 디렉터리의 모든 디자인 자산에 대한 **모든 권리는 저작권자에게 유보(All Rights Reserved)**되며 GPL-3.0 적용 대상에서 제외됩니다(자세한 내용은 [`icons/LICENSE`](icons/LICENSE) 참조). 사전 서면 허가 없이 공개 포크(Fork), 파생 프로젝트 또는 스토어 등록에 사용할 수 없으며, 파생 버전을 배포할 때는 반드시 자체 브랜드 이름과 아이콘으로 교체해야 합니다.
