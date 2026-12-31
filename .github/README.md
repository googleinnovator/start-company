# 🏗️ AI 에이전트로 회사 만들기 (start-company)

**질문에 답만 하면, 내 컴퓨터 폴더 하나에 AI 직원들이 일하는 회사가 생겨요.** 코딩을 몰라도 돼요.
클로드 · 챗GPT · 제미나이 중에서 쓰고 있는 AI로 일하고, 기록은 모두 내 컴퓨터에 남아요.

### [⬇️ 최신판 1.3 내려받기 (zip)](https://github.com/googleinnovator/start-company/archive/refs/tags/v1.3.zip)

![AI 회사 화면: 3D 블록 사무실에서 팀마다 직원들이 일하고, 오른쪽에 달력과 대화 기록이 보여요](https://raw.githubusercontent.com/googleinnovator/start-company/main/.github/screen-1.3.png)

*보기로 만든 「우리동네 책방」 화면이에요. 회사 이름과 팀, 직원은 내 일에 맞게 정해요.*

## 🚀 처음 시작하기 (윈도우)

1. 위의 zip을 받아 압축을 풀어요.
2. **`서버실행.bat`**을 더블클릭해요. 파이썬이 없으면 설치 안내가 열려요(무료, 한 번만).
3. 화면의 **💬 여기서 회사 차리기**를 누르고 질문에 답해요. 답할 때마다 방과 직원이 생겨요.

다 지으면 오른쪽 아래 **명령**을 눌러 일을 시켜요. 예: "다음 주 행사 안내문 초안 써 줘"

**필요한 것:** 아래 AI 가운데 하나만 있으면 돼요. 화면이 설치와 로그인을 안내해요.

| AI | 필요한 계정 |
|---|---|
| 제미나이 (안티그래비티) | 구글 계정. 무료로 시작할 수 있어요 |
| 클로드 | 유료 Pro 이상 |
| 챗GPT (코덱스) | 무료 계정도 가능(ChatGPT 데스크톱 앱, 양이 적어요). 회사 화면에서 바로 일을 시키려면 Plus 이상 권장 |

맥용은 `프로그램/맥용/`에 들어 있지만 아직 실제 맥에서 시험하지 못했어요.

<details>
<summary><b>서버를 켜지 않고 AI 앱으로 시작하기</b></summary>

1. 위에서 zip을 받아 압축을 풀어요. 폴더 이름은 마음대로 바꿔도 돼요.
2. 폴더 안 `index.html`을 더블클릭해서 띄워 둬요. "아직 빈 땅이에요"가 보이면 성공이에요.
3. 쓰는 AI 앱에서 **이 폴더를 "프로젝트"로 만들고, 그 프로젝트에서 새 대화를 열어요.** 요즘 AI 앱은 폴더 하나 = 프로젝트 하나예요. (메뉴 이름은 앱 판에 따라 조금 다를 수 있어요. 2026년 12월 기준)
   - **구글 안티그래비티** (무료로 하려면 추천): [antigravity.google/download](https://antigravity.google/download)에서 **기본 앱**을 받아요(윈도우는 보통 x64, 앱으로 할 때는 IDE·CLI 말고 기본 앱) → 앱 열고 구글 로그인 → 위쪽 **Workspace** 메뉴 → **Create a project** → 압축 푼 폴더 → New Conversation. 메시지 칸 위가 "This Computer · (내 폴더 이름) · Local Checkout"이면 OK. 모델은 Gemini Flash처럼 가벼운 것.
   - **Claude** (유료 Pro 이상): Claude 데스크톱 앱 → 위쪽 **Code** 탭(Chat 탭은 파일을 못 고쳐요) → 메시지 칸 아래 환경은 Local, 그 옆 폴더 버튼 → Open folder… → 압축 푼 폴더. 모델은 Sonnet. Cowork 탭을 쓴다면 메시지 칸에서 폴더 추가 → 편집 허용.
   - **ChatGPT Codex** (무료도 가능, 많이 쓰면 Plus 이상 권장. 무료는 차례로 열리는 중이라 메뉴가 아직 안 보일 수 있어요): ChatGPT 데스크톱 앱 → 왼쪽 Codex → 프로젝트 추가(+) 또는 폴더 열기 → 압축 푼 폴더 → 그 프로젝트에서 New chat. 모델은 mini, 추론 수준 "낮음".
   - 파일 만들기·수정 권한을 물으면 허용해야 회사가 지어져요.
4. **"회사 차리자"**라고 말해요. 질문마다 추천 답이 나와요. 모르면 "패스", 빨리 끝내려면 "이제 지어 줘".

> ⚠️ Claude나 ChatGPT의 채팅 창만으로는 폴더 파일을 고칠 수 없어요. 위 세 가지 중 하나로 폴더를 열어 주세요.
> 자세한 안내는 폴더 안 `처음읽어주세요.txt`에 있어요.

</details>

> 💡 **챗GPT 무료 계정이라면** 위의 "AI 앱으로 시작하기"를 펼쳐 따라 하세요. OpenAI 안내에는 무료 계정의 코덱스가 데스크톱 앱에서만 된다고 나와요. 차례로 열리는 중이라 아직 안 보일 수도 있어요. (2026-12-31, [요금 안내](https://learn.chatgpt.com/docs/pricing))

## 🔧 1.0, 1.1, 1.2를 쓰고 있다면

회사를 다시 차릴 필요 없어요. 어느 판에서든 한 번에 1.3으로 바뀌고, 흩어진 폴더도 정리돼요.

1. 1.3 zip을 받아 내 회사 폴더 **밖에** 압축을 풀어요.
2. AI 앱, 회사 화면, 검은 창을 모두 닫고 풀린 폴더의 **`업데이트.bat`**을 더블클릭해요.
3. 지금 쓰는 회사 폴더를 고르고 Enter. 바꿀 파일을 먼저 백업해요.
4. 내 회사 폴더의 **`서버실행.bat`**을 더블클릭하면 끝이에요.

대화 기록과 결과물은 자리만 옮기고 내용은 그대로예요. 마음에 안 들면 `업데이트.bat`을 다시 눌러 **되돌리기**를 할 수 있어요.

> ⚠️ `index.html`을 직접 고쳐 쓰셨다면, 더한 기능은 새 화면에서 사라져요. 업데이트할 때 미리 알려 주고, 고친 파일은 남겨 둬요.

AI에게 맡기는 법, 명령어, 맥에서 하는 법: [업데이트 안내](https://github.com/googleinnovator/start-company/blob/main/%ED%94%84%EB%A1%9C%EA%B7%B8%EB%9E%A8/%EC%97%85%EB%8D%B0%EC%9D%B4%ED%8A%B8_%EC%95%88%EB%82%B4.md)

## 🗂️ 폴더 모양

```
내 회사/
├─ 서버실행.bat      회사 켜기 (평소에는 이것만)
├─ index.html        회사 화면
├─ AI팀/             팀 폴더, 비서실, 직원 지시서, 결과물
├─ 메모리/           회사 설정, 회사규칙집, 팀별 위키
├─ 프로그램/         화면과 도우미 (고치지 않아도 돼요)
└─ CLAUDE.md · AGENTS.md · GEMINI.md   AI가 처음 읽는 안내
```

## 🏢 할 수 있는 일

**일 시키기**
- 비서에게 말하면 알맞은 팀에 나눠 맡기고, 결과는 팀 폴더에 남아요.
- ✍️ **결재함**: AI가 쓴 초안을 보고 내가 승인해요. 다른 데서 끝낸 일은 메모를 남기고 「이미 완료」로 정리해요.
- ⏹ **멈춤**과 ▶ **이어하기**, 다른 AI가 금액과 날짜를 다시 보는 **검수**도 있어요.

**AI 골라 쓰기**
- 🧠 **두뇌 바꾸기**: 회사 전체, 팀, 직원마다 AI와 모델, 노력 정도를 골라요. 하나가 한도에 걸리면 깔려 있는 다른 AI가 이어받아요.
- 🔋 **팀별 한도**: 팀마다 하루에 쓰는 양을 정해요.

**놓치지 않기**
- ☀️ **출근 브리핑**: "출근"이라고 하면 모든 팀 기록을 읽고 오늘 할 일을 알려 줘요.
- ⭐ **중요한 일**: 내가 ⭐로 고른 일만 따로 모아 봐요. 나머지는 직원들이 챙겨요.
- 💬 **대화 기록**: 하루나 한 달씩 골라 봐요. 대화가 수천 개여도 80개씩만 그려요.
- ⏰ **정기 업무**, 🔴 **공휴일 달력**, 📅 **월간 기록**
- 🌅 **스스로 일하기**: 정한 시각에 팀장이 할 일을 해요. 처음에는 꺼져 있어요.

**회사 키우기**
- "팀 늘리자", "직원 뽑자", "성격 정하자"라고 말해요.
- 사무실 모습은 3D 블록, 2D 도트, 2D 평면도 가운데 골라요.
- 🧠 **메모리(회사 위키)**: 중요한 결정을 팀마다 한 장으로 모아요. 옵시디언으로도 열려요.

## 💡 왜 만들었나요?

혼자 일하다 보니 놓치는 일이 자꾸 생겼어요. AI 직원을 두고 싶었지만 내 컴퓨터 전부를 맡기기는 겁났고요.
그래서 **폴더 하나를 회사로 삼아** 그 안에서 일하게 했어요. 기록은 내 컴퓨터에 두고, 두뇌인 AI는 형편에 맞게 바꿔 끼우면 돼요.

> 🔐 AI에게 회사 폴더에서만 일하라고 정해 두었지만, 컴퓨터를 완전히 막아 주는 장치는 아니에요. 비밀번호나 중요한 개인정보는 폴더에 넣지 말고, 보내기·결제·삭제는 꼭 직접 확인하세요.

## 🧰 함께 들어 있는 스킬

회사 차리기, 출근 브리핑, 회의록 정리, 메일 답장 초안, 한글·워드·엑셀·PPT·PDF, 공문서, 카피와 SNS 글쓰기, 글에서 AI 티 없애기 등 스물한 개가 들어 있어요. 한국어와 영어로 부를 수 있어요.

<details>
<summary><b>스킬 전체 보기</b></summary>

한국어·영어 둘 다로 부를 수 있어요. 한국어로 하면 결과가 더 좋은 스킬은 **원본(영어로 부름)과 한국어판(한국어로 부름, 이름 끝 -ko)** 두 개로 나눴어요.

| 스킬 | 이렇게 말하면 돼요 | 하는 일 |
|---|---|---|
| start-company | "회사 차리자" · "start a company" | 질문에 답하며 회사를 지어요 |
| ponytail | "코드 짧게" · "simplest solution" | 코드를 꼭 필요한 만큼만 짧고 단순하게 만들게 해요 |
| grill-me-ko | "그릴미" · "질문해 줘" | 만들기 전에 질문을 하나씩, 추천 답과 함께 해서 계획을 또렷하게 해요 (초보자용 한국어판) |
| grill-me · grilling | "grill me" | 같은 일을 하는 Matt Pocock 원본 그대로 |
| humanize-korean | "AI 티 없애 줘" · "내 말투로 고쳐 줘" · "humanize this" | AI가 쓴 한국어 글의 "AI 티"를 빼고, 내 말투에 맞춰 줘요 |
| meeting-minutes | "회의록 정리해 줘" · "meeting minutes" | 메모나 녹취록에서 결정한 것과 할 일을 뽑아요 |
| mail-reply-draft | "메일 답장 써 줘" · "draft a reply" | 받은 메일을 읽고 답장 초안을 써요. 보내지는 않아요 |
| kordoc-hwp | "한글 파일 읽어 줘" · "read this hwp file" | 한글(HWP) 문서를 읽고 만들어요 (Node.js 필요) |
| gongmunseo | "공문 만들어 줘" · "write a Korean official document" | 공문·보고서·계획서를 관공서 양식 한글 파일로 만들어요 (Node.js 필요) |
| frontend-design | "화면 디자인 해 줘" · "design this page" | 홈페이지나 앱 화면을 개성 있게 꾸며요 |
| morning-briefing | "출근" · "브리핑 해 줘" · "morning briefing" | 모든 팀 업무일지·남은 일을 읽고 오늘 할 일을 브리핑해요 |
| pptx | "PPT 만들어 줘" · "make slides" | 파워포인트 파일을 읽고 만들어요 |
| docx | "워드 문서 만들어 줘" · "make a Word doc" | 워드 보고서를 읽고 만들고 고쳐요 |
| xlsx | "엑셀 만들어 줘" · "make a spreadsheet" | 엑셀 명단·성적표·계산표를 다뤄요 |
| pdf | "PDF 합쳐 줘" · "merge these PDFs" | PDF 읽기·합치기·나누기·양식 채우기 |
| skill-creator | "스킬 만들어 줘" · "create a skill" | 나만의 스킬을 만들고 고쳐요 |
| copywriting-ko | "카피 써 줘" · "상세페이지 써 줘" | 한국 고객용 홈페이지·상세페이지·소개 문구 (한국어판) |
| copywriting | "write copy" | 원본 그대로 |
| social-ko | "SNS 글 써 줘" · "블로그 글 써 줘" | 네이버 블로그·인스타·스레드·카톡 채널 게시물 (한국어판) |
| social | "social post" | 원본 그대로 (LinkedIn·X 등) |

Claude Code는 `.claude/skills/`, 코덱스·안티그래비티는 `.agents/skills/`를 읽어요.

</details>

<details>
<summary><b>새 스킬 설치하기</b></summary>

AI마다 스킬을 읽는 폴더가 달라요. 회사 폴더 안에 이렇게 넣어요.

| AI | 스킬 폴더 |
|---|---|
| Claude (Code 탭, Claude Code) | `.claude/skills/<스킬 이름>/SKILL.md` |
| ChatGPT Codex | `.agents/skills/<스킬 이름>/SKILL.md` |
| 구글 안티그래비티 (Gemini) | `.agents/skills/<스킬 이름>/SKILL.md` (예전 판은 `.agent/skills`) |

여러 AI를 같이 쓰면 `.claude/skills/`와 `.agents/skills/` **두 곳에 다** 넣어요.
잘 모르겠으면 AI에게 스킬 파일이나 링크를 주고 **"이 스킬 설치해 줘"**(영어로 "install this skill")라고만 하면 돼요. 회사규칙집에 설치하는 법이 있어서 AI가 두 곳에 넣고, 한국어·영어 부르는 말도 붙이고, 업무일지에 적어요. 설치 뒤에는 새 대화를 열어야 보일 수 있어요.

</details>

## 📦 판 기록

| 판 | 내려받기 | 달라진 점 |
|---|---|---|
| **1.3 (최신)** | [v1.3.zip](https://github.com/googleinnovator/start-company/archive/refs/tags/v1.3.zip) | 맨 위 폴더를 깔끔하게 정리, 팀·직원마다 두뇌 고르기, 중요한 일 ⭐, 회의록·메일 답장·한글 문서·공문서 스킬, 되돌릴 수 있는 업데이트 |
| 1.2 | [v1.2.1.zip](https://github.com/googleinnovator/start-company/archive/refs/tags/v1.2.1.zip) | 더블클릭으로 켜는 회사 화면, 바로 명령, 두뇌 바꾸기, 3D 사무실, 결재함 |
| 1.1 | [v1.1.1.zip](https://github.com/googleinnovator/start-company/archive/refs/tags/v1.1.1.zip) | 남은 일 체크, 회사 위키, 스킬 16개 |
| 1.0 | [v1.0.zip](https://github.com/googleinnovator/start-company/archive/refs/tags/v1.0.zip) | 처음 배포판, 퍼스널 브랜딩 인터뷰 포함 |

<details>
<summary><b>자세한 판 기록</b></summary>

- **1.3** (2026-12-31)
  - 맨 위 폴더 정리: 팀과 직원은 `AI팀/`, 회사설정과 규칙은 `메모리/`, 화면 프로그램은 `프로그램/`에 모았어요.
  - `업데이트.bat`: 1.0·1.1·1.2 어느 판이든 한 번에 바꾸고, 중간에 막히면 저절로 되돌려요. 나중에 되돌리기도 할 수 있어요.
  - 스킬 추가: humanize-korean(가벼운 판 대신), 회의록 정리, 메일 답장 초안, 한글 문서(kordoc-hwp), 공문서(gongmunseo), 화면 디자인(frontend-design)
  - 두뇌 바꾸기 창에서 팀별·직원별로 AI, 모델, 노력 정도를 고를 수 있어요.
  - 「남은 일」을 「⭐ 중요한 일」로 바꿨어요. 내가 고른 일만 위에 보이고, 나머지는 「직원들이 챙기는 일」에 있어요.
  - 결재함에서 이미 끝난 일은 메모를 남기고 「이미 완료」로 정리할 수 있어요.
  - 대화 기록을 하루·한 달 단위로 보고, 대화가 많이 쌓여도 화면이 멈추지 않게 고쳤어요.
  - 비서와의 대화도 AI별 동시 업무 수에 넣어서, 컴퓨터가 덜 바빠요. (처음 값은 AI마다 1개)
  - "머리 바꾸기" 이름을 "두뇌 바꾸기"로 바꿨어요.
- **1.2.1 · 1.1.1** (2026-12-31): 챗GPT 무료 계정도 코덱스를 쓸 수 있다고 안내 글을 고쳤어요. 기능은 그대로예요.
- **1.2** (2026-12-31)
  - `서버실행` 더블클릭 한 번으로 회사 화면과 도우미가 켜지고, 화면에서 바로 회사를 차리고 명령해요.
  - 🧠 두뇌 바꾸기: 클로드·챗GPT·제미나이 설치 확인, 로그인 안내, 고르기, 한도가 차면 이어받기
  - 3D 블록 사무실(스킨팩): 한 층에 모든 팀 방. 2D 평면도와 예전 2D 도트 건물도 고를 수 있어요.
  - ✍️ 결재함, 다른 AI가 금액·날짜를 다시 보는 검수, ⏹ 멈춤과 ▶ 이어하기
  - ⏰ 정기 업무판, 🌅 스스로 일하기(처음엔 꺼짐), 🔋 팀별 한도, 📅 월간 기록
  - 회사 차릴 때 건물 크기는 묻지 않아요. 팀이 늘면 저절로 넓어져요.
  - `업데이트.bat`: 1.0·1.1 회사를 백업한 뒤 1.2로 바꿔요.
- **1.1** (2026-12-05)
  - AI별로 폴더를 프로젝트로 여는 법을 단계별로 적었어요.
  - 회사 화면 이름을 `회사.html` → `index.html`로 바꿨어요(회사뿐 아니라 연구실 등 어디에나 쓰도록).
  - 📌 남은 일 체크박스와 한 줄 메모
  - `AI별_할수있는일.md`: AI마다 할 수 있는 일을 먼저 말하고, 해 보기 전엔 "못 해요"라고 하지 않아요.
  - 회사규칙집은 회사의 헌법, 잡담은 비서가 바로 답하기, 대표 메모, 대표·직원 캐릭터 모습 묻기
  - 🧠 메모리 폴더(회사 위키): 팀별 한 장, 옵시디언 호환
  - 스킬 추가: ponytail, humanize-korean-lite, morning-briefing(출근 브리핑), Anthropic 공개 스킬 pptx·docx·xlsx·pdf·skill-creator, 그리고 원본+한국어판 짝 grill-me / grill-me-ko, copywriting / copywriting-ko, social / social-ko
  - 퍼스널 브랜딩 인터뷰는 빼고, 다음에 "외부 전문가"로 다시 다뤄요(1.0에는 그대로 있어요).
- **1.0** (2026-11): 처음 배포판

</details>

## 📺 유튜브 라이브

매주 토요일 [유튜브 @edvkr](https://www.youtube.com/@edvkr)에서 같이 만들어요.

<details>
<summary><b>지난 방송과 다음 방송</b></summary>

- 12/5: AI 회사 만들기 1.1 설치
- 12/12: 나라장터 등 공공 API 연결, 한글 문서 읽기(kordoc) 설치
- 12/19: 회사 프로그램에 CLI 붙여서 일하기
- 12/26: 바이브코딩, 구글 AI Studio 활용, Netlify로 홈페이지 만들기
- 1/2: AI 회사 1.3, 웹 서버로 켜고 두뇌 바꾸기

</details>

## 📄 라이선스

공휴일 자료는 [holidays-kr](https://github.com/hyunbinseo/holidays-kr) (MIT)를 써요.

함께 넣은 스킬은 원저작자의 라이선스를 따르고, 원문은 `프로그램/라이선스/` 폴더에 있어요.
- grill-me, grilling: Matt Pocock (MIT), 원본 그대로. grill-me-ko는 이를 바탕으로 새로 쓴 한국어판
- humanize-korean: [epoko77-ai/im-not-ai](https://github.com/epoko77-ai/im-not-ai)와 hjongc/humanizer-kr (둘 다 MIT)를 합치고 줄임
- gongmunseo: [chrisryugj/kordoc](https://github.com/chrisryugj/kordoc) (MIT), 영어 부르는 말과 설치 안내만 더함. kordoc-hwp는 kordoc을 쓰는 초보자용 안내
- copywriting, social: Corey Haines (MIT), 원본 그대로. copywriting-ko, social-ko는 이를 바탕으로 새로 쓴 한국어판
- ponytail: DietrichGebert (MIT)
- pptx, docx, xlsx, pdf, skill-creator, frontend-design: Anthropic [anthropics/skills](https://github.com/anthropics/skills) (Apache License 2.0), 원본 그대로 두고 한국어 부르는 말만 더함
- start-company, grill-me-ko, copywriting-ko, social-ko, morning-briefing, meeting-minutes, mail-reply-draft: 김정준 코치(에듀벤처)

---
이 자료는 에듀벤처 주식회사 김정준 코치(대표)가 배포합니다 · [www.edv.kr](https://www.edv.kr) · [강사카드](https://bit.ly/kimjj)
