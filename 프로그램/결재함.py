# 결재함: 직원이 쓴 메일 초안·견적서를 모아 대표님 승인을 기다린다
# 한 건 = AI팀/비서실/작업/프로그램기록/결재함/<번호>.json 하나. 승인해도 아무것도 보내지 않고 "보낼 준비 완료"로만 바뀐다. 보내기는 대표님이 직접.
# 다른 AI 앱도 같은 모양의 JSON 파일을 이 폴더에 새로 만들면 화면에 보인다.
# 상태: 대기 → 준비완료 → 보냄 / 반려하면 고치는중 → 대기 / 내림(안 쓰기로) / 완료(다른 데서 이미 끝낸 일, 메모는 완료메모)
import datetime, json, os, re, threading, uuid
import 자리

ROOT = 자리.ROOT
BOX = os.path.join(자리.DATA, "결재함")
REASONS = os.path.join(ROOT, "메모리", "규칙", "반려이유.md")  # 반려 이유: 다음에 같은 팀이 일할 때 같이 읽힌다
BLOCK = re.compile(r"\[\[결재\]\](.*?)\[\[/결재\]\]", re.S)
MAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")
KINDS = ("메일", "견적서")
lock = threading.RLock()

GUIDE = ("고객에게 보낼 메일 초안이나 견적서를 만들었으면, 마지막으로 다듬은 사람이 답 안에 한 건마다 아래 상자를 넣는다(대표님 결재함에 올라간다). 보냈다고 말하지 않는다. "
         "받는 사람 주소는 회사 기록이나 대표님 말에서 확인한 것만 쓰고, 모르면 '확인 필요'라고 쓴다.\n"
         "[[결재]]\n종류: 메일 또는 견적서\n제목: 메일 제목이나 견적서 이름\n받는사람: 이름 <주소>\n금액: 있을 때만\n파일: 붙일 파일 경로나 링크, 쉼표로 구분\n근거: 금액·날짜·주소를 확인한 파일 경로, 쉼표로 구분\n내용:\n보낼 글 전체\n[[/결재]]\n")


def stamp():
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M")


def one(body):
    """상자 안 글 → {종류, 제목, …, 내용}. 모양이 틀리면 None."""
    head, sep, text = re.split(r"(?m)^(\s*내용\s*:)", body, maxsplit=1) if re.search(r"(?m)^\s*내용\s*:", body) else (body, "", "")
    x = {m.group(1): m.group(2).strip() for m in re.finditer(r"(?m)^\s*(종류|제목|받는사람|금액|파일|근거)\s*:[ \t]*(.*)$", head)}
    x["내용"] = text.strip()
    x["종류"] = next((k for k in KINDS if k in x.get("종류", "")), "")
    if not (x["종류"] and x.get("제목") and x["내용"]):
        return None
    for k in ("파일", "근거"):
        x[k] = [p.strip().strip("`") for p in x.get(k, "").split(",") if p.strip() and p.strip() not in ("없음", "-")]
    return x


def parse(text):
    """답 → (결재 올릴 것들, 상자를 짧은 말로 바꾼 답). 읽지 못한 상자는 글에 그대로 둔다."""
    found = []

    def swap(m):
        x = one(m.group(1))
        if not x:
            return m.group(0)
        found.append(x)
        return f"(✍️ 결재함에 올림: {x['종류']} 「{x['제목']}」)"
    return found, BLOCK.sub(swap, text)


def merge(groups):
    """여러 직원이 같은 건을 차례로 다듬었으면 마지막 것만 남긴다."""
    out = {}
    for x in groups:
        out[(x["종류"], re.sub(r"\s", "", x["제목"]))] = x
    return list(out.values())


def path(i):
    return os.path.join(BOX, i + ".json")


def load(i):
    if not i or os.path.basename(i) != i or not os.path.isfile(path(i)):
        return None
    try:
        x = json.load(open(path(i), encoding="utf-8-sig"))
    except (OSError, ValueError):
        return None
    if not isinstance(x, dict) or not x.get("제목"):
        return None
    x["id"] = i
    x.setdefault("상태", "대기"); x.setdefault("판", 1); x.setdefault("종류", "메일"); x.setdefault("내용", "")
    return x


def save(x):
    os.makedirs(BOX, exist_ok=True)
    s = json.dumps(x, ensure_ascii=False, indent=1)
    with open(path(x["id"]), "w", encoding="utf-8") as f:
        f.write(s)


def listing():
    """안 끝난 것 전부 + 끝난 것 최근 20건. 새것이 위."""
    names = sorted((f[:-5] for f in os.listdir(BOX) if f.endswith(".json")), reverse=True) if os.path.isdir(BOX) else []
    rows, done = [], 0
    for n in names:
        x = load(n)
        if not x:
            rows.append({"id": n, "제목": n, "상태": "못읽음", "판": 0})
            continue
        if x["상태"] in ("보냄", "내림", "완료"):
            done += 1
            if done > 20:
                continue
        rows.append({k: v for k, v in x.items() if k != "이전판"} | {"이전판수": len(x.get("이전판", []))})
    return rows


def known_mails():
    """회사 기록에 나온 메일 주소. 지어낸 주소를 잡으려고, 일을 시작하기 전에 모은다."""
    out, dirs = set(), [자리.SET, os.path.join(자리.SET, "규칙"), os.path.join(자리.SET, "팀")]
    for d in 자리.work_dirs():
        dirs += [자리.path(d), os.path.dirname(자리.path(d))]
    for d in dirs:
        for f in os.listdir(d) if os.path.isdir(d) else []:
            if f.endswith((".md", ".js")):
                try:
                    out |= {m.lower() for m in MAIL.findall(open(os.path.join(d, f), encoding="utf-8", errors="replace").read())}
                except OSError:
                    pass
    return out


def warn_mail(x, known):
    if x["종류"] != "메일":
        return ""
    got = [m.lower() for m in MAIL.findall(x.get("받는사람", ""))]
    if not got:
        return "받는 사람 주소가 없습니다. 보내기 전에 확인해 주십시오."
    odd = [m for m in got if m not in known]
    return f"회사 기록에 없던 주소입니다: {', '.join(odd)}. 맞는지 확인해 주십시오." if odd else ""


def add(x, who, team, title, known=None, check=None, old=None):
    """새로 올리거나(old 없음), 반려했던 건을 새 판으로 바꾼다."""
    with lock:
        warn = warn_mail(x, known) if known is not None else ""
        if old:
            now_ = load(old)
            if now_:
                keep = {k: now_.get(k) for k in ("판", "제목", "받는사람", "금액", "내용", "반려", "고친때")}
                # 처음에 기록에 없던 주소는 고친 판에서도 계속 알린다(그사이 초안 파일에 적혀 기록처럼 보일 수 있다)
                if now_.get("경고") and MAIL.findall(now_.get("받는사람") or "") == MAIL.findall(x.get("받는사람", "")):
                    warn = now_["경고"]
                now_.update({k: v for k, v in x.items() if v})
                now_.update({"상태": "대기", "판": now_["판"] + 1, "고친때": stamp(), "경고": warn, "검수": check, "메모": "",
                             "이전판": now_.get("이전판", []) + [keep]})
                save(now_)
                return now_
        t = datetime.datetime.now()
        n = dict(x, id=f"{t:%Y-%m-%d_%H%M%S}_{uuid.uuid4().hex[:4]}", 상태="대기", 판=1, 직원=who, 팀=team, 일=title, 올린때=stamp(), 경고=warn, 검수=check)
        save(n)
        return n


def change(i, **kw):
    with lock:
        x = load(i)
        if x:
            x.update(kw)
            save(x)
        return x


def add_reason(x, why):
    os.makedirs(os.path.dirname(REASONS), exist_ok=True)
    new = not os.path.exists(REASONS)
    why = " ".join(why.split())
    with lock, open(REASONS, "a", encoding="utf-8") as f:
        if new:
            f.write("# 반려 이유 모음\n\n> 대표님이 결재함에서 돌려보내며 적은 이유. 같은 팀이 일할 때 최근 것을 같이 읽는다. 맞지 않게 된 줄은 지워도 된다.\n\n")
        f.write(f"- {stamp()} · {x.get('팀', '')} · {x['종류']} 「{x['제목']}」 · {why}\n")


def reasons(team):
    try:
        rows = [r.strip() for r in open(REASONS, encoding="utf-8") if r.startswith("- ") and f"· {team} ·" in r]
    except OSError:
        return ""
    return "대표님이 전에 이 팀 초안을 돌려보내며 적은 이유다. 같은 실수를 하지 않는다:\n" + "\n".join(rows[-12:]) + "\n" if rows else ""
