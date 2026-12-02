"""
CreatorFlowAI — Controlled Python AI Worker Template (§7, §14, §22).

Isolated loopback-only (127.0.0.1) worker for faster-whisper STT and future
GPU-accelerated Indic Parler-TTS / Diffusers inference. Never accepts arbitrary
user-supplied Python code execution.
"""
from __future__ import annotations

import importlib.util
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "127.0.0.1"
PORT = 8790


def runtime_capabilities() -> dict[str, bool]:
    mods = ["faster_whisper", "torch", "transformers", "diffusers", "parler_tts", "soundfile"]
    return {m: bool(importlib.util.find_spec(m)) for m in mods}


class HealthHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        if self.path != "/health":
            self.send_response(404)
            self.end_headers()
            return
        payload = {
            "ok": True,
            "python": sys.version.split()[0],
            "packages": runtime_capabilities(),
        }
        body = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:
        return


if __name__ == "__main__":
    if "--health-json" in sys.argv:
        print(json.dumps({"ok": True, "python": sys.version.split()[0], "packages": runtime_capabilities()}))
        sys.exit(0)
    srv = HTTPServer((HOST, PORT), HealthHandler)
    print(f"Python AI Worker health listening on http://{HOST}:{PORT}/health")
    srv.serve_forever()
