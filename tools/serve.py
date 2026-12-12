#!/usr/bin/env python3
"""Local dev server with caching turned off, so code changes show up on a normal reload.

Usage (from the game folder):  python3 tools/serve.py [port]
Then open http://localhost:8000/
"""
import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


if __name__ == "__main__":
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), NoCacheHandler) as httpd:
        print(f"Serving the game at http://localhost:{port}/  (Ctrl+C to stop)")
        httpd.serve_forever()
