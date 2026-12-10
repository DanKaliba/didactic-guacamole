"""Místní server bez cache: python tools/server.py  ->  http://localhost:8000

YouTube přehrávač ani mikrofon nefungují ze souboru (file://), proto přes localhost.
"""
import functools
import http.server
import pathlib
import sys

KOREN = pathlib.Path(__file__).resolve().parent.parent


class BezCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = functools.partial(BezCache, directory=str(KOREN))
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as srv:
        print(f'http://localhost:{port}')
        srv.serve_forever()
