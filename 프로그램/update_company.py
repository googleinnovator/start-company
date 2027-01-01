# 업데이트.bat 이 부른다: 1.0 ~ 1.3 으로 만든 회사를 1.4로 바꾼다.
# 하는 일: ① 바꿀 파일을 먼저 백업 ② 맨 위에 흩어진 폴더를 AI팀/ · 메모리/ · 프로그램/ 로 옮기기 ③ 화면·프로그램·안내 틀을 새것으로
# 대화기록·업무일지·결과물은 자리만 옮기고 내용은 고치지 않는다. 중간에 실패하면 저절로 되돌린다.
# 쓰는 법: python update_company.py [회사 폴더] [--yes]        바꾸기 전으로: python update_company.py [회사 폴더] --undo
import datetime, glob, hashlib, json, os, re, shutil, sys, urllib.parse, urllib.request
import 옛자리, 자리

VER = "1.4.1"
NEW = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["index.html", "서버실행.bat", "메모리/규칙/AI별_할수있는일.md", "메모리/규칙/멀티AI_하네스.md", ".claude/launch.json", ".claude/serve.ps1"]
ONCE = ["메모리/업무흐름도.json", ".claude/settings.json"]  # 없을 때만 넣는다. 쓰던 것은 그대로 둔다
SKILLS = [".claude/skills", ".agents/skills"]
RETIRED = ["humanize-korean-lite"]  # 더 나은 humanize-korean 으로 바뀌었다
OLD_DOCS = ["README.md", "처음읽어주세요.txt", "업데이트.bat", "회사.html", "1.0에서_1.1로_업데이트.md", "1.0이나_1.1에서_1.2로_업데이트.md"]
BOSS = "AI팀/비서실"
KEEP = {"AI팀", "메모리", "프로그램", "_백업", "_보관", "_최종본", ".", ".."}
# 배포본에 들어 있던 파일의 지문. 다르면 직접 고쳐 쓴 것이다
SCREENS = {"회사.html": ["d5b6dad58f73fe47"], "index.html": ["1ccfc606b98d55a9", "9dcabc2f17c30776", "c71ca37bac8c03e0", "b924338b1d627a1d", "77729ceced092ac7"]}
DOORS = {"446ed95f96e61c65", "e81d74f27e399045", "afec76271a1c2753",  # 1.0
         "5d9f74f4ea2093c2", "baa0d857deaae687", "863acc6457891e40",  # 1.1, 1.2
         "22a2123d28d67aff", "372f278b94f5d4d1", "fcaf8fe1365be5ad",  # 1.3
         "307d09201d95e038", "105110a1f20d7015", "10f1750cb5d5b346", "e393488d6bc5d5cd", "92588af144d8b675", "12424f7643b190f1"}  # 1.4 첫 판
GO = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>회사 화면</title>
<script>location.replace('index.html' + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=index.html"></noscript></head>
<body><a href="index.html">회사 화면(index.html)으로 가기</a></body></html>
"""
DOOR = """
## 1.1부터 더한 안내
- 일을 받으면 먼저 `메모리/규칙/AI별_할수있는일.md` 1번대로 "할 수 있습니다 / 일부 / 찾아보겠습니다 / 못 합니다"를 첫 줄에 말한다.
- `메모리/규칙/회사규칙집.md`는 이 회사의 헌법이다. 팀 폴더에서 대화를 열어도 회사규칙집을 먼저 따른다.
- 코드를 만들거나 고칠 때는 ponytail 스킬(`{skill}/ponytail/SKILL.md`)을 먼저 적용한다.
"""
RULE11 = """
## 1.1에서 더한 규칙
- 이 파일은 회사의 헌법이다. 회사규칙집 → 팀규칙 → 직원 지시서 → 직원 성격 순서로 앞의 것을 따른다.
- 팀을 정하지 않은 말은 비서(없으면 첫 팀장)가 먼저 받아 적고 맞는 팀에 전한다. 잡담은 바로 답한다.
- 할 수 있다/없다를 첫 줄에 말한다. 기준은 `메모리/규칙/AI별_할수있는일.md`. 해 보기 전엔 "못 합니다"라고 하지 않는다.
- 기록은 덧붙이기만 한다. 대화기록·업무일지는 지우거나 고쳐 쓰지 않는다.
- 문서를 크게 고칠 땐 이전 판을 날짜를 붙여 남긴다.
- 돈은 AI가 보내지 않는다. 로그인·인증서·최종 승인은 대표가 한다.
- 고객·학생 개인정보(이름·연락처·성적)는 회사 폴더에 두지 않는다.
"""
MARK12 = "## 1.2 업데이트로 더한 규칙"
RULE12 = "\n" + MARK12 + """
- `서버실행`으로 연 회사 화면에서도 명령할 수 있다. 화면이 부른 AI는 화면 열기, 직원 부르기, 대화기록 적기를 하지 않는다(프로그램이 한다).
- `메모리/`는 팀별 한 장으로 모은 회사 위키다. 대표의 결정·확정·새 규칙은 `메모리/팀/<팀 이름>.md`(대표·비서는 `대표실.md`)의 ⭐ 칸 맨 아래에 `- 날짜 · 누가 · 한 줄`로 덧붙인다. 📌 남은 일과 📝 최근 기록은 프로그램이 채운다.
- 일하는 AI, 팀별 한도, 정기 업무 설정은 `메모리/`에, 프로그램 기록은 `__BOSS__/작업/프로그램기록/`에 있다.
"""
MARK13 = "## 폴더 자리 (1.3에서 바뀜)"
RULE13 = "\n" + MARK13 + """
맨 위를 깨끗하게 두려고 폴더를 옮겼다. **예전 글이나 기록에 왼쪽 자리가 나오면 오른쪽으로 읽는다.**

| 예전 자리 | 지금 자리 |
|---|---|
__ROWS__
- 새 팀은 `AI팀/<팀 이름>/`에 만들고, `메모리/회사설정.js`의 `폴더`에도 `AI팀/<팀 이름>`으로 적는다.
- 새 파일이나 폴더를 맨 위에 만들지 않는다. 백업은 `_백업/YYYY-MM-DD/`, 안 쓰는 것은 `_보관/`에 둔다.
"""

MARK14 = "## 업무흐름도와 작업 틀"
RULE14 = "\n" + MARK14 + """
- 평소 일도 업무흐름도대로 한다. 일을 받으면 비서가 `메모리/업무흐름도.json`에서 일의 종류가 맞는 흐름도를 골라 그 단계와 순서대로 시킨다. 대표가 흐름도 이름을 말하면 그것을 쓴다. 맞는 것이 없거나 단순한 질문이면 비서가 직접 나눈다. 흐름도는 회사 화면의 「🔀 업무흐름도」에서 고친다.
- 고정 직원은 적게 두고, 큰 일은 임시 알바로 나눈다. 여러 AI가 함께 지키는 작업 틀은 `메모리/규칙/멀티AI_하네스.md`에 있다.
"""
DOOR14 = """- 고정 직원은 적게, 큰 일은 임시 알바로 한다. 여러 AI가 함께 지키는 작업 틀: `메모리/규칙/멀티AI_하네스.md`
- 코드·설정을 고친 뒤에는 `python 프로그램/자동검사.py <파일>`로 문법과 개인정보·API 키를 확인한다.
"""


def rd(p):
    with open(p, encoding="utf-8-sig", errors="replace") as f:
        return f.read()


def digest(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def finger(p):
    return hashlib.sha256(open(p, "rb").read().replace(b"\r\n", b"\n")).hexdigest()[:16]


def at(root, rel):
    return os.path.join(root, *rel.split("/"))


def tree(root):
    """상대 경로 → 지문. 백업 폴더와 새 판 폴더는 뺀다."""
    out = {}
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in ("_백업", ".git", "__pycache__") and os.path.abspath(os.path.join(d, x)) != NEW]
        for f in fs:
            p = os.path.join(d, f)
            try:
                out[os.path.relpath(p, root).replace(os.sep, "/")] = digest(p)
            except OSError:
                out[os.path.relpath(p, root).replace(os.sep, "/")] = ""  # 클라우드에만 있어서 못 여는 파일은 자리만 옮긴다
    return out


def put(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)


def copy(a, b):
    os.makedirs(os.path.dirname(b), exist_ok=True)
    shutil.copy2(a, b)


def move(a, b):
    os.makedirs(os.path.dirname(b), exist_ok=True)
    os.rename(a, b)  # 같은 드라이브 안에서 이름만 바꾼다. 안의 파일이 열려 있으면 윈도우가 막아 준다


def choose():
    print("\n지금 쓰는 회사 폴더를 골라 주십시오. (index.html 이나 회사.html 이 들어 있는 폴더)")
    try:
        import tkinter
        from tkinter import filedialog
        w = tkinter.Tk(); w.withdraw(); w.attributes("-topmost", True)
        p = filedialog.askdirectory(title="지금 쓰는 회사 폴더 고르기")
        w.destroy()
        return p
    except Exception:
        return input("폴더를 이 창에 끌어다 놓고 Enter: ")


def stop(msg):
    print("\n" + msg); sys.exit(1)


def running(old, conf):
    """이 회사의 화면 서버가 켜져 있나(다른 회사가 켜져 있는 것은 괜찮다)"""
    try:
        with urllib.request.urlopen("http://127.0.0.1:8777/" + urllib.parse.quote(conf), timeout=2) as r:
            return hashlib.sha256(r.read()).hexdigest() == digest(at(old, conf))
    except Exception:
        return False


# ── 무엇을 옮길지
def plan_moves(old, c):
    """→ (옮길 표 {옛 자리: 새 자리}, 대표실 폴더)"""
    teams = [t for t in c.get("팀") or [] if isinstance(t, dict) and t.get("이름")]
    heads = list(dict.fromkeys(str(t.get("폴더") or t["이름"]).replace("\\", "/").strip("/").split("/")[0] for t in teams))
    own = str(c.get("대표실폴더") or "").strip("/").split("/")[0]  # 대표실 폴더를 따로 정해 둔 회사
    boss = "AI팀/" + own if own else BOSS if "비서실" not in heads else "AI팀/대표실"
    m = {**옛자리.MOVES, "작업": boss + "/작업"}
    m.update({h: "AI팀/" + h for h in heads + [own] if h and h not in KEEP and h not in m})
    return m, boss


def set_text(s, m, boss):
    """회사설정.js 글에서 폴더와 그림 자리만 바꾼다"""
    def f(x):
        head = x[3].strip("/").replace("\\", "/")
        return x[1] + x[2] + (옛자리.new_place(head, m) if head.split("/")[0] in m else x[3]) + x[2]
    s = re.sub(r"""((?:(?<![\w가-힣])폴더|대표실폴더)["']?\s*:\s*)(["'`])([^"'`\n]+)\2""", f, s)
    s = re.sub(r"""((?<![\w가-힣])그림["']?\s*:\s*["'`])캐릭터/""", r"\1메모리/캐릭터/", s)
    if boss != BOSS and "대표실폴더" not in s:
        s = re.sub(r"(window\.COMPANY\s*=\s*\{)", lambda x: x[1] + f'\n  대표실폴더: "{boss}",', s, count=1)
    return s


def check_set(s, before, m, boss):
    """고친 글을 다시 읽어서 폴더 말고 다른 것이 바뀌지 않았는지 본다"""
    now = 자리.js_text(s, "COMPANY")
    if (now.get("대표실폴더") or BOSS) != boss:
        return False
    a, b = json.loads(json.dumps(before)), json.loads(json.dumps(now))
    a.pop("대표실폴더", None); b.pop("대표실폴더", None)
    for x, y in zip(a.get("팀") or [], b.get("팀") or []):
        if isinstance(x, dict) and x.get("이름"):
            want = 옛자리.new_place(str(x.get("폴더") or x["이름"]).strip("/"), m)
            if str(y.get("폴더") or "AI팀/" + y["이름"]).strip("/") != want:
                return False
            x.pop("폴더", None); y.pop("폴더", None)
    return json.dumps(a, ensure_ascii=False).replace('"캐릭터/', '"메모리/캐릭터/') == json.dumps(b, ensure_ascii=False)


def texts(old, m, moved, c):
    """내용을 고칠 글 [(새 자리, 새 내용)]. moved: 새 자리 → 지금 파일이 있는 곳"""
    out = []
    add = lambda rel, s: out.append((rel, s)) if s != rd(moved[rel]) else None
    fix = lambda s, team=False: 옛자리.fix_text(s, m, team, strict=True)
    boss = m["작업"].rsplit("/", 1)[0]
    rows = "\n".join(f"| `{a}{'' if '.' in a else '/'}` | `{b}{'' if '.' in a else '/'}` |" for a, b in m.items() if not a.startswith("서버실행"))
    for f, sk in (("CLAUDE.md", SKILLS[0]), ("AGENTS.md", SKILLS[1]), ("GEMINI.md", SKILLS[1])):
        if f in moved and finger(moved[f]) not in DOORS:
            s = fix(rd(moved[f])).rstrip() + "\n"
            if "AI별_할수있는일.md" not in s:
                s += DOOR.format(skill=sk)
            if MARK13 not in s:
                s += "\n" + MARK13 + "\n- 팀 폴더·직원은 `AI팀/`, 회사설정과 규칙은 `메모리/`, 화면 프로그램과 AI별안내는 `프로그램/`에 있다. 예전 자리가 나오면 `메모리/규칙/회사규칙집.md`의 표로 바꿔 읽는다.\n"
            add(f, s)
    law = "메모리/규칙/회사규칙집.md"
    if law in moved:
        s = fix(rd(moved[law])).rstrip() + "\n"
        if MARK12 not in s:
            s += ("" if "헌법" in s else RULE11) + RULE12.replace("__BOSS__", boss)
        if MARK13 not in s:
            s += RULE13.replace("__ROWS__", rows)
        add(law, s)
    dirs = [b + "/" for a, b in m.items() if b.startswith("AI팀/") and a not in ("작업", "직원")]
    for rel in moved:
        up = rel.rsplit("/", 1)[0] + "/" if "/" in rel else ""
        if rel.endswith(".md") and up == "AI팀/직원/":
            add(rel, fix(rd(moved[rel])))
        elif rel.endswith(".md") and up in dirs:
            add(rel, fix(rd(moved[rel]), True))
        elif rel == "메모리/00_홈.md":
            add(rel, fix(rd(moved[rel])).replace("../회사규칙집.md", "규칙/회사규칙집.md").replace("../../메모리/규칙/회사규칙집.md", "규칙/회사규칙집.md"))
        elif rel.startswith("메모리/팀/") and rel.endswith(".md"):  # 머리글 한 줄만. ⭐ 기록은 그대로 둔다
            add(rel, "\n".join(fix(x) if x.startswith("[[00_홈]]") else x for x in rd(moved[rel]).split("\n")))
        elif rel in ("메모리/정기업무.json", boss + "/작업/월간기록/할일처음본날.json"):
            try:
                x = json.loads(rd(moved[rel]))
            except ValueError:
                continue
            for r in x if isinstance(x, list) else [r for v in x.values() if isinstance(v, list) for r in v]:
                for k in ("dir", "결과파일"):
                    if isinstance(r, dict) and r.get(k):
                        r[k] = 옛자리.new_place(r[k], m)
            add(rel, json.dumps(x, ensure_ascii=False, indent=1))
    return out



def add14(moved, out, fresh):
    """입구 글과 회사규칙집 끝에 1.4 안내를 덧붙인다(이미 있으면 그대로)"""
    now = dict(out)
    for f, mark, add in (("CLAUDE.md", "멀티AI_하네스", DOOR14), ("AGENTS.md", "멀티AI_하네스", DOOR14), ("GEMINI.md", "멀티AI_하네스", DOOR14), ("메모리/규칙/회사규칙집.md", MARK14, RULE14)):
        if f in moved and f not in fresh:
            s = now.get(f) or rd(moved[f])
            if mark not in s:
                now[f] = s.rstrip() + "\n" + add
    return list(now.items())


def new_files(old, moved):
    """새 판에서 가져올 파일 [(자리, 새 파일)]"""
    jobs = [(f, at(NEW, f)) for f in FILES + [f for f in ONCE if f not in moved]]
    for r, ds, fs in os.walk(at(NEW, "프로그램")):
        ds[:] = [x for x in ds if x != "__pycache__"]
        jobs += [(os.path.relpath(os.path.join(r, f), NEW).replace(os.sep, "/"), os.path.join(r, f)) for f in fs]
    for s in SKILLS:  # 스킬은 없는 것만 넣는다. 있는 것은 고쳐 썼을 수 있어서 그대로 둔다
        for k in sorted(os.listdir(at(NEW, s))) if os.path.isdir(at(NEW, s)) else []:
            if not os.path.exists(at(old, f"{s}/{k}")):
                for r, _, fs in os.walk(at(NEW, f"{s}/{k}")):
                    jobs += [(os.path.relpath(os.path.join(r, f), NEW).replace(os.sep, "/"), os.path.join(r, f)) for f in fs]
    jobs += [(f, at(NEW, f)) for f in ("CLAUDE.md", "AGENTS.md", "GEMINI.md") if f not in moved or finger(moved[f]) in DOORS]
    return jobs


# ── 되돌리기
def last_log(old, state=None):
    logs = sorted(glob.glob(os.path.join(glob.escape(old), "_백업", "*", VER + "업데이트전_*", "업데이트기록.json")), reverse=True)
    for p in logs:
        r = json.loads(rd(p))
        if r["상태"] in (state or ("시작", "끝")):
            return p, r
    return None, None


def sweep(old, rel):
    """파일이 떠난 자리에 남은 빈 폴더를 위로 올라가며 치운다"""
    d = os.path.dirname(at(old, rel))
    while len(d) > len(old):
        shutil.rmtree(os.path.join(d, "__pycache__"), ignore_errors=True)
        try:
            os.rmdir(d)
        except OSError:
            return
        d = os.path.dirname(d)


def undo(old, log, rec):
    back, away, later = os.path.dirname(log), os.path.join(os.path.dirname(log), "되돌리며_뺀것"), []
    for d, h in rec["더함"].items():
        if os.path.exists(at(old, d)):
            move(at(old, d), at(away, d))
            sweep(old, d)
    for d, h in rec["바꿈"].items():
        p, b = at(old, d), at(back, d)
        if not os.path.exists(b) or any(d.startswith(y + "/") or d == y for x, y in rec["옮김"] if not os.path.exists(at(old, y))):
            continue  # 아직 옮기지 않았거나 이미 되돌린 자리
        if os.path.exists(p) and digest(p) not in (h, digest(b)):  # 업데이트한 뒤에 다시 고친 파일
            copy(p, at(away, d))
            if d == "메모리/회사설정.js":  # 그 뒤에 뽑은 직원을 잃지 않게, 자리만 되돌린다
                s = rd(p)
                for x, y in rec["옮김"]:
                    s = re.sub(r"""(폴더["']?\s*:\s*["'`])""" + re.escape(y) + r"""(?=["'`/])""", lambda z: z[1] + x, s)
                put(p, re.sub(r"""((?<![\w가-힣])그림["']?\s*:\s*["'`])메모리/캐릭터/""", r"\1캐릭터/", s))
                continue
            later.append(d)
        copy(b, p)
    for a, b in reversed(rec["옮김"]):
        if os.path.exists(at(old, b)) and not os.path.exists(at(old, a)):
            move(at(old, b), at(old, a))
        sweep(old, b)
    rec["상태"] = "되돌림"
    put(log, json.dumps(rec, ensure_ascii=False, indent=1))
    return later


def run_undo(old, ask):
    log, rec = last_log(old)
    if not log:
        stop(f"{VER} 업데이트 기록이 없어서 되돌릴 것이 없습니다. 아무것도 바꾸지 않았습니다.")
    if running(old, "메모리/회사설정.js"):
        stop("이 회사의 화면이 켜져 있습니다. 검은 창(서버실행)을 모두 닫고 다시 해 주십시오. 아무것도 바꾸지 않았습니다.")
    print(f"\n{rec['때']}에 한 {VER} 업데이트를 되돌립니다. 그 뒤에 쌓인 대화기록과 결과물은 그대로 남습니다.")
    if ask and input("진행하려면 Enter, 그만두려면 n 을 누르고 Enter: ").strip().lower().startswith("n"):
        stop("그만뒀습니다. 아무것도 바꾸지 않았습니다.")
    try:
        later = undo(old, log, rec)
    except OSError as e:
        stop(f"열려 있는 파일이 있어서 다 되돌리지 못했습니다. AI 앱과 회사 화면을 모두 닫고 똑같이 한 번 더 하면 이어서 되돌립니다.\n({e})")
    print("\n✅ 바꾸기 전으로 되돌렸습니다.")
    if later:
        print("업데이트 뒤에 고친 이 파일들은 예전 것으로 돌아갔습니다. 고친 것은 백업 폴더의 「되돌리며_뺀것」에 있습니다:\n  " + "\n  ".join(later))
    print("백업 폴더: " + os.path.dirname(log))


def main():
    flags = {a for a in sys.argv[1:] if a.startswith("--")}
    args = [a.strip().strip('"\'') for a in sys.argv[1:] if not a.startswith("--")]
    ask = "--yes" not in flags
    old = (args[0] if args and args[0] else choose()).strip().strip('"\'')
    old = os.path.abspath(old) if old else ""
    if not old or not os.path.isdir(old):
        stop("폴더를 고르지 않아서 아무것도 바꾸지 않았습니다.")
    if os.path.normcase(old) == os.path.normcase(NEW):
        stop(f"새로 받은 {VER} 폴더를 고르셨습니다. 지금까지 쓰던 회사 폴더를 골라 주십시오. 아무것도 바꾸지 않았습니다.")
    if "--undo" in flags:
        return run_undo(old, ask)
    log, rec = last_log(old, ("시작",))
    if log:
        print("지난번 업데이트가 중간에 멈춘 흔적이 있어서 먼저 되돌립니다.")
        undo(old, log, rec)
    flat = os.path.exists(at(old, "회사설정.js"))  # 1.0~1.2 모양
    conf = "회사설정.js" if flat else "메모리/회사설정.js"
    if not os.path.exists(at(old, conf)):
        stop("이 폴더에는 회사설정.js 가 없습니다. 회사 폴더를 다시 골라 주십시오. 아무것도 바꾸지 않았습니다.\n" + old)
    if not flat and not os.path.exists(at(old, "프로그램/자리.py")):
        stop("이 회사는 프로그램 짜임이 달라서 이 도구로 바꾸지 않습니다. 아무것도 바꾸지 않았습니다.")
    try:
        c = 자리.js_text(rd(at(old, conf)), "COMPANY") or {}
    except ValueError as e:
        stop(f"회사설정.js 를 읽지 못했습니다({e}). AI에게 \"회사설정.js 의 틀린 곳을 고쳐 줘\"라고 한 뒤 다시 해 주십시오. 아무것도 바꾸지 않았습니다.")

    # 1) 계획
    now = datetime.datetime.now()
    while glob.glob(os.path.join(glob.escape(old), "_백업", "*", f"*_{now:%H%M%S}")):
        now += datetime.timedelta(seconds=1)
    stamp = f"{VER}업데이트전_{now:%H%M%S}"
    m, boss = plan_moves(old, c) if flat else ({}, str(c.get("대표실폴더") or BOSS))
    moves = [(a, b) for a, b in m.items() if os.path.exists(at(old, a))]
    keep = f"_보관/{VER}업데이트_{now:%Y-%m-%d_%H%M%S}/"
    if flat:
        moves += [(f, keep + f) for f in OLD_DOCS if os.path.exists(at(old, f)) and (f != "README.md" or "AI 회사" in rd(at(old, f)))]
    moves += [(f"{s}/{k}", f"{keep}{s.strip('.').replace('/', '_')}/{k}") for s in SKILLS for k in RETIRED if os.path.exists(at(old, f"{s}/{k}"))]
    clash = [b for a, b in moves if os.path.exists(at(old, b))]
    if clash:
        stop("옮길 자리에 같은 이름이 이미 있어서 멈췄습니다. 아무것도 바꾸지 않았습니다:\n  " + "\n  ".join(clash))
    before = tree(old)

    def where(p):  # 지금 자리 → 새 자리
        for a, b in moves:
            if p == a or p.startswith(a + "/"):
                return b + p[len(a):]
        return p
    moved = {where(p): at(old, p) for p in before}
    jobs = new_files(old, moved)
    if not flat:  # 1.3 회사는 안내와 업데이트 파일을 맨 위에 그대로 두고 쓴다
        jobs += [(f, at(NEW, f)) for f in ("처음읽어주세요.txt", "업데이트.bat") if f in moved]
    text = add14(moved, texts(old, m, moved, c) if flat else [], [d for d, _ in jobs])
    if flat:
        s = set_text(rd(at(old, conf)), m, boss)
        try:
            good = check_set(s, c, m, boss)
        except ValueError:
            good = False
        if not good:
            stop("회사설정.js 의 팀 폴더 칸을 안전하게 고치지 못해서 멈췄습니다. 아무것도 바꾸지 않았습니다. AI에게 이 화면을 보여 주십시오.")
        text.append(("메모리/회사설정.js", s))
    was = {where(p): h for p, h in before.items()}
    jobs = [(d, s) for d, s in jobs if was.get(d) != digest(s)]
    change = [d for d, _ in jobs] + [d for d, _ in text]
    print(f"\n회사: {c.get('이름') or '(이름 없음)'}\n폴더: {old}")
    if not change and not moves:
        print(f"이미 {VER}입니다. 바꿀 것이 없습니다.")
        if ask and last_log(old)[0] and input("업데이트하기 전으로 되돌리려면 '되돌리기'라고 쓰고 Enter, 그냥 닫으려면 Enter: ").strip() == "되돌리기":
            run_undo(old, ask)
        return

    # 2) 알리고 묻기
    if running(old, conf):
        stop("이 회사의 화면이 켜져 있습니다. 검은 창(서버실행)을 모두 닫고 다시 해 주십시오. 아무것도 바꾸지 않았습니다.")
    if moves and flat:
        print("맨 위 폴더를 이렇게 정리합니다:")
        for a, b in moves:
            if not a.startswith("."):
                print(f"  {a}  →  {b}")
    print(f"새로 넣거나 바꿀 파일 {len(change)}개 (화면, 프로그램, 안내 틀, 스킬, 글 속의 폴더 자리)")
    print("내용을 그대로 두는 것: 대화기록, 업무일지, 남은 일, 결과물 (자리만 옮깁니다)")
    mine = [f for f, hs in SCREENS.items() if os.path.exists(at(old, f)) and finger(at(old, f)) not in hs and rd(at(old, f)) != GO]
    if mine:
        print(f"⚠ {', '.join(mine)} 을(를) 직접 고쳐 쓰셨습니다. {VER} 화면으로 바뀌면 직접 더한 기능은 화면에서 사라집니다. 고친 파일은 백업이나 _보관 에 남습니다.")
    if ask and input("\nAI 앱에서 이 폴더의 일이 끝났는지 확인하고 Enter를 눌러 주십시오. 그만두려면 n 을 누르고 Enter: ").strip().lower().startswith("n"):
        stop("그만뒀습니다. 아무것도 바꾸지 않았습니다.")

    # 3) 백업이 모두 끝난 뒤에만 바꾸기 시작한다
    back = os.path.join(old, "_백업", f"{now:%Y-%m-%d}", stamp)
    os.makedirs(back)
    for d in dict.fromkeys(change):
        if d in moved:
            copy(moved[d], at(back, d))
            if digest(at(back, d)) != was[d]:
                stop("백업이 제대로 안 돼서 멈췄습니다. 아무것도 바꾸지 않았습니다: " + d)
    log = os.path.join(back, "업데이트기록.json")
    rec = {"판": VER, "상태": "시작", "때": f"{now:%Y-%m-%d %H:%M}", "옮김": moves,
           "바꿈": {d: "" for d in change if d in moved}, "더함": {d: "" for d in change if d not in moved}}
    put(log, json.dumps(rec, ensure_ascii=False, indent=1))
    try:
        for a, b in moves:
            move(at(old, a), at(old, b))
        for d, s in jobs:
            copy(s, at(old, d))
        for d, s in text:
            put(at(old, d), s)
        after = tree(old)
        lost = [p for p in was if p not in after]
        if lost:
            raise OSError("옮긴 뒤에 안 보이는 파일이 있습니다: " + ", ".join(lost[:3]))
    except OSError as e:
        try:
            undo(old, log, rec)
            stop(f"파일이 열려 있거나 쓸 수 없어서 멈췄고, 바꾸기 전으로 모두 되돌렸습니다.\nAI 앱, 회사 화면, 열어 둔 문서를 닫고 다시 해 주십시오.\n({e})")
        except OSError as e2:
            stop(f"멈췄는데 다 되돌리지 못했습니다. AI 앱과 열어 둔 문서를 모두 닫고 이 도구를 다시 실행하면 먼저 되돌립니다.\n({e} / {e2})")
    for k in ("바꿈", "더함"):
        rec[k] = {d: after.get(d, "") for d in rec[k]}
    rec["상태"] = "끝"
    put(log, json.dumps(rec, ensure_ascii=False, indent=1))
    odd = [d for d in was if after.get(d) != was[d] and d not in change]
    same = sum(bool(h) and after.get(d) == h for d, h in was.items())
    diary = at(old, boss + "/작업/업무일지.md")
    if os.path.exists(diary):
        with open(diary, "a", encoding="utf-8") as f:
            f.write(f"\n- {now:%Y-%m-%d} · AI 회사 {VER}로 업데이트.{' 폴더 자리를 정리함' if flat else ''} (바뀐 파일의 이전 판: `_백업/{now:%Y-%m-%d}/{stamp}/`)\n")
    print(f"\n✅ {VER}로 바꿨습니다. 내용이 그대로인 파일 {same}개를 하나하나 확인했습니다.")
    if odd:
        print("⚠ 바꾸지 않았는데 달라진 파일이 있습니다(다른 프로그램이 쓰는 중일 수 있습니다): " + ", ".join(odd[:5]))
    tops = {"index.html", "서버실행.bat", "CLAUDE.md", "AGENTS.md", "GEMINI.md", "처음읽어주세요.txt", "업데이트.bat"} | KEEP
    rest = [x for x in sorted(os.listdir(old)) if x not in tops and not x.startswith(".") and os.path.abspath(os.path.join(old, x)) != NEW and x.lower() not in ("desktop.ini", "thumbs.db")]
    if rest:
        print("맨 위에 그대로 둔 것(직접 만드신 것이라 옮기지 않았습니다): " + ", ".join(rest))
    if not c.get("개발로봇"):
        print("🤖 코딩 로봇 트리봇을 들이고 싶으면 AI에게 \"프로그램/업데이트_안내.md 읽고 트리봇 들여 줘\"라고 하십시오. 지금 직원은 그대로입니다.")
    print(f"이전 파일은 여기 있습니다: {back}")
    print("이제 회사 폴더의 「서버실행」을 더블클릭하십시오. 마음에 안 들면 「업데이트」를 다시 눌러 같은 폴더를 고르고 '되돌리기'라고 쓰면 됩니다.")


if __name__ == "__main__":
    main()
