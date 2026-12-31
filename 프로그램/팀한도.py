# 팀별 사용 한도. 팀마다 하루에 AI를 몇 분 쓸 수 있는지 정하고, 다 쓰면 그 팀의 다음 일을 시작하지 않는다.
# 세는 것: 회사 화면의 명령·대화로 AI가 실제로 일한 시간. 기다린 시간은 빼고, 둘이 같이 일하면 둘 다 센다.
# 시간으로 세는 까닭: 클로드·챗GPT·제미나이가 토큰을 알려 주는 방식이 서로 달라서, 셋 다 똑같이 잴 수 있는 것이 시간이다.
# 한도는 메모리/팀별한도.json, 쓴 기록은 AI팀/비서실/작업/프로그램기록/사용기록/<PC>.json (여러 PC를 합쳐서 본다).
import datetime, glob, json, os, re, threading, time
import 자리

LIMITS = os.path.join(자리.SET, "팀별한도.json")
DIR = os.path.join(자리.DATA, "사용기록")
MINE = os.path.join(DIR, 자리.PC + ".json")
START = {"설명": "팀마다 하루에 쓸 수 있는 AI 시간(분). 0은 한도 없음. 팀에 없으면 기본을 쓴다. 회사 화면 🔋에서 바꾼다.",
         "기본": 180, "팀": {"비서실": 0}}  # 비서실은 모든 일을 나누므로 막지 않는다
lock = threading.RLock()
running = {}  # 지금 일하는 AI {번호: (팀, AI, 시작)}


def day(back=0):
    return (datetime.date.today() - datetime.timedelta(days=back)).isoformat()


def read(path, empty):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return empty


def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".새", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(path + ".새", path)  # 쓰다가 꺼져도 앞 판이 남는다


def begin(team, ai):
    k = object()
    with lock:
        running[k] = (team or "비서실", ai, time.monotonic())
    return k


def end(k):
    """AI 한 번이 끝났다. {날짜: {팀: {AI: [초, 횟수]}}} 에 더한다."""
    with lock:
        team, ai, t0 = running.pop(k)
        try:
            data = read(MINE, None)
            if data is None:
                if os.path.exists(MINE):  # 깨진 파일은 옆에 남겨 두고 새로 센다
                    os.replace(MINE, MINE + ".깨짐")
                data = {}
            x = data.setdefault(day(), {}).setdefault(team, {}).setdefault(ai, [0, 0])
            x[0] += round(time.monotonic() - t0)
            x[1] += 1
            write(MINE, data)
        except OSError:
            pass  # 기록을 못 해도 일은 계속한다


def spent(days=1):
    """→ [{팀: {AI: [초, 횟수]}}] 오늘부터 거꾸로 days일. 오늘 것에는 지금 하는 중인 시간도 넣는다."""
    out = [{} for _ in range(days)]
    with lock:
        for p in glob.glob(os.path.join(glob.escape(DIR), "*.json")):
            data = read(p, {})
            for n in range(days):
                for team, ais in data.get(day(n), {}).items():
                    for ai, (sec, cnt) in ais.items():
                        x = out[n].setdefault(team, {}).setdefault(ai, [0, 0])
                        x[0] += sec
                        x[1] += cnt
        for team, ai, t0 in running.values():
            x = out[0].setdefault(team, {}).setdefault(ai, [0, 0])
            x[0] += time.monotonic() - t0
            x[1] += 1
    return out


def limits():
    x = read(LIMITS, START)
    return x if isinstance(x.get("팀"), dict) else START


def limit(team):
    x = limits()
    return int(x["팀"].get(team, x.get("기본", START["기본"])) or 0)


def over(team):
    """이 팀이 오늘 한도를 다 썼으면 한도(분), 아니면 0."""
    n = limit(team)
    return n if n and sum(s for s, _ in spent()[0].get(team, {}).values()) >= n * 60 else 0


def set_limit(team, minutes):
    """team이 비면 기본값. minutes가 None이면 그 팀을 기본값으로 되돌린다."""
    with lock:
        x = json.loads(json.dumps(limits()))
        if not team:
            x["기본"] = minutes or 0
        elif minutes is None:
            x["팀"].pop(team, None)
        else:
            x["팀"][team] = minutes
        write(LIMITS, x)


def board(teams):
    days, x = spent(8), limits()
    mins = lambda ais: sum(s for s, _ in ais.values()) / 60
    rows = []
    for t in dict.fromkeys([*teams, *days[0]]):
        ais = days[0].get(t, {})
        past = [mins(d[t]) for d in days[1:] if d.get(t)]
        rows.append({"이름": t, "분": round(mins(ais), 1), "한도": limit(t), "기본값": t not in x["팀"], "횟수": sum(c for _, c in ais.values()),
                     "AI": {a: round(s / 60, 1) for a, (s, _) in ais.items()}, "평균": round(sum(past) / len(past), 1) if past else None})
    return {"기본": x.get("기본", 0), "팀": rows}
