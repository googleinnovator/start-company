#!/bin/bash
# 맥용 업데이트 (아직 실제 맥에서 시험하지 못했습니다)
cd "$(dirname "$0")/.." || exit 1
python3 -c 'import sys;sys.exit(sys.version_info<(3,9))' 2>/dev/null || { open python_help.html; exit 1; }
python3 update_company.py "$1"
read -r -p "Enter를 누르면 닫힙니다 "
