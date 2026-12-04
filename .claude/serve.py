# 회사 화면용 작은 웹서버. 이 폴더의 파일을 내 컴퓨터 안에서만(127.0.0.1) 보여 준다.
# 앱이 정해 준 자리(PORT)를 쓰고, 없으면 8777을 쓴다. 이미 차 있으면 다음 빈 자리를 찾는다.
import http.server, os, socketserver, sys
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 8777))

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, *a):
        pass

for p in range(port, port + 20):
    try:
        srv = socketserver.ThreadingTCPServer(("127.0.0.1", p), Handler)
        break
    except OSError:
        continue
else:
    sys.exit("빈 자리를 못 찾았어요")
print(f"회사 화면: http://localhost:{p}/회사.html", flush=True)
srv.serve_forever()
