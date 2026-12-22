import http.server
import sys
from functools import partial
from pathlib import Path

APP_FOLDER = Path(__file__).resolve().parent.parent / "app"


class FreshHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript",
                      ".webmanifest": "application/manifest+json"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class RoomyServer(http.server.ThreadingHTTPServer):
    request_queue_size = 256


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
    handler = partial(FreshHandler, directory=str(APP_FOLDER))
    RoomyServer(("127.0.0.1", port), handler).serve_forever()
