#!/usr/bin/env python3
"""Check local assets, JavaScript syntax and localhost serving without user browser data."""
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
from threading import Thread
from urllib.parse import unquote, urlsplit
from urllib.request import build_opener, ProxyHandler

root = Path(__file__).resolve().parents[1]
node = shutil.which("node")
if not node:
    raise SystemExit("Node is required for JavaScript syntax checking; no npm install is needed.")
subprocess.run([node, "--check", str(root / "main.js")], check=True)

class Assets(HTMLParser):
    paths = set()
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in {"href", "src"} and value:
                parsed = urlsplit(value)
                if not parsed.scheme and not parsed.netloc and parsed.path:
                    self.paths.add(unquote(parsed.path))

assets = Assets()
assets.feed((root / "index.html").read_text())
for path in assets.paths:
    candidate = (root / path).resolve()
    if not candidate.is_relative_to(root) or not candidate.is_file():
        raise SystemExit(f"Missing or non-local asset: {path}")

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(root)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
opener = build_opener(ProxyHandler({}))
try:
    for path in ["index.html", *sorted(assets.paths)]:
        with opener.open(f"http://127.0.0.1:{server.server_port}/{path}", timeout=5) as response:
            if response.status != 200 or response.read() != (root / path).read_bytes():
                raise SystemExit(f"Local HTTP content mismatch: {path}")
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=5)
print(f"PASS: JavaScript syntax; {len(assets.paths)} local assets; exact localhost responses.")
print("CDNs and browser interaction/persistence need a separate browser check.")
