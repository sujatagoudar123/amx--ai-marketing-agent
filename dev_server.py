"""
Local development server for AlphaMetricX
Run this alongside `npm run dev` for local testing.

Usage:
  pip install anthropic
  python dev_server.py
"""
import os
import json
import time
import re
import concurrent.futures
from http.server import HTTPServer, BaseHTTPRequestHandler
import anthropic
from datetime import datetime, timezone

# Import agent logic from api/audit.py
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'api'))
from audit import AGENTS, run_agent, score_to_grade, get_cache, set_cache


class DevHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        if self.path == '/api/audit':
            length = int(self.headers.get('Content-Length', 0))
            body = json.loads(self.rfile.read(length) or b'{}')
            url = body.get('url', '').strip()

            if not url:
                self._json(400, {'error': 'url is required'})
                return

            if not url.startswith(('http://', 'https://')):
                url = 'https://' + url

            cached = get_cache(url)
            if cached:
                cached['cached'] = True
                self._json(200, cached)
                return

            start = time.time()
            results = {}
            with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
                futures = {ex.submit(run_agent, k, url): k for k in AGENTS}
                for f in concurrent.futures.as_completed(futures):
                    r = f.result()
                    results[r['key']] = r['data']

            scores = [v['score'] for v in results.values()
                      if isinstance(v.get('score'), (int, float)) and v['score'] > 0]
            overall = round(sum(scores) / len(scores)) if scores else 0

            payload = {
                'url': url,
                'overall_score': overall,
                'overall_grade': score_to_grade(overall),
                'agents': results,
                'agent_count': len(AGENTS),
                'duration_seconds': round(time.time() - start, 1),
                'analysed_at': datetime.now(timezone.utc).isoformat(),
                'cached': False,
                'model': 'Claude Opus (claude-opus-4-5)'
            }
            set_cache(url, payload)
            self._json(200, payload)
        else:
            self._json(404, {'error': 'Not found'})

    def do_GET(self):
        if self.path == '/api/health':
            self._json(200, {'status': 'ok', 'agents': 10})
        else:
            self._json(404, {'error': 'Not found'})

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def _json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        print(f'[DEV] {self.address_string()} - {fmt % args}')


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    server = HTTPServer(('', port), DevHandler)
    print(f'✓ AlphaMetricX dev server running on http://localhost:{port}')
    print(f'  Frontend proxy: vite → /api/* → localhost:{port}')
    print()
    server.serve_forever()
