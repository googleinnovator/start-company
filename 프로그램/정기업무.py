# 정기 업무판: 늘 하는 일이 정말 되었는지 "결과물"로 확인한다. "했다"는 기록만 있고 결과가 없으면 안 한 것으로 본다
# 목록은 메모리/정기업무.json 에서 바꾼다. 
#   "결과파일": "폴더/{날짜}_이름.md" → 그 날짜 파일이 있는지, 비었는지, 실패라고 적혀 있는지 본다
import datetime, json, os, re
import 자리

ROOT = 자리.ROOT
LIST = os.path.join(자리.SET, "정기업무.json")
START = {"설명": "회사 화면 ⏰ 정기 업무의 목록. 결과파일은 회사 폴더 기준 경로이고 {날짜}는 YYYY-MM-DD 로 바뀐다. 요일을 비우면 매일. "
                 "예: {\"이름\": \"주간 매출 정리\", \"팀\": \"회계팀\", \"언제\": \"매주 월요일\", \"요일\": \"월\", \"시각\": \"09:00\", \"결과파일\": \"회계팀/작업/{날짜}_매출정리.md\", \"최소글자\": 100, \"명령\": \"이번 주 매출을 정리해 주세요\"}", "목록": []}
DAYS = "월화수목금토일"


def md(d):
    return f"{d.month}/{d.day}"


def day(s):
    try:
        return datetime.date.fromisoformat(str(s)[:10])
    except ValueError:
        return None


def dues(x, now, n=7):
    """이미 했어야 하는 날 n개, 새것부터. 정한 시각에서 한 시간은 기다려 준다."""
    h, m = map(int, x.get("시각", "09:00").split(":"))
    want, out, d = x.get("요일", ""), [], now.date()
    while len(out) < n:
        if (not want or DAYS[d.weekday()] in want) and now >= datetime.datetime.combine(d, datetime.time(h, m)) + datetime.timedelta(hours=1):
            out.append(d)
        d -= datetime.timedelta(days=1)
    return out


def look(x, path):
    """결과 파일 하나 → (상태, 설명)"""
    s = open(path, encoding="utf-8", errors="replace").read()
    if len(s.strip()) < x.get("최소글자", 100):
        return "주의", "파일은 있는데 내용이 거의 없어요"
    lost = [w for w in x.get("꼭있을말", []) if w not in s]
    if lost:
        return "주의", f"결과에 '{lost[0]}' 부분이 없어요"
    if not x.get("실패말"):
        return "좋음", "결과를 확인했어요"
    hit = [r.strip() for r in s.splitlines() if re.search(x["실패말"], r)]
    rows = [r.strip("|").split("|")[0].strip() for r in hit if r.startswith("|")] or [re.sub(r"[*#>`]", "", r).strip()[:60] for r in hit]  # 표가 있으면 표의 첫 칸(사이트 이름)만
    return ("주의", "못 본 곳: " + ", ".join(dict.fromkeys(rows[:3]))) if rows else ("좋음", "결과를 확인했어요")


def by_file(x, now):
    folder, pat = os.path.split(x["결과파일"])
    folder = os.path.join(ROOT, *folder.split("/"))
    rx = re.compile("^" + re.escape(pat).replace(re.escape("{날짜}"), r"(\d{4}-\d\d-\d\d)") + "$")
    have = {}
    for f in os.listdir(folder) if os.path.isdir(folder) else []:
        m = rx.match(f)
        if m:
            have[m.group(1)] = f
    rel = lambda k: x["결과파일"].rsplit("/", 1)[0] + "/" + have[k]
    past = dues(x, now)
    # 주마다 하는 일은 그 주 안에 했으면 한 것으로 본다
    span = 7 if x.get("요일") else 1
    hit = lambda d: next((k for k in sorted(have, reverse=True) if d <= day(k) < d + datetime.timedelta(days=span)), None)
    dots = []
    for d in reversed(past):
        k = hit(d)
        dots.append({"날": md(d), "상태": look(x, os.path.join(folder, have[k]))[0] if k else "기다림" if x.get("기다림") else "안됨"})
    last = max(have, default=None)
    k = hit(past[0])
    if k:
        st, why = look(x, os.path.join(folder, have[k]))
    elif x.get("기다림"):
        st, why = "기다림", x["기다림"]
    else:
        st, why = "안됨", f"{md(past[0])} 결과가 없어요"
    return {"상태": st, "설명": why, "마지막": last, "파일": rel(last) if last else "", "지난": dots}


def board(now=None):
    now = now or datetime.datetime.now()
    out = []
    if not os.path.exists(LIST):
        자리.save_json(LIST, START)
    for x in json.load(open(LIST, encoding="utf-8-sig"))["목록"]:
        r = {k: x.get(k, "") for k in ("이름", "팀", "언제", "명령", "도움말")}
        try:
            r.update(by_file(x, now))
        except Exception as e:  # 확인을 못 한 것을 좋음으로 보이게 하지 않는다
            r.update({"상태": "주의", "설명": f"확인하지 못했어요: {e}"})
        out.append(r)
    return {"확인시각": now.strftime("%H:%M"), "목록": out}


if __name__ == "__main__":
    print(json.dumps(board(), ensure_ascii=False, indent=1))
