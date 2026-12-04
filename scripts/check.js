#!/usr/bin/env node
// Checks private/content.js and private/assets/: what will show, what will be hidden, and anything risky.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const assets = path.join(root, 'private', 'assets');
const contentFile = path.join(root, 'private', 'content.js');
const out = (s = '') => console.log(s);
let problems = 0;
const warn = (s) => { problems++; out('  ! ' + s); };

if (!fs.existsSync(contentFile)) { out('private/content.js is missing. Run: npm run setup'); process.exit(1); }
const sandbox = { window: {} };
try { vm.runInNewContext(fs.readFileSync(contentFile, 'utf8'), sandbox, { filename: 'content.js' }); }
catch (e) { out('private/content.js has a syntax error:\n  ' + e.message); process.exit(1); }
const C = sandbox.window.PREETHI_CORNER;
if (!C) { out('private/content.js must set window.PREETHI_CORNER'); process.exit(1); }

const present = fs.existsSync(assets) ? fs.readdirSync(assets).filter((f) => !f.startsWith('.')) : [];
const MB = (n) => (n / 1048576).toFixed(1) + ' MB';
const browserOK = /\.(jpe?g|png|webp|avif|gif)$/i;

out('\nASSET FOLDER: ' + assets + '\n');
out('PHOTOS');
const slots = ['PHOTO_01_EARLY_TOGETHER', 'PHOTO_02_CANDID', 'PHOTO_03_LITTLE_THING', 'PHOTO_04_CORNER', 'PHOTO_05_RECENT_FAVORITE'];
for (const key of slots) {
  const cfg = (C.photos || {})[key];
  if (!cfg || !cfg.file) { out(`  –  ${key.padEnd(26)} not configured → hidden`); continue; }
  const f = path.join(assets, cfg.file);
  if (!fs.existsSync(f)) {
    const alt = present.find((p) => p.toUpperCase().startsWith(key + '.'));
    out(`  –  ${key.padEnd(26)} ${cfg.file} not found → hidden`);
    if (alt) warn(`found ${alt}: rename it to ${cfg.file}, or set file: "${alt}" in content.js`);
    continue;
  }
  const size = fs.statSync(f).size;
  out(`  ✓  ${key.padEnd(26)} ${cfg.file} (${MB(size)})  focus ${cfg.focus || '50% 50%'}`);
  if (!browserOK.test(cfg.file)) warn(`${cfg.file}: convert to .jpg so every browser shows it (Mac: sips -s format jpeg IN --out OUT.jpg)`);
  if (size > 1.5 * 1048576) warn(`${cfg.file} is ${MB(size)}. For quick loading resize: sips -Z 1800 "${f}"`);
  if (!cfg.alt || !cfg.alt.trim()) warn(`${key}: add alt text`);
}

out('\nTHE MONTHS (page 3)');
const momentFiles = [];
((C.year || {}).moments || []).forEach((m) => {
  const ph = (m.photos || []).filter((p) => p && p.file);
  if (!ph.length) { out(`  ${m.doodle || m.text ? '✓' : '–'}  ${(m.label || '').padEnd(12)} ${m.doodle ? 'doodle: ' + m.doodle : 'text only'}`); return; }
  ph.forEach((p) => {
    momentFiles.push(p.file); if (p.video) momentFiles.push(p.video);
    const f = path.join(assets, p.file);
    if (!fs.existsSync(f)) { out(`  –  ${(m.label || '').padEnd(12)} ${p.file} not found → skipped`); return; }
    const size = fs.statSync(f).size;
    out(`  ✓  ${(m.label || '').padEnd(12)} ${p.file} (${MB(size)})`);
    if (size > 1.5 * 1048576) warn(`${p.file} is ${MB(size)}. Resize: sips -Z 1800 "${f}"`);
    if (!browserOK.test(p.file)) warn(`${p.file}: convert to .jpg`);
  });
});

out('\nVOICE');
const v = C.voice || {};
if (!v.file) out('  –  VOICE_01_MWAH not configured → letter ends at the signature');
else if (!fs.existsSync(path.join(assets, v.file))) {
  out(`  –  ${v.file} not found → letter ends at the signature`);
  const alt = present.find((p) => p.toUpperCase().startsWith('VOICE_01_MWAH.'));
  if (alt) warn(`found ${alt}: rename it to ${v.file}, or set voice.file: "${alt}"`);
} else {
  const size = fs.statSync(path.join(assets, v.file)).size;
  out(`  ✓  ${v.file} (${MB(size)}) → "${v.button}" button shows after the letter`);
  if (!/\.(m4a|mp3|aac)$/i.test(v.file)) warn('use .m4a or .mp3 for iPhone Safari');
}

out('\nLETTER');
out(C.letter && C.letter.oneRealMemory && C.letter.oneRealMemory.trim()
  ? '  ✓  your real memory is filled in'
  : '  –  oneRealMemory is empty → that paragraph is left out (fill it in when ready)');

const access = path.join(root, 'private', 'access.json');
out('\nACCESS');
if (!fs.existsSync(access)) warn('private/access.json missing (needed for npm run recipient)');
else {
  try {
    const a = JSON.parse(fs.readFileSync(access, 'utf8'));
    if (!a.passphrase || a.passphrase.length < 6 || /only she would know/.test(a.passphrase)) warn('set a real passphrase (6+ characters) in private/access.json');
    else out('  ✓  passphrase set');
  } catch (e) { warn('private/access.json is not valid JSON'); }
}
((C.firstPage || {}).strips || []).forEach((s) => { if (s && s.file) momentFiles.push(s.file); });
Object.values(((C.corner || {}).tapNotes) || {}).forEach((n) => { if (n && n.photo) momentFiles.push(n.photo); });
const extra = present.filter((p) => !slots.some((k) => (C.photos[k] || {}).file === p) && !momentFiles.includes(p) && p !== v.file && !/^README/i.test(p));
if (extra.length) out('\n  (unused files in assets: ' + extra.join(', ') + ')');
out(problems ? `\n${problems} thing(s) to look at.\n` : '\nAll good.\n');
