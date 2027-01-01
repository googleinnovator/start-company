# 🧰 멀티 AI 공통 하네스 (Single Source of Truth)

> Claude Code · ChatGPT Codex · Google Antigravity · GitHub Copilot · Cursor · Ollama 등 **어느 AI로 일하든 같은 기준과 품질을 지키기 위한 공통 작업 틀(Harness)**이다.
> 최상위 규칙은 **`메모리/규칙/회사규칙집.md`(헌법)**이며, 이 문서는 헌법 아래에서 실무 구조·역할·자동검증·크런치 모드를 표준화한다.

---

## 1. 멀티 AI 입구 지도 (Universal Multi-AI Entry Map)

| AI / 도구 | 자동 입구 파일 | 스킬 경로 | 자동 검증 방식 |
|---|---|---|---|
| **Claude Code** | `CLAUDE.md` | `.claude/skills/` | `.claude/settings.json` (`PostToolUse` 훅 자동 실행) |
| **ChatGPT Codex / Cursor / Ollama / 오픈 표준** | `AGENTS.md` | `.agents/skills/` | 수정 후 `python 프로그램/자동검사.py <파일>` 실행 |
| **Google Antigravity** | `GEMINI.md` | `.agents/skills/` | 수정 후 `python 프로그램/자동검사.py <파일>` 실행 |
| **GitHub Copilot / VS Code / 기타 AI** | `AGENTS.md` | `.agents/skills/` | 수정 후 `python 프로그램/자동검사.py <파일>` 실행 |

- 어느 입구로 들어와도 **헌법(`메모리/규칙/회사규칙집.md`) → 이 하네스(`메모리/규칙/멀티AI_하네스.md`) → 능력표(`메모리/규칙/AI별_할수있는일.md`) → 팀규칙 → 직원 지시서** 순서를 따른다.
- 새 스킬을 설치할 때는 `.claude/skills/`와 `.agents/skills/` 두 곳에 같은 내용으로 넣는다.

---

## 2. 계층형 컨텍스트 구조 (Layered Context Architecture)

문맥이 길어져 규칙을 놓치는 현상(Context Rot)을 막기 위해 5단계로 나눠 필요한 만큼만 읽는다.

1. **루트 입구 (`< 150줄`)**: `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` — 매 세션 자동 로드. 짧고 검증 가능한 핵심 규칙과 경로만 둔다.
2. **회사 헌법**: `메모리/규칙/회사규칙집.md` — 모든 팀·직원보다 우선하는 절대 규칙.
3. **공통 하네스 · 능력표**: `메모리/규칙/멀티AI_하네스.md`, `메모리/규칙/AI별_할수있는일.md`.
4. **팀 규칙 (JIT 로드)**: `AI팀/<팀>/팀규칙.md` — 해당 팀 일을 할 때만 읽는다.
5. **직원 지시서 · 스킬 (JIT 로드)**: `AI팀/직원/<이름>.md`, `.agents/skills/<스킬>/SKILL.md` — 실제 작업 직전에만 읽는다.

---

## 3. 구조화 프롬프트 · XML 태그 약속

복잡한 지시나 팀 간 핸드오프(에이전트 호출·프롬프트 작성)는 **XML 태그**로 지시와 데이터를 분리한다. Claude·ChatGPT·Gemini·Ollama 모두 안정적으로 해석한다.

```xml
<role>맡은 역할과 검증 가능한 완료 기준</role>
<context>현재 상태, 참고할 파일 경로, 배경 데이터</context>
<constraints>금지 사항, 권한 경계, 백업/보안 규칙</constraints>
<output>결과물 형식, 저장 위치, 보고 형식</output>
```

- **개발·수정 작업 공통**: 빈 인사말·추측·생략(`// ...`) 없이 바로 실행 가능한 전체 결과와 검증 근거를 남긴다. 코드 작성·수정 시 `ponytail` 스킬(가장 작고 단순한 완전한 변경)을 따른다.

---

## 4. 롤 엔지니어링 템플릿 (Role Engineering)

새 직원(`AI팀/직원/<이름>.md`)이나 개발 에이전트 역할을 만들 때 빈 수식어 대신 **"프롬프트를 지워도 통제가 남는가?"** 기준으로 아래 5가지를 적는다.

```markdown
## 1. Identity & Goal (역할과 완료 기준)
- 담당: <팀 / 역할 한 줄>
- 완료 기준: <검증 가능한 종료 조건>

## 2. Decision & Tool Boundary (권한과 금지 경계)
- 허용: <읽기/쓰기 가능한 폴더와 도구>
- 금지: 외부 발송·결제·삭제·민감정보 기록 금지(반드시 대표님께 먼저 묻기)

## 3. Input / Output Contract (입출력 계약)
- 입력: <읽을 원본 파일/데이터>
- 출력: <저장 경로 `AI팀/<팀>/작업/...` 및 형식>
- 좋은 예 / 나쁜 예: <1쌍>

## 4. Verification Checklist (완료 전 검증)
- [ ] 코드·설정·문서 수정 후 `python 프로그램/자동검사.py <파일>` 통과
- [ ] 외부 발송 초안·견적서는 `AI팀/결재함/`에 등록
- [ ] 보고 직전 기록(대화기록·업무일지·할일목록) 갱신

## 5. Escalation Rule (멈춤·에스컬레이션)
- 2회 시도 후 실패, 권한 밖 작업, 금액·기한 불명확 시 즉시 멈추고 팀장/대표님께 보고
```

---

## 5. 크로스 AI 자동 검증 훅 (Verification Hooks)

프롬프트는 확률적이지만, 검증 스크립트와 훅은 결정론적이다.

- **검증 도구**: `프로그램/자동검사.py` (외부 패키지 없음, Python 표준 라이브러리 + `node --check`)
- **검사 항목**:
  - `.py`: `py_compile` 문법 검사 (임시 파일 사용, `__pycache__` 미생성)
  - `.json`: JSON 유효성 검사
  - `.js` / `.mjs` / `.cjs`: `node --check` 문법 검사
  - **보안/개인정보 차단**: 주민등록번호 패턴, 주요 API 키(`AIza...`, `sk-...`, `ghp_...`, `xox...-`, `AKIA...`, Private Key 블록) 감지 시 즉시 차단 (`_백업/` 제외)
- **종료 코드**: 통과 `0` / 오류·차단 `2` (오류 내용은 `stderr` 출력, 민감값 자체는 출력하지 않음)
- **실행 방법**:
  - **Claude Code**: `.claude/settings.json`의 `PostToolUse`(`Edit|Write|MultiEdit`) 훅이 `python "$CLAUDE_PROJECT_DIR/프로그램/자동검사.py" --hook`을 자동 실행한다. 실패 시 종료 코드 `2`로 모델에 즉시 되먹임된다.
  - **Antigravity · Codex · Copilot · `도우미.py` · 기타 AI**: 파일 수정 후 터미널에서 `python 프로그램/자동검사.py <파일경로>`를 실행한다.

---

## 6. 🔥 알바 고용 (크런치 모드) & 최소 고정 인원 원칙

상시 직원을 처음부터 많이 뽑아 두면 일 나누기가 느려지고 AI 사용 한도도 빨리 닳는다. **평소에는 핵심 고정 인원(1~2팀, 2~4명)으로 가볍게 운영하고, 큰일·긴급 마감 때만 임시 전문가 알바 2~3명을 동시에 불러 쓰고 바로 해산**한다.

| 플랫폼 | 호출 방법 | 동작 방식 |
|---|---|---|
| **웹 사무실 (`index.html`)** | 명령 창에서 `🔥 알바 고용 (크런치 모드)` 체크 후 전송 | 비서가 2~3개 독립 조각으로 분할 → 임시 `🔥 알바1~3` 병렬 실행(`ThreadPoolExecutor`, `동시전체`·`멈춤` 준수) → 종합 보고 후 즉시 해산(`회사설정.js` 변경 없음) |
| **Google Antigravity** | 채팅에 `/swarm` + 목표 입력 | 역할별 임시 워커를 띄워 병렬 작업 후 결과 통합·종료 |
| **Claude Code** | "서브에이전트 2~3명 병렬로 나눠 처리해 줘" | 독립 컨텍스트의 `Agent` 도구를 병렬 호출해 요약만 회수 |
| **ChatGPT Codex** | 작업을 독립 모듈(A·B·C)로 나눠 별도 세션에서 동시 실행 후 통합 | XML `<role>`·`<output>` 계약으로 충돌 없이 병합 |

- **주의**: 같은 파일을 두 알바가 동시에 고치지 않도록 조각을 서로 겹치지 않게 나눈다.
