#!/usr/bin/env python3
"""명함 생성기 로컬 서버 (캐시 없이 제공)."""
import http.server, functools, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.ai': 'application/pdf'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

handler = functools.partial(NoCache, directory=os.path.dirname(os.path.abspath(__file__)))
print(f'명함 생성기: http://localhost:{PORT}')
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler).serve_forever()
