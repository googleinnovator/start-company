# 🧠 메모리(회사 위키) 정리: 메모리/팀/<팀>.md 에서 📌 남은 일과 📝 최근 일한 기록 두 칸만 팀 기록으로 다시 채운다.
# ⭐ 중요한 것과 그 밖의 칸은 건드리지 않는다. AI를 쓰지 않는다.
import os, re
import 자리

DIR = os.path.join(자리.SET, "팀")
STAR = "## ⭐ 중요한 것 (결정·확정·규칙)"


def page(team):
    return os.path.join(DIR, ("대표실" if team == 자리.SEC_TEAM else re.sub(r'[\\/:*?"<>|]', "_", team)) + ".md")


def read(p):
    try:
        return open(p, encoding="utf-8-sig", errors="replace").read()
    except OSError:
        return ""


def section(s, head, body):
    """'## <head>…' 칸의 내용만 바꾼다. 칸이 없으면 맨 아래에 만든다."""
    m = re.search(r"(?m)^## " + re.escape(head) + r"[^\n]*\n", s)
    if not m:
        return s.rstrip() + f"\n\n## {head}\n{body}\n"
    n = re.search(r"(?m)^## ", s[m.end():])
    rest = s[m.end() + n.start():] if n else ""
    return s[:m.end()] + body + "\n" + ("\n" + rest if rest else "")


def one(team, d):
    p = page(team)
    old = read(p)
    s = old or f"# {p.rsplit(os.sep, 1)[-1][:-3]}\n\n[[00_홈]] · 기록 원본: `{d}/`\n\n{STAR}\n"
    try:
        todo = 자리.js_load(자리.path(d + "/할일목록.js"), "TODO", [])
        s = section(s, "📌 남은 일", "\n".join(f"- {x.get('일')}" + "".join(f" · {k} {x[k]}" for k in ("마감", "기다림", "상태") if x.get(k)) for x in todo if isinstance(x, dict)) or "- 없음")
    except ValueError:
        pass  # 읽지 못한 목록을 '없음'으로 적지 않는다
    rows = [r.strip() for r in read(자리.path(d + "/업무일지.md")).splitlines() if re.match(r"\s*(?:[-*|]\s*)?\**\d{4}-\d\d-\d\d", r)]
    rows = ["- " + re.sub(r"\s*\|\s*", " · ", r.strip("|-* ")) if r[0] != "*" else r for r in rows]
    if rows:
        s = section(s, "📝 최근 일한 기록", "\n".join(reversed(rows[-10:])))
    if s != old:
        os.makedirs(DIR, exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(s)


def main():
    if 자리.done():
        for d, team in 자리.work_dirs().items():
            one(team, d)


def star(team, line):
    """⭐ 칸 맨 아래에 한 줄 덧붙인다. 이미 있으면 그대로."""
    p = page(team)
    if not os.path.exists(p):
        main()
    s = read(p) or f"# {team}\n\n{STAR}\n"
    if line in s:
        return
    m = re.search(r"(?m)^## ⭐[^\n]*\n", s)
    if not m:
        s, at = s.rstrip() + f"\n\n{STAR}\n", None
    else:
        n = re.search(r"(?m)^## ", s[m.end():])
        at = m.end() + n.start() if n else None
    head, tail = (s, "") if at is None else (s[:at], s[at:])
    os.makedirs(DIR, exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(head.rstrip() + "\n" + line + "\n" + ("\n" + tail if tail else ""))


if __name__ == "__main__":
    main()
