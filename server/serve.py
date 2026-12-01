#!/usr/bin/env python3
import argparse, os, ssl
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

class Handler(SimpleHTTPRequestHandler):
    server_version = "offlineboard-dev"
    sys_version = "1.0"

    def __init__(self, *args, root=None, **kwargs):
        self.root = os.path.realpath(root)
        super().__init__(*args, directory=self.root, **kwargs)

    def server_version_header(self):
        return "offlineboard-dev/1.0"

    def version_string(self):
        return self.server_version_header()

    def list_directory(self, path):
        self.send_error(404, "Not found")
        return None

    def end_headers(self):
        path=unquote(self.path.split("?",1)[0])
        if path.endswith("/sw.js") or path.endswith("/index.html") or "/app/styles/" in path or "/app/js/" in path or "/icons/" in path:
            self.send_header("Cache-Control","no-cache")
        else:
            self.send_header("Cache-Control","no-cache")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "geolocation=(), camera=(), microphone=(), usb=()")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        super().end_headers()

    def log_message(self, fmt, *args):
        print(f'{self.address_string()} - {fmt % args}', flush=True)

    def send_head(self):
        raw = unquote(self.path.split("?", 1)[0].split("#", 1)[0])
        if "\\" in raw or "\x00" in raw or ".." in raw or "%2e" in raw.lower() or "%5c" in raw.lower():
            self.send_error(400, "Bad path")
            return None
        if raw.startswith("/tests/"):
            candidate = os.path.realpath(os.path.join(os.path.dirname(os.path.dirname(os.path.realpath(__file__))), raw.lstrip("/")))
            allowed_root=os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
            self.directory=os.path.join(allowed_root,"tests")
            raw="/" + raw[len("/tests/"):]
            self.path=raw
        else:
            candidate = os.path.realpath(os.path.join(self.root, raw.lstrip("/")))
            allowed_root=self.root
        if os.path.commonpath([candidate, allowed_root]) != allowed_root:
            self.send_error(403, "Forbidden")
            return None
        ext = os.path.splitext(candidate)[1].lower()
        mime = {
            ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
            ".webmanifest": "application/manifest+json", ".css": "text/css; charset=utf-8",
            ".svg": "image/svg+xml", ".json": "application/json", ".wasm": "application/wasm",
            ".ico": "image/x-icon", ".png": "image/png", ".html": "text/html; charset=utf-8",
        }.get(ext)
        if mime:
            self.extensions_map[ext]=mime
        response = super().send_head()
        return response

    def send_header_once(self):
        pass

    def do_GET(self):
        raw=unquote(self.path.split("?",1)[0])
        if raw.startswith("/app/"):
            rel=raw[len("/app/"):]
            candidate=os.path.realpath(os.path.join(self.root,rel))
            if os.path.commonpath([candidate,self.root])!=self.root or ".." in raw or "\\" in raw:
                self.send_error(403,"Forbidden");return
            if not os.path.isfile(candidate):
                self.send_error(404,"Not found");return
            ext=os.path.splitext(candidate)[1].lower()
            mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".json":"application/json"}.get(ext,"application/octet-stream")
            data=open(candidate,"rb").read();self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(data)));self.end_headers();self.wfile.write(data)
            print(f'{self.address_string()} - "GET {raw}" 200 {len(data)}',flush=True);return
        if raw.startswith("/tests/"):
            repo=os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
            candidate=os.path.realpath(os.path.join(repo,raw.lstrip("/")))
            if os.path.commonpath([candidate,repo])!=repo or ".." in raw or "\\" in raw:
                self.send_error(403,"Forbidden");return
            if not os.path.isfile(candidate):
                self.send_error(404,"Not found");return
            ext=os.path.splitext(candidate)[1].lower()
            mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"}.get(ext,"application/octet-stream")
            data=open(candidate,"rb").read()
            self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(data)));self.end_headers();self.wfile.write(data)
            print(f'{self.address_string()} - "GET {raw}" 200 {len(data)}',flush=True)
            return
        super().do_GET()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8090)
    parser.add_argument("--root", default="app")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--tls", action="store_true")
    parser.add_argument("--cert")
    parser.add_argument("--key")
    args = parser.parse_args()
    root = os.path.realpath(args.root)
    handler = lambda *a, **k: Handler(*a, root=root, **k)
    server = ThreadingHTTPServer((args.host, args.port), handler)
    if args.tls:
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(args.cert, args.key)
        server.socket = context.wrap_socket(server.socket, server_side=True)
    print(f"OfflineBoard serving {root} on {args.host}:{args.port}", flush=True)
    server.serve_forever()

if __name__ == "__main__":
    main()
