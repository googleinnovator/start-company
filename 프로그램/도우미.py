# AI 회사 도우미: 웹페이지(index.html)의 '명령'을 받아
# 비서가 빠르게 일을 나누고 → 맡은 직원이 자기 두뇌(메모리/두뇌설정.js)로 일한다.
# 명령은 바로 시작하고, 동시에 돌리는 개수는 두뇌설정.js 의 "동시전체"(모두 합쳐, 기본 2개)와 "동시처리"(기본 AI마다 1개)로 정한다. 한 명령 안의 직원들은 앞 사람 결과를 이어받아 차례로 일한다.
# 결과는 대표실 기록(AI팀/비서실/작업/대화기록.js·업무일지.md, 맨 아래 덧붙이기)과 AI팀/비서실/작업/명령기록/ 파일에 남긴다.
# 오류 원문은 대화기록에 쓰지 않고 AI팀/비서실/작업/오류기록.md 에만 남긴다. 한 AI가 실패하면 이 컴퓨터에 깔린 다른 AI가 대신한다.
# 이 PC 안(127.0.0.1)에서 온 요청만 받는다. 켜기: 회사 폴더 맨 위의 서버실행.bat
import concurrent.futures, itertools, json, os, re, signal, subprocess, sys, tempfile, threading, time, datetime, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
BOOT_MTIME = os.path.getmtime(__file__)
sys.path.insert(0, HERE)
import 결재함, 공휴일, 메모리정리, 스스로, 월간기록, 자리, 정기업무, 팀한도  # 같은 폴더의 .py 파일들
from 자리 import sec as SEC
ROOT = 자리.ROOT  # 회사 폴더
WORK = os.path.join(os.path.dirname(자리.DATA), "명령기록")  # 명령마다 한 장
ERRLOG = os.path.join(os.path.dirname(자리.DATA), "오류기록.md")
BRAIN_FILE = os.path.join(자리.SET, "두뇌설정.js")
PORT = 8778
ALLOWED = {"null", "http://localhost:8777", "http://127.0.0.1:8777"}  # file:// 은 "null"
AIS = set(자리.EXE)
BLANK = {"모델": "", "노력": ""}  # 비우면 그 AI 프로그램의 기본 모델로 일한다
SETUP = ("이 회사는 아직 차리는 중이다. `프로그램/AI별안내/%s용/회사차리기.md`를 읽고 그대로 인터뷰한다(이미 답한 것은 메모리/회사설정.js 에 있다). "
         "여기는 회사 화면 안의 대화창이다. 화면 열기와 단추로 묻기(AskUserQuestion)는 하지 않고, 고르는 질문은 1) 2) 번호로 적는다. "
         "대표님이 답할 때마다 먼저 메모리/회사설정.js 를 고쳐 저장하고, 그다음 질문 하나만 말한다. 파일을 고쳤다는 설명은 하지 않는다.\n")
GUIDE_DIR = {"클로드": "클로드", "챗GPT": "코덱스", "제미나이": "안티그래비티"}
def RULES():
    return (f"{자리.company().get('이름') or '이 회사'} 일이다. 너는 회사 화면(웹 서버)이 부른 AI다. 메모리/규칙/회사규칙집.md를 따르되, 회사 화면 열기, 다른 직원 부르기, 대화기록.js 적기는 프로그램이 대신하니 하지 않는다. "
            "회사 폴더 안에서만 일하고, 기존 대화기록·업무일지는 고치지 않는다. "
            "메일·메시지 보내기, 인터넷에 올리기, 파일 지우기, 결제는 하지 말고 '대표님 확인 필요'로 남긴다. "
            "대표님 결정·확정·새 규칙이 나오면 `메모리/팀/<팀 이름>.md`(비서실은 대표실.md)의 '⭐ 중요한 것' 칸 맨 아래에 `- 날짜 · 누가 · 한 줄`로 덧붙인다. "
            "결과 파일은 그 팀의 `작업/` 폴더에 둔다. "
            "할일목록.js 같은 JS 기록에 줄을 덧붙일 땐 앞줄과 새 줄 끝에 쉼표가 있는지 본다. "
            "대화나 일 중에 끝난 것으로 확인된 일은 묻지 말고 그 팀 `작업/할일목록.js`에서 빼고 업무일지에 한 줄 적는다(애매하면 빼지 말고 물어본다). "
            "대표님이 정기 업무를 등록해 달라고 하면 메모리/정기업무.json 의 '설명'대로 목록에 적는다. "
            "결과는 쉬운 한국어로 짧게 보고한다.\n\n")


def WHO():
    return f"너는 {자리.company().get('이름') or '이 회사'}에서 대표님 지시를 받아 팀에 전하는 {자리.sec()}이다."


state = {"running": False, "orders": []}  # orders: 대표님 명령 목록
working = {}                  # 지금 일하는 직원 {고유키: {"직원", "팀", "일", "시각"}}
lock = threading.Lock()       # orders·working 보호
file_lock = threading.Lock()  # 기록 파일 덧붙이기 보호
busy = {"클로드": 0, "제미나이": 0, "챗GPT": 0}  # AI마다 지금 돌고 있는 개수
busy_cv = threading.Condition()
TOTAL = 2                     # 모두 합쳐 한 번에 돌리는 개수의 처음 값. 화면의 "합쳐서"에서 바꾼다
MIN_FREE = 2.0                # 남은 메모리(GB)가 이보다 적으면, 돌던 일이 끝날 때까지 새 일을 미룬다
waits, seq = [], itertools.count(1)  # 자리를 기다리는 일 (명령 차례, 온 차례, AI)

# ── 명령 멈춤과 이어하기. 명령 목록은 PC마다 파일에 적어 둬서 도우미를 껐다 켜도 남는다.
STATE_FILE = os.path.join(자리.DATA, "명령상태", 자리.PC + ".json")
here = threading.local()      # 지금 이 스레드가 하고 있는 명령(here.o)
procs = {}                    # 명령 번호 → 돌고 있는 AI 프로그램들
save_lock = threading.Lock()
SHOW = ("id", "text", "at", "날짜", "상태", "담당", "결재", "검수", "한도", "스스로", "기다림", "크런치")  # 화면에 보내는 것


class Stopped(Exception):
    """대표님이 이 명령을 멈췄다."""


class OverLimit(Stopped):
    """팀이 오늘 한도를 다 썼다. 멈춤과 같이 이어서 할 수 있다."""


def check_stop():
    if (getattr(here, "o", None) or {}).get("멈춤"):
        raise Stopped()


def save_orders():
    with save_lock:
        try:
            for n in range(5):  # 다른 명령이 자기 칸을 적는 순간과 겹치면 다시 읽는다
                try:
                    with lock:
                        text = json.dumps(state["orders"], ensure_ascii=False, indent=1)
                    break
                except RuntimeError:
                    if n == 4:
                        raise
            os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
            with open(STATE_FILE + ".새", "w", encoding="utf-8") as f:
                f.write(text)
            os.replace(STATE_FILE + ".새", STATE_FILE)  # 쓰다가 꺼져도 앞 판이 남는다
        except (OSError, RuntimeError) as e:
            log_error("명령 목록 저장", "도우미", {}, repr(e))


def load_orders():
    """켜질 때 한 번. 하다 만 명령은 '끊김'으로 보여 주기만 하고, 대표님이 ▶ 이어하기를 눌러야 다시 한다."""
    try:
        old = json.load(open(STATE_FILE, encoding="utf-8"))[-30:]
    except FileNotFoundError:
        return
    except (OSError, ValueError) as e:
        return log_error("명령 목록 읽기", "도우미", {}, repr(e))
    for o in old:
        o.pop("멈춤", None)
        if o["상태"] in ("대기", "하는 중", "멈추는 중"):
            o["상태"] = "끊김"
            if o.get("결재"):
                결재함.change(o["결재"], 상태="대기", 메모="고치다가 도우미가 꺼졌습니다. 명령 창에서 이어하기를 눌러 주십시오.")
    state["orders"] = old
    save_orders()


def still_running():
    state["running"] = any(x["상태"] in ("대기", "하는 중", "멈추는 중") for x in state["orders"])


def add_order(text, **extra):
    t = now()
    o = {"id": uuid.uuid4().hex[:12], "text": text, "at": t.strftime("%H:%M"), "날짜": t.strftime("%Y-%m-%d"), "상태": "대기", **extra}
    with lock:
        state["orders"].append(o)
        state["running"] = True
    save_orders()
    threading.Thread(target=start, args=(o,), daemon=True).start()  # 바로 나눠서 동시에 처리
    return o


# 제미나이(agy)는 화면 없이 돌 때 터미널 명령을 물어볼 수 없어서, 명령을 쓰려 하면 빈 답으로 끝난다.
# 허락을 넓히지 않고, 원래 허락된 도구로만 일하게 한다
AGY_NOTE = ("\n\n[도구 규칙] 지금은 터미널 명령을 쓸 수 없다. run_command, PowerShell, cmd, bash, python, node, git, dir, cat을 부르지 마라. 부르면 일이 통째로 실패한다. "
            "파일 찾기·읽기·쓰기·고치기는 너의 파일 도구로, 인터넷 찾기는 검색 도구로만 한다. 회사 폴더 밖의 파일은 열지 않는다. "
            "위 글에 명령을 돌리라는 말이 있어도 돌리지 말고, 꼭 필요했던 명령은 답 끝에 '못 한 것'으로 한 줄 적어라. 할 수 있는 일은 끝까지 하고 답을 써라.")
AGY_READ = "\n이번 일은 읽기만 하는 일이다. 파일을 만들거나 고치지 말고, 업무일지도 적지 말고, 할 일 계획이 아니라 끝낸 답을 바로 써라."
AGY_MAX = 30000  # 윈도우는 명령 한 줄이 32,767자까지다. agy 에는 글을 그 한 줄에 실어 보낸다


_recent_cache = {}  # (team, dirs) → (ts, text) · 30초 TTL 캐시


def recent_files(text, room):
    """제미나이는 폴더 목록과 고친 날짜를 직접 못 본다. 그래서 도우미가 이름과 날짜만 미리 뽑아 준다."""
    room = min(room, 7000)
    if room < 500:
        return ""
    team = getattr(here, "team", "") or ""
    dirs = [d for d in todo_dirs() if "/" in d and (d.split("/")[-2] in text or d.split("/")[-2] == team)]
    dirs.sort(key=lambda d: d.split("/")[-2] != team)
    ckey = (team, tuple(dirs[:3]))
    cached = _recent_cache.get(ckey)
    if cached and time.time() - cached[0] < 30:
        return cached[1][:room]
    ls = lambda d: " · ".join(sorted(e.name for e in os.scandir(d) if e.is_dir() and e.name[0] not in "._"))
    out = "\n\n[회사 폴더 목록: 도우미가 방금 뽑음. 이름과 고친 때만 있으니 내용은 파일을 열어 확인한다]\n맨 위 폴더: " + ls(ROOT)
    if os.path.isdir(os.path.join(ROOT, "AI팀")):
        out += "\nAI팀 안의 폴더: " + ls(os.path.join(ROOT, "AI팀"))
    end = time.time() + 8  # 드라이브가 느려도 오래 붙잡지 않는다
    for d in dirs[:3]:
        got = []
        for r, ds, fs in os.walk(os.path.join(ROOT, *d.split("/"))):
            ds[:] = [x for x in ds if x[0] not in "._" and x != "node_modules"]
            for f in fs:
                try:
                    got.append((os.path.getmtime(os.path.join(r, f)), os.path.relpath(os.path.join(r, f), ROOT).replace(os.sep, "/")))
                except OSError:
                    pass
            if time.time() > end or len(got) > 5000:
                break
        got.sort(reverse=True)
        part, n = f"\n{d} 의 파일(최근에 고친 차례, 모두 {len(got)}개" + (" 이상" if time.time() > end or len(got) > 5000 else "") + ")", 0
        for t, f in got:
            line = f"\n- {datetime.datetime.fromtimestamp(t):%Y-%m-%d %H:%M} {f}"
            if n >= 60 or len(part) + len(line) > room // len(dirs[:3]) - 200:
                break
            part, n = part + line, n + 1
        out += part + (f"\n- (더 오래된 {len(got) - n}개는 줄임)" if n < len(got) else "")
    if len(_recent_cache) > 20:
        _recent_cache.clear()
    _recent_cache[ckey] = (time.time(), out)
    return out[:room]


AGY_DENIED = re.compile(r'required the "\w+" permission')

# AI 프로그램은 낮은 순위로 켠다. 대표님이 쓰는 프로그램이 먼저 움직인다
QUIET = {"creationflags": subprocess.BELOW_NORMAL_PRIORITY_CLASS} if os.name == "nt" else {"start_new_session": True}


def kill(p):
    """AI 프로그램과 그 아래 딸린 프로그램까지 끈다. 우리가 켠 것만."""
    if p.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], capture_output=True)
    else:
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except OSError:
            pass


def stop_order(i):
    with lock:
        o = next((x for x in state["orders"] if x.get("id") == i), None)
        if not o or o["상태"] not in ("대기", "하는 중"):
            return "이미 끝났거나 멈춘 명령입니다"
        o["멈춤"], o["상태"] = True, "멈추는 중"
        mine = list(procs.get(i, ()))
    for p in mine:
        kill(p)
    with busy_cv:  # 자리를 기다리던 것도 깨운다
        busy_cv.notify_all()
    return ""


def resume_order(i):
    with lock:
        o = next((x for x in state["orders"] if x.get("id") == i), None)
        if not o or o["상태"] not in ("멈춤", "끊김"):
            return "이어서 할 명령이 아닙니다"
        if o.get("결재"):
            x = 결재함.load(o["결재"])
            if not x or x["상태"] != "대기" or x["판"] != o.get("판"):
                return "결재함에서 이미 처리한 건이라 이어서 고치지 않습니다"
            결재함.change(o["결재"], 상태="고치는중", 메모="")
        o.pop("멈춤", None)
        if o.pop("한도", None):  # 한도로 멈춘 명령을 대표님이 이어하면, 이 명령만 한도를 넘겨도 된다
            o["한도넘김"] = True
        o["상태"], o["이어서"] = "대기", True
        state["running"] = True
    save_orders()
    threading.Thread(target=start, args=(o,), daemon=True).start()
    return ""


def free_gb():
    """지금 남은 메모리(GB). 알 수 없으면 None."""
    try:
        if os.name == "nt":
            import ctypes
            m = (ctypes.c_uint64 * 8)()  # MEMORYSTATUSEX 64바이트: 앞 4바이트가 크기, 세 번째 칸이 남은 메모리
            m[0] = 64
            return m[2] / 2**30 if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)) else None
        return os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE") / 2**30
    except Exception:
        return None


def take_slot(key, o):
    """자리가 날 때까지 기다렸다가 한 자리를 잡는다. 먼저 시작한 명령이 먼저다. 이어하기를 여러 개 눌러도 같은 줄에 선다."""
    me = (o.get("차례", 0), next(seq), key)
    with busy_cv:
        waits.append(me)
        try:
            while True:
                check_stop()
                try:
                    b = read_brain()
                    each, total = b.get("동시처리") or {}, max(1, int(b.get("동시전체", TOTAL)))
                    room = {k: busy[k] < max(1, int(each.get(k, 1))) for k in busy}
                except Exception:
                    total, room = 1, {k: not busy[k] for k in busy}
                on = sum(busy.values())
                if on < total and room[key] and not any(w < me and room[w[2]] for w in waits):
                    free = free_gb() if on else None  # 아무것도 안 돌 때는 메모리가 적어도 하나는 한다
                    if free is None or free >= MIN_FREE:
                        break
                    why_wait = "컴퓨터 메모리가 부족해서 앞일이 끝나기를 기다립니다"
                else:
                    why_wait = "앞일이 끝나기를 기다립니다"
                if o and not procs.get(o.get("id")):
                    o["기다림"] = why_wait
                busy_cv.wait(10)
            busy[key] += 1
        finally:
            waits.remove(me)
            o.pop("기다림", None)
            busy_cv.notify_all()


def now():
    return datetime.datetime.now()


HEAD = """// 직원 두뇌 설정. 회사 화면의 🧠 두뇌 바꾸기에서 바꾼다. 모델과 노력을 비우면 그 AI 프로그램의 기본값을 쓴다.
// 정하는 차례: 직원 > 팀기본값 > 역할규칙 > 회사기본값. 역할규칙 예: {"말": "코딩|개발", "ai": "챗GPT", "모델": "", "노력": ""}
"""


_brain_cache = {"sig": None, "raw": None}
_staff_cache = {"sig": None, "data": None}


def read_brain():
    try:
        st = os.stat(BRAIN_FILE)
        sig = (st.st_mtime_ns, st.st_size)
    except OSError:
        sig = None
    if sig is not None and _brain_cache["sig"] == sig and _brain_cache["raw"] is not None:
        return json.loads(_brain_cache["raw"])
    try:
        b = 자리.js_load(BRAIN_FILE, "BRAIN", {}) or {}
    except ValueError as e:
        log_error("두뇌 설정 읽기", "도우미", {}, str(e))
        b = {}
    b = {"동시처리": {a: 1 for a in 자리.EXE}, "팀기본값": {}, "역할규칙": [], "직원": {}, **b}
    if not b.get("회사기본값"):  # 아직 고르지 않았으면 이 컴퓨터에 깔린 AI를 쓴다
        b["회사기본값"] = {"ai": (자리.installed() or ["클로드"])[0], **BLANK, "자동": True}
    if sig is not None:
        _brain_cache.update(sig=sig, raw=json.dumps(b, ensure_ascii=False))
    return b


def save_brain(brain):
    if brain.get("회사기본값", {}).get("자동"):
        brain = {k: v for k, v in brain.items() if k != "회사기본값"}
    os.makedirs(자리.SET, exist_ok=True)
    with open(BRAIN_FILE, "w", encoding="utf-8") as f:
        f.write(HEAD + "window.BRAIN = " + json.dumps(brain, ensure_ascii=False, indent=1) + ";\n")
    _brain_cache["sig"] = None


def staff():
    cfg = os.path.join(자리.SET, "회사설정.js")
    try:
        st = os.stat(cfg)
        sig = (st.st_mtime_ns, st.st_size)
    except OSError:
        sig = None
    if sig is not None and _staff_cache["sig"] == sig and _staff_cache["data"] is not None:
        return dict(_staff_cache["data"])
    data = 자리.staff()
    if sig is not None:
        _staff_cache.update(sig=sig, data=data)
    return dict(data)


def resolve(brain, name, team, role):
    """직원 두뇌 정하기: 직접 > 팀기본값 > 역할규칙 > 회사기본값"""
    if name in brain.get("직원", {}):
        return brain["직원"][name]
    if brain.get("팀기본값", {}).get(team):  # 팀에 정한 것은 역할규칙보다 먼저
        return brain["팀기본값"][team]
    for r in brain.get("역할규칙", []):
        if re.search(r["말"], role or ""):
            return r
    return brain["회사기본값"]


def append_before_end(path, line):
    """JS 배열 파일 맨 끝 '];' 바로 앞에 한 줄 덧붙인다(기존 줄은 그대로)."""
    with file_lock:
        if not os.path.exists(path):
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                f.write("window.CHAT_LOG = [\n];\n")
        with open(path, encoding="utf-8") as f:
            s = f.read()
        i = s.rstrip().rfind("];")
        head = s[:i].rstrip()
        last = head.splitlines()[-1].strip() if head else ""
        if head and head[-1] not in ",[" and not last.startswith("//"):
            head += ","  # 앞줄 쉼표가 빠졌으면 넣는다 (다른 도구가 쉼표 없이 덧붙인 경우, 2026-12-09)
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(head + "\n" + line + "\n" + s[i:])
        js_ok(path)


def js_ok(path):
    """덧붙인 기록 파일이 제대로 읽히는지 본다. 틀리면 오류기록에 남긴다."""
    try:
        자리.js_load(path, "CHAT_LOG")
        return True
    except ValueError as e:
        with open(ERRLOG, "a", encoding="utf-8") as f:
            f.write(f"\n## {now():%Y-%m-%d %H:%M} 기록 파일을 읽지 못함\n{e}\n")
        return False


def append_text(path, text):
    with file_lock:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "a", encoding="utf-8") as f:
            f.write(text)


def log_chat(work, who, to, kind, msg, **extra):
    """종류: 평소엔 "전화"(건물 화면에서 걷지 않음). 중요한 최종 보고만 "보고"(비서가 대표실로 걸어옴)."""
    t = now()
    row = {"날짜": t.strftime("%Y-%m-%d"), "시각": t.strftime("%H:%M"), "일": work,
           "누가": who, "누구에게": to, "종류": kind, "말": msg[:400], **extra}
    append_before_end(자리.path(자리.boss_dir() + "/대화기록.js"), "  " + json.dumps(row, ensure_ascii=False) + ",")


def log_error(title, who, b, msg):
    append_text(ERRLOG, f"\n## {now():%Y-%m-%d %H:%M} · {title}\n- {who} [{brain_label(b)}]\n```\n{msg[-1500:]}\n```\n")


def brain_label(b):
    return " · ".join(x for x in (b.get("ai"), b.get("모델"), b.get("노력")) if x)


CODEX_WRITES = not 자리.cloud_drive()  # 구글 드라이브 폴더에서는 코덱스가 파일을 못 쓴다. 그때는 다른 AI가 대신 저장한다

# 카카오 PlayMCP의 조회 도구만 허용(카톡 발송은 차단)
PLAY = [f"mcp__claude_ai_PlayMCP__{x}-*" for x in ("KakaoMap", "koreaRail", "koreaProcurement", "YouTubeData", "koreaStock", "hiddenBenefit", "moneyfit", "youthjupjup")]
# 구글 시트·드라이브·문서·슬라이드 읽기/쓰기 허용. 삭제·공유·시트 일괄지우기·메일 발송은 계속 차단.
GWS_TOOLS = {
    "구글시트": (
        ["mcp__claude_ai_Google_Sheets__get_spreadsheet", "mcp__claude_ai_Google_Sheets__get_values"],
        ["mcp__claude_ai_Google_Sheets__append_values", "mcp__claude_ai_Google_Sheets__update_values",
         "mcp__claude_ai_Google_Sheets__update_formulas", "mcp__claude_ai_Google_Sheets__update_spreadsheet",
         "mcp__claude_ai_Google_Sheets__insert_dimension", "mcp__claude_ai_Google_Sheets__copy_sheet_to_another_spreadsheet"],
        "gsheets",
    ),
    "구글드라이브": (
        ["mcp__claude_ai_Google_Drive__search_files", "mcp__claude_ai_Google_Drive__get_file_metadata",
         "mcp__claude_ai_Google_Drive__get_file_permissions", "mcp__claude_ai_Google_Drive__list_recent_files",
         "mcp__claude_ai_Google_Drive__list_shared_drives", "mcp__claude_ai_Google_Drive__read_file_content",
         "mcp__claude_ai_Google_Drive__download_file_content"],
        ["mcp__claude_ai_Google_Drive__create_file", "mcp__claude_ai_Google_Drive__copy_file",
         "mcp__claude_ai_Google_Drive__update_file"],
        "gdrive",
    ),
    "구글문서": (
        ["mcp__claude_ai_Google_Docs__read_doc"],
        ["mcp__claude_ai_Google_Docs__update_doc"],
        "gdocs",
    ),
    "구글슬라이드": (
        ["mcp__claude_ai_Google_Slides__read_presentation", "mcp__claude_ai_Google_Slides__read_slide_page"],
        ["mcp__claude_ai_Google_Slides__update_presentation"],
        "gslides",
    ),
}
# 처음에는 모두 꺼 둔다. 쓰는 사람이 🔧 기능·권한에서 직접 켠다
DEFAULT_FEATURES = {
    "구글시트": False,
    "구글드라이브": False,
    "구글문서": False,
    "구글슬라이드": False,
    "제미나이_구글CLI": False,
    "제미나이_스웜": True,
    "챗GPT_구글자동위임": False,
    "카카오조회": False,
}
GWS_MENTION = re.compile(r"(docs|sheets|drive)\.google\.com|구글\s?(시트|드라이브|문서|슬라이드|스프레드시트)")
NO_SEND = [
    "--disallowedTools",
    "mcp__claude_ai_PlayMCP__KakaotalkChat-MemoChat",
    "mcp__claude_ai_Gmail__send_message", "mcp__claude_ai_Gmail__reply", "mcp__claude_ai_Gmail__forward",
    "mcp__claude_ai_Google_Drive__trash_file", "mcp__claude_ai_Google_Drive__share_file",
    "mcp__claude_ai_Google_Sheets__batch_clear_values",
]


def features(brain=None):
    """두뇌설정.js 의 기능·권한 설정(없으면 기본값). 서버 재시작 없이 바로 반영된다."""
    try:
        b = brain if isinstance(brain, dict) else read_brain()
    except Exception:
        b = {}
    saved = b.get("기능") if isinstance(b.get("기능"), dict) else {}
    return {k: bool(saved.get(k, v)) for k, v in DEFAULT_FEATURES.items()}


def claude_extra_tools(plan_only, feat):
    """현재 켜진 기능에 맞는 클로드 허용 도구 목록."""
    out = []
    for k, (rd, wr, _) in GWS_TOOLS.items():
        if feat.get(k):
            out += rd if plan_only else rd + wr
    if not plan_only and feat.get("카카오조회"):
        out += PLAY
    return out


def agy_gws_clis(feat):
    """제미나이(agy) 배경 모드에서 허용할 구글 CLI 목록."""
    if not feat.get("제미나이_구글CLI"):
        return []
    return [cli for k, (_, _, cli) in GWS_TOOLS.items() if feat.get(k)]


def run(b, prompt, plan_only=False, again=False):
    """두뇌 b(ai·모델·노력)로 프롬프트를 실행한다. (성공 여부, 답 또는 오류 원문)"""
    feat = features()
    ai, model, effort = b.get("ai"), b.get("모델"), b.get("노력")
    orig = prompt
    # 챗GPT(codex)는 구글 시트·드라이브 쓰기가 필요한 일은 클로드가 깔려 있으면 자동 위임한다
    if ai == "챗GPT" and not plan_only and feat.get("챗GPT_구글자동위임") and GWS_MENTION.search(orig) and 자리.exe("클로드"):
        return run({"ai": "클로드", **BLANK}, orig, plan_only=plan_only, again=again)
    prompt += 공휴일.line()
    stdin = prompt
    if ai == "제미나이":
        # 제미나이는 Antigravity CLI(agy). 프롬프트는 -p 로 넘긴다.
        gclis = agy_gws_clis(feat)
        gcli_note = (f" 단, 구글 작업용 명령({', '.join(gclis)})은 허용되어 있으니 구글 시트·드라이브·문서·슬라이드 읽기/쓰기에 직접 써도 된다." if gclis and not again else "")
        prompt += AGY_NOTE + gcli_note + (" 방금 이 규칙을 어겨서 실패했다. 이번에는 터미널을 절대 부르지 마라." if again else "")
        o = getattr(here, "o", None) or {}
        read = getattr(here, "read", False)
        prompt += AGY_READ if read else ""
        try:
            prompt += recent_files(o.get("text", "") + orig[-1500:], AGY_MAX - len(prompt))
        except OSError:
            pass  # 목록이 없어도 일은 한다
        if len(prompt) > AGY_MAX:
            return False, "글이 너무 길어서 제미나이에 한 번에 줄 수 없음"
        cmd = ["agy", "-p", prompt, "--mode", "plan" if plan_only or read else "accept-edits", "--print-timeout", "30m"]
        if gclis and not again:
            cmd += ["--settings", json.dumps({"permissions": {"allow": [f"command({c}*)" for c in gclis]}}, ensure_ascii=False)]
        if model: cmd += ["--model", model]
        if effort and not re.search(r"(?:-(low|medium|high|xhigh)$|orchestrator)", model or ""):  # 모델 이름에 노력이나 orchestrator가 들어 있으면 --effort를 주지 않는다
            cmd += ["--effort", effort]
        stdin = None
    elif ai == "챗GPT":
        # 보안 칸막이는 끄지 않는다. 회사 폴더 안에만 쓸 수 있다.
        cmd = ["codex", "exec", "--skip-git-repo-check", "-s", "workspace-write" if CODEX_WRITES and not plan_only else "read-only"]
        if model: cmd += ["-m", model]
        if effort: cmd += ["-c", f"model_reasoning_effort={effort}"]
        cmd += ["-"]
    else:
        cmd = ["claude", "-p", "--permission-mode", "plan" if plan_only else "acceptEdits"]
        extra = claude_extra_tools(plan_only, feat)
        if plan_only:
            if extra:
                cmd += ["--allowedTools"] + extra
        else:  # 회사 폴더 안 쓰기·고치기와 검색만 허락한다
            cmd += ["--allowedTools", "Write(/**)", "Edit(/**)", "MultiEdit(/**)", "WebSearch", "WebFetch"] + extra
        cmd += NO_SEND
        if model: cmd += ["--model", model]
        if effort: cmd += ["--effort", effort]
    key = ai if ai in busy else "클로드"
    exe = 자리.exe(key)
    if not exe:
        return False, f"{key} 프로그램이 이 PC에 없음"
    o = getattr(here, "o", None) or {}
    take_slot(key, o)
    p, used = None, 팀한도.begin(getattr(here, "team", ""), key)
    try:
        p = subprocess.Popen([exe] + cmd[1:], stdin=subprocess.PIPE if stdin is not None else None, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                             text=True, encoding="utf-8", errors="replace", **QUIET)
        with lock:
            procs.setdefault(o.get("id"), set()).add(p)
        if o.get("멈춤"):  # 켜는 사이에 멈춤을 눌렀으면
            kill(p)
        stdout, stderr = p.communicate(stdin, timeout=1800)
    except subprocess.TimeoutExpired:
        kill(p)
        p.communicate()
        return False, "30분 넘게 걸려 멈춤"
    finally:
        팀한도.end(used)
        with lock:
            procs.get(o.get("id"), set()).discard(p)
        with busy_cv:
            busy[key] -= 1
            busy_cv.notify_all()
    check_stop()
    out = (stdout or "").strip()
    if ai == "제미나이" and not out and not again and AGY_DENIED.search(stderr or ""):  # 명령을 쓰려다 막혔으면 한 번만 다시
        return run(b, orig, plan_only, True)
    if p.returncode != 0 or not out:  # 빈 답도 실패로 본다(agy가 가끔 빈 답을 줌)
        return False, (out + "\n" + (stderr or "").strip()[-1500:]).strip() or f"빈 답 (코드 {p.returncode})"
    return True, out


def left(ai):
    """그 AI의 남은 사용량 %(가장 적은 칸). 모르면 100. 프로그램이 이 PC에 없으면 0(대신 고르지 않게, 2026-12-08)."""
    if not 자리.exe(ai):
        return 0
    try:  # 두뇌설정.js "쉼": {"제미나이": "2026-12-13 09:30"} — 그 시각 전까지는 다 쓴 것으로 보고 다른 AI로 돌린다
        until = (read_brain().get("쉼") or {}).get(ai)
        if until and datetime.datetime.now() < datetime.datetime.strptime(until, "%Y-%m-%d %H:%M"):
            return 0
    except Exception:
        pass
    try:
        return min([x["남은%"] for x in (usage() or {}).get(ai, []) if "남은%" in x] or [100])
    except Exception:
        return 100


def pick(b):
    """이 컴퓨터에 없거나 사용량이 10% 아래로 떨어진 AI 대신 여유 있는 AI를 고른다."""
    return b if left(b.get("ai")) >= 10 else next(others(b, False), b)


# AI가 파일을 못 열었다고 답하면 실패로 보고 다른 AI로 다시 한다
CANT_OPEN = re.compile(r"(파일[을이]? ?(열지|읽지) 못|열리지 않|(열|읽을) 수 없|원본 확인을 맡|CreateProcess|액세스가 거부)")


def others(b, write):
    """b 대신 쓸 AI를 차례로(깔린 것만). 여유가 20% 아래면 맨 뒤로, 5% 이하면 뺀다. write=True 면 파일을 못 쓰는 AI는 뺀다."""
    low = []
    for ai in 자리.installed():
        if ai == b.get("ai") or (write and ai == "챗GPT" and not CODEX_WRITES):
            continue
        n = left(ai)
        if n >= 20:
            yield {"ai": ai, **BLANK}
        elif n > 5:
            low.append({"ai": ai, **BLANK})
    yield from low


def run_safe(title, who, b, prompt, plan_only=False, write=False, for_codex=""):
    """설정된 두뇌가 실패하거나 '파일을 못 연다'고 답하면 깔려 있는 다른 AI로 바꿔 다시 한다.
    for_codex: 챗GPT가 맡을 때만 덧붙일 말. 바꿔서 답하면 대화창에 한 줄 알린다. (성공 여부, 답, 실제 쓴 두뇌)"""
    out = ""
    for n, cur in enumerate(itertools.chain([b], others(b, write))):
        ok, out = run(cur, prompt + (for_codex if cur.get("ai") == "챗GPT" and not CODEX_WRITES else ""), plan_only)
        if ok and CANT_OPEN.search(out[:3000]):
            ok, out = False, "파일을 못 열었다고 답함: " + out[:500]
        if ok:
            if n:
                log_chat(title, SEC(), "대표", "전화", f"{who} 일은 {brain_label(b)}로 못 해서 {brain_label(cur)}로 바꿔 답했습니다.")
            return True, out, cur
        log_error(title, who + (f"({cur['ai']} 대신)" if n else ""), cur, out)
    return False, out, b


def why(err):
    """오류 원문을 대표님이 알아들을 한 줄로 (원문은 오류기록에만). 실패해도 대답은 꼭 한다."""
    if "Not logged in" in err or "/login" in err:
        return "AI 프로그램 로그인이 풀려 있습니다. 화면의 🧠 두뇌 바꾸기에서 로그인하는 방법을 볼 수 있습니다."
    if err == "저장할 AI가 없음":
        return "챗GPT가 내용은 다 썼는데 파일에 저장할 다른 AI가 없습니다. 쓴 내용은 AI팀/비서실/작업/명령기록/ 폴더의 오늘 기록에 있습니다."
    if "프로그램이 이 PC에 없음" in err:
        return "일할 AI 프로그램이 이 컴퓨터에 없습니다. 화면의 🧠 두뇌 바꾸기에서 설치하는 방법을 볼 수 있습니다."
    return "AI가 답을 못 줬습니다. 자세한 내용은 AI팀/비서실/작업/오류기록.md 에 있습니다."


def attach(paths):
    """파일을 직접 못 여는 AI에게 필요한 파일 내용을 붙여 준다."""
    out = ""
    for rel in (paths or [])[:5]:
        fp = os.path.normpath(자리.path(rel))
        if not fp.startswith(ROOT) or not os.path.isfile(fp):
            continue
        try:
            txt = open(fp, encoding="utf-8", errors="replace").read()
        except Exception:
            continue
        out += f"\n\n=== 파일: {rel} ===\n{txt[:200000]}"
    return ("\n\n[참고 파일 내용]" + out) if out else ""


_mem_lock = threading.Lock()
_mem_again = False


def memory_rebuild():  # 메모리/(회사 위키)의 남은 일·최근 기록 칸을 다시 채운다. 중복 호출은 합쳐서 1번만 돌린다.
    global _mem_again
    if not _mem_lock.acquire(blocking=False):
        _mem_again = True
        return
    try:
        while True:
            _mem_again = False
            try:
                with file_lock:
                    메모리정리.main()
            except Exception as e:
                log_error("메모리 정리", "도우미", {}, repr(e))
            if not _mem_again:
                break
    finally:
        _mem_lock.release()


def memory_add(src, m):  # 회사 화면 🧠 단추: 대화 한 줄을 그 팀 메모리 ⭐ 칸 맨 아래에 덧붙인다
    team = 자리.work_dirs().get(str(src).replace("\\", "/"))
    if not team:
        return "팀을 모르겠습니다"
    said = re.sub(r"\s+", " ", str(m.get("말", "")))[:600]
    with file_lock:
        메모리정리.star(team, f"- {m.get('날짜', '')} {m.get('시각', '')} · {m.get('누가', '')} → {m.get('누구에게', '')} · {said} (🧠 대표님이 메모리로 보냄)")
    return None


# ── 보고 전 검수: 일한 AI와 다른 AI가 금액·날짜·받는 사람을 원본과 맞춰 본다
MONEY = re.compile(r"\d[\d,.]*\s*(?:원|만\s?원|천\s?원|억)|[₩$]\s?\d")
DUE = re.compile(r"(?:마감|기한|까지|납부|제출|만료|개찰).{0,25}\d{1,2}\s?(?:월|/|-)\s?\d{1,2}|\d{1,2}\s?(?:월|/|-)\s?\d{1,2}.{0,15}(?:마감|기한|까지|납부|제출|만료|개찰)")


def need_check(text):
    return bool(결재함.BLOCK.search(text) or MONEY.search(text) or 결재함.MAIL.search(text) or DUE.search(text))


def review(title, order, text, author_ai, files):
    """→ {결과: 통과|틀림|일부 확인 못 함|검수 못 함, 누가, 줄: [...]}. 판정은 AI의 말이 아니라 항목별 대조 결과로 정한다."""
    ask = (RULES() + "너는 검수 담당이다. 파일을 고치지 않는다. 아래 글을 쓴 사람은 다른 AI다. 글에 나온 금액(합계·부가세 계산 포함), 날짜·기한, 받는 사람 이름과 주소를 하나씩 원본과 맞춰 본다. "
           "원본은 대표님 명령에 적힌 말과 회사 폴더의 파일이다. 글 자신이나 같은 초안을 저장한 파일은 원본이 아니다. 원본을 찾지 못하면 맞다고 하지 말고 \"확인못함\"으로 적는다. 말투나 디자인은 보지 않는다.\n"
           '금액·날짜·받는 사람이 없으면 빈 목록을 준다. JSON 한 개만 출력: {"확인":[{"항목":"금액|날짜|받는사람","글":"글에 쓴 값","원본":"원본 값","출처":"파일 경로 또는 대표님 명령","판정":"맞음|틀림|확인못함"}]}\n\n'
           f"[대표님 명령]\n{order}\n\n[참고할 파일]\n" + ("\n".join(map(str, files)) or "(적힌 것 없음. 직접 찾는다)") + f"\n\n[검수할 글]\n{text[:30000]}")
    for b in others({"ai": author_ai}, False):
        ok, out = run(b, ask + (attach(files) if b["ai"] == "챗GPT" and not CODEX_WRITES else ""), plan_only=True)
        try:
            rows = json.loads(re.search(r"\{.*\}", out, re.S).group(0))["확인"] if ok else None
            rows = [{k: str(x.get(k, ""))[:200] for k in ("항목", "글", "원본", "출처", "판정")} for x in rows]
        except (AttributeError, ValueError, KeyError, TypeError):
            rows = None
        if rows is None:
            log_error(title, "검수", b, out)
            continue
        for x in rows:  # 정해진 말이 아니거나 출처가 없는 "맞음"은 믿지 않는다
            if x["판정"] not in ("맞음", "틀림") or (x["판정"] == "맞음" and not x["출처"].strip()):
                x["판정"] = "확인못함"
        got = {x["판정"] for x in rows}
        res = "틀림" if "틀림" in got else "일부 확인 못 함" if "확인못함" in got or not rows else "통과"
        return {"결과": res, "누가": b["ai"], "줄": rows}
    return {"결과": "검수 못 함", "누가": "", "줄": []}


def review_line(c):
    bad = [f"{x['항목']} '{x['글']}'" + (f" (원본 {x['원본']})" if x["판정"] == "틀림" and x["원본"] else "") for x in c["줄"] if x["판정"] == ("틀림" if c["결과"] == "틀림" else "확인못함")]
    return {"통과": f"🔍 검수 통과: {c['누가']}가 금액·날짜·받는 사람 {len(c['줄'])}가지를 원본과 맞춰 봤습니다.",
            "틀림": "🔍 검수에서 안 맞는 곳이 있습니다: " + ", ".join(bad[:5]),
            "일부 확인 못 함": "🔍 원본을 찾지 못해 확인하지 못한 것이 있습니다" + (": " + ", ".join(bad[:5]) if bad else "."),
            "검수 못 함": "🔍 검수할 다른 AI가 지금 안 돼서 검수하지 못했습니다. 금액과 날짜를 직접 확인해 주십시오."}[c["결과"]]


def team_work(team):
    """팀 이름 → 그 팀 작업 폴더(회사 폴더 기준)"""
    return next((d for d, t in 자리.work_dirs().items() if t == team), 자리.boss_dir())


def approve(i, ver, act, words):
    """결재함 처리. 어떤 처리도 고객에게 보내지 않는다. 오류 문장 또는 ""."""
    go = {"승인": (("대기",), "준비완료"), "반려": (("대기",), "고치는중"), "보냄": (("준비완료",), "보냄"),
          "내림": (("대기", "준비완료"), "내림"), "완료": (("대기", "준비완료"), "완료"), "되돌리기": (("준비완료", "보냄", "내림", "완료"), "대기")}
    if act not in go:
        return "모르는 처리입니다"
    if act == "반려" and not words:
        return "돌려보내는 이유를 적어 주십시오"
    with 결재함.lock:
        x = 결재함.load(i)
        if not x:
            return "없는 건입니다"
        if x["상태"] not in go[act][0] or x["판"] != ver:
            return "그사이 바뀌었습니다. 새 내용을 보고 다시 눌러 주십시오"
        x = 결재함.change(i, 상태=go[act][1], 처리때=결재함.stamp(), 메모="", **({"반려": words} if act == "반려" else {"완료메모": words if act == "완료" else ""}))
    if act == "반려":
        결재함.add_reason(x, words)
        who = x.get("직원") if x.get("직원") in staff() else SEC()
        box = f"종류: {x['종류']}\n제목: {x['제목']}\n받는사람: {x.get('받는사람', '')}\n금액: {x.get('금액', '')}\n파일: {', '.join(x.get('파일') or [])}\n근거: {', '.join(x.get('근거') or [])}\n내용:\n{x['내용']}"
        add_order(f"{x['종류']} 「{x['제목']}」을 고쳐 주세요.\n이유: {words}", 결재=i, 판=x["판"], 계획={"계획": "대표님이 돌려보낸 초안을 고친다", "일": [{
            "직원": who, "파일": (x.get("근거") or []) + (x.get("파일") or []),
            "일": "아래 초안을 대표님 이유대로 고쳐서 [[결재]] 상자 하나로 다시 낸다. 제목은 되도록 그대로 두고, 이유와 상관없는 곳은 바꾸지 않는다. 초안을 저장한 파일이 있으면 그 파일도 같이 고친다.\n\n" + box}]})
    mark = {"승인": "👍 승인 → 보낼 준비 완료(아직 보내지 않음)", "반려": f"↩ 돌려보냄: {words}", "보냄": "✅ 대표님이 직접 보냄", "내림": "⛔ 안 쓰기로 함", "완료": "☑ 이미 완료한 일로 끝냄" + (f": {words}" if words else ""), "되돌리기": "결재 대기로 되돌림"}[act]
    log_chat("결재함", "대표", SEC(), "전화", f"{x['종류']} 「{x['제목']}」 {mark}")
    todo_diary(team_work(x.get("팀", "")), [f"결재함 {x['종류']} 「{x['제목']}」 {mark}"])
    return ""


def run_crunch_slices(slices, worker_fn, max_workers=3):
    """🔥 크런치 모드: 임시 알바 조각(2~3개)을 ThreadPoolExecutor로 병렬 실행하고 원래 순서대로 결과를 돌려준다."""
    if not slices:
        return []
    n = max(1, min(int(max_workers or 3), len(slices)))
    with concurrent.futures.ThreadPoolExecutor(max_workers=n) as pool:
        futs = [pool.submit(worker_fn, tk) for tk in slices]
        return [f.result() for f in futs]


MAX_STEPS = 10  # 명령 하나의 최대 단계 수. 흐름도 화면의 카드 최대 수(10)와 같게 둔다


def draft_temps(tasks):
    """비서가 나눈 일 가운데 "시안 A~D"는 임시 시안 알바로 표시한다. 디자인 직원이 한 명이거나 없어도 시안이 여러 장 나온다."""
    for tk in tasks:
        m = re.match(r"(?:🔥\s*)?시안\s*([A-D])\b", str(tk.get("직원") or "")) if isinstance(tk, dict) else None
        if m:
            tk.update({"직원": f"🔥 시안 {m.group(1)}", "임시": True, "동시": True})
    return tasks


def flow_menu(flows):
    """저장된 업무흐름도를 비서가 고를 수 있게 번호·이름·단계로 짧게 보여 준다."""
    out = []
    for i, f in enumerate(flows[:50], 1):
        steps = f.get("nodes") or f.get("단계") or [] if isinstance(f, dict) else []
        if steps:
            out.append(f"{i}. {str(f.get('이름') or '')[:60]}: " + " → ".join(
                f"[{n.get('id', '')}] {str(n.get('제목') or '')[:30]}" + (f"({n.get('직원') or n.get('팀')})" if n.get("직원") or n.get("팀") else "")
                for n in steps[:MAX_STEPS] if isinstance(n, dict)))
    return "\n".join(out)


def flow_pick(plan, flows, order):
    """비서가 고른 흐름도(번호)를 그 순서 그대로 계획으로 바꾼다. 안 골랐거나 못 쓰는 흐름도면 None."""
    try:
        f = flows[int((plan or {}).get("흐름도") or 0) - 1] if int((plan or {}).get("흐름도") or 0) > 0 else None
    except (TypeError, ValueError, IndexError):
        f = None
    if not isinstance(f, dict):
        return None
    who = plan.get("담당") if isinstance(plan.get("담당"), dict) else {}
    key = "nodes" if f.get("nodes") else "단계"
    steps = [dict(n, 직원=who.get(str(n.get("id"))) or "") if isinstance(n, dict) and not n.get("직원") and not n.get("팀") else n for n in f.get(key) or []]
    _, made, err = build_flow_plan(dict(f, **{key: steps}, 입력=order))
    if err:
        log_error(str(f.get("이름")), "업무흐름도", {}, err)
        return None
    made["계획"] = f"🔀 업무흐름도 「{str(f.get('이름') or '')[:60]}」 순서대로 합니다. {plan.get('계획') or ''}".strip()
    return made


def job(o):
    """명령 하나. 한 걸음 끝날 때마다 o 에 적어 두어, 멈추거나 꺼져도 다음 걸음부터 이어서 한다.
    o["계획"]: 나눈 일 · o["걸음"]: 끝낸 일 수 · o["결과"]: 직원들 답 · o["주소"]: 일을 시작하기 전 회사 기록에 있던 메일 주소"""
    order, t = o["text"], now()
    title = order.strip().splitlines()[0][:40]
    name = o.setdefault("기록", f"{t:%Y-%m-%d_%H%M%S}_{re.sub(r'[^0-9A-Za-z가-힣]+', '_', title)[:30]}.md")
    again = o.pop("이어서", False)
    report = [f"\n# ▶ 이어서 {t:%Y-%m-%d %H:%M}\n" if again else f"# 명령 {t:%Y-%m-%d %H:%M}\n\n## 대표님 명령\n{order}\n"]
    failed, reason, stopped = o.setdefault("못함", []), "", False
    results = o.setdefault("결과", [])
    if "주소" not in o:  # 나누는 동안 뒤에서 모은다
        mails = {m.lower() for m in 결재함.MAIL.findall(order)}
        gather = threading.Thread(target=lambda: mails.update(결재함.known_mails()), daemon=True)
        gather.start()
    else:
        gather = None
    try:
        brain, people = read_brain(), staff()
        roles = {n: v[1] for n, v in people.items()}
        bof = lambda n: resolve(brain, n, *people.get(n, ("", n if n.startswith("🔥 시안") else "")))
        if o.get("스스로") and not again:  # 직원이 스스로 시작한 일은 대표님 말로 적지 않는다
            log_chat(title, o["스스로"], SEC(), "전화", "🌅 남은 일을 이어서 하겠습니다. " + order.splitlines()[0])
        else:
            log_chat(title, "대표", SEC(), "전화", "▶ 이어서 해 주세요." if again else order)
        # 1. 비서: 누구에게 무슨 일을 줄지 빠르게 정한다 (이미 나눈 명령이면 건너뛴다)
        if not o.get("계획"):
            boss = pick(bof(SEC()))
            pwid = f"plan-{o['id']}"
            swarm_done = False
            with lock:
                working[pwid] = {"직원": SEC(), "팀": "비서실", "일": ("🔥 " if o.get("크런치") else "") + title, "시각": now().strftime("%H:%M")}
            try:
                if o.get("크런치") and boss.get("ai") == "제미나이" and features(brain).get("제미나이_스웜"):
                    sec = SEC()
                    here.o = o
                    with lock:
                        working[pwid] = {"직원": sec, "팀": "비서실", "일": "🐝 스웜 · " + title, "시각": now().strftime("%H:%M")}
                    log_chat(title, sec, "대표", "전화", "🐝 제미나이 스웜(/swarm) 모드로 협업 실행합니다.")
                    swarm_prompt = (
                        f"/swarm {WHO()} "
                        "대표님 명령을 스웜 워커 2~3명에게 역할을 나눠 맡기고 협업해 끝낸 뒤 최종 결과를 대표님께 깔끔하게 보고하라.\n"
                        + RULES() + 결재함.GUIDE + "\n대표님 명령:\n" + order
                    )
                    sok, sout = run(boss, swarm_prompt, plan_only=False)
                    if sok and (sout or "").strip():
                        plan = {"계획": "제미나이 스웜(/swarm)으로 협업 처리", "크런치": True, "스웜": True, "일": [{"직원": sec, "일": order}]}
                        results.append({"누가": sec, "ai": "제미나이", "답": sout, "걸음": 1})
                        report.append(f"## {sec} 스웜 결과 [{brain_label(boss)}]\n{sout}\n")
                        o["계획"] = plan
                        o["걸음"] = 1
                        swarm_done = True
                    else:
                        log_error(title, f"{sec}(스웜)", boss, sout or "빈 답")
                if not swarm_done:
                    if o.get("크런치"):
                        ok, out, used = run_safe(title, "비서(크런치 나누기)", boss, RULES() +
                            WHO() + " 지금은 🔥 알바 고용(크런치 모드)이다. "
                            "고정 직원을 늘리지 않고 임시 전문가 알바 2~3명(알바1·알바2·알바3)을 동시에 불러 빨리 끝내고 바로 해산한다. "
                            "명령을 서로 겹치지 않는 2~3개 독립 조각으로 나눠라(같은 파일을 두 알바가 동시에 고치지 않게). "
                            "읽어야 할 파일이 있으면 '파일' 목록에 회사 폴더 기준 경로를 넣어라. 파일을 만들거나 고치지 않고 조사·분석만 하면 \"읽기만\": true.\n"
                            '\nJSON 한 개만 출력: {"계획":"쉬운 말 1~2문장","조각":[{"이름":"알바1(역할)","일":"구체적 지시","파일":["필요하면 경로"],"읽기만":false}]}\n\n명령: ' + order,
                            plan_only=True)
                    else:
                        flows = load_flows()
                        menu = flow_menu(flows)
                        members = [f"- {n} ({t_} {roles[n]}) 두뇌: {brain_label(bof(n))}" for n, (t_, r) in people.items()]
                        ok, out, used = run_safe(title, "비서(일 나누기)", boss, RULES() +
                            WHO() + " 직접 일하지 말고 빨리 나누기만 한다. 대표가 지정한 직원을 우선하고, 지정하지 않았다면 역할을 살펴 이 명령에 꼭 필요한 사람만 골라(보통 1~3명, 시안 만들기는 아래 방법대로) 순서대로 일을 줘라. "
                            "앞 사람 결과는 다음 사람에게 넘어간다. 단순한 질문이면 " + SEC() + " 한 명에게 답하게 한다. "
                            "금액·날짜·받는 사람 검수와 결재함에 올리기는 저절로 되니 따로 일을 만들지 않는다.\n"
                            "로고·포스터·표지처럼 시안을 고르는 일은: 역할에 '시안'이나 '디자인'이 들어간 직원이 2명 이상이면 각자 한 장씩 맡긴다. 1명이거나 없으면 임시 시안 알바(직원 이름은 꼭 \"시안 A\", \"시안 B\", \"시안 C\", \"시안 D\", 대표가 장수를 정하면 그 수만큼, 최대 4명)에게 서로 다른 방향으로 한 장씩 맡긴다. 그 일들에는 \"동시\": true 를 붙인다. "
                            "저장 자리는 <디자인하는 팀 폴더>/작업/<날짜>_<제목>/시안_<이름>.html 이고, 그런 팀이 없으면 " + 자리.boss_dir() + "/<날짜>_<제목>/ 을 쓴다. "
                            "마지막에 그 팀 팀장(없으면 " + SEC() + ")에게 모든 시안을 같은 폴더의 비교.html 에 나란히 놓고 추천안 하나에 ★추천 표시를 하게 한다.\n"
                            "팀 폴더: " + ", ".join(f"{t['이름']} = {t['폴더']}/" for t in 자리.teams()) + "\n"
                            + "\n".join(members) + "\n"
                            "읽어야 할 파일이 있는 일에는 누구 일이든 그 파일 경로(회사 폴더 기준)를 '파일' 목록에 꼭 넣어라.\n"
                            "찾아보고 답만 하면 되는 일, 곧 파일을 하나도 만들거나 고치지 않아도 되는 일에만 \"읽기만\": true 를 붙인다. 문서·표·시안을 만들거나 기록을 남겨야 하면 false 로 둔다. 헷갈리면 false.\n"
                            + (f"[저장된 업무흐름도]\n{menu}\n회사 일은 흐름도대로 하는 것이 기본이다. 먼저 이 명령과 일의 종류가 맞는 흐름도를 하나 골라 \"흐름도\"에 번호를 쓴다(대표가 흐름도 이름을 말하면 그것). "
                               "고르면 단계와 순서는 그대로 따르니 \"일\"은 빈 목록으로 두고, 담당이 비어 있는 단계는 \"담당\"에 {\"단계 id\":\"직원 이름\"}으로 알맞은 직원을 정한다. "
                               "맞는 것이 없거나 단순한 질문이면 \"흐름도\"를 0으로 두고 위 방법대로 \"일\"을 나눈다.\n" if menu else "") +
                            '\n\nJSON 한 개만 출력: {"계획":"쉬운 말 1~2문장",' + ('"흐름도":0,"담당":{},' if menu else '') + '"일":[{"직원":"이름","일":"구체적 지시","파일":["필요하면 경로"],"동시":false,"읽기만":false}]}\n\n명령: ' + order,
                            plan_only=True)
            finally:
                with lock:
                    working.pop(pwid, None)
            if not swarm_done:
                m = re.search(r"\{.*\}", out, re.S) if ok else None
                try:
                    plan = json.loads(m.group(0)) if m else None
                except ValueError:
                    plan = None
                if not o.get("크런치"):
                    plan = flow_pick(plan, flows, order) or plan
                if o.get("크런치"):
                    raw_slices = [s for s in ((plan or {}).get("조각") or (plan or {}).get("일") or []) if isinstance(s, dict) and s.get("일")][:3]
                    if not raw_slices:
                        raw_slices = [{"이름": "알바1(분석)", "일": order, "파일": [], "읽기만": False}]
                    crunch_tasks = []
                    for idx, s in enumerate(raw_slices):
                        nm = str(s.get("이름") or s.get("직원") or f"알바{idx + 1}").strip()
                        if not nm.startswith("🔥"):
                            nm = "🔥 " + nm
                        crunch_tasks.append({"직원": nm, "일": str(s.get("일", "")), "파일": s.get("파일") or [], "읽기만": bool(s.get("읽기만")), "임시": True})
                    summary = (plan or {}).get("계획") or f"임시 전문가 알바를 동시에 투입해 처리 후 {SEC()}가 종합"
                    plan = {
                        "계획": summary,
                        "크런치": True,
                        "일": crunch_tasks + [{"직원": SEC(), "일": "위 임시 알바들이 병렬로 끝낸 결과를 하나로 깔끔하게 종합해 대표님께 최종 보고하라. 겹치거나 빠진 점이 있으면 정리하고, 임시 알바는 보고와 함께 즉시 해산한다."}],
                    }
                    log_chat(title, SEC(), "대표", "전화", f"🔥 크런치 모드: {summary} (" + ", ".join(x["직원"] for x in crunch_tasks) + " 동시 투입)")
                elif not plan or not plan.get("일"):  # 나누기가 안 되면 비서가 직접 맡는다
                    plan = {"계획": "비서가 직접 처리", "일": [{"직원": SEC(), "일": order}]}
                else:
                    log_chat(title, SEC(), "대표", "전화", plan["계획"] + " (" + ", ".join(x.get("직원", "") for x in plan["일"]) + ")")
                report.append(f"## 비서 나누기 [{brain_label(used)}]\n{plan['계획']}\n" + "\n".join(f"- {x.get('직원')}: {x.get('일')}" for x in plan["일"]) + "\n")
                draft_temps(plan["일"])
                o["계획"] = plan
        plan = o["계획"]
        with lock:
            o["담당"] = list(dict.fromkeys(
                task.get("직원") for task in plan["일"][:MAX_STEPS]
                if isinstance(task, dict) and (task.get("직원") in people or task.get("임시"))
            ))
        if gather:
            gather.join(60)
            o["주소"] = sorted(mails.copy())
        save_orders()

        # 2. 맡은 직원이 차례로 자기 두뇌로 일한다. "동시": true 인 일들은 같이 한다(디자인 시안 등)
        def work(task, prev, resumed=False):
            who = task.get("직원", SEC())
            temp = bool(task.get("임시"))
            if not temp and who not in people:
                who = SEC()
            b = pick(bof(who))
            team = "임시알바" if temp else people.get(who, ("", ""))[0]
            here.team, here.read = ("" if temp else team), task.get("읽기만") is True
            wid = f"{who}-{threading.get_ident()}"
            with lock:
                working[wid] = {"직원": who, "팀": team, "일": title, "시각": now().strftime("%H:%M")}
            try:
                role_desc = "임시 전문가 알바 · 작업 후 즉시 해산" if temp else roles.get(who, "")
                ok, out, used = run_safe(title, who, b, RULES() + 결재함.GUIDE + 결재함.reasons("" if temp else team) + f"너는 {who}({role_desc})다.\n대표님 명령: {order}\n비서 계획: {plan['계획']}\n"
                              + (f"앞 사람 결과:\n{prev[:6000]}\n" if prev else "")
                              + ("이 일은 하다가 멈췄던 것이다. 이미 만들었거나 적어 둔 것이 있는지 먼저 보고, 같은 것을 두 번 적거나 만들지 말고 이어서 한다.\n" if resumed else "") + f"\n네 일: {task.get('일', '')}",
                              for_codex=attach(task.get("파일")) + "\n\n파일은 직접 고치지 못한다(읽기 전용). 바꿀 파일마다 '파일: 경로'를 쓰고 그 아래 코드 블록에 새 전체 내용(또는 정확히 바꿀 부분)을 적어라.")
                if not ok:
                    return who, False, out, used
                boxes = "".join("\n" + m.group(0) for m in 결재함.BLOCK.finditer(out))  # 결재 상자 안의 '파일:'은 저장할 코드가 아니다
                body = 결재함.BLOCK.sub("", out)
                if used.get("ai") == "챗GPT" and not CODEX_WRITES and re.search(r"파일\W{0,4}:", body):  # 파일을 못 쓰는 코덱스의 글을 다른 AI가 그대로 저장
                    report.append(f"## {who} 코드 [{brain_label(used)}]\n{body}\n")
                    log_chat(title, who, SEC(), "전화", "코드를 썼습니다. 비서가 저장합니다.")
                    with lock:
                        working[wid] = {"직원": SEC(), "팀": "비서실", "일": f"{title} (저장)", "시각": now().strftime("%H:%M")}
                    ok2, saved, saver = run_safe(title, "비서(저장)", next(others(used, True), used), RULES() + f"{who}(코더)가 쓴 코드다. 내용을 바꾸지 말고 적힌 파일에 그대로 반영하고, 무엇을 저장했는지 짧게 보고하라.\n\n{body}", write=True)
                    if not ok2:
                        return "비서(저장)", False, "저장할 AI가 없음", used
                    return (SEC(), True, saved, saver) if not boxes else (who, True, saved + boxes, used)
                return who, True, out, used
            finally:
                here.team, here.read = "", False
                with lock:
                    working.pop(wid, None)

        tasks, i = plan["일"][:MAX_STEPS], o.get("걸음", 0)
        prev = "\n\n".join(f"[{x['누가']}]\n{x['답']}" for x in results if x["걸음"] == i)
        if plan.get("크런치") and i == 0 and any(tk.get("임시") for tk in tasks):
            check_stop()
            slices = [tk for tk in tasks if tk.get("임시")]
            def crunch_one(tk):
                here.o = o
                try:
                    check_stop()
                    return work(tk, "", again)
                except Stopped:
                    return None
                except Exception as e:
                    log_error(title, str(tk.get("직원")), {}, repr(e))
                    return (tk.get("직원", "🔥 알바"), False, repr(e), {})
            got = run_crunch_slices(slices, crunch_one, max_workers=min(3, len(slices)))
            check_stop()
            again = False
            i = len(slices)
            new = []
            for item in got:
                if not item:
                    continue
                who, ok, out, used = item
                if not ok:
                    failed.append(who)
                    reason = why(out)
                    report.append(f"## {who} — 끝내지 못함 (오류는 AI팀/비서실/작업/오류기록.md)\n")
                    continue
                new.append({"누가": who, "ai": used.get("ai"), "답": out, "걸음": i})
                report.append(f"## {who} 결과 [{brain_label(used)}]\n{out}\n")
                log_chat(title, who, SEC(), "전화", 결재함.parse(out)[1])
            if new:
                prev = "\n\n".join(f"[{x['누가']}]\n{x['답']}" for x in new)
            results += new
            o["걸음"] = i
            save_orders()
        while i < len(tasks):
            check_stop()
            group = [tasks[i]]
            while tasks[i].get("동시") and i + len(group) < len(tasks) and tasks[i + len(group)].get("동시") and tasks[i].get("그룹") == tasks[i + len(group)].get("그룹"):
                group.append(tasks[i + len(group)])
            for tk in group:  # 팀별 한도: 다 쓴 팀의 일은 시작하지 않는다. 하던 일을 중간에 끊지는 않는다
                if tk.get("임시"):
                    continue
                team = people.get(tk.get("직원"), ("비서실",))[0]
                if not o.get("한도넘김") and 팀한도.over(team):
                    o["한도"] = team
                    raise OverLimit()
            i += len(group)
            got = [None] * len(group)

            def one(k, tk):
                here.o = o
                try:
                    got[k] = work(tk, prev, again)
                except Stopped:
                    pass
                except Exception as e:
                    log_error(title, str(tk.get("직원")), {}, repr(e))
                    got[k] = (tk.get("직원", SEC()), False, repr(e), {})
            ths = [threading.Thread(target=one, args=(k, tk)) for k, tk in enumerate(group)]
            for th in ths: th.start()
            for th in ths: th.join()
            check_stop()  # 같이 하던 일은 다 같이 다시 한다
            again = False
            new = []
            for who, ok, out, used in got:
                if not ok:
                    failed.append(who)
                    reason = why(out)
                    report.append(f"## {who} — 끝내지 못함 (오류는 AI팀/비서실/작업/오류기록.md)\n")
                    continue
                new.append({"누가": who, "ai": used.get("ai"), "답": out, "걸음": i})
                report.append(f"## {who} 결과 [{brain_label(used)}]\n{out}\n")
                if who != SEC():
                    log_chat(title, who, SEC(), "전화", 결재함.parse(out)[1])
            if new:
                prev = "\n\n".join(f"[{x['누가']}]\n{x['답']}" for x in new)
            results += new
            o["걸음"] = i
            save_orders()

        # 3. 보고 전 검수: 다른 AI가 원본과 맞춰 보고, 틀린 곳이 있으면 한 번 고치게 한 뒤 다시 본다
        check_stop()
        last = [x for x in results if x["걸음"] == max(y["걸음"] for y in results)] if results else []

        def whole():
            """검수할 글: 마지막 답 + 앞사람이 낸 결재 상자 가운데 마지막 답에서 다시 쓰지 않은 것"""
            key = lambda y: (y["종류"], re.sub(r"\s", "", y["제목"]))
            have, old = {key(y) for x in last for y in 결재함.parse(x["답"])[0]}, {}
            for x in results:
                for m in 결재함.BLOCK.finditer(x["답"]) if x not in last else ():
                    y = 결재함.one(m.group(1))
                    if y and key(y) not in have:
                        old[key(y)] = m.group(0)
            return "\n\n".join([*old.values(), *(x["답"] for x in last)])
        check = None
        if results and need_check(whole()):
            wid = f"check-{o['id']}"
            with lock:
                working[wid] = {"직원": SEC(), "팀": "비서실", "일": f"{title} (검수)", "시각": now().strftime("%H:%M")}
            try:
                files = lambda: list(dict.fromkeys([f for x in tasks for f in (x.get("파일") or [])] + [f for x in results for y in 결재함.parse(x["답"])[0] for f in y["근거"] + y["파일"]]))
                check = review(title, order, whole(), last[-1]["ai"], files())
                report.append("## 검수\n" + review_line(check) + "\n")
                if check["결과"] == "틀림":
                    bad = "\n".join(f"- {x['항목']}: 글 '{x['글']}' / 원본 '{x['원본']}' ({x['출처']})" for x in check["줄"] if x["판정"] == "틀림")
                    log_chat(title, SEC(), last[-1]["누가"], "전화", review_line(check) + " 원본을 보고 고쳐 주십시오.")
                    who, ok, out, used = work({"직원": last[-1]["누가"], "파일": files(),
                                               "일": f"다른 AI가 검수했더니 아래가 원본과 달랐다. 원본을 직접 다시 보고, 정말 틀렸으면 고친 최종 답 전체를 다시 쓴다(결재 상자가 있었으면 같은 종류·제목으로 다시 넣고, 저장한 파일도 고친다). 검수가 잘못 본 것이면 근거를 한 줄 적고 원래 답을 다시 쓴다.\n{bad}"}, whole())
                    if ok:
                        fixed = {"누가": who, "ai": used.get("ai"), "답": out, "걸음": last[-1]["걸음"]}
                        results.append(fixed)
                        last = [fixed]
                        report.append(f"## {who} 고친 결과 [{brain_label(used)}]\n{out}\n")
                        check = review(title, order, whole(), used.get("ai"), files())
                        report.append("## 다시 검수\n" + review_line(check) + "\n")
            finally:
                with lock:
                    working.pop(wid, None)
        check_stop()

        # 4. 메일 초안·견적서는 결재함에 올린다. 고객에게 보내는 일은 없다
        boxes = 결재함.merge([dict(y, 누가=x["누가"]) for x in results for y in 결재함.parse(x["답"])[0]])
        if o.get("결재"):
            if boxes:
                x = boxes[-1]; who = x.pop("누가")
                결재함.add(x, who, people.get(who, ("비서실",))[0], title, set(o.get("주소", [])), check, old=o["결재"])
            else:
                결재함.change(o["결재"], 상태="대기", 메모="다시 고친 글을 받지 못했습니다. 이유를 바꿔 한 번 더 돌려보내 주십시오.")
                failed.append(plan["일"][0]["직원"])
        else:
            for x in boxes:
                who = x.pop("누가")
                결재함.add(x, who, people.get(who, ("비서실",))[0], title, set(o.get("주소", [])), check)
        o["결재끝"] = True
        tail = (f"\n✍️ 결재함에 {len(boxes)}건 올렸습니다." if boxes else "") + ("\n" + review_line(check) if check else "")
        if check:
            o["검수"] = check["결과"]

        # 5. 여러 사람이 함께 한 일이 끝나면 비서가 대표실로 직접 와서 보고한다(중요 보고)
        done = [x["누가"] for x in results]
        say = 결재함.parse("\n\n".join(x["답"] for x in last))[1]
        if len(set(done)) >= 2:
            shows = []  # 이번 일 동안 새로 생긴 비교.html 을 찾아 건물 화면에 띄운다
            for d, _, fs in (w for t_ in 자리.teams() for w in os.walk(자리.path(t_["폴더"] + "/작업"))):
                if "비교.html" in fs and os.path.getmtime(os.path.join(d, "비교.html")) >= t.timestamp():
                    shows.append(os.path.relpath(os.path.join(d, "비교.html"), ROOT).replace("\\", "/"))
            head = f"다 끝났습니다 ({', '.join(dict.fromkeys(done))}). "
            log_chat(title, SEC(), "대표", "보고", head + say[-max(60, 395 - len(head) - len(tail)):] + tail,
                     **({"보여줄": shows[:1], "보여줄제목": "시안 한눈에 보기"} if shows else {}))
        elif done:  # 한 사람이 한 일은 비서가 전화로 바로 알려 드린다
            log_chat(title, SEC(), "대표", "전화", say[:max(60, 395 - len(tail))] + tail)
        if failed:  # 못 한 일도 말없이 넘기지 않는다
            log_chat(title, SEC(), "대표", "전화", f"{', '.join(dict.fromkeys(failed))} 일을 못 끝냈습니다. {reason}")
    except Stopped:
        stopped = True
        n, all_ = o.get("걸음", 0), len((o.get("계획") or {}).get("일", [])[:MAX_STEPS])
        full = o.get("한도")
        report.append(f"## ⏹ {full + ' 오늘 한도를 다 써서' if full else '대표님이'} 멈춤 ({n}/{all_ or '?'} 끝낸 뒤)\n")
        if full:
            log_chat(title, SEC(), "대표", "전화", f"🔋 {full}의 오늘 AI 시간({팀한도.limit(full)}분)을 다 써서 멈췄습니다. {all_}가지 중 {n}가지는 끝났습니다. 명령 창에서 이어하기를 누르시면 이 명령만 한도를 넘겨 끝까지 합니다.")
        else:
            log_chat(title, SEC(), "대표", "전화", "⏹ 멈췄습니다. " + (f"{all_}가지 중 {n}가지는 끝났습니다. " if all_ else "") + "이어하기를 누르면 그다음부터 합니다. 멈추기 전에 이미 고친 파일은 그대로 있습니다.")
    except Exception as e:  # 예상 못 한 오류는 오류기록에만
        failed.append("도우미")
        log_error(title, "도우미", {}, repr(e))
        log_chat(title, SEC(), "대표", "전화", "일을 하다가 도우미에 문제가 생겨 끝내지 못했습니다. 자세한 내용은 AI팀/비서실/작업/오류기록.md 에 있습니다.")
    if o.get("결재") and not o.get("결재끝"):
        결재함.change(o["결재"], 상태="대기", 메모="고치다가 멈췄습니다. 아래는 고치기 전 글입니다.")
    append_text(os.path.join(WORK, name), "\n".join(report))
    threading.Thread(target=memory_rebuild, daemon=True).start()
    end = "멈춤" if stopped else "일부 실패" if failed else "끝"
    append_text(자리.path(자리.boss_dir() + "/업무일지.md"), f"| {t:%Y-%m-%d} | 비서 | 명령 '{title}' — {(o['한도'] + ' 한도로 멈춤' if o.get('한도') else '대표님이 멈춤') if stopped else '일부 못 끝냄(' + ','.join(failed) + ')' if failed else '끝'}. `AI팀/비서실/작업/명령기록/{name}` |\n")
    if not stopped:  # 끝난 명령은 가볍게(이어할 일이 없다)
        for k in ("계획", "결과", "주소", "걸음", "결재끝"):
            o.pop(k, None)
    return end


def month_ask(month):
    """그 달 정리와 못 끝낸 일 확인을 비서에게 맡긴다. 나눌 것이 없어 나누기는 건너뛴다."""
    b = 월간기록.build(todo_dirs(), month)
    text = 월간기록.order(b["달"], len(b["지난마감"]), len(b["마감없음"]))
    add_order(text, 계획={"계획": "비서가 월간 기록을 정리하고 못 끝낸 일을 확인", "일": [{"직원": SEC(), "일": "위 명령을 순서대로 한다."}]})


def holiday_watch():
    """📅 공휴일 자료를 일주일에 한 번 새로 받는다."""
    while True:
        try:
            공휴일.refresh()
        except Exception as e:
            log_error("공휴일 받기", "도우미", {}, repr(e))
        time.sleep(6 * 3600)


BREAKS = os.path.join(ROOT, "메모리", "휴게.js")


def smoke(name, on):
    """🚬 쉴 때 담배를 피우는 직원 명단. 처음에는 아무도 없다."""
    try:
        with open(BREAKS, encoding="utf-8") as f:
            who = json.loads(re.search(r"=\s*(\{.*\})", f.read(), re.S)[1])["담배"]
    except (OSError, TypeError, ValueError, KeyError):
        who = []
    who = [n for n in who if n != name] + ([name] if on else [])
    os.makedirs(os.path.dirname(BREAKS), exist_ok=True)
    with open(BREAKS + ".새", "w", encoding="utf-8") as f:
        f.write("// 3D 사무실에서 쉴 때 담배를 피우는 직원. 방을 누르고 이름 옆 🚬 를 눌러 바꾼다.\nwindow.BREAKS = " + json.dumps({"담배": who}, ensure_ascii=False) + ";\n")
    os.replace(BREAKS + ".새", BREAKS)
    return who


def month_watch():
    """📅 월간 기록을 한 시간마다 새로 모은다. 정리는 화면의 ✨ 단추를 눌렀을 때만 AI가 한다."""
    while True:
        try:
            자리.done() and 월간기록.build(todo_dirs())
        except Exception as e:
            log_error("월간 기록", "도우미", {}, repr(e))
        time.sleep(3600)


def self_teams():
    """→ ({팀: 직원 이름들(팀장이 맨 앞)}, {팀: 할 일 목록}, {팀: 작업 폴더})"""
    people, where = staff(), {t: d for d, t in 자리.work_dirs().items()}
    teams = {t: [] for t, _ in people.values() if t in where}
    for n, (t, role) in people.items():
        if t in teams:
            teams[t].insert(0 if "팀장" in role else len(teams[t]), n)
    lists, _ = 월간기록.todos(list(where.values()))
    return {t: v for t, v in teams.items() if v}, {자리.team_of(d): x for d, x in lists}, where


def self_wake(only=""):
    """🌅 켜 둔 팀마다 남은 일을 하나씩 맡긴다. 이미 스스로 일하는 중인 팀은 건너뛴다. → 맡긴 수"""
    teams, todos, where = self_teams()
    on, n = 스스로.conf()["팀"], 0
    with lock:
        now_on = {o.get("팀") for o in state["orders"] if o.get("스스로") and o["상태"] in ("대기", "하는 중", "멈추는 중")}
    for t, p in 스스로.plan(teams, todos).items():
        if t not in ([only] if only else on) or t in now_on or not p["다음"] or 팀한도.over(t) or 스스로.brake():
            continue
        text, work = 스스로.order(t, p["다음"], where[t])
        o = add_order(text, 스스로=teams[t][0], 팀=t, 계획={"계획": "정한 시각에 깨어나 남은 일을 이어서 한다", "일": [{"직원": teams[t][0], "일": work, "파일": [where[t] + "/할일목록.js"]}]})
        스스로.note(o["id"], t, p["다음"])
        n += 1
    return n


def self_watch():
    while True:
        try:
            if 스스로.due():
                self_wake()
        except Exception as e:
            log_error("스스로 일하기", "도우미", {}, repr(e))
        time.sleep(30)


def self_set(data):
    """화면에서 바꾸기: {켜짐}, {시각: [..]}, {팀, 값}, {다시: true}(헛돌아 멈춘 것 풀기), {풀기: 일}(막힌 일 다시), {지금: 팀}. 오류 문장 또는 ""."""
    c, t = 스스로.conf(), f"{now():%Y-%m-%d %H:%M}"
    if "켜짐" in data:
        스스로.set_conf(켜짐=bool(data["켜짐"]))
    elif "시각" in data:
        got = sorted({str(s) for s in data["시각"]} if isinstance(data["시각"], list) else [])
        if not 1 <= len(got) <= 6 or not all(re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", s) for s in got):
            return "시각을 09:00 처럼 적어 주십시오 (여섯 개까지)"
        스스로.set_conf(시각=got)
    elif data.get("팀"):
        if data["팀"] not in self_teams()[0]:
            return "없는 팀입니다"
        스스로.set_conf(팀=[x for x in c["팀"] if x != data["팀"]] + ([data["팀"]] if data.get("값") else []))
    elif data.get("다시"):
        스스로.set_conf(멈춤="", 다시켬=t)
    elif data.get("풀기"):
        스스로.set_conf(풀어줌={**c.get("풀어줌", {}), str(data["풀기"]): t})
    elif data.get("지금"):
        if c["멈춤"]:
            return "헛돌아서 멈춘 상태입니다. 먼저 다시 켜 주십시오"
        return "" if self_wake(str(data["지금"])) else 스스로.conf()["멈춤"] or "지금 맡길 수 있는 일이 없습니다(이미 하는 중이거나 한도를 다 썼을 수 있습니다)"
    else:
        return "무엇을 바꿀지 모르겠습니다"
    return ""


def start(o):
    """명령 하나를 처리한다. 동시 개수는 run()의 take_slot()에서 지킨다."""
    here.o = o
    o["차례"] = next(seq)
    with lock:
        if o["상태"] == "대기":
            o["상태"] = "하는 중"
    try:
        end = job(o)
    except Exception as e:  # 기록을 적다가 난 오류로 명령이 '하는 중'에 갇히지 않게
        log_error(o["text"][:40], "도우미", {}, repr(e))
        end = "일부 실패"
    with lock:
        o["상태"] = end
        o.pop("멈춤", None)
        procs.pop(o["id"], None)
        still_running()
    save_orders()
    if o.get("스스로"):
        스스로.done(o["id"], end)


# ── 남은 일(각 팀 작업/할일목록.js) 처리: 완료·미룸·중지·명령. 모두 기록한다
def todo_dirs():
    return set(자리.work_dirs())


def todo_read(path):
    return 자리.js_load(path, "TODO", [])


def todo_write(path, arr):
    text = open(path, encoding="utf-8").read()
    m = re.search(r"window\.TODO\s*=\s*\[", text)
    end = text.rindex("];")
    key = lambda k: k if re.match(r"^[^\W\d][\w$]*$", k) else json.dumps(k, ensure_ascii=False)
    body = "\n".join("  { " + ", ".join(f"{key(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in x.items() if v is not None) + " }," for x in arr)
    with file_lock:
        open(path, "w", encoding="utf-8", newline="").write(text[:m.start()] + "window.TODO = [\n" + body + ("\n" if body else "") + "];" + text[end + 2:])


# 여러 줄 한 번에 처리 + 되돌리기. 저장 직전에 파일을 다시 읽어 고른 줄만 바꾸므로 다른 창이 고친 줄은 그대로 남는다.
todo_lock = threading.Lock()
undos = {}  # 되돌리기 번호 → [(폴더, 일, 예전 줄, 바로 앞 줄)] · 도우미를 끄면 사라진다


def todo_line(x):
    key = lambda k: k if re.match(r"^[^\W\d][\w$]*$", k) else json.dumps(k, ensure_ascii=False)
    return "  { " + ", ".join(f"{key(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in x.items() if v is not None) + " },\n"


def todo_edit(d, fix):
    """fix(줄 목록, 내용 목록) → (새 줄 목록, 결과). 줄은 { 로 시작하는 한 줄짜리 할 일."""
    path = os.path.join(ROOT, *d.split("/"), "할일목록.js")
    if not os.path.exists(path):
        return fix([], {})[1]
    for _ in range(5):
        text = open(path, encoding="utf-8", newline="").read()
        arr = todo_read(path)
        rows = text.replace("\r\n", "\n").replace("window.TODO = [];", "window.TODO = [\n];").splitlines(keepends=True)
        at = [i for i, r in enumerate(rows) if r.lstrip().startswith("{")]
        if len(at) != len(arr):
            raise ValueError(f"{d}/할일목록.js 를 읽지 못했습니다")
        new, result = fix(rows, dict(zip(at, arr)))
        if new is None:
            return result
        out = "".join(new)
        with tempfile.TemporaryDirectory() as tmp:  # 새 내용이 제대로 읽히는지 먼저 본다
            t = os.path.join(tmp, "t.js")
            open(t, "w", encoding="utf-8", newline="").write(out)
            if len(todo_read(t)) != sum(r.lstrip().startswith("{") for r in new):
                raise ValueError("새 목록이 바르지 않아 저장하지 않았습니다")
        with file_lock:
            if open(path, encoding="utf-8", newline="").read() == text:  # 그사이 다른 창이 고쳤으면 처음부터 다시
                open(path, "w", encoding="utf-8", newline="").write(out.replace("\n", "\r\n") if "\r\n" in text else out)
                return result
    raise ValueError("다른 창이 계속 고치는 중입니다. 잠시 뒤 다시 해 주십시오")


def todo_diary(d, lines):
    p = os.path.join(ROOT, *d.split("/"), "업무일지.md")
    nl = "" if not os.path.exists(p) or open(p, "rb").read()[-1:] in (b"\n", b"") else "\n"
    append_text(p, nl + "".join(f"- {now():%Y-%m-%d %H:%M} · 대표 · {x}\n" for x in lines))


def todo_many(items, act):
    """items [{dir, 일}] 를 한 번에 완료·미룸·중지·다시·중요·보통. (처리한 수, 되돌리기 번호, 오류)"""
    mark = {"완료": "✅ 완료", "중지": "⛔ 중지", "미룸": "⏸ 미룸", "다시": "↩ 다시 할 일로", "중요": "⭐ 중요한 일로 올림", "보통": "☆ 중요한 일에서 내림"}[act]
    boss, known, want, undo, errs = 자리.boss_dir(), todo_dirs(), {}, [], []
    for x in items:
        d, w = str(x.get("dir", "")), str(x.get("일", ""))
        if d in known and w:
            want.setdefault(d, set()).add(w)
            if act in ("완료", "중지"):  # 비서실 목록에 같은 일이 있으면 거기서도 뺀다
                want.setdefault(boss, set()).add(w)

    def change(d, works):
        def fix(rows, got):
            new, back = [], []
            for i, r in enumerate(rows):
                x = got.get(i)
                if not x or x.get("일") not in works:
                    new.append(r)
                    continue
                back.append((d, x["일"], r, new[-1] if new else ""))
                if act == "미룸":
                    new.append(todo_line({**x, "상태": "미룸", "미룬날": f"{now():%Y-%m-%d %H:%M}"}))
                elif act == "다시":
                    new.append(todo_line({k: v for k, v in x.items() if k not in ("상태", "미룬날")}))
                elif act == "중요":  # ⭐ 대표님이 고른 일만. 직원은 이 칸을 넣지 않는다
                    new.append(todo_line({**x, "중요": f"{now():%Y-%m-%d %H:%M}"}))
                elif act == "보통":
                    new.append(todo_line({k: v for k, v in x.items() if k != "중요"}))
            return (new if back else None), back
        return todo_edit(d, fix)

    with todo_lock:
        for d, works in want.items():
            try:
                back = change(d, works)
            except Exception as e:
                log_error("남은 일 여러 개", "도우미", {}, repr(e))
                errs.append(str(e))
                continue
            undo += back
            if back:
                todo_diary(d, [f"남은 일 {mark}: {w}" for _, w, _, _ in back])
    names = list(dict.fromkeys(w for _, w, _, _ in undo))
    uid = ""
    if names:
        uid = uuid.uuid4().hex
        undos[uid] = undo
        while len(undos) > 20:
            undos.pop(next(iter(undos)))
        log_chat("남은 일 처리", "대표", SEC(), "전화", f"{len(names)}건 → {mark}: " + " / ".join(n[:60] for n in names))
    return len(names), uid, " ".join(errs)


def todo_undo(uid):
    """바로 앞 처리를 되돌린다: 뺀 줄은 제자리에 다시 넣고, 바꾼 줄은 예전 줄로."""
    with todo_lock:
        undo = undos.get(uid)
        if not undo:
            return 0, "되돌릴 기록이 없습니다(도우미를 껐다 켜면 사라집니다)"
        for d in dict.fromkeys(u[0] for u in undo):
            mine = [u for u in undo if u[0] == d]

            def fix(rows, got):
                have = {x.get("일"): i for i, x in got.items()}
                new = list(rows)
                for _, w, old, before in mine:
                    if w in have:
                        new[have[w]] = old
                for _, w, old, before in reversed(mine):
                    if w in have:
                        continue
                    at = new.index(before) + 1 if before in new else max(i for i, r in enumerate(new) if r.lstrip().startswith("]"))
                    if new[at - 1].lstrip().startswith("{") and not new[at - 1].rstrip().endswith(","):
                        new[at - 1] = new[at - 1].rstrip() + ",\n"
                    new.insert(at, old if old.rstrip().endswith(",") else old.rstrip() + ",\n")
                return new, None
            try:
                todo_edit(d, fix)
            except Exception as e:
                log_error("남은 일 되돌리기", "도우미", {}, repr(e))
                return 0, str(e)
            undos[uid] = undo = [u for u in undo if u[0] != d]
            todo_diary(d, [f"남은 일 ↩ 되돌림: {u[1]}" for u in mine])
        undos.pop(uid, None)
    return 1, ""


def todo_act(d, work, act, words):
    with todo_lock:
        return todo_act_(d, work, act, words)


def todo_act_(d, work, act, words):
    if d not in todo_dirs():
        return "모르는 폴더입니다"
    path = os.path.join(ROOT, *d.split("/"), "할일목록.js")
    arr = todo_read(path)
    item = next((x for x in arr if x.get("일") == work), None)
    if not item:
        return "이미 바뀌었습니다(새로고침해 주십시오)"
    t = now()
    team = item.get("팀") or 자리.team_of(d)
    if act in ("완료", "중지"):
        arr.remove(item)
        if d != 자리.boss_dir():  # 비서실 목록에 같은 일이 있으면 거기서도 뺀다
            sp = 자리.path(자리.boss_dir() + "/할일목록.js")
            sa = todo_read(sp)
            if any(x.get("일") == work for x in sa):
                todo_write(sp, [x for x in sa if x.get("일") != work])
    elif act == "미룸":
        item["상태"], item["미룬날"] = "미룸", t.strftime("%Y-%m-%d %H:%M")
    elif act == "다시":
        item.pop("상태", None); item.pop("미룬날", None)
    elif act == "명령":
        item["상태"], item["명령"] = "명령함", f"{t:%m-%d %H:%M} {words}"[:200]
        item["검토"] = f"{t:%Y-%m-%d %H:%M}"  # 대표님이 코멘트한 일 = 검토함 → 목록 맨 아래로
        arr.remove(item); arr.append(item)
    else:
        return "모르는 처리입니다"
    todo_write(path, arr)
    mark = {"완료": "✅ 완료", "중지": "⛔ 중지", "미룸": "⏸ 미룸", "다시": "↩ 다시 할 일로", "명령": "📝 명령"}[act]
    log_chat("남은 일 처리", "대표", SEC(), "전화", f"[{team}] {work} → {mark}" + (f": {words}" if words else ""))
    diary = os.path.join(ROOT, *d.split("/"), "업무일지.md")
    nl = "" if not os.path.exists(diary) or open(diary, "rb").read()[-1:] in (b"\n", b"") else "\n"
    append_text(diary, nl + f"- {t:%Y-%m-%d %H:%M} · 대표 · 남은 일 {mark}: {work}" + (f" (명령: {words})" if words else "") + "\n")
    if act == "명령":
        add_order(f"{words}\n\n(남은 일 [{team}] \"{work}\" 에 대한 대표님 명령. 실제로 끝난 것이 확인되면 {d}/할일목록.js 에서 이 줄을 빼고 업무일지에 적는다. 보내기·제출·결제나 대표님 확인이 남았으면 빼지 말고 무엇이 남았는지 보고한다.)")
    return ""



# ── 이어지는 대화(쓰레드): 그릴미처럼 여러 번 주고받는 일은 명령 창 말고 대화 창에서
# 클로드면 대화마다 세션 하나를 이어 쓰고, 다른 AI면 지금까지 나눈 말을 함께 읽혀서 이어 간다. 기록은 AI팀/비서실/작업/프로그램기록/대화/<번호>.json 에만
CHATS = os.path.join(자리.DATA, "대화")
partial = {}  # 대화 번호 → 지금 쓰고 있는 답(글자 나오는 대로)
GRILL = re.compile(r"^\s*/?(grill[- ]?me|그릴\s?미)", re.I)


def chat_path(cid):
    return os.path.join(CHATS, re.sub(r"[^0-9_]", "", cid) + ".json")


def chat_load(cid):
    try:
        return json.load(open(chat_path(cid), encoding="utf-8"))
    except Exception:
        return None


def chat_save(c):
    os.makedirs(CHATS, exist_ok=True)
    with file_lock:
        json.dump(c, open(chat_path(c["id"]), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def chat_list():
    os.makedirs(CHATS, exist_ok=True)
    out = []
    for f in sorted(os.listdir(CHATS), reverse=True)[:30]:
        c = chat_load(f[:-5]) if f.endswith(".json") else None
        if c:
            out.append({"id": c["id"], "제목": c["제목"], "상태": c["상태"], "시각": c["말"][-1]["시각"] if c["말"] else ""})
    return out


def chat_head(ai):
    """대화를 시작할 때 AI에게 알려 줄 것. 회사를 차리기 전이면 인터뷰하는 현장 소장이 된다."""
    if not 자리.done():
        return SETUP % GUIDE_DIR[ai]
    return RULES() + WHO() + " 이건 대표님과 여러 번 주고받는 대화다. 한 번에 질문은 하나, 짧고 쉬운 존댓말로.\n"


def chat_other(c, first):
    """세션을 이어 쓰지 않는 방법: 지금까지 나눈 말을 읽고 다음 말을 쓴다. first 를 먼저, 안 되면 다른 AI."""
    talk = "\n".join(f"{m['누가']}: {m['말']}" for m in c["말"][-60:])[-20000:]
    grill = "회사 폴더의 .agents/skills/grill-me-ko/SKILL.md 방식대로 추천 답과 함께 묻는다.\n" if GRILL.match(c["말"][0]["말"]) else ""
    err = ""
    for n, b in enumerate(itertools.chain([first] if first else [], others(first or {"ai": "클로드"}, True))):
        ok, out = run(b, chat_head(b["ai"]) + grill + "아래는 지금까지 나눈 말이다. 필요한 파일을 고치고 나서, 네가 이어서 할 다음 말만 출력한다(이름표나 설명을 붙이지 않는다).\n\n" + talk)
        if ok and not (자리.done() and CANT_OPEN.search(out[:3000])):
            return out + (f"\n\n({b['ai']}가 이어받아 답했습니다)" if n or not first else ""), ""
        err = out
        log_error("대화 " + c["제목"], f"대화({b['ai']})", b, out)
    return "", err


def chat_turn(cid, text):
    c = chat_load(cid)
    first = not c["세션시작"]
    b = pick(resolve(read_brain(), SEC(), *staff().get(SEC(), ("비서실", ""))))
    if b.get("ai") != "클로드":
        out, err = chat_other(c, b)
        return chat_end(cid, out, err)
    # 다른 AI가 이어받아 클로드가 못 본 말이 있으면 함께 알려 준다
    unseen = c["말"][c.get("본말", 0 if first else len(c["말"]) - 1):-1]
    if unseen:
        text = "(네가 못 본 사이 나눈 말)\n" + "\n".join(f"{m['누가']}: {m['말']}" for m in unseen) + "\n\n(대표님이 지금 하신 말)\n" + text
    prompt = text
    if first:
        prompt = (chat_head("클로드")
                  + ("회사 폴더의 .claude/skills/grill-me-ko/SKILL.md 를 읽고 그대로 따른다(Skill 도구로 부르지 말 것).\n" if GRILL.match(c["말"][0]["말"]) else "")
                  + "\n대표님: " + text)
    cmd = ["claude", "-p", "--permission-mode", "acceptEdits", "--allowedTools", "Read", "Glob", "Grep", "Write(/**)", "Edit(/**)", "WebSearch", "WebFetch"]
    cmd += ["--session-id", c["세션"]] if first else ["--resume", c["세션"]]
    if b.get("모델"): cmd += ["--model", b["모델"]]
    if b.get("노력"): cmd += ["--effort", b["노력"]]
    cmd += ["--output-format", "stream-json", "--include-partial-messages", "--verbose"]  # 글자가 나오는 대로 대화 창에 보이게
    exe = 자리.exe("클로드")
    ok, out, err = False, "", ""
    partial[cid] = ""
    with busy_cv:
        if busy["클로드"]:
            partial[cid] = "(클로드가 앞일을 하고 있습니다. 끝나는 대로 바로 답하겠습니다.)\n"
    take_slot("클로드", {})  # 대화도 클로드 한 자리를 쓴다. 명령보다 먼저 차례가 온다
    partial[cid] = ""
    p, used = None, 팀한도.begin("비서실", "클로드")
    try:
        p = subprocess.Popen([exe] + cmd[1:], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=ROOT, text=True, encoding="utf-8", errors="replace", **QUIET)
        p.stdin.write(prompt); p.stdin.close()
        for line in p.stdout:
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            d = (ev.get("event") or {}).get("delta") or {}
            if ev.get("type") == "stream_event" and d.get("type") == "text_delta":
                partial[cid] += d.get("text", "")
            elif ev.get("type") == "assistant":  # 도구를 쓰고 새 말을 시작하면 이어 붙인다
                partial[cid] += "\n" if partial[cid] and not partial[cid].endswith("\n") else ""
            elif ev.get("type") == "result":
                out, ok = str(ev.get("result") or "").strip(), not ev.get("is_error")
        err = p.stderr.read()
        p.wait(timeout=60)
        ok = ok and bool(out)
        if not ok:
            log_error("대화 " + c["제목"], "비서(대화)", b, (out + "\n" + err)[-1500:])
    except Exception as e:
        ok = False
        log_error("대화 " + c["제목"], "비서(대화)", b, repr(e))
    finally:
        if p:
            kill(p)  # 답이 끝났는데 안 꺼진 프로그램이 남지 않게
        with busy_cv:
            busy["클로드"] -= 1
            busy_cv.notify_all()
        partial.pop(cid, None)
        팀한도.end(used)
    c = chat_load(cid)
    if ok:
        c["세션시작"], c["본말"] = True, len(c["말"]) + 1
    else:
        if first:
            c["세션"] = str(uuid.uuid4())  # 시작하다 만 세션 번호는 다시 못 쓴다
        spare, err2 = chat_other(c, None)
        ok, out, err = bool(spare), spare or out, err + err2
    chat_end(cid, out if ok else "", out + "\n" + err, c)


def chat_end(cid, out, err, c=None):
    c = c or chat_load(cid)
    c["말"].append({"누가": SEC() if 자리.done() else "현장 소장", "말": out or why(err), "시각": now().strftime("%H:%M")})
    c["상태"] = "답함"
    chat_save(c)


def chat_say(cid, text):
    t = now()
    c = chat_load(cid) if cid else None
    if not c:
        c = {"id": t.strftime("%Y%m%d_%H%M%S"), "제목": text.splitlines()[0][:30], "세션": str(uuid.uuid4()), "세션시작": False, "상태": "", "말": []}
    if c["상태"] == "생각 중":
        return None
    c["말"].append({"누가": "대표", "말": text, "시각": t.strftime("%H:%M")})
    c["상태"] = "생각 중"
    chat_save(c)
    threading.Thread(target=chat_turn, args=(c["id"], text), daemon=True).start()
    return c["id"]



_usage = {"at": None, "data": None}
usage_lock = threading.Lock()  # 사용량 확인은 한 번에 하나만 (화면이 여러 개 떠도 agy 를 여러 번 켜지 않는다)


def usage():
    """AI별 남은 사용량. 확인에 몇십 초가 걸릴 수 있어, 저장해 둔 값이 있으면 바로 주고 새 값은 뒤에서 확인한다."""
    old = not _usage["at"] or (now() - _usage["at"]).total_seconds() >= 180
    if old and _usage["data"]:
        threading.Thread(target=usage_check, daemon=True).start()
    return _usage["data"] or usage_check()


def usage_check():
    if _usage["data"] and usage_lock.locked():
        return _usage["data"]
    with usage_lock:
        if _usage["at"] and (now() - _usage["at"]).total_seconds() < 180:
            return _usage["data"]
        return usage_read()


def brains():
    """🧠 두뇌 바꾸기 창: 이 컴퓨터에 깔려 있는지, 로그인했는지. 로그인 확인은 각 프로그램에 물어본다(열쇠를 읽지 않는다)."""
    ask = {"클로드": ["auth", "status"], "챗GPT": ["login", "status"], "제미나이": ["login", "--status"]}
    out = {}

    def one(ai):
        e, log = 자리.exe(ai), None
        if e:
            try:
                p = subprocess.run([e] + ask[ai], capture_output=True, stdin=subprocess.DEVNULL, timeout=20)
                log = p.returncode == 0 and not re.search(rb'"loggedIn":\s*false|not logged in', p.stdout + p.stderr, re.I)
            except (OSError, subprocess.TimeoutExpired):
                pass
        out[ai] = {"설치": bool(e), "로그인": log}
    ths = [threading.Thread(target=one, args=(ai,)) for ai in 자리.EXE]
    for t in ths: t.start()
    for t in ths: t.join()
    return {"AI": out, "기본": read_brain()["회사기본값"], "설정": read_brain(), "윈도우": os.name == "nt"}


def usage_read():
    home = os.path.expanduser("~")
    d = {"제미나이": [], "챗GPT": [], "클로드": [], "확인시각": now().strftime("%H:%M")}
    # 제미나이: agy usage → "이름\t한도\t남은%\t초기화시각"
    exe = 자리.exe("제미나이")
    if exe:
        try:
            out = subprocess.run([exe, "usage"], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=40).stdout
            for line in out.splitlines():
                c = line.split("\t")
                if len(c) >= 4 and c[3][:4] != "1970":
                    d["제미나이"].append({"이름": f"{c[0]} · {'주간' if 'Weekly' in c[1] else '5시간'}", "남은%": float(c[2].rstrip("%")), "초기화": c[3]})
        except Exception as e:
            d["제미나이"].append({"이름": f"확인 실패: {e}"})
    # 챗GPT(코덱스): 마지막 작업 기록에 남은 rate_limits
    try:
        files = []
        for r, _, fs in os.walk(os.path.join(home, ".codex", "sessions")):
            files += [os.path.join(r, f) for f in fs if f.endswith(".jsonl")]
        for f in sorted(files, key=os.path.getmtime, reverse=True)[:5]:
            rl = None
            for line in open(f, encoding="utf-8", errors="replace"):
                if '"rate_limits"' in line:
                    try:
                        rl = json.loads(line)["payload"]["rate_limits"]
                    except Exception:
                        pass
            if rl:
                for k, nm in (("primary", "5시간"), ("secondary", "주간")):
                    w = rl.get(k) or {}
                    if "used_percent" in w:
                        d["챗GPT"].append({"이름": f"코덱스 · {nm}", "남은%": round(100 - w["used_percent"], 1),
                                          "초기화": datetime.datetime.fromtimestamp(w["resets_at"]).strftime("%Y-%m-%d %H:%M")})
                d["챗GPT요금제"] = rl.get("plan_type")
                break
    except Exception as e:
        d["챗GPT"].append({"이름": f"확인 실패: {e}"})
    # 클로드: 남은 %는 알 수 없어서, 오늘 이 PC에서 쓴 토큰만 센다
    try:
        today, tok = now().strftime("%Y-%m-%d"), 0
        for r, _, fs in os.walk(os.path.join(home, ".claude", "projects")):
            for f in fs:
                fp = os.path.join(r, f)
                if f.endswith(".jsonl") and datetime.datetime.fromtimestamp(os.path.getmtime(fp)).strftime("%Y-%m-%d") == today:
                    for line in open(fp, encoding="utf-8", errors="replace"):
                        if '"usage"' in line and today in line[:400]:
                            try:
                                u = json.loads(line)["message"]["usage"]
                                tok += u.get("input_tokens", 0) + u.get("output_tokens", 0) + u.get("cache_creation_input_tokens", 0)
                            except Exception:
                                pass
        d["클로드"].append({"이름": "오늘 이 PC에서 쓴 양(토큰, 캐시 읽기 제외) · 남은 %는 터미널 claude → /usage", "토큰": tok})
    except Exception as e:
        d["클로드"].append({"이름": f"확인 실패: {e}"})
    _usage.update(at=now(), data=d)
    return d


# ── 🏁 최종본(_최종본/<팀 폴더>/*.lnk) 목록과 열기: 파일 캐비넷에서 본다
FINAL = os.path.join(ROOT, "_최종본")


def lnk_target(p):  # 바로가기(.lnk)가 가리키는 파일 경로(LinkInfo의 유니코드 경로, 없으면 ANSI)
    import struct
    b = open(p, "rb").read()
    fl, o = struct.unpack_from("<I", b, 0x14)[0], 0x4C
    if fl & 1:
        o += 2 + struct.unpack_from("<H", b, o)[0]
    if not fl & 2:
        return ""
    li = b[o:]
    hs, lbp = struct.unpack_from("<I", li, 4)[0], struct.unpack_from("<I", li, 16)[0]
    if hs >= 0x24 and struct.unpack_from("<I", li, 0x1C)[0]:
        s = struct.unpack_from("<I", li, 0x1C)[0]; e = s
        while li[e:e + 2] != b"\0\0": e += 2
        return li[s:e].decode("utf-16le")
    return li[lbp:li.index(b"\0", lbp)].decode("mbcs", "replace")


def final_list():
    out = []
    for team in sorted(os.listdir(FINAL)) if os.path.isdir(FINAL) else []:
        d = os.path.join(FINAL, team)
        for f in sorted(os.listdir(d), reverse=True) if os.path.isdir(d) else []:
            if not f.lower().endswith(".lnk"):
                continue
            try:
                t = lnk_target(os.path.join(d, f))
            except Exception:
                t = ""
            rel = os.path.relpath(t, ROOT).replace("\\", "/") if t and t.lower().startswith(ROOT.lower()) else t
            out.append({"팀": team, "이름": f[:-4], "대상": rel, "있음": bool(t) and os.path.exists(t)})
    return out


# ── 🔀 업무흐름도 (Google Opal 스타일 시각 흐름도 저장·실행)
FLOWS_FILE = os.path.join(자리.SET, "업무흐름도.json")


def load_flows():
    try:
        data = json.load(open(FLOWS_FILE, encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (FileNotFoundError, OSError, ValueError):
        return []


def save_flows(flows):
    """메모리/업무흐름도.json 원자적 저장 (UTF-8)."""
    if not isinstance(flows, list):
        return "흐름도 목록 형식이 맞지 않습니다"
    with file_lock:
        os.makedirs(os.path.dirname(FLOWS_FILE), exist_ok=True)
        tmp = FLOWS_FILE + ".새"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(flows[:50], f, ensure_ascii=False, indent=1)
        os.replace(tmp, FLOWS_FILE)
    return ""


def build_flow_plan(data):
    """업무흐름도({이름, 입력, nodes, edges} 또는 레거시 단계 목록) → (order_text, plan, err).
    DAG 위상 정렬로 레벨별 순차·병렬 실행 계획(계획)을 바로 만든다."""
    name = str(data.get("이름") or "업무흐름도").strip()[:80]
    user_in = str(data.get("입력") or "").strip()[:4000]
    people = staff()
    team_lead = {}
    for who, (tm, role) in people.items():
        if tm not in team_lead or "팀장" in role:
            team_lead[tm] = who

    def pick_who(node):
        who = str(node.get("직원") or "").strip()
        tm = str(node.get("팀") or "").strip()
        kind = str(node.get("종류") or "직원").strip()
        is_temp = kind == "알바" or tm == "임시알바" or who.startswith(("알바", "🔥"))
        if is_temp:
            nm = who or "알바"
            return (nm if nm.startswith("🔥") else "🔥 " + nm), True
        if who in people:
            return who, False
        if tm and tm in team_lead:
            return team_lead[tm], False
        return SEC(), False

    if len(data.get("nodes") or data.get("단계") or []) > MAX_STEPS:
        return "", None, f"카드는 최대 {MAX_STEPS}개까지 실행할 수 있습니다. 흐름도를 둘로 나눠 주십시오."
    if isinstance(data.get("nodes"), list) and data["nodes"]:
        nodes = {str(n.get("id")): n for n in data["nodes"] if isinstance(n, dict) and n.get("id")}
        if not nodes:
            return "", None, "실행할 단계가 없습니다"
        edges = [e for e in (data.get("edges") or []) if isinstance(e, dict) and str(e.get("from")) in nodes and str(e.get("to")) in nodes and e["from"] != e["to"]]
        indeg = {nid: 0 for nid in nodes}
        adj = {nid: [] for nid in nodes}
        inc = {nid: [] for nid in nodes}
        for e in edges:
            u, v = str(e["from"]), str(e["to"])
            adj[u].append(v)
            inc[v].append((u, str(e.get("note") or "").strip()[:500]))
            indeg[v] += 1
        q = [nid for nid in nodes if indeg[nid] == 0]
        levels, seen = [], 0
        while q:
            levels.append(q)
            seen += len(q)
            nxt = []
            for u in q:
                for v in adj[u]:
                    indeg[v] -= 1
                    if indeg[v] == 0:
                        nxt.append(v)
            q = nxt
        if seen < len(nodes):
            return "", None, "흐름도에 되돌아가는 순환 연결이 있습니다. 선을 확인해 주십시오."
        input_ids = {nid for nid, n in nodes.items() if str(n.get("종류")) == "입력"}
        tasks = []
        for gidx, lvl in enumerate(levels, 1):
            exec_ids = [nid for nid in lvl if nid not in input_ids]
            if not exec_ids:
                continue
            par = len(exec_ids) > 1
            for nid in exec_ids:
                n = nodes[nid]
                who, temp = pick_who(n)
                notes = []
                for u, note in inc[nid]:
                    src_title = str(nodes[u].get("제목") or u)
                    if note:
                        notes.append(f"- [{src_title} → {n.get('제목') or nid}] {note}")
                prompt = f"[단계: {n.get('제목') or '작업'}]\n"
                if user_in and (any(u in input_ids for u, _ in inc[nid]) or not inc[nid]):
                    prompt += f"[대표님 입력]\n{user_in}\n\n"
                if notes:
                    prompt += "[앞 단계에서 넘긴 지시]\n" + "\n".join(notes) + "\n\n"
                prompt += str(n.get("지시") or "").strip() or "맡은 단계를 처리하고 결과를 정리한다."
                tasks.append({"직원": who, "일": prompt, "동시": par, "그룹": gidx, **({"임시": True} if temp else {})})
    elif isinstance(data.get("단계"), list) and data["단계"]:
        tasks = []
        for idx, s in enumerate(data["단계"][:MAX_STEPS], 1):
            if not isinstance(s, dict) or str(s.get("종류")) == "입력":
                continue
            who, temp = pick_who(s)
            prompt = f"[단계: {s.get('제목') or '작업'}]\n"
            if user_in and idx <= 2:
                prompt += f"[대표님 입력]\n{user_in}\n\n"
            prompt += str(s.get("지시") or "").strip() or "맡은 단계를 처리하고 결과를 정리한다."
            tasks.append({"직원": who, "일": prompt, "동시": bool(s.get("병렬")), **({"임시": True} if temp else {})})
    else:
        return "", None, "실행할 단계가 없습니다"
    if not tasks:
        return "", None, "입력 외에 실행할 작업 단계를 1개 이상 넣어 주십시오"
    order_text = f"🔀 {name}" + (f"\n{user_in}" if user_in else "")
    plan = {"계획": f"업무흐름도 「{name}」 ({len(tasks)}단계) 실행", "일": tasks}
    return order_text, plan, ""


class H(BaseHTTPRequestHandler):
    def cors(self):
        o = self.headers.get("Origin")
        if o in ALLOWED:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def reply(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST")
        self.end_headers()

    def outside(self):
        """다른 이름으로 몰래 들어오는 웹사이트를 막는다."""
        return self.headers.get("Host") not in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self):
        if self.outside():
            return self.reply(403, {"error": "허용되지 않은 주소"})
        if self.path.startswith("/brains"):
            return self.reply(200, brains())
        if self.path.startswith("/chats"):
            return self.reply(200, chat_list())
        if self.path.startswith("/chat"):
            c = chat_load(self.path.split("id=")[-1]) if "id=" in self.path else None
            if c and c["id"] in partial:
                c["쓰는중"] = partial[c["id"]]
            return self.reply(200 if c else 404, c or {"error": "대화가 없습니다"})
        if self.path.startswith("/usage"):
            return self.reply(200, usage())
        if self.path.startswith("/approvals"):  # ✍️ 결재함 목록
            return self.reply(200, 결재함.listing())
        if self.path.startswith("/routine"):  # ⏰ 정기 업무판
            try:
                return self.reply(200, 정기업무.board())
            except Exception as e:
                log_error("정기 업무판", "도우미", {}, repr(e))
                return self.reply(500, {"error": "정기 업무 목록(메모리/정기업무.json)을 읽지 못했습니다"})
        if self.path.startswith("/month"):  # 📅 월간 기록: /month?m=2026-12
            try:
                return self.reply(200, 월간기록.build(todo_dirs(), self.path.split("m=")[-1] if "m=" in self.path else ""))
            except Exception as e:
                log_error("월간 기록", "도우미", {}, repr(e))
                return self.reply(500, {"error": "월간 기록을 만들지 못했습니다"})
        if self.path.startswith("/self"):  # 🌅 스스로 일하기
            try:
                return self.reply(200, 스스로.board(*self_teams()[:2]))
            except Exception as e:
                log_error("스스로 일하기", "도우미", {}, repr(e))
                return self.reply(500, {"error": "할 일 목록을 읽지 못했습니다"})
        if self.path.startswith("/limits"):  # 🔋 팀별 사용 한도
            return self.reply(200, 팀한도.board(dict.fromkeys(["비서실"] + [t for t, _ in staff().values()])))
        if self.path.startswith("/final"):
            return self.reply(200, final_list())
        if self.path.startswith("/flows"):  # 🔀 업무흐름도 목록
            return self.reply(200, {"흐름도": load_flows()})
        with lock:
            snap = {"running": state["running"], "orders": [{k: x[k] for k in SHOW if k in x} for x in state["orders"]], "working": list(working.values())}
        b = read_brain()
        try:
            need_restart = os.path.getmtime(__file__) > BOOT_MTIME + 0.5
        except OSError:
            need_restart = False
        self.reply(200, dict(snap, brain=b, features=features(b), needRestart=need_restart, 완공=자리.done(), 설치=자리.installed()))

    def do_POST(self):
        o = self.headers.get("Origin")
        if self.outside() or not (o is None or o in ALLOWED):  # 다른 웹사이트가 몰래 시키는 것 막기
            return self.reply(403, {"error": "허용되지 않은 페이지"})
        n = int(self.headers.get("Content-Length") or 0)
        try:
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except ValueError:
            data = {}
        if self.path.startswith(("/stop", "/resume")):  # 명령 멈춤·이어하기: {id}
            err = (stop_order if self.path.startswith("/stop") else resume_order)(str(data.get("id", "")))
            return self.reply(409, {"error": err}) if err else self.reply(200, {"ok": True})
        if self.path.startswith("/quit"):  # 서버실행을 다시 눌렀을 때 새 도우미에 자리를 비켜 준다
            if o is not None or state["running"] or working:
                return self.reply(409, {"error": "일하는 중입니다"})
            self.reply(200, {"ok": True})
            os._exit(0)
        if self.path.startswith("/month"):  # 📅 비서에게 그 달 정리 맡기기: {달}
            if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", str(data.get("달", ""))):
                return self.reply(400, {"error": "달이 맞지 않습니다"})
            title = 월간기록.order(data["달"], 0, 0).splitlines()[0]
            with lock:
                dup = any(x["상태"] in ("대기", "하는 중", "멈추는 중") and x["text"].startswith(title) for x in state["orders"])
            if dup:
                return self.reply(409, {"error": "비서가 이미 하고 있습니다"})
            try:
                month_ask(data["달"])
            except Exception as e:
                log_error("월간 기록", "도우미", {}, repr(e))
                return self.reply(500, {"error": "맡기지 못했습니다"})
            return self.reply(200, {"ok": True})
        if self.path.startswith("/self"):  # 🌅 스스로 일하기 바꾸기
            try:
                err = self_set(data)
            except Exception as e:
                log_error("스스로 일하기", "도우미", {}, repr(e))
                err = "저장하지 못했습니다"
            return self.reply(409, {"error": err}) if err else self.reply(200, {"ok": True})
        if self.path.startswith("/limits"):  # 팀별 한도 바꾸기: {팀(비면 기본값), 분(0이면 한도 없음, null이면 기본값으로)}
            team, m = str(data.get("팀", "")), data.get("분")
            if team and team not in {"비서실"} | {t for t, _ in staff().values()}:
                return self.reply(400, {"error": "없는 팀입니다"})
            if not (m is None and team) and not (type(m) is int and 0 <= m <= 1440):
                return self.reply(400, {"error": "0부터 1440 사이 숫자로 적어 주십시오"})
            try:
                팀한도.set_limit(team, m)
            except OSError as e:
                log_error("팀별 한도", "도우미", {}, repr(e))
                return self.reply(500, {"error": "저장하지 못했습니다"})
            return self.reply(200, {"ok": True})
        if self.path.startswith("/approval"):  # 결재함: {id, 판, 할것: 승인|반려|보냄|내림|완료|되돌리기, 말}
            try:
                err = approve(str(data.get("id", "")), data.get("판"), str(data.get("할것", "")), str(data.get("말", "")).strip()[:1000])
            except Exception as e:
                log_error("결재함", "도우미", {}, repr(e))
                err = "저장하지 못했습니다"
            return self.reply(409, {"error": err}) if err else self.reply(200, {"ok": True})
        if self.path.startswith("/smoke"):  # 🚬 쉴 때 담배: {직원, 켬}
            name = str(data.get("직원", ""))
            if name not in staff():
                return self.reply(400, {"error": "없는 직원입니다"})
            try:
                return self.reply(200, {"ok": True, "담배": smoke(name, data.get("켬") is True)})
            except OSError as e:
                log_error("휴게 설정", "도우미", {}, repr(e))
                return self.reply(500, {"error": "저장하지 못했습니다"})
        if self.path.startswith("/brain"):  # 두뇌 바꾸기: kind 직원|팀|회사|동시|기능
            kind, key, v = data.get("kind"), str(data.get("key", "")), data.get("value")
            brain = read_brain()
            if kind == "기능":  # 홈페이지 기능·권한 설정
                d = data.get("value") or {}
                if not isinstance(d, dict):
                    return self.reply(400, {"error": "기능 설정 값이 맞지 않습니다"})
                cur = features(brain)
                for k, val in d.items():
                    if k in DEFAULT_FEATURES:
                        cur[k] = bool(val)
                brain["기능"] = cur
                save_brain(brain)
                return self.reply(200, {"ok": True, "brain": brain, "features": cur})
            if v is not None and kind != "동시":
                if not isinstance(v, dict) or v.get("ai") not in AIS:
                    return self.reply(400, {"error": "AI 이름이 맞지 않습니다"})
                v = {"ai": v["ai"], "모델": str(v.get("모델", ""))[:40], "노력": str(v.get("노력", ""))[:10]}
            if kind == "동시":  # AI별 동시 처리 개수 {"클로드":1,...}
                d = data.get("value") or {}
                had = brain.get("동시처리") or {}
                brain["동시처리"] = {a: max(1, min(5, int(d.get(a, had.get(a, 1))))) for a in AIS}
                if "전체" in d:  # 모두 합쳐 한 번에
                    brain["동시전체"] = max(1, min(9, int(d["전체"])))
                save_brain(brain)
                with busy_cv:
                    busy_cv.notify_all()
                return self.reply(200, {"ok": True, "brain": brain})
            if kind == "회사" and v:
                brain["회사기본값"] = v
            elif kind in ("직원", "팀") and key:
                box = brain.setdefault("직원" if kind == "직원" else "팀기본값", {})
                if v: box[key] = v
                else: box.pop(key, None)
            else:
                return self.reply(400, {"error": "무엇을 바꿀지 모르겠습니다"})
            save_brain(brain)
            return self.reply(200, {"ok": True, "brain": brain})
        if self.path.startswith("/chat"):  # 이어지는 대화: {id(없으면 새 대화), text}
            text = str(data.get("text", "")).strip()[:4000]
            if not text:
                return self.reply(400, {"error": "말이 비었습니다"})
            cid = chat_say(str(data.get("id") or ""), text)
            return self.reply(200, {"ok": True, "id": cid}) if cid else self.reply(409, {"error": "아직 답하는 중입니다"})
        if self.path.startswith("/flow-run"):  # 🔀 업무흐름도 바로 실행 (비서 계획 단계 생략)
            order_text, plan, err = build_flow_plan(data)
            if err:
                return self.reply(400, {"error": err})
            o = add_order(order_text, 계획=plan)
            return self.reply(200, {"ok": True, "id": o["id"], "단계수": len(plan["일"])})
        if self.path.startswith("/flows"):  # 🔀 업무흐름도 저장
            err = save_flows(data.get("흐름도"))
            return self.reply(400, {"error": err}) if err else self.reply(200, {"ok": True})
        if self.path.startswith("/openfinal"):  # 🏁 최종본 바로가기 열기: {팀, 이름} → 그 .lnk를 윈도우 기본 프로그램으로 연다
            team, name = os.path.basename(str(data.get("팀", ""))), os.path.basename(str(data.get("이름", "")))
            p = os.path.join(FINAL, team, name + ".lnk")
            if not (team and name and os.path.isfile(p)):
                return self.reply(404, {"error": "바로가기가 없습니다"})
            if not hasattr(os, "startfile"):
                return self.reply(400, {"error": "윈도우에서만 열 수 있습니다"})
            os.startfile(p)
            return self.reply(200, {"ok": True})
        if self.path.startswith("/memory"):  # 🧠 대화 한 줄을 메모리로: {dir, 줄: {날짜,시각,누가,누구에게,말}}
            err = memory_add(data.get("dir", ""), data.get("줄") or {})
            return self.reply(400, {"error": err}) if err else self.reply(200, {"ok": True})
        if self.path.startswith("/todos"):  # 남은 일 여러 개: {줄: [{dir, 일}], 할것} 또는 {되돌리기: 번호}
            try:
                if data.get("되돌리기"):
                    n, err = todo_undo(str(data["되돌리기"]))
                    out = {"ok": not err, "error": err}
                elif data.get("할것") in ("완료", "미룸", "중지", "다시", "중요", "보통"):
                    n, uid, err = todo_many(list(data.get("줄") or [])[:500], data["할것"])
                    out = {"ok": not err, "수": n, "되돌리기": uid, "error": err}
                else:
                    out = {"ok": False, "error": "모르는 처리입니다"}
                threading.Thread(target=memory_rebuild, daemon=True).start()
            except Exception as e:
                log_error("남은 일 여러 개", "도우미", {}, repr(e))
                out = {"ok": False, "error": "저장하지 못했습니다"}
            return self.reply(200, out)
        if self.path.startswith("/todo"):  # 남은 일: {dir, 일, 할것: 완료|미룸|중지|다시|명령, 말}
            act, words = str(data.get("할것", "")), str(data.get("말", "")).strip()[:1000]
            if act == "명령" and not words:
                return self.reply(400, {"error": "명령이 비었습니다"})
            try:
                err = todo_act(str(data.get("dir", "")), str(data.get("일", "")), act, words)
                threading.Thread(target=memory_rebuild, daemon=True).start()
            except Exception as e:
                log_error("남은 일 처리", "도우미", {}, repr(e))
                err = "저장하지 못했습니다"
            return self.reply(400 if err else 200, {"error": err} if err else {"ok": True})
        order = str(data.get("text", "")).strip()
        if not order:
            return self.reply(400, {"error": "지시가 비었습니다"})
        if not 자리.done():
            return self.reply(409, {"error": "아직 회사를 차리기 전입니다. 💬 대화에서 먼저 회사를 차려 주십시오."})
        add_order(order, **({"크런치": True} if data.get("crunch") else {}))
        self.reply(200, {"ok": True})

    def log_message(self, *a):
        pass


class Server(ThreadingHTTPServer):
    def handle_error(self, request, client_address):  # 화면을 닫거나 새로고침해서 끊긴 연결은 오류가 아니다
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


if __name__ == "__main__":
    print(f"AI 회사 도우미 켜짐: http://127.0.0.1:{PORT}  (이 창을 닫으면 꺼집니다)")
    server = Server(("127.0.0.1", PORT), H)  # 자리를 먼저 잡고(이미 켜져 있으면 여기서 멈춤) 목록을 읽는다
    load_orders()
    threading.Thread(target=holiday_watch, daemon=True).start()  # 📅 공휴일
    threading.Thread(target=self_watch, daemon=True).start()  # 🌅 정한 시각에 남은 일을 스스로
    threading.Thread(target=month_watch, daemon=True).start()  # 📅 달마다 월간 기록과 못 끝낸 일
    threading.Thread(target=usage_check, daemon=True).start()  # 첫 화면이 기다리지 않게 미리 확인
    server.serve_forever()
