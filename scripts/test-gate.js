#!/usr/bin/env node
// Proves the recipient view is actually locked: starts the server in recipient mode
// with a throwaway passphrase and checks every kind of request, then shuts it down.
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const PORT = 18000 + Math.floor(Math.random() * 1000);
const PASS = 'test passphrase ' + Math.random().toString(36).slice(2);
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), 'recipient'], {
  env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1', PASSPHRASE: PASS, HINT: '' }),
  stdio: ['ignore', 'pipe', 'inherit']
});

function req(method, p, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}
const form = (pw) => ({ headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'passphrase=' + encodeURIComponent(pw) });

let failed = 0;
const check = (name, ok) => { console.log((ok ? '  pass  ' : '  FAIL  ') + name); if (!ok) failed++; };

async function run() {
  console.log('\nRecipient view access test\n');
  const home = await req('GET', '/', { headers: { Accept: 'text/html' } });
  check('home page without login shows the lock screen', home.status === 200 && home.body.includes('passphrase') && !home.body.includes('room-art'));
  check('lock screen has a neutral preview title', home.body.includes('<title>A little notebook</title>'));
  // Words that must never appear before unlocking: read from your private content file, not hardcoded here.
  const secrets = ['anniversary'];
  try {
    const sb = { window: {} };
    require('vm').runInNewContext(require('fs').readFileSync(path.join(__dirname, '..', 'private', 'content.js'), 'utf8'), sb);
    const C = sb.window.PREETHI_CORNER || {};
    [C.cover && C.cover.stamp, C.firstPage && C.firstPage.noteExcerpt, C.letter && C.letter.signature,
     C.letter && C.letter.envelopeLabel, C.corner && C.corner.heading].forEach((s) => { if (s && s.trim()) secrets.push(s.trim()); });
    if (C.letter && C.letter.envelopeLabel) secrets.push(C.letter.envelopeLabel.split(/\s+/).pop()); // her name
  } catch (e) { /* no private content yet */ }
  for (const name of secrets) {
    check(`lock screen does not mention "${name}"`, !home.body.toLowerCase().includes(name.toLowerCase()));
  }
  check('content file is locked', (await req('GET', '/private/content.js')).status === 401);
  check('photos are locked', (await req('GET', '/private/assets/PHOTO_01_EARLY_TOGETHER.jpg')).status === 401);
  check('voice note is locked', (await req('HEAD', '/private/assets/VOICE_01_MWAH.m4a')).status === 401);
  check('app script is locked', (await req('GET', '/js/app.js')).status === 401);
  check('neutral share image is public (for link previews)', (await req('GET', '/share.png')).status === 200);

  const wrong = await req('POST', '/unlock', form('wrong guess'));
  check('wrong passphrase is refused', wrong.status === 401 && !wrong.headers['set-cookie']);
  const forged = await req('GET', '/private/content.js', { headers: { Cookie: 'pc_session=9999999999999.abc.def' } });
  check('forged cookie is refused', forged.status === 401);

  const ok = await req('POST', '/unlock', form(PASS.toUpperCase() + '  '));
  const cookie = (ok.headers['set-cookie'] || [''])[0].split(';')[0];
  check('right passphrase (any capitalisation) unlocks', ok.status === 303 && cookie.startsWith('pc_session='));
  check('session cookie is HttpOnly', /HttpOnly/i.test((ok.headers['set-cookie'] || [''])[0]));
  const authed = { headers: { Cookie: cookie, Accept: 'text/html' } };
  const page = await req('GET', '/', authed);
  check('after unlocking, the notebook loads', page.status === 200 && page.body.includes('room-art'));
  check('after unlocking, content file loads', (await req('GET', '/private/content.js', authed)).status === 200);
  check('secrets are never served', (await req('GET', '/private/access.json', authed)).status === 404 &&
    (await req('GET', '/private/.session-secret', authed)).status === 404);
  check('path traversal is blocked', (await req('GET', '/private/assets/..%2Faccess.json', authed)).status === 404 &&
    (await req('GET', '/..%2Fserver.js', authed)).status === 404);
  check('pages are marked noindex', /noindex/.test(page.headers['x-robots-tag'] || ''));

  let last;
  for (let i = 0; i < 9; i++) last = await req('POST', '/unlock', form('nope ' + i));
  check('repeated wrong guesses get rate-limited', last.status === 429);
}

srv.stdout.once('data', () => {
  run().catch((e) => { console.error(e); failed++; }).finally(() => {
    srv.kill();
    console.log(failed ? `\n${failed} check(s) failed.\n` : '\nAll access checks passed.\n');
    process.exit(failed ? 1 : 0);
  });
});
srv.on('exit', (code) => { if (code) { console.error('server exited early'); process.exit(1); } });
