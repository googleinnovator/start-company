# 자리: 회사 파일이 어디에 있는지, 회사설정.js 에 무엇이 적혀 있는지 알려 준다. 회사마다 다른 것은 모두 여기서 읽는다.
#   AI팀/(팀 폴더, 비서실, 직원)와 메모리/(회사설정.js, 규칙/, 화면 설정)가 회사 자료다. 이 프로그램 폴더는 새 판이 나오면 통째로 바꿔도 된다.
import json, os, re, shutil
import 옛자리

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                         # 회사 폴더
SET = os.path.join(ROOT, "메모리")                    # 화면에서 바꾸는 설정(두뇌, 한도, 정기 업무, 스스로 일하기)
CONFIG = os.path.join(SET, "회사설정.js")
PC = re.sub(r"[^\w-]", "_", os.environ.get("COMPUTERNAME") or "PC")
SEC_TEAM = "비서실"

# ── 회사 기록은 JS 파일이다. 노드(Node.js)가 없어도 읽을 수 있게 값만 직접 읽는다(코드는 실행하지 않는다).
SKIP = re.compile(r"(?:\s|//[^\n]*|/\*.*?\*/)*", re.S)
NUM = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
IDENT = re.compile(r"[^\W\d][\w$]*|[$_][\w$]*")
ESC = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "v": "\v", "0": "\0", "\n": ""}


class _Read:
    def __init__(self, s, i):
        self.s, self.i = s, i

    def skip(self):
        self.i = SKIP.match(self.s, self.i).end()

    def bad(self, why):
        raise ValueError(f"{self.s.count(chr(10), 0, self.i) + 1}번째 줄: {why}")

    def peek(self):
        self.skip()
        return self.s[self.i:self.i + 1]

    def text(self):
        q, out = self.s[self.i], []
        self.i += 1
        while True:
            c = self.s[self.i:self.i + 1]
            if not c or (c == "\n" and q != "`"):
                self.bad("따옴표가 닫히지 않았습니다")
            self.i += 1
            if c == q:
                return "".join(out)
            if c != "\\":
                out.append(c)
                continue
            c = self.s[self.i:self.i + 1]
            self.i += 1
            m = re.compile(r"\{([0-9a-fA-F]+)\}|([0-9a-fA-F]{4})").match(self.s, self.i) if c == "u" else re.compile(r"()([0-9a-fA-F]{2})").match(self.s, self.i) if c == "x" else None
            if m:
                out.append(chr(int(m[1] or m[2], 16)))
                self.i = m.end()
            else:
                out.append(ESC.get(c, c))

    def value(self):
        c = self.peek()
        if c == "{" or c == "[":
            return self.box(c)
        if c and c in "\"'`":
            v = self.text()
            while self.peek() == "+":  # "앞" + "뒤"
                self.i += 1
                if self.peek() not in ("'", '"', "`"):
                    self.bad("글을 잇는 곳을 읽지 못했습니다")
                v += self.text()
            return v.encode("utf-16", "surrogatepass").decode("utf-16", "replace")
        m = NUM.match(self.s, self.i)
        if m:
            self.i = m.end()
            n = float(m[0])
            return int(n) if n.is_integer() and "." not in m[0] else n
        m = IDENT.match(self.s, self.i)
        if m and m[0] in ("true", "false", "null", "undefined"):
            self.i = m.end()
            return {"true": True, "false": False}.get(m[0])
        self.bad("읽지 못하는 값이 있습니다")

    def box(self, c):
        self.i += 1
        end, out = ("}", {}) if c == "{" else ("]", [])
        while True:
            c = self.peek()
            if c == end:
                self.i += 1
                return out
            if end == "]":
                out.append(self.value())
            else:
                if c and c in "\"'":
                    k = self.text()
                else:
                    m = IDENT.match(self.s, self.i) or NUM.match(self.s, self.i) or self.bad("이름을 읽지 못했습니다")
                    k, self.i = m[0], m.end()
                if self.peek() != ":":
                    self.bad(f"'{k}' 뒤에 : 가 없습니다")
                self.i += 1
                out[k] = self.value()
            c = self.peek()
            if c == ",":
                self.i += 1
            elif c != end:
                self.bad("쉼표가 빠졌거나 괄호가 닫히지 않았습니다")


def js_text(s, name):
    m = re.search(r"(?m)^[ \t]*(?:window\.|const |let |var )" + re.escape(name) + r"\s*=\s*", s)
    if not m:
        raise ValueError(f"{name} 이 없습니다")
    r = _Read(s, m.end())
    v = r.value()
    if r.peek() == ";":
        r.i += 1
    if r.peek():  # 목록이 끝난 뒤에 남은 글이 있으면 잘못 붙인 줄이다
        r.bad("목록이 끝난 뒤에 다른 글이 있습니다")
    return v


def js_load(path, name, empty=None):
    """window.<name> = … 의 값. 파일이 없으면 empty, 읽지 못하면 ValueError."""
    try:
        with open(path, encoding="utf-8-sig") as f:
            s = f.read()
    except FileNotFoundError:
        return empty
    try:
        return js_text(s, name)
    except ValueError as e:
        raise ValueError(f"{os.path.relpath(path, ROOT)} {e}") from None


# ── 회사
_seen = {"tag": None, "c": {}}


def company():
    try:
        st = os.stat(CONFIG)
        tag = (st.st_mtime_ns, st.st_size)
        if tag != _seen["tag"]:
            _seen.update(c=js_load(CONFIG, "COMPANY") or {}, tag=tag)
    except (OSError, ValueError):
        pass  # 고치는 중이라 잠깐 못 읽으면 바로 앞 것을 쓴다
    return _seen["c"]


def done():
    return company().get("단계") == "완공"


def teams():
    """[{이름, 폴더, 직원}]"""
    return [{**t, "폴더": str(t.get("폴더") or "AI팀/" + t["이름"]).strip("/"), "직원": [p for p in t.get("직원") or [] if isinstance(p, dict) and p.get("이름")]}
            for t in company().get("팀") or [] if isinstance(t, dict) and t.get("이름")]


def lead(t):
    return next((p for p in t["직원"] if p.get("팀장")), t["직원"][0] if t["직원"] else None)


def sec():
    """지시를 받는 사람: 비서, 없으면 첫 팀장."""
    s = company().get("비서")
    if isinstance(s, dict) and s.get("이름"):
        return s["이름"]
    return next((lead(t)["이름"] for t in teams() if lead(t)), "비서")


def staff():
    """직원 이름 → (팀, 역할)"""
    out, s, b = {}, company().get("비서"), company().get("개발로봇")
    if isinstance(s, dict) and s.get("이름"):
        out[s["이름"]] = (SEC_TEAM, s.get("역할") or "비서")
    if isinstance(b, dict) and b.get("이름"):
        out[b["이름"]] = (SEC_TEAM, b.get("역할") or "3두뇌 코딩 로봇")
    for t in teams():
        for p in t["직원"]:
            out.setdefault(p["이름"], (t["이름"], (p.get("역할") or "") + ("" if not p.get("팀장") or "팀장" in (p.get("역할") or "") else " 팀장")))
    return out or {sec(): (SEC_TEAM, "비서")}


def boss_dir():
    b = str(company().get("대표실폴더") or "AI팀/비서실").strip("/")
    return b + "/작업"


def work_dirs():
    """{작업 폴더: 팀 이름}. 대표실·비서 기록은 AI팀/비서실/작업/ 에 있다."""
    return {boss_dir(): SEC_TEAM, **{t["폴더"] + "/작업": t["이름"] for t in teams()}}


def team_of(d):
    return work_dirs().get(d, d.split("/")[-2] if "/" in d else SEC_TEAM)


def now_at(rel):
    """옛 기록에 적힌 경로면 새 자리로 바꾼다."""
    rel = str(rel).replace("\\", "/")
    head = rel.split("/")[0]
    if not head or os.path.exists(os.path.join(ROOT, *rel.split("/"))):
        return rel
    team = {t["폴더"].split("/", 1)[1]: t["폴더"] for t in teams() if t["폴더"].startswith("AI팀/")}
    return 옛자리.new_place(rel, {**옛자리.MOVES, **team})


def path(rel):
    return os.path.join(ROOT, *now_at(rel).split("/"))


DATA = path(boss_dir() + "/프로그램기록")  # 프로그램이 적는 기록(결재함, 대화, 명령상태, 사용기록, 스스로)


# ── 이 컴퓨터
EXE = {"클로드": "claude", "챗GPT": "codex", "제미나이": "agy"}
EXTRA = os.pathsep.join([os.path.expanduser("~/.local/bin")] + ([os.path.expandvars(r"%LOCALAPPDATA%\agy\bin"), os.path.expandvars(r"%APPDATA%\npm")] if os.name == "nt" else ["/opt/homebrew/bin", "/usr/local/bin"]))


def exe(ai):
    return shutil.which(EXE[ai]) or shutil.which(EXE[ai], path=EXTRA)


def installed():
    return [ai for ai in EXE if exe(ai)]


def cloud_drive():
    """회사 폴더가 구글 드라이브 같은 연결된 드라이브에 있나. 코덱스의 보안 칸막이는 이런 곳에 파일을 쓰지 못한다."""
    if os.name != "nt":
        return False
    import ctypes
    root, name = os.path.splitdrive(ROOT)[0] + "\\", ctypes.create_unicode_buffer(261)
    ctypes.windll.kernel32.GetVolumeInformationW(root, name, 261, None, None, None, None, 0)
    return ctypes.windll.kernel32.GetDriveTypeW(root) == 4 or name.value.startswith("Google Drive")


def save_json(path_, data):
    os.makedirs(os.path.dirname(path_), exist_ok=True)
    with open(path_ + ".새", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(path_ + ".새", path_)
