"""AI 회사 멀티 AI 공용 자동 검사기 (문법 + 개인정보/비밀키 유출 차단).

사용법:
  CLI:  python 프로그램/자동검사.py <파일경로> [파일경로 ...]
  Hook: python "$CLAUDE_PROJECT_DIR/프로그램/자동검사.py" --hook  (Claude Code PostToolUse)
종료 코드: 0=통과, 2=오류/차단 (Claude Code 훅에서 stderr를 모델로 되먹임)
"""

import json
import os
import py_compile
import re
import subprocess
import sys
import tempfile
from pathlib import Path

for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
try:
    sys.stdin.reconfigure(encoding="utf-8-sig", errors="replace")
except Exception:
    pass

SKIP_DIRS = {"_백업", ".git", "node_modules", "__pycache__"}
SKIP_SECRET_FILES = {"api출처관리.md", "자동검사.py"}
BINARY_EXTS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf",
    ".docx", ".xlsx", ".xls", ".pptx", ".hwp", ".hwpx", ".zip",
    ".mp3", ".mp4", ".wav", ".ttf", ".woff", ".woff2", ".exe", ".dll", ".pyc",
}

SECRET_RULES = [
    ("주민등록번호 패턴", re.compile(r"(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])-[1-4]\d{6}(?!\d)")),
    ("Google API 키", re.compile(r"AIza[0-9A-Za-z\-_]{35}")),
    ("OpenAI/Anthropic API 키", re.compile(r"\bsk-(?:proj-|ant-)?[A-Za-z0-9\-_]{20,}\b")),
    ("GitHub 토큰", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b")),
    ("Slack 토큰", re.compile(r"\bxox[baprs]-[A-Za-z0-9\-]{10,}\b")),
    ("AWS 액세스 키", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("개인키(Private Key)", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
]


def check_file(path_str: str) -> list[str]:
    p = Path(path_str)
    if p.is_dir() or any(part in SKIP_DIRS for part in p.parts):
        return []
    ext = p.suffix.lower()
    if ext in BINARY_EXTS:
        return []

    errors: list[str] = []

    if ext == ".py":
        fd, tmp_pyc = tempfile.mkstemp(suffix=".pyc")
        os.close(fd)
        try:
            py_compile.compile(str(p), cfile=tmp_pyc, doraise=True)
        except py_compile.PyCompileError as exc:
            errors.append(f"Python 문법 오류: {exc.msg}")
        finally:
            try:
                os.remove(tmp_pyc)
            except OSError:
                pass

    elif ext == ".json":
        try:
            json.loads(p.read_text(encoding="utf-8-sig"))
        except (json.JSONDecodeError, OSError) as exc:
            errors.append(f"JSON 오류: {exc}")

    elif ext in {".js", ".mjs", ".cjs"}:
        try:
            res = subprocess.run(
                ["node", "--check", str(p)],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=5,
            )
            if res.returncode != 0:
                detail = (res.stderr or res.stdout).strip()
                errors.append(f"JS 문법 오류: {detail}")
        except FileNotFoundError:
            pass
        except subprocess.TimeoutExpired:
            errors.append("JS 문법 검사 시간 초과(5초)")

    if p.name.lower() not in SKIP_SECRET_FILES:
        try:
            text = p.read_text(encoding="utf-8", errors="replace")
        except OSError as exc:
            errors.append(f"파일 읽기 오류: {exc}")
            return errors
        for lineno, line in enumerate(text.splitlines(), 1):
            for label, pattern in SECRET_RULES:
                if pattern.search(line):
                    errors.append(
                        f"보안/개인정보 차단: {label} 감지 (line {lineno}) — 값을 지우거나 환경변수를 쓰십시오"
                    )

    return errors


def run_hook() -> int:
    raw = sys.stdin.read().lstrip("\ufeff").strip()
    if not raw:
        return 0
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        return 0
    tool_input = payload.get("tool_input") or {}
    fp = tool_input.get("file_path") or tool_input.get("path") or ""
    if not fp or not os.path.isfile(fp):
        return 0
    errs = check_file(fp)
    if errs:
        print(f"[자동검사 실패] {fp}", file=sys.stderr)
        for err in errs:
            print(f" - {err}", file=sys.stderr)
        return 2
    return 0


def main() -> int:
    args = sys.argv[1:]
    if "--hook" in args:
        return run_hook()
    paths = [a for a in args if not a.startswith("-")]
    if not paths:
        print("사용법: python 프로그램/자동검사.py <파일경로> [...]", file=sys.stderr)
        return 2
    failed = False
    for fp in paths:
        if not os.path.isfile(fp):
            print(f"[자동검사 실패] 파일 없음: {fp}", file=sys.stderr)
            failed = True
            continue
        errs = check_file(fp)
        if errs:
            print(f"[자동검사 실패] {fp}", file=sys.stderr)
            for err in errs:
                print(f" - {err}", file=sys.stderr)
            failed = True
        else:
            print(f"[자동검사 통과] {fp}")
    return 2 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
