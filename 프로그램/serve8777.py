# 회사 화면을 보여 주는 작은 서버(http://localhost:8777). 이 컴퓨터 안에서만 열린다.
# POST /start-helper 는 꺼져 있는 도우미(8778)를 켠다.
import os, socket, subprocess, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OK = {"http://localhost:8777", "http://127.0.0.1:8777"}


def helper_on():
    try:
        socket.create_connection(("127.0.0.1", 8778), 0.5).close()
        return True
    except OSError:
        return False


class H(SimpleHTTPRequestHandler):
    def send_head(self):
        if "http://" + str(self.headers.get("Host")) not in OK:  # 다른 이름으로 몰래 들어오는 웹사이트를 막는다
            self.send_error(403)
            return None
        if self.path.split("?")[0] == "/%ED%9A%8C%EC%82%AC.html":  # 1.0 때 즐겨찾기한 회사.html
            self.send_response(302)
            self.send_header("Location", "/index.html")
            self.end_headers()
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # 새로고침하면 늘 새 파일
        super().end_headers()

    def do_POST(self):
        if self.path not in ("/start-helper", "/quit") or self.headers.get("Origin") not in OK | {None} or "http://" + str(self.headers.get("Host")) not in OK:
            return self.send_error(403)
        if self.path == "/start-helper" and not helper_on():
            kw = {"creationflags": subprocess.CREATE_NEW_CONSOLE} if os.name == "nt" else {"start_new_session": True}
            subprocess.Popen([sys.executable, os.path.join(HERE, "start_helper.py")], cwd=HERE, **kw)
        self.send_response(204)
        self.end_headers()
        if self.path == "/quit":  # 서버실행을 다시 눌렀을 때 새 서버에 자리를 비켜 준다
            os._exit(0)

    def log_message(self, *a):
        pass


class Server(ThreadingHTTPServer):
    def handle_error(self, request, client_address):  # 화면을 닫거나 새로고침해서 끊긴 연결은 오류가 아니다
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


if __name__ == "__main__":
    import time, urllib.request
    try:  # 켜져 있던 화면 서버는 끄고, 지금 이 폴더의 화면을 연다
        urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8777/quit", b""), timeout=2)
    except Exception:
        pass
    for n in range(20):
        try:
            Server.allow_reuse_address = os.name != "nt"  # 윈도우에서는 두 서버가 같은 자리에 겹쳐 뜨지 않게
            s = Server(("127.0.0.1", 8777), partial(H, directory=ROOT))
            break
        except OSError:
            time.sleep(.3)
    else:
        sys.exit("8777 자리를 다른 프로그램이 쓰고 있습니다. 다른 AI 회사 창이 열려 있으면 닫고 다시 눌러 주십시오.")
    s.serve_forever()
