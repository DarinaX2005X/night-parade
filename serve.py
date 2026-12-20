from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs":"text/javascript", ".woff2":"font/woff2"}
    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        super().end_headers()

if __name__ == "__main__":
    print("Night Parade at http://127.0.0.1:4212/")
    ThreadingHTTPServer(("127.0.0.1",4212),partial(Handler,directory=str(Path(__file__).parent))).serve_forever()
