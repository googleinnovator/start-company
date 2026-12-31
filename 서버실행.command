#!/bin/bash
# 맥용 (아직 실제 맥에서 시험하지 못했어요)
cd "$(dirname "$0")/프로그램" || exit 1
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
python3 -c 'import sys;sys.exit(sys.version_info<(3,9))' 2>/dev/null || { open python_help.html; exit 1; }
python3 serve8777.py &
page=$!
trap 'kill $page 2>/dev/null' EXIT
sleep 2
[ -n "$NOOPEN" ] || open http://localhost:8777/index.html
python3 start_helper.py
