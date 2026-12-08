import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filterReviews, getSummary, makeReply, reviews } from './reviews.js';
import { runEvaluation } from './evaluate.js';
import { analyzeReviewWithGemini, isAiConfigured } from './ai-analysis.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2048) { reject(new Error('Request too large.')); request.destroy(); }
    });
    request.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch { reject(new Error('Invalid JSON request.')); }
    });
    request.on('error', reject);
  });
}

export async function requestHandler(request, response) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    if (request.method === 'POST' && /^\/api\/reviews\/[^/]+\/ai-analysis$/.test(url.pathname)) {
      try {
        const body = await readJson(request);
        if (body.consent !== true) return sendJson(response, 400, { error: 'Explicit sharing consent is required.' });
        const sourceId = decodeURIComponent(url.pathname.split('/')[3]);
        const review = reviews.find((item) => item.id === sourceId);
        if (!review) return sendJson(response, 404, { error: 'Source review not found.' });
        return sendJson(response, 200, { analysis: await analyzeReviewWithGemini(review) });
      } catch (error) {
        return sendJson(response, error.name === 'TimeoutError' ? 504 : 502, { error: error.message || 'AI analysis failed.' });
      }
    }
    if (request.method !== 'GET') return sendJson(response, 405, { error: 'Only the explicit review-analysis action accepts POST.' });
    if (url.pathname === '/api/health') return sendJson(response, 200, { status: 'ok', sampleSize: reviews.length, aiConfigured: isAiConfigured() });
    if (url.pathname === '/api/reviews') {
      const matches = filterReviews(url.searchParams).map((item) => ({ ...item, replyDraft: makeReply(item) }));
      return sendJson(response, 200, { reviews: matches, total: matches.length });
    }
    if (url.pathname === '/api/summary') return sendJson(response, 200, getSummary());
    if (url.pathname === '/api/evaluation') return sendJson(response, 200, runEvaluation());
    return sendJson(response, 404, { error: 'API route not found.' });
  }

  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const resolved = path.resolve(dist, requested);
  if (!resolved.startsWith(`${dist}${path.sep}`) && resolved !== path.join(dist, 'index.html')) {
    response.writeHead(403); response.end('Forbidden'); return;
  }
  const file = fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : path.join(dist, 'index.html');
  if (!fs.existsSync(file)) { response.writeHead(503, { 'Content-Type': 'text/plain' }); response.end('Build the client first with npm run build.'); return; }
  response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(response);
}

const port = Number(process.env.PORT || 8787);
if (process.env.VERCEL !== '1') {
  const server = http.createServer(requestHandler);
  server.listen(port, '127.0.0.1', () => console.log(`Staywise API and web app: http://127.0.0.1:${port}`));
}
