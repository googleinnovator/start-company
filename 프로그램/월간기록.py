# 📅 월간 기록: 팀별 업무일지를 달마다 한 장으로 모으고, 그 달에 못 끝낸 일을 찾는다
# AI를 쓰지 않는다. 짧은 정리(<달>_요약.md)와 못 끝낸 일 확인만 비서가 한다(도우미.py 의 month_ask).
# 원본은 팀 업무일지·할일목록이다. 여기서 만드는 <달>_월간기록.md 는 다시 만들어지니 고치지 않는다.
import datetime, difflib, json, os, re, threading
import 자리

ROOT = 자리.ROOT
REL = 자리.boss_dir() + "/월간기록"
DIR = os.path.join(ROOT, *REL.split("/"))
SEEN = os.path.join(DIR, "할일처음본날.json")  # [{dir, 일, 처음}] 할 일에는 적은 날이 없어서, 처음 본 날을 따로 적어 둔다
LINE = re.compile(r"\s*(?:[-*|]\s*)?\**(\d{4}-\d\d-\d\d)(?:\s+\d\d:\d\d)?\**\s*[·|:,]?\s*(.*)")
WHO = re.compile(r"([가-힣A-Za-z]{2,10})\s*[·|—]\s*(.+)")
lock = threading.Lock()


def diary(d):
    out = []
    try:
        text = open(os.path.join(ROOT, *d.split("/"), "업무일지.md"), encoding="utf-8-sig", errors="replace").read()
    except OSError:
        return out
    for r in text.splitlines():
        m = LINE.match(r)
        if not m:
            continue
        w = WHO.match(m[2])
        say = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", (w[2] if w else m[2]).strip().rstrip("|").strip())
        say = re.sub(r"\*\*|`", "", say)
        out.append({"날": m[1], "누가": w[1] if w else "", "말": say[:180] + ("…" if len(say) > 180 else "")})
    return out


def todos(dirs):
    """[(폴더, 할 일 목록)]. 읽지 못한 팀은 이름을 따로 돌려준다(없는 것처럼 보이지 않게)."""
    got, bad = [], []
    for d in dirs:
        try:
            got.append((d, 자리.js_load(자리.path(d + "/할일목록.js"), "TODO", [])))
        except ValueError:
            bad.append(자리.team_of(d))
    return got, bad


def save(path, text):
    try:
        if open(path, encoding="utf-8").read() == text:
            return
    except OSError:
        pass
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(path + ".tmp", path)


def first_seen(lists, today):
    """{(폴더, 일): 처음 본 날}. 글을 조금 고쳐 쓴 일은 예전 날짜를 물려받는다."""
    with lock:
        try:
            old = json.load(open(SEEN, encoding="utf-8"))
        except FileNotFoundError:
            old = []
        have = {(x["dir"], x["일"]): x["처음"] for x in old}
        live = {(d, str(x.get("일", ""))) for d, xs in lists for x in xs}
        new = sorted(live - set(have))
        for d, w in new:
            like = [(difflib.SequenceMatcher(None, w, b).ratio(), have[a, b]) for a, b in have if a == d and (a, b) not in live] if old else []
            best = max(like, default=(0, ""))
            have[d, w] = best[1] if best[0] >= .6 else today
        if new:
            save(SEEN, json.dumps([{"dir": d, "일": w, "처음": v} for (d, w), v in have.items()], ensure_ascii=False, indent=0))
    return have


def last_day(month):
    y, m = map(int, month.split("-"))
    return (datetime.date(y + m // 12, m % 12 + 1, 1) - datetime.timedelta(days=1)).isoformat()


def prev(today):
    return (today.replace(day=1) - datetime.timedelta(days=1)).strftime("%Y-%m")


def left(lists, seen, month, today):
    """그 달까지 했어야 하는데 남은 일: (마감이 지난 일, 마감 없이 남은 일). 늘 하는 일과 마감이 아직인 일은 뺀다."""
    late, loose, end = [], [], last_day(month)
    for d, xs in lists:
        for x in xs:
            w, due = str(x.get("일", "")), str(x.get("마감") or "")
            if not w or "상시" in w:
                continue
            r = {"dir": d, "팀": x.get("팀") or 자리.team_of(d), "일": w, "마감": due, "기다림": x.get("기다림", ""), "상태": x.get("상태", ""), "처음": seen.get((d, w), today)}
            if re.match(r"\d{4}-\d\d-\d\d", due):
                if due[:10] <= end and due[:10] < today:
                    late.append(r)
            elif r["처음"] <= end:
                loose.append(r)
    late.sort(key=lambda r: (r["상태"] == "미룸", r["마감"]))
    loose.sort(key=lambda r: (r["상태"] == "미룸", r["처음"]))
    return late, loose


def path(month, kind):
    return f"{REL}/{month}_{kind}.md"


def there(rel):
    return rel if os.path.isfile(os.path.join(ROOT, *rel.split("/"))) else ""


def build(dirs, month="", now=None):
    now = now or datetime.datetime.now()
    today = now.strftime("%Y-%m-%d")
    dirs = sorted(dirs, key=lambda d: (d != 자리.boss_dir(), d))
    days = {d: diary(d) for d in dirs}
    months = sorted({r["날"][:7] for rows in days.values() for r in rows if r["날"] <= today} | {today[:7]}, reverse=True)
    month = month if month in months else today[:7]
    lists, bad = todos(dirs)
    late, loose = left(lists, first_seen(lists, today), month, today)
    teams = []
    for d, rows in days.items():
        rows = sorted((r for r in rows if r["날"][:7] == month), key=lambda r: r["날"])
        if rows:
            teams.append({"팀": 자리.team_of(d), "날수": len({r["날"] for r in rows}), "줄": rows})
    out = {"달": month, "달들": months, "지금": month == today[:7], "팀": teams, "지난마감": late, "마감없음": loose, "못읽음": bad, "요약": there(path(month, "요약"))}
    write(out)
    out["파일"] = path(month, "월간기록")
    return out


def write(o):
    y, m = o["달"].split("-")
    b = [f"# {y}년 {int(m)}월 월간 기록", "", "> 팀별 업무일지에서 저절로 모은 것입니다. 다시 만들어지니 여기서 고치지 마십시오. 자세한 내용은 각 팀 업무일지에 있습니다.", "",
         "| 팀 | 일한 날 | 기록 |", "|---|---|---|"] + [f"| {t['팀']} | {t['날수']}일 | {len(t['줄'])}건 |" for t in o["팀"]]
    say = lambda r: f"- [{r['팀']}] {r['일']}" + (f" · 마감 {r['마감']}" if r["마감"] else "") + (f" · 기다림: {r['기다림']}" if r["기다림"] else "") + (" · 미룸" if r["상태"] == "미룸" else "")
    b += ["", f"## 마감이 지났는데 남은 일 ({len(o['지난마감'])}건)"] + ([say(r) for r in o["지난마감"]] or ["- 없음"])
    b += ["", f"## 마감 없이 남은 일 ({len(o['마감없음'])}건)"] + ([say(r) for r in o["마감없음"]] or ["- 없음"])
    if o["못읽음"]:
        b += ["", "⚠ 할 일 목록을 읽지 못한 팀: " + ", ".join(o["못읽음"])]
    for t in o["팀"]:
        b += ["", f"## {t['팀']} ({len(t['줄'])}건)"]
        day = ""
        for r in t["줄"]:
            if r["날"] != day:
                day = r["날"]
                b += ["", f"### {int(day[5:7])}/{int(day[8:])}"]
            b.append("- " + (r["누가"] + ": " if r["누가"] else "") + r["말"])
    save(os.path.join(ROOT, *path(o["달"], "월간기록").split("/")), "\n".join(b) + "\n")


def order(month, late, loose):
    y, m = month.split("-")
    return f"""{y}년 {int(m)}월 월간 정리와 못 끝낸 일 확인

1) `{path(month, '월간기록')}`를 읽고 `{path(month, '요약')}`에 한 장으로 정리한다(이미 있으면 새 내용으로 바꾼다). 맨 위에 "이 달에 해낸 큰일" 5~8개, 그다음 팀별로 두세 줄, 숫자와 날짜는 기록에 있는 것만 쓴다.
2) 그 파일에 있는 "마감이 지났는데 남은 일" {late}건과 "마감 없이 남은 일" {loose}건을 하나씩 확인한다. 업무일지·대화기록·작업 폴더에 끝났다는 분명한 근거가 있으면 그 팀 할일목록.js에서 빼고 업무일지에 근거와 함께 한 줄 적는다. 애매하면 빼지 않는다. 마감 날짜는 마음대로 바꾸지 않는다.
3) 요약 파일 아래쪽에 "못 끝낸 일"을 세 묶음으로 적는다: 대표님이 정하거나 하실 일 / 우리 팀이 이어서 할 일 / 이제 필요 없어 보이는 일(빼도 될지 여쭤볼 것). 끝난 것으로 확인해 뺀 일도 근거와 함께 적는다.
4) 보고는 짧게: 큰일 3개, 끝난 것으로 확인한 수, 대표님이 정하실 일 가운데 급한 것 5개까지."""
