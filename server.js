#!/usr/bin/env node
/*
 * The Preethi Corner: tiny zero-dependency server.
 *
 *   node server.js preview     → http://localhost:4173, no password, bound to 127.0.0.1 only
 *   node server.js recipient   → http://localhost:8080, everything behind a passphrase
 *
 * Recipient mode is real access control: the passphrase is checked on the server,
 * a signed HttpOnly cookie is issued, and every page, script, photo and audio
 * file returns the lock screen / 401 without it. Only the neutral share image
 * and icon are public, so link previews work without spoiling anything.
 *
 * Config (all optional except the passphrase in recipient mode):
 *   private/access.json  { "passphrase": "...", "hint": "..." }   (git-ignored)
 *   env PASSPHRASE, HINT override the file.  PORT, HOST change the bind address.
 *   env PUBLIC_URL=https://example.com sets absolute og:image URLs.
 *   env TRUST_PROXY=1 when running behind a tunnel/reverse proxy (uses X-Forwarded-*).
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MODE = (process.argv[2] || 'preview').toLowerCase();
if (!['preview', 'recipient'].includes(MODE)) {
  console.error('Usage: node server.js preview|recipient');
  process.exit(1);
}
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PRIVATE_DIR = path.join(ROOT, 'private');
const GATED = MODE === 'recipient';
const PORT = Number(process.env.PORT || (GATED ? 8080 : 4173));
const HOST = process.env.HOST || '127.0.0.1';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const COOKIE = 'pc_session';
const SESSION_DAYS = 45;

const isLoopback = (h) => ['127.0.0.1', '::1', 'localhost'].includes(h);
if (!GATED && !isLoopback(HOST)) {
  console.error('Refusing to serve the un-gated preview on a network address. Use: npm run recipient');
  process.exit(1);
}

/* ---------- access config ---------- */
function readAccess() {
  let file = {};
  const p = path.join(PRIVATE_DIR, 'access.json');
  if (fs.existsSync(p)) {
    try { file = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) {
      console.error('private/access.json is not valid JSON:', e.message); process.exit(1);
    }
  }
  return {
    passphrase: process.env.PASSPHRASE || file.passphrase || '',
    hint: process.env.HINT !== undefined ? process.env.HINT : (file.hint || '')
  };
}
const ACCESS = readAccess();
const normalize = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s’'".,!?]+/g, ' ').trim();
const PASS_NORM = normalize(ACCESS.passphrase);

if (GATED) {
  if (PASS_NORM.length < 6 || PASS_NORM === normalize('something only she would know')) {
    console.error('Recipient mode needs a passphrase of at least 6 characters.\n' +
      'Create private/access.json from access.example.json, or run with PASSPHRASE="..."');
    process.exit(1);
  }
}

/* Signing key: persisted so sessions survive restarts; mixed with the passphrase
   so changing the passphrase logs everyone out. */
function signingKey() {
  const p = path.join(PRIVATE_DIR, '.session-secret');
  let secret;
  try { secret = fs.readFileSync(p, 'utf8').trim(); } catch (e) { /* first run */ }
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    try { fs.mkdirSync(PRIVATE_DIR, { recursive: true }); fs.writeFileSync(p, secret, { mode: 0o600 }); } catch (e) { /* in-memory only */ }
  }
  return crypto.createHmac('sha256', secret).update('pc:' + PASS_NORM).digest();
}
const KEY = GATED ? signingKey() : null;

function makeToken() {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const body = exp + '.' + crypto.randomBytes(9).toString('base64url');
  const mac = crypto.createHmac('sha256', KEY).update(body).digest('base64url');
  return body + '.' + mac;
}
function validToken(tok) {
  if (!tok) return false;
  const i = tok.lastIndexOf('.');
  if (i < 0) return false;
  const body = tok.slice(0, i);
  const mac = Buffer.from(tok.slice(i + 1));
  const want = Buffer.from(crypto.createHmac('sha256', KEY).update(body).digest('base64url'));
  if (mac.length !== want.length || !crypto.timingSafeEqual(mac, want)) return false;
  return Number(body.split('.')[0]) > Date.now();
}
function passMatches(input) {
  const a = crypto.createHash('sha256').update(normalize(input)).digest();
  const b = crypto.createHash('sha256').update(PASS_NORM).digest();
  return crypto.timingSafeEqual(a, b);
}
function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}

/* ---------- brute-force limit: 8 wrong tries per IP per 15 minutes ---------- */
const attempts = new Map();
function clientIp(req) {
  if (TRUST_PROXY) {
    const f = req.headers['cf-connecting-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (f) return f;
  }
  return req.socket.remoteAddress || '?';
}
function limited(ip) {
  const a = attempts.get(ip);
  if (!a) return false;
  if (Date.now() - a.first > 15 * 60e3) { attempts.delete(ip); return false; }
  return a.count >= 8;
}
function recordFail(ip) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > 15 * 60e3) attempts.set(ip, { first: Date.now(), count: 1 });
  else a.count++;
}

/* ---------- static files ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.heic': 'image/heic', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.aac': 'audio/aac', '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8'
};
const PUBLIC_ALWAYS = new Set(['/share.png', '/icon.png', '/favicon.ico']);

function resolveFile(urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath); } catch (e) { return null; }
  if (rel.includes('\0')) return null;
  if (rel === '/' || rel === '') rel = '/index.html';
  let base = PUBLIC_DIR;
  if (rel === '/private/content.js') {
    return path.join(PRIVATE_DIR, 'content.js');
  } else if (rel.startsWith('/private/assets/')) {
    // Root is the assets folder itself, so "../" can never climb to access.json or the secret.
    base = path.join(PRIVATE_DIR, 'assets'); rel = rel.slice('/private/assets'.length);
  } else if (rel.startsWith('/private')) {
    return null; // never serve access.json, the session secret, etc.
  }
  const full = path.normalize(path.join(base, rel));
  if (!full.startsWith(base + path.sep)) return null;
  const name = path.basename(full);
  if (name.startsWith('.') && name !== '.') return null;
  return full;
}

function origin(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  const proto = TRUST_PROXY && req.headers['x-forwarded-proto'] ? req.headers['x-forwarded-proto'].split(',')[0] : 'http';
  const host = (TRUST_PROXY && req.headers['x-forwarded-host']) || req.headers.host || ('localhost:' + PORT);
  return proto + '://' + host.replace(/[^A-Za-z0-9.:\-\[\]]/g, '');
}
function isHttps(req) {
  return TRUST_PROXY && /^https/i.test(String(req.headers['x-forwarded-proto'] || ''))
    || /^https:/i.test(process.env.PUBLIC_URL || '');
}

function baseHeaders(extra) {
  return Object.assign({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; " +
      "style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  }, extra || {});
}

function sendFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    const ext = path.extname(file).toLowerCase();
    const type = TYPES[ext] || 'application/octet-stream';
    const personal = file.startsWith(PRIVATE_DIR + path.sep);
    const headers = baseHeaders({
      'Content-Type': type,
      'Cache-Control': personal || ext === '.html' ? 'private, no-store' : 'public, max-age=3600',
      'Accept-Ranges': 'bytes'
    });
    if (ext === '.html') {
      let html = fs.readFileSync(file, 'utf8').replace(/__ORIGIN__/g, origin(req));
      headers['Content-Length'] = Buffer.byteLength(html);
      res.writeHead(200, headers);
      return res.end(req.method === 'HEAD' ? undefined : html);
    }
    // Range support: iPhone Safari requires it for <audio>.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      let start = range[1] === '' ? st.size - Number(range[2]) : Number(range[1]);
      let end = range[1] !== '' && range[2] !== '' ? Number(range[2]) : st.size - 1;
      if (isNaN(start) || start < 0 || start >= st.size || end < start) {
        res.writeHead(416, baseHeaders({ 'Content-Range': 'bytes */' + st.size }));
        return res.end();
      }
      end = Math.min(end, st.size - 1);
      headers['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
      headers['Content-Length'] = end - start + 1;
      res.writeHead(206, headers);
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    headers['Content-Length'] = st.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function notFound(res) {
  res.writeHead(404, baseHeaders({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }));
  res.end('Not found');
}

/* ---------- lock screen (neutral: no names, no dates) ---------- */
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function gatePage(req, res, status, message) {
  const o = origin(req);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>1 year of Us</title>
<meta name="robots" content="noindex, nofollow, noarchive">
<meta property="og:title" content="1 year of Us">
<meta property="og:description" content="">
<meta property="og:image" content="${esc(o)}/share.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#efe5d0">
<link rel="icon" href="/icon.png"><link rel="apple-touch-icon" href="/icon.png">
<link rel="stylesheet" href="/gate.css">
</head><body>
<main class="gate">
  <form method="post" action="/unlock" autocomplete="off">
    <p class="lead">This little notebook is locked.</p>
    <label for="pw">Password:</label>
    ${ACCESS.hint ? `<p class="hint"><b>Hint:</b> ${esc(ACCESS.hint)}</p>` : ''}
    <input id="pw" name="passphrase" type="password" required autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">
    ${message ? `<p class="msg" role="alert">${esc(message)}</p>` : ''}
    <button type="submit">Open</button>
  </form>
</main>
</body></html>`;
  res.writeHead(status, baseHeaders({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }));
  res.end(req.method === 'HEAD' ? undefined : html);
}
const GATE_CSS = `
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#d8c6a6;color:#33281f;
font:19px/1.5 "Iowan Old Style",Palatino,Georgia,serif}
.gate form{width:min(100%,360px);padding:34px 24px 28px;border-radius:8px;background:#f7efdf;
background-image:radial-gradient(circle at 1px 1px,rgba(92,70,48,.3) 1.15px,transparent 1.6px);background-size:22px 22px;
box-shadow:0 14px 30px -12px rgba(60,40,20,.4);display:grid;gap:14px}
.lead{margin:0 0 4px;font-size:1.25rem}label{font-weight:700;font-size:1.05rem;margin-bottom:-6px}.hint{margin:0;color:#6c5d50;font-style:italic}.hint b{font-style:normal;color:#33281f}
input{font:inherit;font-size:1.1rem;padding:12px 14px;min-height:50px;border:1.5px solid #8a7666;border-radius:8px;background:#fffdf7;color:#33281f}
input:focus{outline:3px solid #1f5fbf;outline-offset:2px}
button{font:600 1.05rem -apple-system,Helvetica,Arial,sans-serif;min-height:52px;border:0;border-radius:999px;background:#b85d12;color:#fff;cursor:pointer}
button:focus-visible{outline:3px solid #1f5fbf;outline-offset:3px}
.msg{margin:0;color:#9b3b2e}`;

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > limit) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

/* ---------- request handling ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (!['GET', 'HEAD', 'POST'].includes(req.method)) {
    res.writeHead(405, baseHeaders({ Allow: 'GET, HEAD, POST' })); return res.end();
  }

  if (p === '/gate.css') {
    res.writeHead(200, baseHeaders({ 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }));
    return res.end(req.method === 'HEAD' ? undefined : GATE_CSS);
  }

  if (GATED) {
    if (p === '/unlock' && req.method === 'POST') {
      const ip = clientIp(req);
      if (limited(ip)) return gatePage(req, res, 429, 'Too many tries. Wait a few minutes and try again.');
      let body = '';
      try { body = await readBody(req, 2048); } catch (e) { return gatePage(req, res, 413, ''); }
      const given = new URLSearchParams(body).get('passphrase') || '';
      if (!passMatches(given)) {
        recordFail(ip);
        return gatePage(req, res, 401, 'Not quite. Try again?');
      }
      attempts.delete(ip);
      const secure = isHttps(req) ? '; Secure' : '';
      res.writeHead(303, baseHeaders({
        Location: '/',
        'Set-Cookie': `${COOKIE}=${makeToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`,
        'Cache-Control': 'no-store'
      }));
      return res.end();
    }
    if (p === '/lock') {
      res.writeHead(303, baseHeaders({ Location: '/', 'Set-Cookie': `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` }));
      return res.end();
    }
    if (!PUBLIC_ALWAYS.has(p) && !validToken(cookies(req)[COOKIE])) {
      const wantsPage = p === '/' || p.endsWith('.html') || (req.headers.accept || '').includes('text/html');
      if (wantsPage) return gatePage(req, res, 200, ''); // 200 so link previews still read the neutral tags
      res.writeHead(401, baseHeaders({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }));
      return res.end('Locked');
    }
  }

  if (req.method === 'POST') { res.writeHead(405, baseHeaders()); return res.end(); }
  const file = resolveFile(p);
  if (!file) return notFound(res);
  sendFile(req, res, file);
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    const shown = isLoopback(HOST) ? 'localhost' : HOST;
    console.log(`\n  The Preethi Corner: ${GATED ? 'RECIPIENT view (passphrase required)' : 'local preview (no password, this computer only)'}`);
    console.log(`  → http://${shown}:${PORT}/\n`);
    if (GATED && HOST === '0.0.0.0') console.log('  Reachable from other devices on this Wi-Fi at http://<this-computer-ip>:' + PORT + '/\n');
    if (GATED) console.log('  Lock again on a device: visit /lock\n');
  });
}
module.exports = { server, normalize };
