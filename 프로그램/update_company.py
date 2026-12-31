# 업데이트.bat 이 부른다: 1.0이나 1.1로 만든 회사를 1.2로 바꾼다.
# 바꿀 파일을 먼저 백업하고, 화면·프로그램·안내 틀만 새것으로 넣는다. 회사설정·직원·팀 폴더·기록은 고치지 않는다.
# 쓰는 법: python update_company.py [회사 폴더] [--yes]
import datetime, hashlib, os, re, shutil, sys
NEW = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["index.html", "서버실행.bat", "서버실행.command", "AI별_할수있는일.md", "처음읽어주세요.txt", "README.md",
         ".claude/launch.json", ".claude/serve.ps1"]
DIRS = ["프로그램", "스킨팩", "라이선스", "AI별안내/공통틀", "AI별안내/클로드용", "AI별안내/코덱스용", "AI별안내/안티그래비티용"]
SKILLS = [".claude/skills", ".agents/skills"]
SCREENS = {"회사.html": "d5b6dad58f73fe47", "index.html": "1ccfc606b98d55a9"}  # 1.0과 1.1에 들어 있던 화면의 지문. 다르면 직접 고쳐 쓴 화면이다
GO = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>회사 화면</title>
<script>location.replace('index.html' + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=index.html"></noscript></head>
<body><a href="index.html">회사 화면(index.html)으로 가기</a></body></html>
"""
DOOR = """
## 1.1부터 더한 안내
- 일을 받으면 먼저 `AI별_할수있는일.md` 1번대로 "할 수 있어요 / 일부 / 찾아볼게요 / 못 해요"를 첫 줄에 말한다.
- `회사규칙집.md`는 이 회사의 헌법이다. 팀 폴더에서 대화를 열어도 회사규칙집을 먼저 따른다.
- 코드를 만들거나 고칠 때는 ponytail 스킬(`{skill}/ponytail/SKILL.md`)을 먼저 적용한다.
"""
MARK12 = "## 1.2 업데이트로 더한 규칙"
RULE11 = """
## 1.1에서 더한 규칙
- 이 파일은 회사의 헌법이다. 회사규칙집 → 팀규칙 → 직원 지시서 → 직원 성격 순서로 앞의 것을 따른다.
- 팀을 정하지 않은 말은 비서(없으면 첫 팀장)가 먼저 받아 적고 맞는 팀에 전한다. 잡담은 바로 답한다.
- 할 수 있다/없다를 첫 줄에 말한다. 기준은 `AI별_할수있는일.md`. 해 보기 전엔 "못 해요"라고 하지 않는다.
- 기록은 덧붙이기만 한다. 대화기록·업무일지는 지우거나 고쳐 쓰지 않는다.
- 문서를 크게 고칠 땐 이전 판을 날짜를 붙여 남긴다.
- 돈은 AI가 보내지 않는다. 로그인·인증서·최종 승인은 대표가 한다.
- 고객·학생 개인정보(이름·연락처·성적)는 회사 폴더에 두지 않는다.
"""
RULE12 = """
""" + MARK12 + """
- `서버실행`으로 연 회사 화면에서도 명령할 수 있다. 화면이 부른 AI는 화면 열기, 직원 부르기, 대화기록 적기를 하지 않는다(프로그램이 한다).
- `메모리/`는 팀별 한 장으로 모은 회사 위키다. 대표의 결정·확정·새 규칙은 `메모리/팀/<팀 이름>.md`(대표·비서는 `대표실.md`)의 ⭐ 칸 맨 아래에 `- 날짜 · 누가 · 한 줄`로 덧붙인다. 📌 남은 일과 📝 최근 기록은 프로그램이 채운다.
- 일하는 AI, 팀별 한도, 정기 업무 설정은 `메모리/`에, 프로그램 기록은 `작업/프로그램기록/`에 있다.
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
                pass  # 클라우드에만 있어서 못 여는 파일은 건드리지도 않는다
    return out


def own_screens(old):
    """직접 고쳐 쓴 화면 파일(새 화면으로 바뀌면 그 기능은 보이지 않는다)"""
    out = []
    for f, h in SCREENS.items():
        p = os.path.join(old, f)
        if os.path.exists(p):
            s = open(p, "rb").read().replace(b"\r\n", b"\n")
            if hashlib.sha256(s).hexdigest()[:16] != h and s.decode("utf-8", "replace") != GO:
                out.append(f)
    return out


def choose():
    print("\n지금 쓰는 회사 폴더를 골라 주세요. (회사설정.js 가 들어 있는 폴더)")
    try:
        import tkinter
        from tkinter import filedialog
        w = tkinter.Tk(); w.withdraw(); w.attributes("-topmost", True)
        p = filedialog.askdirectory(title="지금 쓰는 회사 폴더 고르기 (회사설정.js 가 있는 폴더)")
        w.destroy()
        return p
    except Exception:
        return input("폴더를 이 창에 끌어다 놓고 Enter: ")


def stop(msg):
    print("\n" + msg); sys.exit(1)


def plan(old):
    """바꿀 파일 목록 [(회사 폴더 안 자리, 새 내용이 있는 파일 또는 글)]"""
    jobs = [(f, os.path.join(NEW, *f.split("/"))) for f in FILES]
    for d in DIRS:
        for r, ds, fs in os.walk(os.path.join(NEW, *d.split("/"))):
            ds[:] = [x for x in ds if x != "__pycache__"]
            jobs += [(os.path.relpath(os.path.join(r, f), NEW).replace(os.sep, "/"), os.path.join(r, f)) for f in fs]
    for s in SKILLS:  # 스킬은 없는 것만 넣는다. 있는 것은 고쳐 썼을 수 있어서 그대로 둔다
        have = os.path.join(NEW, *s.split("/"))
        for k in sorted(os.listdir(have)) if os.path.isdir(have) else []:
            if not os.path.exists(os.path.join(old, *s.split("/"), k)):
                for r, _, fs in os.walk(os.path.join(have, k)):
                    jobs += [(os.path.relpath(os.path.join(r, f), NEW).replace(os.sep, "/"), os.path.join(r, f)) for f in fs]
    text = []
    if os.path.exists(os.path.join(old, "회사.html")) and rd(os.path.join(old, "회사.html")) != GO:
        text.append(("회사.html", GO))
    for f, s in (("CLAUDE.md", ".claude/skills"), ("AGENTS.md", ".agents/skills"), ("GEMINI.md", ".agents/skills")):
        p = os.path.join(old, f)
        if not os.path.exists(p):
            jobs.append((f, os.path.join(NEW, f)))
        elif "AI별_할수있는일.md" not in rd(p):
            text.append((f, rd(p).rstrip() + "\n" + DOOR.format(skill=s)))
    p = os.path.join(old, "회사규칙집.md")
    if os.path.exists(p) and MARK12 not in rd(p):
        s = rd(p)
        text.append(("회사규칙집.md", s.rstrip() + "\n" + ("" if "헌법" in s else RULE11) + RULE12))
    return [(d, s) for d, s in jobs if os.path.exists(s)], text


def main():
    args = [a.strip().strip('"\'') for a in sys.argv[1:] if a != "--yes"]
    old = (args[0] if args and args[0] else choose()).strip().strip('"\'')
    old = os.path.abspath(old) if old else ""
    if not old or not os.path.isdir(old):
        stop("폴더를 고르지 않아서 아무것도 바꾸지 않았어요.")
    if not os.path.exists(os.path.join(old, "회사설정.js")):
        stop("이 폴더에는 회사설정.js 가 없어요. 회사 폴더를 다시 골라 주세요. 아무것도 바꾸지 않았어요.\n" + old)
    if os.path.normcase(old) == os.path.normcase(NEW):
        stop("새로 받은 1.2 폴더를 고르셨어요. 지금까지 쓰던 회사 폴더를 골라 주세요. 아무것도 바꾸지 않았어요.")
    if os.path.isdir(os.path.join(old, "AI팀")):
        stop("이 회사는 폴더 짜임이 달라서 이 도구로 바꾸지 않아요. 아무것도 바꾸지 않았어요.")
    name = re.search(r"이름[\"']?\s*:\s*[\"'`]([^\"'`]*)", re.sub(r"(?m)^\s*//.*$", "", rd(os.path.join(old, "회사설정.js"))))
    jobs, text = plan(old)
    before = tree(old)
    change = [d for d, s in jobs if before.get(d) != digest(s)] + [d for d, _ in text]
    print(f"\n회사: {name.group(1) if name and name.group(1) else '(이름 없음)'}\n폴더: {old}")
    if not change:
        print("이미 1.2예요. 바꿀 것이 없어요."); return
    print(f"새로 넣거나 바꿀 파일 {len(change)}개 (화면, 프로그램, 안내 틀, 스킬)")
    print("그대로 두는 것: 회사설정, 직원, 팀 폴더, 대화기록, 업무일지, 남은 일, 결과물")
    mine = [f for f in own_screens(old) if f in change]
    if mine:
        print(f"⚠ {', '.join(mine)} 을(를) 직접 고쳐 쓰셨어요. 1.2 화면으로 바뀌면 직접 더한 기능은 화면에서 사라져요. 고친 파일은 백업에 남아요.")
    if "--yes" not in sys.argv and input("\n진행하려면 Enter, 그만두려면 n 을 누르고 Enter: ").strip().lower().startswith("n"):
        stop("그만뒀어요. 아무것도 바꾸지 않았어요.")
    now = datetime.datetime.now()
    back = os.path.join(old, "_백업", f"{now:%Y-%m-%d}", f"1.2업데이트전_{now:%H%M%S}")
    os.makedirs(back)
    for d in change:  # 백업이 모두 끝난 뒤에만 바꾸기 시작한다
        if d in before:
            os.makedirs(os.path.dirname(os.path.join(back, d)), exist_ok=True)
            shutil.copy2(os.path.join(old, d), os.path.join(back, d))
            if digest(os.path.join(back, d)) != before[d]:
                stop("백업이 제대로 안 돼서 멈췄어요. 아무것도 바꾸지 않았어요: " + d)
    for d, s in jobs:
        if d in change:
            os.makedirs(os.path.dirname(os.path.join(old, d)) or old, exist_ok=True)
            shutil.copy2(s, os.path.join(old, d))
    for d, s in text:
        with open(os.path.join(old, d), "w", encoding="utf-8") as f:
            f.write(s)
    after = tree(old)
    odd = [d for d in before if after.get(d) != before[d] and d not in change]
    same = sum(after.get(d) == h for d, h in before.items())
    log = os.path.join(old, "작업", "업무일지.md")
    if os.path.exists(log):
        with open(log, "a", encoding="utf-8") as f:
            f.write(f"\n- {now:%Y-%m-%d} · AI 회사 1.2로 업데이트 (바뀐 파일의 이전 판: `_백업/{now:%Y-%m-%d}/{os.path.basename(back)}/`)\n")
    print(f"\n✅ 1.2로 바꿨어요. 그대로 있는 파일 {same}개를 하나하나 확인했어요.")
    if odd:
        print("⚠ 바꾸지 않았는데 달라진 파일이 있어요(다른 프로그램이 쓰는 중일 수 있어요): " + ", ".join(odd[:5]))
    print(f"이전 파일은 여기 있어요: {back}")
    print("이제 회사 폴더의 「서버실행」을 더블클릭하세요. 켜져 있던 회사 화면은 새로고침(F5)하세요.")


if __name__ == "__main__":
    main()
