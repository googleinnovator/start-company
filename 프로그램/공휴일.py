# 공휴일·기념일. 회사 달력, 마감 날짜, 3D 하늘, 직원에게 주는 안내가 모두 이 자료를 쓴다.
# 원본: https://github.com/hyunbinseo/holidays-kr (MIT, 우주항공청 월력요항) 의 ics 두 개. 같은 이름의 폴더에 받아 두고 일주일에 한 번 새로 받는다.
# 인터넷이 안 되면 받아 둔 것을 그대로 쓴다. 고칠 때는 공휴일.js 가 아니라 이 파일을 고친다.
import datetime, json, os, re, urllib.request

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "공휴일")
RAW = "https://raw.githubusercontent.com/hyunbinseo/holidays-kr/main/public/"
SRC = {"공휴일": "basic.ics", "기념일": "anniversaries/basic.ics"}
NICE = {"1월 1일": "새해 첫날", "기독탄신일": "성탄절"}
WEEK = 7 * 86400


def parse(text):
    """ics → {날짜: [이름]}"""
    out = {}
    for ev in re.sub(r"\r?\n[ \t]", "", text).split("BEGIN:VEVENT")[1:]:
        d, s = re.search(r"(?m)^DTSTART[^:\n]*:(\d{4})(\d\d)(\d\d)", ev), re.search(r"(?m)^SUMMARY[^:\n]*:(.+)", ev)
        if d and s:
            name = re.sub(r"\\(.)", r"\1", s[1].strip())
            for a, b in NICE.items():
                name = name.replace(a, b)
            out.setdefault("-".join(d.groups()), []).append(name)
    return out


def file(kind):
    return os.path.join(DIR, kind + ".ics")


def load():
    """{날짜: {"쉬는날": [이름], "기념일": [이름]}}. 쉬는 날과 같은 이름의 기념일은 뺀다."""
    got = {}
    for kind in SRC:
        try:
            with open(file(kind), encoding="utf-8") as f:
                got[kind] = parse(f.read())
        except OSError:
            got[kind] = {}
    out = {}
    for d in sorted({*got["공휴일"], *got["기념일"]}):
        off = got["공휴일"].get(d, [])
        same = {n.replace(" ", "") for n in off}
        x = {"쉬는날": off, "기념일": [n for n in got["기념일"].get(d, []) if n.replace(" ", "") not in same]}
        out[d] = {k: v for k, v in x.items() if v}
    return out


def put(path, text):
    """달라졌을 때만 쓴다. 쓰다가 꺼져도 앞 판이 남는다."""
    try:
        with open(path, encoding="utf-8") as f:
            if f.read() == text:
                return
    except OSError:
        pass
    with open(path + ".새", "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(path + ".새", path)


def refresh():
    """일주일이 지났으면 새로 받는다. 받은 것이 이상하면(비었거나 올해가 없으면) 버린다."""
    os.makedirs(DIR, exist_ok=True)
    now, year = datetime.datetime.now().timestamp(), str(datetime.date.today().year)
    for kind, name in SRC.items():
        p = file(kind)
        if os.path.exists(p) and now - os.path.getmtime(p) < WEEK:
            continue
        try:
            with urllib.request.urlopen(RAW + name, timeout=20) as r:
                text = r.read(2_000_000).decode("utf-8").replace("\r\n", "\n")
        except (OSError, ValueError):
            continue
        if any(d.startswith(year) for d in parse(text)):
            put(p, text)
            os.utime(p)
    put(os.path.join(DIR, "공휴일.js"), "// 공휴일.py 가 만든다. 원본과 라이선스는 이 폴더의 LICENSE.txt, 공휴일.py 를 본다.\nwindow.HOLIDAYS = "
        + json.dumps(load(), ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + ";\n")


def line(days=21):
    """AI에게 줄 한 줄: 오늘 날짜와 곧 오는 쉬는 날"""
    t, h = datetime.date.today(), load()
    say = lambda d: f"{d.month}월 {d.day}일({'월화수목금토일'[d.weekday()]})"
    off = [f"{say(d)} {', '.join(h[d.isoformat()]['쉬는날'])}" for d in (t + datetime.timedelta(days=k) for k in range(days + 1)) if h.get(d.isoformat(), {}).get("쉬는날")]
    return (f"\n\n[오늘은 {t.year}년 {say(t)}. 앞으로 {days}일 안의 공휴일: {' / '.join(off) or '없음'}. "
            "일정이나 마감을 정할 때 공휴일과 겹치면 알려 준다.]\n")


if __name__ == "__main__":
    refresh()
    print(line())
