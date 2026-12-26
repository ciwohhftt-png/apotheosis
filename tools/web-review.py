#!/usr/bin/env python3
"""Versi web review Apotheosis: sajikan runtime www yang sama persis dengan isi
APK (app/src/main/assets/www) + proxy /x/<alias>/... meniru Gateway.java Android
(allowlist host yang sama), supaya Verllya bisa membuka, memakai, dan me-review
aplikasi sendiri di browser tanpa menunggu HP Leo. Perbaikan di sumber www yang
sama otomatis masuk APK. Bukan untuk publik: bind 127.0.0.1 saja.

Pakai: python3 tools/web-review.py [port]   (bawaan 8765)
Buka:  http://127.0.0.1:8765/
"""
import http.server
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    "..", "app", "src", "main", "assets", "www")
# Sama persis dengan Gateway.java: alias -> (basis, awalan path wajib, cadangan)
UPSTREAM = {
    "bybit": ("https://api.bybit.com", "/v5/", "https://api.bytick.com"),
    "bitget": ("https://api.bitget.com", "/api/v2/", None),
    "binance": ("https://api.binance.com", "/api/v3/", None),
    "binancef": ("https://fapi.binance.com", "/fapi/v1/", None),
    "okx": ("https://www.okx.com", "/api/v5/", None),
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=os.path.abspath(ROOT), **kw)

    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path.startswith("/x/"):
            return self.proxy()
        return super().do_GET()

    def proxy(self):
        parts = self.path.split("/", 3)  # ['', 'x', alias, sisa?query]
        if len(parts) < 4 or parts[2] not in UPSTREAM:
            return self.send_error(404, "alias tidak dikenal")
        base, prefix, fallback = UPSTREAM[parts[2]]
        rest = "/" + parts[3]
        if not rest.startswith(prefix):
            return self.send_error(403, "path di luar allowlist")
        last = None
        for host in [base] + ([fallback] if fallback else []):
            try:
                req = urllib.request.Request(
                    host + rest,
                    headers={"User-Agent": "Apotheosis-web-review/1.0",
                             "Accept": "application/json"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    body = r.read()
                    self.send_response(r.status)
                    self.send_header("Content-Type",
                                     r.headers.get("Content-Type", "application/json"))
                    self.send_header("Content-Length", str(len(body)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(body)
                    return
            except urllib.error.HTTPError as e:
                last = e
                body = e.read()
                self.send_response(e.code)
                self.send_header("Content-Type",
                                 e.headers.get("Content-Type", "application/json"))
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            except Exception as e:  # jaringan/geo-block: coba cadangan, lalu 502 jujur
                last = e
        self.send_error(502, f"upstream gagal: {last}")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    print(f"Apotheosis web review: http://127.0.0.1:{port}/  (www = isi APK)")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
