import http.server
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"


class Studio(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(HERE))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        name = Path(self.path).name
        OUT.mkdir(exist_ok=True)
        (OUT / name).write_bytes(self.rfile.read(int(self.headers["Content-Length"])))
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 5190), Studio).serve_forever()
