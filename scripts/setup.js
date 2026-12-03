#!/usr/bin/env node
// Creates the git-ignored private/ folder on a fresh checkout. Never overwrites anything.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const priv = path.join(root, 'private');
fs.mkdirSync(path.join(priv, 'assets'), { recursive: true });
const copy = (from, to) => {
  const dest = path.join(priv, to);
  if (fs.existsSync(dest)) return console.log('  kept      private/' + to);
  fs.copyFileSync(path.join(root, from), dest);
  console.log('  created   private/' + to);
};
copy('content.example.js', 'content.js');
copy('access.example.json', 'access.json');
console.log('\nNext: drop photos into private/assets/, then run  npm run check');
