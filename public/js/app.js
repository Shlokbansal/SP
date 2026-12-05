/* The Preethi Corner: scene flow. No trackers, no network calls except our own files. */
(function () {
  'use strict';

  var C = window.PREETHI_CORNER;
  var root = document.documentElement;
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduced = function () { return reduceMQ.matches; };
  var wait = function (ms) { return reduced() ? 0 : ms; };
  var ASSETS = '/private/assets/';

  if (!C) {
    document.body.innerHTML = '<p class="noscript">Content file not found. Copy <code>content.example.js</code> to <code>private/content.js</code>.</p>';
    return;
  }

  if (!(window.CSS && CSS.registerProperty)) root.classList.add('no-at-property');

  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, C);
  }
  function has(str) { return typeof str === 'string' && str.trim() !== ''; }

  /* ---------- text ---------- */
  $$('[data-text]').forEach(function (el) {
    var v = get(el.getAttribute('data-text'));
    el.textContent = has(v) ? v : '';
  });
  var signName = $('#sign-name');
  if (signName && C.corner && has(C.corner.heading)) signName.textContent = C.corner.heading.toUpperCase();

  /* ---------- photos: only shown once they actually load ---------- */
  function loadPhotos() {
    $$('.photo-slot').forEach(function (slot, i) {
      var key = slot.getAttribute('data-photo');
      var cfg = C.photos && C.photos[key];
      if (!cfg || !has(cfg.file)) { slot.remove(); afterPhotoChange(); return; }
      var img = new Image();
      img.decoding = 'async';
      if (i > 0 && 'fetchPriority' in img) img.fetchPriority = 'low';
      img.alt = has(cfg.alt) ? cfg.alt : '';
      if (has(cfg.focus)) img.style.objectPosition = cfg.focus;
      img.onload = function () {
        applyAspect(slot, img, cfg.aspect);
        $('.print-img', slot).appendChild(img);
        var cap = $('figcaption', slot);
        if (cap) cap.textContent = has(cfg.caption) ? cfg.caption : '';
        slot.hidden = false;
        afterPhotoChange();
      };
      img.onerror = function () { slot.remove(); afterPhotoChange(); };
      img.src = ASSETS + encodeURIComponent(cfg.file.trim());
    });
  }

  /* aspect: "natural" keeps the photo's own shape (no crop); "4/3", "3/4", "1/1" force one. */
  function applyAspect(fig, img, aspect) {
    if (!has(aspect)) return;
    var box = $('.print-img', fig);
    if (aspect.trim() === 'natural') {
      fig.classList.add('is-natural');
      box.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
      if (img.naturalWidth / img.naturalHeight < 0.55) fig.classList.add('is-strip');
    } else {
      box.style.aspectRatio = aspect.replace('/', ' / ');
    }
  }

  function afterPhotoChange() {
    var box = $('#snapshots');
    if (!box) return;
    var shown = $$('.snap:not([hidden])', box);
    box.hidden = shown.length === 0;
    box.classList.toggle('single', shown.length === 1);
    shown.forEach(function (snap) {
      if (shown.length > 1) {
        snap.setAttribute('tabindex', '0');
        snap.setAttribute('role', 'button');
        snap.setAttribute('aria-label', 'Bring to front: ' + ($('img', snap).alt || 'photo'));
      } else {
        snap.removeAttribute('tabindex'); snap.removeAttribute('role'); snap.removeAttribute('aria-label');
      }
    });
  }

  $$('.snap').forEach(function (snap) {
    function front() {
      if (snap.getAttribute('role') !== 'button') return;
      $$('.snap').forEach(function (s) { s.classList.toggle('is-front', s === snap); });
    }
    snap.addEventListener('click', front);
    snap.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); front(); }
    });
  });

  /* ---------- doodles for the margin notes ---------- */
  var DOODLES = {
    coffee: '<path d="M10 20 H36 L33 42 C32 45 30 46 27 46 H19 C16 46 14 45 13 42 Z"/><path d="M36 25 C44 25 44 35 35 35"/><path d="M18 14 C16 10 20 8 18 4 M25 14 C23 10 27 8 25 4"/>',
    dogs: '<path d="M8 28 C8 20 13 16 18 16 C23 16 28 20 28 28 C28 36 24 40 18 40 C12 40 8 36 8 28 Z"/><path d="M10 20 C5 20 3 28 6 33 C9 31 10 26 10 22 M26 20 C31 20 33 28 30 33 C27 31 26 26 26 22"/><circle cx="15" cy="27" r="1"/><circle cx="21" cy="27" r="1"/><path d="M16.5 32 h3 l-1.5 1.6 z"/><path d="M15 35 Q18 37 21 35"/><path d="M32 33 C32 27 36 24 40 24 C44 24 48 27 48 33 C48 39 44 42 40 42 C36 42 32 39 32 33 Z"/><path d="M33 28 C29 28 28 35 30 38 C33 36 33 32 33 30 M47 28 C51 28 52 35 50 38 C47 36 47 32 47 30"/><circle cx="37.5" cy="32" r="1"/><circle cx="42.5" cy="32" r="1"/><path d="M38.8 36 h2.4 l-1.2 1.3 z"/><path d="M25 12 C25 10 27 9 28 11 C29 9 31 10 31 12 C31 14 28 15 28 17 C28 15 25 14 25 12 Z"/>',
    decks: '<rect x="4" y="24" width="42" height="18" rx="3"/><circle cx="15" cy="33" r="6"/><circle cx="35" cy="33" r="6"/><circle cx="15" cy="33" r="1"/><circle cx="35" cy="33" r="1"/><path d="M14 22 C14 8 36 8 36 22"/><path d="M38 8 C38 5 42 5 42 8 C42 5 46 5 46 8 C46 11 42 13 42 15 C42 13 38 11 38 8 Z"/>',
    cat: '<path d="M14 22 L12 8 L20 15 C23 14 27 14 30 15 L38 8 L36 22 C38 26 37 31 33 34 C29 36 21 36 17 34 C13 31 12 26 14 22 Z"/><circle cx="20" cy="24" r="3"/><circle cx="30" cy="24" r="3"/><circle cx="20" cy="24" r="1" fill="currentColor"/><circle cx="30" cy="24" r="1" fill="currentColor"/><path d="M24 28 l1 1 l1 -1"/><path d="M8 26 L16 27 M8 30 L16 29 M42 26 L34 27 M42 30 L34 29" stroke-width="1"/><path d="M17 34 C10 38 8 46 12 49 H38 C42 46 40 38 33 34"/><path d="M22 38 L32 44 L20 46 Z"/><circle cx="24" cy="43" r="1"/><circle cx="28" cy="43.5" r="1"/><path d="M18 40 C20 38 23 38 24 40 M30 41 C32 39 35 40 35 42"/>',
    mango: '<path d="M8 32 C6 20 18 10 30 12 C42 14 46 26 40 36 C34 46 12 46 8 32 Z"/><path d="M30 12 C30 8 33 5 37 4"/><path d="M33 8 C38 4 44 6 46 10 C41 11 36 10 33 8 Z"/><path d="M14 30 C16 24 20 21 25 20" opacity=".6"/><path d="M6 44 Q25 50 44 44" opacity=".7"/>'
  };
  var notes = $('#margin-notes');
  if (notes && C.ourThings && Array.isArray(C.ourThings.notes)) {
    C.ourThings.notes.forEach(function (n) {
      if (!n || !has(n.text)) return;
      var li = document.createElement('li');
      var d = DOODLES[n.doodle];
      if (d) {
        li.insertAdjacentHTML('beforeend',
          '<svg class="doodle" viewBox="0 0 50 50" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#pencil)">' + d + '</g></svg>');
      } else {
        li.appendChild(document.createElement('span'));
      }
      var t = document.createElement('span');
      t.textContent = n.text;
      li.appendChild(t);
      notes.appendChild(li);
    });
  }

  /* ---------- the months after: built from content.year.moments ---------- */
  var momentsEl = $('#moments');
  var yearCfg = C.year || {};
  var momentList = Array.isArray(yearCfg.moments) ? yearCfg.moments : [];
  function drop(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  momentList.forEach(function (m) {
    if (!m) return;
    var photos = (Array.isArray(m.photos) ? m.photos : []).filter(function (p) { return p && has(p.file); });
    var doodle = DOODLES[m.doodle];
    var hasWords = has(m.text) || !!doodle;
    if (!photos.length && !hasWords) return;
    var li = document.createElement('li');
    li.className = 'moment';
    if (has(m.label)) {
      var lab = document.createElement('p'); lab.className = 'moment-label'; lab.textContent = m.label; li.appendChild(lab);
    }
    if (has(m.text)) {
      var t = document.createElement('p'); t.className = 'moment-text'; t.textContent = m.text; li.appendChild(t);
    }
    var wrap = null, pending = photos.length, shown = 0;
    if (photos.length) {
      wrap = document.createElement('div');
      wrap.className = 'moment-photos' + (photos.length > 1 ? ' multi' : '');
      li.appendChild(wrap);
    }
    function settle(ok) {
      if (ok) shown++;
      if (--pending > 0) return;
      if (!shown) { drop(wrap); if (!hasWords) drop(li); }
      else {
        if (shown === 1) wrap.classList.remove('multi');
        // a leftover photo on its own row sits centred (strips and videos take a full row anyway)
        var regular = [].filter.call(wrap.children, function (f) { return !f.classList.contains('is-video') && !f.classList.contains('is-strip'); });
        if (shown > 1 && regular.length % 2) regular[regular.length - 1].classList.add('is-lone');
        drop($('.moment-doodle', li));
      }
    }
    photos.forEach(function (p, idx) {
      var fig = document.createElement('figure');
      fig.className = 'print';
      fig.hidden = true;
      fig.innerHTML = '<span class="tape ' + (idx % 2 ? 'tape-d' : 'tape-c') + '" aria-hidden="true"></span><div class="print-img"></div>';
      wrap.appendChild(fig);
      var img = new Image();
      img.decoding = 'async';
      if ('fetchPriority' in img) img.fetchPriority = 'low';
      img.alt = has(p.alt) ? p.alt : '';
      if (has(p.focus)) img.style.objectPosition = p.focus;
      img.onload = function () {
        if (has(p.video)) {
          // video: poster (p.file) proves it exists; plays only when she taps, never autoplays
          fig.classList.add('is-video');
          applyAspect(fig, img, 'natural');
          var vid = document.createElement('video');
          vid.controls = true;
          vid.setAttribute('playsinline', '');
          vid.preload = 'none';
          vid.poster = img.src;
          vid.src = ASSETS + encodeURIComponent(p.video.trim());
          vid.setAttribute('aria-label', img.alt || 'video');
          $('.print-img', fig).appendChild(vid);
          if (has(p.caption)) {
            var cap = document.createElement('figcaption'); cap.className = 'hand'; cap.textContent = p.caption; fig.appendChild(cap);
          }
          fig.hidden = false;
          settle(true);
          return;
        }
        if (photos.length === 1) applyAspect(fig, img, has(p.aspect) ? p.aspect : 'natural');
        else if (has(p.aspect)) applyAspect(fig, img, p.aspect);
        $('.print-img', fig).appendChild(img);
        if (has(p.caption)) {
          var c2 = document.createElement('figcaption'); c2.className = 'hand'; c2.textContent = p.caption; fig.appendChild(c2);
        }
        fig.hidden = false;
        settle(true);
      };
      img.onerror = function () { drop(fig); settle(false); };
      img.src = ASSETS + encodeURIComponent(p.file.trim());
    });
    if (doodle) {
      li.insertAdjacentHTML('beforeend', '<svg class="moment-doodle" viewBox="0 0 50 50" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#pencil)">' + doodle + '</g></svg>');
    }
    momentsEl.appendChild(li);
  });
  if ('IntersectionObserver' in window && !reduced()) {
    root.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    [].forEach.call(momentsEl.children, function (li) { io.observe(li); });
  }
  if (!momentsEl.children.length) {
    // nothing configured: the page is skipped entirely
    $$('[data-goto="year-scene"]').forEach(function (b) {
      b.setAttribute('data-goto', b.closest('#things-scene') ? 'corner-scene' : 'things-scene');
    });
  }

  /* ---------- letter body (memory slot only if filled in) ---------- */
  var body = $('#letter-body');
  if (body && C.letter) {
    var paras = [].concat(C.letter.before || []);
    if (has(C.letter.oneRealMemory)) {
      paras = paras.concat(C.letter.oneRealMemory.split(/\n\s*\n/));
    }
    paras = paras.concat(C.letter.after || []);
    paras.filter(has).forEach(function (txt, i) {
      var p = document.createElement('p');
      p.textContent = txt.trim();
      p.style.setProperty('--i', i + 1);
      body.appendChild(p);
    });
    var nParas = body.children.length;
    var closingEl = $('#letter .closing'); if (closingEl) closingEl.style.setProperty('--i', nParas + 1);
    var vc = $('#voice'); if (vc) vc.style.setProperty('--i', nParas + 2);
    var sq = $('#squeeze'); if (sq) sq.style.setProperty('--i', nParas + 3);
  }

  /* ---------- little hearts that burst out of things (skipped with reduced motion) ---------- */
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 16 2 12.5 2 8.6 2 5.5 4.4 3.5 7 3.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 2.6 0 5 2 5 5.1C22 12.5 19 16 12 21z" fill="currentColor"/></svg>';
  var HEART_COLORS = ['#e07a7a', '#f0a0a0', '#c94f4f', '#f3b664', '#ffd1d1', '#e98b6d'];
  function burst(el, count, spread) {
    if (reduced() || !el) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var layer = document.createElement('div');
    layer.className = 'heart-layer';
    layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < count; i++) {
      var h = document.createElement('span');
      h.className = 'flying-heart';
      h.innerHTML = HEART;
      var ang = Math.random() * Math.PI * 2;
      var dist = (spread || 140) * (0.45 + Math.random() * 0.75);
      h.style.left = cx + 'px';
      h.style.top = cy + 'px';
      h.style.color = HEART_COLORS[i % HEART_COLORS.length];
      h.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      h.style.setProperty('--dy', Math.round(Math.sin(ang) * dist * 0.8 - 70) + 'px');
      h.style.setProperty('--rot', Math.round(Math.random() * 70 - 35) + 'deg');
      h.style.setProperty('--sz', (12 + Math.random() * 16).toFixed(1) + 'px');
      h.style.animationDelay = (Math.random() * 0.18).toFixed(2) + 's';
      layer.appendChild(h);
    }
    document.body.appendChild(layer);
    setTimeout(function () { drop(layer); }, 2200);
  }

  /* ---------- cover: how long we've been together, ticking ---------- */
  (function () {
    var box = $('#together'), out = $('#together-count');
    var since = C.cover && C.cover.since;
    if (!box || !out || !has(since)) return;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(since.trim());
    if (!m) return;
    var start = new Date(+m[1], +m[2] - 1, +m[3]);
    function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var now = new Date();
      if (now < start) { box.hidden = true; return; }
      var years = now.getFullYear() - start.getFullYear();
      var anniv = new Date(start); anniv.setFullYear(start.getFullYear() + years);
      if (anniv > now) { years--; anniv = new Date(start); anniv.setFullYear(start.getFullYear() + years); }
      var ms = now - anniv;
      var days = Math.floor(ms / 864e5); ms -= days * 864e5;
      var hrs = Math.floor(ms / 36e5); ms -= hrs * 36e5;
      var mins = Math.floor(ms / 6e4); ms -= mins * 6e4;
      var secs = Math.floor(ms / 1e3);
      var parts = [];
      if (years) parts.push(plural(years, 'year'));
      parts.push(plural(days, 'day'));
      out.textContent = parts.join(', ') + ', ' + hrs + 'h ' + pad(mins) + 'm ' + pad(secs) + 's';
      box.hidden = false;
    }
    tick();
    setInterval(tick, 1000);
  })();

  /* ---------- scene navigation ---------- */
  var scenes = $$('.scene');
  var current = $('#first-scene');

  function focusTarget(scene) {
    if (scene.id === 'first-scene') {
      return $('#cover').hidden ? $('#note-excerpt') : $('#cover-line');
    }
    if (scene.id === 'letter-scene' && !$('#letter').hidden) return $('#letter-greeting');
    return $('[tabindex="-1"]', scene);
  }

  function show(id, opts) {
    opts = opts || {};
    var next = document.getElementById(id);
    if (!next || !next.classList.contains('scene')) return;
    if (id === 'first-scene' && opts.openFirstPage) { $('#cover').hidden = true; $('#first-page').hidden = false; }
    scenes.forEach(function (s) { s.hidden = s !== next; });
    next.classList.remove('is-entering');
    void next.offsetWidth; // restart the quiet page-in
    if (!reduced()) next.classList.add('is-entering');
    current = next;
    window.scrollTo(0, 0);
    var f = focusTarget(next);
    if (f && opts.focus !== false) f.focus({ preventScroll: true });
    if (opts.push !== false && history.pushState) {
      try { history.pushState({ scene: id }, '', '#' + id); } catch (e) { /* file:// etc. */ }
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-goto], a[href^="#"]');
    if (!t) return;
    var id = t.getAttribute('data-goto') || t.getAttribute('href').slice(1);
    if (!document.getElementById(id) || !document.getElementById(id).classList.contains('scene')) return;
    e.preventDefault();
    show(id, { openFirstPage: true });
  });

  window.addEventListener('popstate', function (e) {
    var id = (e.state && e.state.scene) || location.hash.slice(1) || 'first-scene';
    show(id, { push: false, openFirstPage: id === 'first-scene' && !!e.state });
  });

  /* Scene 1: open the cover */
  $('#open-note').addEventListener('click', function () {
    var cover = $('#cover');
    var reveal = function () {
      cover.hidden = true;
      cover.classList.remove('is-opening');
      $('#first-page').hidden = false;
      $('#first-scene').classList.remove('is-entering');
      void $('#first-page').offsetWidth;
      if (!reduced()) $('#first-scene').classList.add('is-entering');
      $('#note-excerpt').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    };
    if (reduced()) return reveal();
    cover.classList.add('is-opening');
    setTimeout(reveal, 700);
  });

  /* ---------- Scene 3: the heater ---------- */
  var room = $('#room');
  var heater = $('#heater');
  var tapNote = $('#tap-note');

  heater.addEventListener('click', function () {
    if (room.getAttribute('data-lit') === 'true') return;
    room.setAttribute('data-lit', 'true');
    heater.setAttribute('aria-pressed', 'true');
    var label = $('span', heater);
    if (C.corner && has(C.corner.heaterOnLabel)) label.textContent = C.corner.heaterOnLabel;
    setTimeout(function () {
      revealPieces();
      $('#after-heat').hidden = false;
      // switching the heater on counts as finding it, and shows its note
      var hp = pieces.filter(function (b) { return b.getAttribute('data-note') === 'heater'; })[0];
      if (hp) hp.click();
      $('.corner-page').classList.add('room-lit-done');
    }, wait(1900));
  });

  /* every piece of the room opens a little note once the heater is on */
  var notes = (C.corner && C.corner.tapNotes) || {};
  var pieces = $$('.piece').filter(function (btn) {
    var key = btn.getAttribute('data-note');
    var n = notes[key];
    if (key === 'heater') return true;          // the heater always works (it switches the room on)
    if (!n || !has(n.text)) { btn.remove(); return false; }
    return true;
  });
  var foundCount = $('#found-count');
  var activeTimer;
  pieces.forEach(function (btn) {
    var key = btn.getAttribute('data-note');
    var n = notes[key] || {};
    btn.setAttribute('aria-label', n.label || key);
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function () {
      if (room.getAttribute('data-lit') !== 'true') {
        if (key === 'heater') heater.click();
        return;
      }
      if (!has(n.text)) return;
      // wiggle the drawing
      room.removeAttribute('data-active');
      void room.offsetWidth;
      room.setAttribute('data-active', key);
      clearTimeout(activeTimer);
      activeTimer = setTimeout(function () { room.removeAttribute('data-active'); }, 3000);

      pieces.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('data-found', '');
      tapNote.textContent = '';
      if (has(n.photo)) {
        var fig = document.createElement('span'); fig.className = 'note-print';
        var im = new Image(); im.alt = has(n.photoAlt) ? n.photoAlt : '';
        im.onload = function () { fig.appendChild(im); tapNote.insertBefore(fig, tapNote.firstChild); };
        im.src = ASSETS + encodeURIComponent(n.photo.trim());
      }
      var lb = document.createElement('b'); lb.textContent = n.label || key;
      var s = document.createElement('span'); s.textContent = n.text;
      tapNote.appendChild(lb); tapNote.appendChild(s);

      var found = pieces.filter(function (b) { return b.hasAttribute('data-found'); }).length;
      var total = pieces.filter(function (b) { return has((notes[b.getAttribute('data-note')] || {}).text); }).length;
      foundCount.textContent = found + ' of ' + total + ' found';
      if (found === total && has(C.corner.allFound)) {
        var done = document.createElement('span'); done.className = 'all-found'; done.textContent = C.corner.allFound;
        tapNote.appendChild(done);
        setTimeout(function () { burst(done, 30, 180); }, 120);
      }
    });
  });
  function revealPieces() { pieces.forEach(function (b) { b.hidden = false; }); }

  /* ---------- Scene 4: envelope + letter ---------- */
  var envelope = $('#envelope');
  var openEnv = $('#open-envelope');
  function openLetter() {
    if (envelope.getAttribute('data-open') === 'true') return;
    envelope.setAttribute('data-open', 'true');
    openEnv.hidden = true;
    burst(envelope, 40, 220);
    $('#envelope-wrap').classList.add('is-leaving');
    setTimeout(function () {
      $('#envelope-wrap').hidden = true;
      if (!reduced()) $('#letter').classList.add('is-reading');
      $('#letter').hidden = false;
      window.scrollTo(0, 0);
      $('#letter-greeting').focus({ preventScroll: true });
    }, wait(1400));
  }
  openEnv.addEventListener('click', openLetter);
  var openNoteBtn = $('#open-note');
  if (openNoteBtn) openNoteBtn.addEventListener('click', function () { burst(openNoteBtn, 16, 120); });
  envelope.addEventListener('click', openLetter);

  /* ---------- squeeze button after the signature ---------- */
  (function () {
    var box = $('#squeeze'), btn = $('#squeeze-btn'), note = $('#squeeze-note');
    var lines = (C.letter && Array.isArray(C.letter.squeezeNotes)) ? C.letter.squeezeNotes.filter(has) : [];
    if (!box || !btn || !has(C.letter && C.letter.squeezeButton)) return;
    box.hidden = false;
    var n = 0;
    btn.addEventListener('click', function () {
      burst(btn, 22 + Math.min(n, 6) * 4, 160 + Math.min(n, 6) * 15);
      if (lines.length) note.textContent = lines[Math.min(n, lines.length - 1)];
      n++;
      btn.classList.remove('is-squished'); void btn.offsetWidth; btn.classList.add('is-squished');
    });
  })();

  /* ---------- optional voice note: never autoplays ---------- */
  function setupVoice() {
    var v = C.voice;
    if (!v || !has(v.file)) return;
    var url = ASSETS + encodeURIComponent(v.file.trim());
    var box = $('#voice'), btn = $('#voice-btn'), label = $('#voice-label');
    var audio = $('#voice-audio'), bar = $('#voice-progress');
    var idle = has(v.button) ? v.button : 'One more thing';
    var playing = has(v.pauseLabel) ? v.pauseLabel : 'Pause';
    fetch(url, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) return;
        label.textContent = idle;
        box.hidden = false;
      })
      .catch(function () { /* no file → letter ends at the signature */ });

    function setState(on) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.textContent = on ? playing : idle;
    }
    btn.addEventListener('click', function () {
      if (!audio.getAttribute('src')) audio.src = url;
      box.classList.add('has-played');
      if (audio.paused) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () { setState(false); });
        setState(true);
      } else {
        audio.pause();
        setState(false);
      }
    });
    audio.addEventListener('timeupdate', function () {
      if (audio.duration) bar.style.width = (100 * audio.currentTime / audio.duration) + '%';
    });
    audio.addEventListener('ended', function () { setState(false); bar.style.width = '0'; audio.currentTime = 0; });
    audio.addEventListener('error', function () { setState(false); });
  }

  /* ---------- start ---------- */
  loadPhotos();
  setupVoice();

  var start = location.hash.slice(1);
  if (start && document.getElementById(start) && document.getElementById(start).classList.contains('scene') && start !== 'first-scene') {
    show(start, { push: false, focus: false, openFirstPage: true });
  }
  try { history.replaceState({ scene: current.id }, '', location.href); } catch (e) { /* ignore */ }
})();
