# 1.2까지는 회사 자료가 회사 폴더 맨 위에 흩어져 있었다. 1.3부터 AI팀/ · 메모리/ · 프로그램/ 세 곳에 모은다.
# 옛 기록에 적힌 경로(마케팅팀/작업/…, 회사설정.js 등)를 새 자리로 바꿔 준다. 업데이트 도구도 이 표로 옮긴다.
import re

MOVES = {
    "회사설정.js": "메모리/회사설정.js",
    "회사규칙집.md": "메모리/규칙/회사규칙집.md",
    "AI별_할수있는일.md": "메모리/규칙/AI별_할수있는일.md",
    "직원": "AI팀/직원",
    "작업": "AI팀/비서실/작업",
    "캐릭터": "메모리/캐릭터",
    "AI별안내": "프로그램/AI별안내",
    "라이선스": "프로그램/라이선스",
    "스킨팩": "프로그램/스킨팩",
    "서버실행.command": "프로그램/맥용/서버실행.command",
}


def new_place(rel, moves=MOVES):
    """옛 경로 → 새 경로. 옮긴 적이 없으면 그대로."""
    head, _, rest = str(rel).replace("\\", "/").partition("/")
    to = moves.get(head)
    return (to + ("/" + rest if rest else "")) if to else str(rel)


def fix_text(s, moves=MOVES, team=False, strict=False):
    """안내 글 속의 옛 경로를 새 경로로. team=True 는 팀 폴더 안의 글(그 팀의 작업/ 은 그대로 둔다).
    strict=True 는 따옴표나 ` 바로 뒤에 오는 폴더만 바꾼다(사람이 쓴 "마케팅/홍보" 같은 말을 건드리지 않게)."""
    s = re.sub(r"(?<![\w/.])\.\./회사규칙집\.md", "../../메모리/규칙/회사규칙집.md", s)
    for old, to in sorted(moves.items(), key=lambda x: -len(x[0])):
        if team and old == "작업":
            continue
        tail = "" if re.search(r"\.\w+$", old) else "/"
        # "그 팀 `작업/…`", "팀 폴더의 `작업/…`" 처럼 팀 안쪽을 말하는 곳은 바꾸지 않는다
        keep = r"(?<!팀 `)(?<!팀의 `)(?<!폴더의 `)(?<!팀 )(?<!폴더의 )(?<!안의 )" if old == "작업" else ""
        s = re.sub((r"(?<=[`\"'])" if strict and tail else r"(?<![\w/>}.])") + keep + re.escape(old) + (tail or r"(?![A-Za-z0-9])"), lambda m: to + tail, s)
    return s
