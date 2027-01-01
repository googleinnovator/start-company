# 서버실행 이 부르는 시작 파일(이름을 영어로 둬야 배치 파일 글자가 안 깨진다). 실제 내용은 도우미.py.
# 예전 도우미가 켜져 있으면 끄고 새로 켠다. 단, AI가 일하는 중이면 끊지 않고 그대로 둔다.
import json, os, runpy, sys, time, urllib.request
here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
URL = "http://127.0.0.1:8778/"


def ask(path="", data=None):
    try:
        return json.load(urllib.request.urlopen(urllib.request.Request(URL + path, data), timeout=3))
    except Exception:
        return None


old = ask()
if old:
    if old.get("running") or old.get("working"):
        print("\n지금 AI가 일하는 중이라 켜져 있던 도우미를 그대로 뒀습니다. 일이 끝난 뒤 서버실행을 다시 눌러 주십시오.")
        sys.exit()
    ask("quit", b"{}")
    for _ in range(20):
        if not ask():
            break
        time.sleep(.3)
    else:
        print("\n다른 AI 회사가 이미 켜져 있습니다. 그 회사의 검은 창을 닫고 서버실행을 다시 눌러 주십시오.")
        sys.exit()
runpy.run_path(os.path.join(here, "도우미.py"), run_name="__main__")
