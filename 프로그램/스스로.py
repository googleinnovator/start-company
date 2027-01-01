# 🌅 스스로 일하기 + 헛돌면 멈추기. 정한 시각에 팀이 깨어나 그 팀 할일목록에서 직원이 할 수 있는 일을 하나씩 이어서 한다.
# 대표님이나 바깥을 기다리는 일은 건드리지 않는다. 보내기·결제는 다른 명령과 똑같이 결재함에서 멈춘다. 처음에는 꺼져 있다.
# 헛돌면 멈추기: 너무 많이 돌거나 잇따라 실패하면 저절로 꺼지고, 대표님이 눌러야만 다시 켜진다. 같은 일을 두 번 해도 안 끝나면 그 일은 세워 둔다.
#   메모리/스스로일하기.json  설정(화면 ⏰에서 바꾼다) · AI팀/비서실/작업/프로그램기록/스스로/<PC>.json  한 일 기록 · AI팀/비서실/작업/프로그램기록/스스로/깨움/  그 시각에 이미 깨웠다는 표시(여러 PC가 두 번 하지 않게)
import datetime, glob, json, os, re, threading
import 자리

CONF = os.path.join(자리.SET, "스스로일하기.json")
DIR = os.path.join(자리.DATA, "스스로")
MINE = os.path.join(DIR, 자리.PC + ".json")
START = {"설명": "정한 시각에 팀이 깨어나 남은 일을 하나씩 한다. 회사 화면 ⏰ 정기 업무에서 바꾼다. 멈춤에 글이 있으면 대표님이 다시 켤 때까지 쉰다.",
         "켜짐": False, "시각": ["10:00"], "팀": [], "멈춤": ""}
MAX6, MAX24, FAILS, TRIES = 20, 40, 3, 2  # 6시간·24시간에 도는 수, 잇따른 실패, 같은 일을 해 보는 횟수
lock = threading.RLock()


def now():
    return datetime.datetime.now()


def read(path, empty):
    try:
        with open(path, encoding="utf-8-sig") as f:
            return json.load(f)
    except (OSError, ValueError):
        return empty


def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".새", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(path + ".새", path)


def conf():
    x = read(CONF, None)
    return {**START, **x} if isinstance(x, dict) else dict(START)


def set_conf(**kw):
    with lock:
        write(CONF, {**conf(), **kw})


def log():
    """모든 PC의 기록, 오래된 것부터. {id, 때, 팀, 일, 결과}"""
    rows = [r for p in glob.glob(os.path.join(glob.escape(DIR), "*.json")) for r in read(p, []) if isinstance(r, dict)]
    return sorted(rows, key=lambda r: r["때"])


def note(i, team, work):
    with lock:
        write(MINE, (read(MINE, []) + [{"id": i, "때": f"{now():%Y-%m-%d %H:%M}", "팀": team, "일": work, "결과": "하는 중"}])[-300:])


def done(i, end):
    with lock:
        rows = read(MINE, [])
        for r in rows:
            if r["id"] == i:
                r["결과"] = end
        write(MINE, rows)
    brake()


def tries(rows, team, work):
    """마지막으로 대표님이 풀어 준 뒤 이 일을 해 본 횟수"""
    since = conf().get("풀어줌", {}).get(work, "")
    return sum(r["팀"] == team and r["일"] == work and r["때"] > since for r in rows)


def brake():
    """헛도는지 본다. 멈춰야 하면 까닭을 적고 끈다."""
    c = conf()
    if c["멈춤"]:
        return c["멈춤"]
    since = c.get("다시켬", "")
    rows = [r for r in log() if r["때"] > since]
    after = lambda h: f"{now() - datetime.timedelta(hours=h):%Y-%m-%d %H:%M}"
    n6, n24 = (sum(r["때"] >= after(h) for r in rows) for h in (6, 24))
    ended = [r["결과"] for r in rows if r["결과"] != "하는 중"][-FAILS:]
    why = (f"6시간 동안 {n6}번 일해서" if n6 >= MAX6 else f"하루 동안 {n24}번 일해서" if n24 >= MAX24 else
           f"{FAILS}번 잇따라 끝내지 못해서" if len(ended) == FAILS and all(e == "일부 실패" for e in ended) else "")
    if why:
        set_conf(멈춤=why + f" 멈췄습니다 ({now():%m-%d %H:%M})")
        return conf()["멈춤"]
    return ""


def can_do(x, team, names):
    """직원이 스스로 할 수 있는 일인가: 기다림의 첫 사람이 우리 팀이나 직원이고, 미루거나 이미 명령한 일이 아니다."""
    first = re.split(r"→|->", str(x.get("기다림") or ""))[0].strip()
    if x.get("상태") or "상시" in str(x.get("일")) or not x.get("일"):
        return False
    return not first or any(first.startswith(n) for n in [team, *names])


def plan(teams, todos):
    """teams {팀: 직원 이름들}, todos {팀: 할 일 목록} → 팀마다 {다음: 지금 할 일, 할수있음: 수, 막힘: [두 번 해도 안 끝난 일]}"""
    rows, out = log(), {}
    for t, names in teams.items():
        ok = [x for x in todos.get(t, []) if can_do(x, t, names)]
        stuck = [x["일"] for x in ok if tries(rows, t, x["일"]) >= TRIES]
        ok = [x for x in ok if x["일"] not in stuck]
        ok.sort(key=lambda x: str(x.get("마감") or "9999"))
        out[t] = {"다음": ok[0]["일"] if ok else "", "할수있음": len(ok), "막힘": stuck}
    return out


def due():
    """지금 깨울 시각이면 그 시각을 맡고 True. 컴퓨터가 늦게 켜져도 한 시간 안이면 깨운다."""
    c, t = conf(), now()
    if not c["켜짐"] or c["멈춤"] or not c["팀"]:
        return False
    for s in c["시각"]:
        try:
            at = datetime.datetime.combine(t.date(), datetime.time.fromisoformat(s))
        except ValueError:
            continue
        if at <= t < at + datetime.timedelta(hours=1):
            p = os.path.join(DIR, "깨움", f"{at:%Y-%m-%d_%H%M}.txt")
            os.makedirs(os.path.dirname(p), exist_ok=True)
            try:
                with open(p, "x", encoding="utf-8") as f:
                    f.write(os.environ.get("COMPUTERNAME") or "PC")
                return True
            except FileExistsError:
                pass
    return False


def order(team, work, folder):
    """→ (명령 글, 직원에게 줄 지시)"""
    return (f"[{team}] {work}\n(🌅 스스로 일하기: 대표님이 지금 시킨 것이 아니라, 정한 시각에 팀이 남은 일을 이어서 하는 것이다.)",
            f"{folder}/할일목록.js 에 있는 이 일 하나만 한다: \"{work}\"\n"
            "1. 어디까지 됐는지 업무일지와 작업 폴더를 먼저 보고, 이어서 한 걸음 나아간다.\n"
            f"2. 실제로 끝난 것이 확인되면 {folder}/할일목록.js 에서 이 줄을 빼고 업무일지에 한 줄 적는다. 덜 끝났으면 어디까지 했는지 업무일지에 적는다.\n"
            "3. 대표님 결정이나 로그인, 자료가 있어야 하면 억지로 하지 말고, 할일목록 이 줄의 기다림을 \"대표님 (무엇이 필요한지)\"로 바꾼다.\n"
            "4. 할 일을 새로 만들지 않는다. 고객에게 보내기, 인터넷에 올리기, 결제, 파일 지우기는 하지 않는다. 메일 초안과 견적서는 결재 상자로 올린다.\n"
            "5. 무엇을 했고 무엇이 남았는지 세 줄 안으로 보고한다.")


def board(teams, todos):
    c = conf()
    return {k: c[k] for k in ("켜짐", "시각", "멈춤")} | {
        "팀": [{"이름": t, "켜짐": t in c["팀"], **p} for t, p in plan(teams, todos).items()], "기록": log()[-8:][::-1]}
