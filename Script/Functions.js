/*
   Functions.js: shared by Mainpage.html, Acceptpage.html and Gallery.html.

   WHAT TO EDIT
   1. ANNIVERSARY_DATE : the day your "Together for" counter starts from.
   2. GAMES            : one object per game. imgs is the list of photos you can browse for it.
   Memories are NOT here any more:
   - the collage, "Our Story" and the popup come from the hidden #memories list in Acceptpage.html
   - the "View all photos" page (Gallery.html) comes from var MEMORIES in Awards.js
   The message text lives in Acceptpage.html, inside <span id="msgText">.
*/
(function () {
  'use strict';

  /* ══ 1. Your content ══════════════════════════════════════════════ */

  var ANNIVERSARY_DATE = '2025-09-10'; // YYYY-MM-DD

  // Image paths are written from the point of view of the Index/ folder.
  var IMG = '../Images/';

  // The two photos beside the beating heart on the first page: Images/landing-left.jpg and Images/landing-right.jpg
  // (they are set in Mainpage.html, in the two <img> tags inside .trio).

  var GAMES = [
    { emoji: '', name: 'Dress To Impress', platform: 'Roblox', imgs: [IMG + 'PoseHeart.png',] },
    { emoji: '', name: 'Sky Children Of Light', platform: '', imgs: [IMG + 'sky.png'] },
    { emoji: '', name: 'Survive the Apocalypse', platform: '', imgs: [IMG + 'ZombieGame.png'] },
    { emoji: '', name: 'Scan the Anomaly', platform: '', imgs: [IMG + 'Anomlies.png'] }
    // To add more photos for a game, add paths to its imgs list: imgs: [IMG + 'a.png', IMG + 'b.png']
  ];

  /* ══ 2. Helpers ═══════════════════════════════════════════════════ */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Motion: "full" or "gentle". A device that asks for less motion starts on gentle; the Effects button changes it.
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var motion = (mqReduce && mqReduce.matches) ? 'gentle' : 'full';
  try { var savedMotion = localStorage.getItem('anniv-motion'); if (savedMotion === 'full' || savedMotion === 'gentle') motion = savedMotion; } catch (e) { }
  var reduce = motion === 'gentle';
  document.documentElement.setAttribute('data-motion', motion);

  var CAM = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 15h8l3-5h10l3 5h8a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z" fill="currentColor"/><circle cx="24" cy="27" r="9" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><path d="M24 31.5c-3.6-2.4-4.6-4-4.6-5.5a2.4 2.4 0 0 1 4.6-.9 2.4 2.4 0 0 1 4.6.9c0 1.5-1 3.1-4.6 5.5z" fill="#fff" fill-opacity=".85"/></svg>';
  var ROSE_RED = '--r1:#6e1626;--r2:#a8384c;--r3:#d07080';
  var ROSE_PINK = '--r1:#e8a99c;--r2:#f6d3c9;--r3:#fff1ec';

  // A missing photo never leaves a broken-image icon: its box shows a camera placeholder instead.
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG') {
      var box = t.closest('.media');
      if (box) box.classList.add('img-missing');
    }
  }, true);

  function setMedia(box, src, alt) {
    var img = $('img', box);
    box.classList.remove('img-missing');
    img.alt = alt || '';
    img.src = src;
    if (img.complete && img.naturalWidth === 0) box.classList.add('img-missing');
    return img;
  }

  function lockScroll() {
    var panel = $('#panel'), lb = $('#lightbox');
    var open = (panel && panel.classList.contains('open')) || (lb && !lb.hidden);
    document.body.style.overflow = open ? 'hidden' : '';
    document.body.classList.toggle('modal-open', !!open);
  }

  /* ══ 3. Screens and moods ═════════════════════════════════════════ */

  var PAGE_OF = {
    'screen-landing': 'Mainpage.html', 'screen-decline': 'Mainpage.html',
    'screen-menu': 'Acceptpage.html', 'screen-collections': 'Acceptpage.html#screen-collections',
    'screen-gallery': 'Gallery.html'
  };

  /* Page transitions. DEPTH says how deep a screen is, so going forward slides one way and going back slides the other. */
  var DEPTH = { 'screen-landing': 0, 'screen-decline': 1, 'screen-menu': 1, 'screen-collections': 2, 'screen-message': 2, 'screen-games': 2, 'screen-gallery': 3 };
  var SPECIAL = {
    'screen-landing>screen-menu': 'zoom',
    'screen-menu>screen-landing': 'dissolve',
    'screen-landing>screen-decline': 'dissolve',
    'screen-decline>screen-landing': 'dissolve'
  };
  function pickTransition(from, to) {
    var key = from + '>' + to;
    if (SPECIAL[key]) return SPECIAL[key];
    return (DEPTH[to] || 0) >= (DEPTH[from] || 0) ? 'slide' : 'slide-back';
  }

  function clearTransition(el) {
    el.classList.remove('leaving');
    el.className = el.className.replace(/\bt-(in|out)-[\w-]+/g, '').replace(/\s+/g, ' ').trim();
    el.style.top = '';
  }

  /* Scroll reveals: an element marked data-reveal that starts below the fold eases in when scrolled to. */
  var revealIO = null;
  function armReveals(screen) {
    if (!screen || reduce || !('IntersectionObserver' in window)) return;
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.remove('pre'); revealIO.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
    }
    $$('[data-reveal]', screen).forEach(function (el) {
      el.classList.remove('pre');
      revealIO.unobserve(el);
      if (el.getBoundingClientRect().top > window.innerHeight * 0.9) { el.classList.add('pre'); revealIO.observe(el); }
    });
  }

  function show(id) {
    var target = document.getElementById(id);
    if (!target) return false;
    var cur = $('.screen.active');
    if (cur === target) return true;
    var kind = (cur && !reduce) ? pickTransition(cur.id, id) : 'none';
    var y = window.pageYOffset || 0;
    $$('.screen.leaving').forEach(clearTransition);
    clearTransition(target);
    if (cur) {
      cur.classList.remove('active');
      if (kind !== 'none') {
        cur.style.top = (-y) + 'px';
        cur.classList.add('leaving', 't-out-' + kind);
        setTimeout(function () { if (cur.classList.contains('leaving')) clearTransition(cur); }, 560);
      }
    }
    target.classList.add('active');
    if (kind !== 'none') target.classList.add('t-in-' + kind);
    closePanel(true);
    closeLightbox(true);
    resetTypewriter();
    window.scrollTo(0, 0);
    armReveals(target);
    if (id === 'screen-menu') countUp();
    var h = $('h1', target);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    return true;
  }

  // Goes to a screen on this page, or to the other page when that screen lives there.
  function go(id) {
    if (!show(id) && PAGE_OF[id]) leavePage(PAGE_OF[id]);
  }
  function leavePage(url) {
    if (reduce) { window.location.href = url; return; }
    document.body.classList.add('page-out');
    setTimeout(function () { window.location.href = url; }, 420);
  }
  // coming back with the browser's back button must not show the half-faded page
  window.addEventListener('pageshow', function () { document.body.classList.remove('page-out'); });

  /* ══ 4. Petals ════════════════════════════════════════════════════ */

  function initPetals() {
    var box = $('#petals');
    if (!box) return;
    for (var i = 0; i < 16; i++) {
      var p = document.createElement('div');
      var size = Math.random() * 12 + 11;
      p.className = 'petal';
      p.style.cssText =
        'left:' + (Math.random() * 100) + 'vw;' +
        'width:' + size + 'px;height:' + (size * 1.35) + 'px;' +
        'animation-duration:' + (Math.random() * 9 + 7) + 's;' +
        'animation-delay:-' + (Math.random() * 12) + 's;' +
        '--sway:' + ((Math.random() > 0.5 ? 1 : -1) * (30 + Math.random() * 70)) + 'px;';
      box.appendChild(p);
    }
  }

  /* ══ 5. Corner flowers on the day screens ═════════════════════════ */

  function initDecor() {
    var html =
      '<div class="deco deco-tl" aria-hidden="true">' +
      '<svg class="s1"><use href="#sprig"/></svg><svg class="s2"><use href="#sprig"/></svg>' +
      '<svg class="r-big"><use href="#rose" style="' + ROSE_RED + '"/></svg>' +
      '<svg class="r-pink"><use href="#rose" style="' + ROSE_PINK + '"/></svg>' +
      '</div>' +
      '<div class="deco deco-tr" aria-hidden="true">' +
      '<svg class="p1"><use href="#sprig"/></svg><svg class="p2"><use href="#sprig"/></svg>' +
      '</div>';
    var bottom =
      '<div class="deco-bottom" aria-hidden="true">' +
      '<svg class="db-ribbon" viewBox="0 0 340 110">' +
      '<path d="M-6 70 C40 6 96 100 150 52 S232 8 262 40" fill="none" stroke="#7a1f33" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M-6 66 C40 2 96 96 150 48 S232 4 262 36" fill="none" stroke="#b04558" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
      '<use href="#heart-i" x="262" y="34" width="44" height="44" fill="none" stroke="#b8924f" stroke-width="1.1" style="overflow:visible"/></svg>' +
      '<svg class="db-s"><use href="#sprig"/></svg>' +
      '<svg class="db-r2"><use href="#rose" style="' + ROSE_PINK + '"/></svg>' +
      '<svg class="db-r1"><use href="#rose" style="' + ROSE_RED + '"/></svg>' +
      '</div>';
    $$('.screen').forEach(function (s) {
      s.insertAdjacentHTML('afterbegin', html);
      if (s.dataset.decor === 'bottom') s.insertAdjacentHTML('beforeend', bottom);
    });
    $$('.ph:empty').forEach(function (p) { p.innerHTML = CAM; });
  }

  function initAnim() {
    $$('.screen').forEach(function (s) {
      var i = 0;
      $$('[data-anim]', s).forEach(function (el) {
        el.style.setProperty('--d', Math.min(i++, 9));
      });
    });
  }

  /* ══ 6. "Together for" counter ════════════════════════════════════ */

  function plural(n, one, many) { return n === 1 ? one : many; }

  function renderCounter() {
    if (!$('#cy')) return;
    var parts = ANNIVERSARY_DATE.split('-').map(Number);
    var from = new Date(parts[0], parts[1] - 1, parts[2]);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var future = from > today;
    var a = future ? today : from, b = future ? from : today;
    var y = b.getFullYear() - a.getFullYear();
    var m = b.getMonth() - a.getMonth();
    var d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    var total = Math.round((b - a) / 86400000);
    $('#cy').textContent = y; $('#cm').textContent = m; $('#cd').textContent = d;
    $('#cy').dataset.v = y; $('#cm').dataset.v = m; $('#cd').dataset.v = d;
    $('#ly').textContent = plural(y, 'year', 'years');
    $('#lm').textContent = plural(m, 'month', 'months');
    $('#ld').textContent = plural(d, 'day', 'days');
    $('#togetherLabel').textContent = future ? 'Counting down to our day' : 'Together for';
    $('#daysLine').textContent = total.toLocaleString() + ' ' + plural(total, 'day', 'days') + (future ? ' to go' : ' of us');
    $('#sinceText').textContent = 'Since ' + from.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }

  /* ══ 7. Collections, popup, photo viewer ══════════════════════════ */

  // STORY: the memories typed in Acceptpage.html (the hidden #memories list).
  // GALLERY: var MEMORIES from Awards.js, for the "View all photos" page.
  function readStory() {
    var box = $('#memories');
    if (!box) return [];
    var list = $$('.mem', box).map(function (el) {
      var img = $('img', el), t = $('time', el), h = $('h3', el), p = $('p', el);
      return {
        img: img ? img.getAttribute('src') : '',
        date: t ? t.textContent.trim() : '',
        title: h ? h.textContent.trim() : '',
        desc: p ? p.textContent.replace(/\s+/g, ' ').trim() : ''
      };
    });
    box.remove();
    return list;
  }
  var STORY = readStory();
  var GALLERY = (typeof MEMORIES !== 'undefined' && MEMORIES) || [];
  // memories that have a title or a description get the popup; the others open the photo viewer
  function rich(m) { return !!(m.title || m.desc); }
  var RICH = [];
  STORY.forEach(function (m, i) { if (rich(m)) RICH.push(i); });

  var SHAPES = ['big', 'heart', 'rect', 'circle', 'circle', 'wide', 'wide', 'oval'];
  // The order the frames fill up in, so a short list still looks balanced.
  var FILL_ORDER = [0, 1, 3, 7, 5, 2, 6, 4];
  var HEART_D = 'M0.5,1 C0.15,0.72 0,0.5 0,0.3 C0,0.12 0.13,0 0.27,0 C0.38,0 0.46,0.06 0.5,0.14 C0.54,0.06 0.62,0 0.73,0 C0.87,0 1,0.12 1,0.3 C1,0.5 0.85,0.72 0.5,1Z';

  var EXTRAS = {
    heart:
      '<span class="decor" aria-hidden="true">' +
      '<svg style="left:4%;bottom:8%;width:15%;height:36%;transform:rotate(-26deg)"><use href="#sprig"/></svg>' +
      '<svg style="left:-7%;bottom:-8%;width:32%;height:34%"><use href="#rose" style="' + ROSE_RED + '"/></svg>' +
      '<svg style="left:19%;bottom:-13%;width:23%;height:25%"><use href="#rose" style="' + ROSE_PINK + '"/></svg>' +
      '</span>',
    oval:
      '<span class="decor" aria-hidden="true">' +
      '<svg style="right:-12%;bottom:12%;width:22%;height:34%;transform:rotate(22deg)"><use href="#sprig"/></svg>' +
      '<svg style="right:-10%;bottom:-6%;width:44%;height:34%"><use href="#rose" style="' + ROSE_RED + '"/></svg>' +
      '<svg style="right:24%;bottom:-9%;width:30%;height:23%"><use href="#rose" style="' + ROSE_PINK + '"/></svg>' +
      '</span>'
  };

  function frame(slot, slotMemory) {
    var shape = SHAPES[slot];
    var n = slotMemory[slot];
    var chrome = shape === 'heart'
      ? '<svg class="h-line" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d="' + HEART_D + '"/><path transform="translate(.03 .03) scale(.94)" d="' + HEART_D + '"/></svg>'
      : '<i class="tick t"></i><i class="tick b"></i>';
    var extra = EXTRAS[shape] || '';
    if (n === undefined) {
      return '<div class="frame is-empty f-' + shape + '" data-anim="pop" aria-hidden="true"><span class="fill media img-missing"><span class="ph">' + CAM + '</span></span>' + chrome + extra + '</div>';
    }
    var m = STORY[n];
    var opens = rich(m) ? 'data-open="' + n + '"' : 'data-light="' + n + '" data-list="story"';
    var name = m.title || m.date || 'photo';
    return '<button type="button" class="frame f-' + shape + '" data-anim="pop" data-tilt ' + opens + ' aria-label="Open: ' + esc(name) + '">' +
      '<span class="fill media"><img src="' + esc(m.img) + '" alt="' + esc(name) + '" loading="lazy" decoding="async"><span class="ph">' + CAM + '</span></span>' +
      chrome + extra + '</button>';
  }

  function buildCollections() {
    var board = $('#board');
    if (!board) return;

    var slotMemory = [];
    FILL_ORDER.forEach(function (slot, n) { if (STORY[n]) slotMemory[slot] = n; });

    board.innerHTML =
      '<div class="row r1">' + frame(0, slotMemory) + '<div class="stack">' + frame(1, slotMemory) + frame(2, slotMemory) + '</div></div>' +
      '<div class="row r2">' + frame(3, slotMemory) + frame(4, slotMemory) + frame(5, slotMemory) + '</div>' +
      '<div class="row r3">' + frame(6, slotMemory) + frame(7, slotMemory) + '</div>' +
      '<svg class="swoosh" viewBox="0 0 340 110" aria-hidden="true">' +
      '<path d="M-6 70 C40 6 96 100 150 52 S232 8 262 40" fill="none" stroke="#7a1f33" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M-6 66 C40 2 96 96 150 48 S232 4 262 36" fill="none" stroke="#b04558" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
      '<use href="#heart-i" x="262" y="34" width="44" height="44" fill="none" stroke="#b8924f" stroke-width="1.1" style="overflow:visible"/>' +
      '</svg>';

    // "Our Story" lists only the memories that have a title or a description
    var tl = $('#timeline');
    if (!RICH.length) {
      tl.hidden = true;
      if ($('#storyTitle')) $('#storyTitle').hidden = true;
      return;
    }
    tl.innerHTML = RICH.map(function (i) {
      var m = STORY[i];
      return '<li data-reveal><button type="button" class="tl-item" data-open="' + i + '">' +
        '<span class="tl-thumb media"><img src="' + esc(m.img) + '" alt="" loading="lazy" decoding="async"><span class="ph">' + CAM + '</span></span>' +
        '<span class="tl-text"><span class="when">' + esc(m.date) + '</span><span class="tl-title">' + esc(m.title || m.date) + '</span></span>' +
        '<span class="tl-arrow" aria-hidden="true">↗</span></button></li>';
    }).join('');
  }

  // Gallery.html: every photo from Awards.js, with its date underneath
  function buildGallery() {
    var grid = $('#galleryGrid');
    if (!grid) return;
    if (!GALLERY.length) {
      grid.innerHTML = '<p class="gallery-empty">No photos yet. Add some to Script/Awards.js.</p>';
      return;
    }
    grid.innerHTML = GALLERY.map(function (m, i) {
      var name = m.title || m.date || ('photo ' + (i + 1));
      return '<div class="g-cell" data-anim="pop">' +
        '<button type="button" class="g-item" data-tilt data-light="' + i + '" data-list="gallery" aria-label="View photo: ' + esc(name) + '">' +
        '<span class="media"><img src="' + esc(m.img) + '" alt="" loading="lazy" decoding="async"><span class="ph">' + CAM + '</span></span></button>' +
        (m.date ? '<span class="g-date">' + esc(m.date) + '</span>' : '') + '</div>';
    }).join('');
  }

  // Opening Acceptpage.html#screen-collections (the back link from the gallery) lands on that screen.
  function showFromHash() {
    var id = (window.location.hash || '').slice(1);
    var el = id && document.getElementById(id);
    if (!el || !el.classList.contains('screen') || el.classList.contains('active')) return;
    $$('.screen.active').forEach(function (s) { s.classList.remove('active'); });
    el.classList.add('active');
    window.scrollTo(0, 0);
  }

  /* ── Popup (for memories with a title or description) ─── */

  var panelIdx = -1, panelOpener = null;

  function openPanel(i, opener) {
    var panel = $('#panel');
    var m = STORY[i];
    if (!panel || !m) return;
    panelIdx = i;
    if (opener) panelOpener = opener;
    $('#panelTitle').textContent = m.title || '';
    $('#panelDate').textContent = m.date;
    $('#panelDesc').textContent = m.desc || '';
    $('#panelTitle').hidden = !m.title;
    $('#panelDesc').hidden = !m.desc;
    $('#panelCount').textContent = (RICH.indexOf(i) + 1) + ' / ' + RICH.length;
    setMedia($('#panelImg'), m.img, m.title || m.date);
    $$('.tl-item').forEach(function (el) { el.classList.toggle('active', Number(el.dataset.open) === i); });
    $('#panelBody').scrollTop = 0;
    if (!panel.classList.contains('open')) {
      panel.classList.add('open');
      $('#panelBackdrop').classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      lockScroll();
      $('#panelClose').focus({ preventScroll: true });
    }
  }

  function closePanel(silent) {
    var panel = $('#panel');
    if (!panel || !panel.classList.contains('open')) return;
    panel.classList.remove('open');
    $('#panelBackdrop').classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    $$('.tl-item').forEach(function (el) { el.classList.remove('active'); });
    lockScroll();
    if (!silent && panelOpener) panelOpener.focus({ preventScroll: true });
  }

  function stepPanel(dir) {
    if (!RICH.length) return;
    var at = Math.max(0, RICH.indexOf(panelIdx));
    openPanel(RICH[(at + dir + RICH.length) % RICH.length]);
  }

  /* ── Photo viewer (works on the story list or the gallery list) ── */

  var lbIdx = -1, lbOpener = null, lbList = 'story';
  function listFor(name) { return name === 'gallery' ? GALLERY : STORY; }

  function openLightbox(i, opener, name) {
    var lb = $('#lightbox');
    if (name) lbList = name;
    var m = listFor(lbList)[i];
    if (!lb || !m) return;
    var wasHidden = lb.hidden;
    lbIdx = i;
    if (opener) lbOpener = opener;
    var cap = [m.title, m.date].filter(Boolean).join(', ');
    setMedia($('#lbMedia'), m.img, cap);
    $('#lbCap').textContent = cap;
    lb.hidden = false;
    lockScroll();
    if (wasHidden) $('#lbClose').focus({ preventScroll: true });
  }

  function closeLightbox(silent) {
    var lb = $('#lightbox');
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lockScroll();
    if (!silent && lbOpener) lbOpener.focus({ preventScroll: true });
  }

  function stepLightbox(dir) {
    var n = listFor(lbList).length;
    if (n) openLightbox((lbIdx + dir + n) % n);
  }

  /* ══ 8. Message typewriter ════════════════════════════════════════ */

  var typeTimer = null, typeChars = [], typeI = 0;

  function resetTypewriter() {
    var body = $('#messageBody');
    if (!body) return;
    clearTimeout(typeTimer);
    typeTimer = null;
    body.textContent = '';
    body.classList.remove('typing');
    $('#revealBtn').hidden = false;
  }

  function finishTypewriter() {
    var body = $('#messageBody');
    clearTimeout(typeTimer);
    typeTimer = null;
    body.textContent = typeChars.join('');
    body.classList.remove('typing');
  }

  function startTypewriter() {
    var body = $('#messageBody');
    var src = $('#msgText');
    if (!body || !src) return;
    var text = src.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return;
    typeChars = Array.from(text); // keeps emoji whole
    typeI = 0;
    $('#revealBtn').hidden = true;
    body.textContent = '';
    body.classList.add('typing');
    (function next() {
      if (typeI >= typeChars.length) { body.classList.remove('typing'); typeTimer = null; return; }
      var ch = typeChars[typeI++];
      body.textContent += ch;
      typeTimer = setTimeout(next, ch === '.' || ch === ',' ? 120 : ch === ' ' ? 40 : 38);
    })();
  }

  /* ══ 9. Games ═════════════════════════════════════════════════════ */

  var gameIdx = 0, photoIdx = 0;

  function buildGames() {
    var tabs = $('#gameTabs');
    if (!tabs) return;
    tabs.innerHTML = GAMES.map(function (g, i) {
      return '<button type="button" role="tab" class="game-tab" id="gameTab' + i + '" data-game="' + i + '" aria-selected="false" aria-controls="gamePanel">' +
        '<span class="game-tab-emoji" aria-hidden="true">' + g.emoji + '</span>' +
        '<span class="game-tab-label">' + esc(g.name) + '</span></button>';
    }).join('');
    selectGame(0);
  }

  function selectGame(i) {
    gameIdx = i;
    $$('.game-tab').forEach(function (b, k) {
      var on = k === i;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $('#gamePanel').setAttribute('aria-labelledby', 'gameTab' + i);
    showPhoto(0, true);
  }

  function showPhoto(n, instant) {
    var g = GAMES[gameIdx];
    var imgs = g.imgs;
    photoIdx = (n + imgs.length) % imgs.length;
    var box = $('#gameMedia');
    var img = $('img', box);
    var label = g.name + (g.platform ? ' · ' + g.platform : '');

    function swap() {
      img.onload = img.onerror = function () { img.style.opacity = '1'; };
      setMedia(box, imgs[photoIdx], label + ', photo ' + (photoIdx + 1));
    }
    if (instant || reduce || !img.getAttribute('src')) { swap(); }
    else { img.style.opacity = '0'; setTimeout(swap, 180); }

    $('#gameLabel').textContent = label;
    var many = imgs.length > 1;
    $('#gamePrev').hidden = !many;
    $('#gameNext').hidden = !many;
    $('#gameDots').innerHTML = many ? imgs.map(function (_, k) {
      return '<button type="button" class="game-dot' + (k === photoIdx ? ' active' : '') + '" data-dot="' + k + '" aria-label="Photo ' + (k + 1) + ' of ' + imgs.length + '"></button>';
    }).join('') : '';
  }

  /* ══ 10. Events ═══════════════════════════════════════════════════ */

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-open],[data-light],[data-game],[data-dot],[data-act]');
    if (t) {
      if (t.dataset.go) { go(t.dataset.go); return; }
      if (t.dataset.open !== undefined) { openPanel(Number(t.dataset.open), t); return; }
      if (t.dataset.light !== undefined) { openLightbox(Number(t.dataset.light), t, t.dataset.list); return; }
      if (t.dataset.game !== undefined) { selectGame(Number(t.dataset.game)); return; }
      if (t.dataset.dot !== undefined) { showPhoto(Number(t.dataset.dot)); return; }
      switch (t.dataset.act) {
        case 'reveal': startTypewriter(); return;
        case 'heart': heartTap(t); return;
        case 'panel-close': closePanel(); return;
        case 'panel-prev': stepPanel(-1); return;
        case 'panel-next': stepPanel(1); return;
        case 'panel-zoom': openLightbox(panelIdx, t, 'story'); return;
        case 'lb-close': closeLightbox(); return;
        case 'lb-prev': stepLightbox(-1); return;
        case 'lb-next': stepLightbox(1); return;
        case 'game-prev': showPhoto(photoIdx - 1); return;
        case 'game-next': showPhoto(photoIdx + 1); return;
      }
    }
    // Clicking the letter while it types finishes it instantly.
    if (typeTimer && e.target.closest('#letter')) finishTypewriter();
    // Clicking the dim area behind the panel or the photo viewer closes them.
    if (e.target.id === 'panelBackdrop') closePanel();
    if (e.target.id === 'lightbox') closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    var lb = $('#lightbox'), panel = $('#panel');
    if (lb && !lb.hidden) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      return;
    }
    if (panel && panel.classList.contains('open')) {
      if (e.key === 'Escape') closePanel();
      else if (e.key === 'ArrowRight') stepPanel(1);
      else if (e.key === 'ArrowLeft') stepPanel(-1);
      return;
    }
    // Games tabs: left and right arrows move between games.
    var tab = e.target.closest && e.target.closest('.game-tab');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var next = (gameIdx + (e.key === 'ArrowRight' ? 1 : -1) + GAMES.length) % GAMES.length;
      selectGame(next);
      $('#gameTab' + next).focus();
    }
  });

  /* ══ 10b. Interactive effects ═════════════════════════════════════ */

  // Titles hop in letter by letter (the script line word by word); hovering a letter makes it hop.
  function splitText(el, mode) {
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    var copy = document.createElement('span');
    copy.className = 'sr';
    copy.textContent = text;
    el.textContent = '';
    el.appendChild(copy);
    var i = 0;
    text.split(' ').forEach(function (word, wi, all) {
      var w = document.createElement('span');
      w.setAttribute('aria-hidden', 'true');
      if (mode === 'word') {
        w.className = 'w wd';
        w.textContent = word;
        w.style.setProperty('--i', wi * 5);
      } else {
        w.className = 'w';
        Array.from(word).forEach(function (ch) {
          var c = document.createElement('span');
          c.className = 'ch';
          c.textContent = ch;
          c.style.setProperty('--i', i++);
          w.appendChild(c);
        });
        i++;
      }
      el.appendChild(w);
      if (wi < all.length - 1) el.appendChild(document.createTextNode(' '));
    });
  }
  function initSplit() {
    $$('.page-title, .landing-question').forEach(function (el) { el.removeAttribute('data-anim'); splitText(el, 'char'); });
    $$('.land-script').forEach(function (el) { el.removeAttribute('data-anim'); splitText(el, 'word'); });
  }

  // Little hearts and petals that fly out of a tap, and a trail behind the mouse.
  function spawnFx(cls, x, y, vars) {
    var layer = $('#fx');
    if (!layer || reduce || layer.childElementCount > 90) return;
    var el = document.createElement('i');
    el.className = 'fx ' + cls;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    Object.keys(vars).forEach(function (k) { el.style.setProperty(k, vars[k]); });
    el.addEventListener('animationend', function () { el.remove(); });
    layer.appendChild(el);
  }
  function burst(x, y, n, scale) {
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      var dist = (46 + Math.random() * 70) * scale;
      spawnFx(i % 3 === 0 ? 'fx-petal' : 'fx-heart', x, y, {
        '--dx': Math.round(Math.cos(ang) * dist) + 'px',
        '--dy': Math.round(Math.sin(ang) * dist - 24) + 'px',
        '--r': Math.round(Math.random() * 360 - 180) + 'deg',
        '--s': Math.round((10 + Math.random() * 10) * scale) + 'px'
      });
    }
  }
  function ripple(el, e) {
    var r = el.getBoundingClientRect();
    var d = document.createElement('span');
    d.className = 'rpl';
    d.style.left = (e.clientX - r.left) + 'px';
    d.style.top = (e.clientY - r.top) + 'px';
    d.addEventListener('animationend', function () { d.remove(); });
    el.appendChild(d);
  }

  // Tapping the heart: a bigger beat, a burst of hearts and a soft lub-dub sound made in the browser (no audio file).
  var taps = 0, actx = null;
  function thump() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      [0, 0.2].forEach(function (t, i) {
        var o = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + t;
        o.type = 'triangle';
        o.frequency.setValueAtTime(i ? 120 : 150, at);
        o.frequency.exponentialRampToValueAtTime(55, at + 0.16);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(i ? 0.3 : 0.45, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        o.connect(g); g.connect(actx.destination);
        o.start(at); o.stop(at + 0.26);
      });
    } catch (e) { }
  }
  function heartTap(btn) {
    var r = btn.getBoundingClientRect();
    var art = $('.heart-art', btn);
    taps++;
    thump();
    if (art) { art.classList.remove('thump'); void art.offsetWidth; art.classList.add('thump'); }
    burst(r.left + r.width / 2, r.top + r.height / 2, 18, 1.3);
    var hint = $('#landHint');
    if (hint && taps === 1) hint.textContent = 'press accept to open it';
  }

  // The "Together for" numbers count up from zero each time the menu opens.
  var countRaf = 0;
  function countUp() {
    var els = ['cy', 'cm', 'cd'].map(function (id) { return $('#' + id); });
    if (!els[0]) return;
    var to = els.map(function (el) { return Number(el.dataset.v || 0); });
    cancelAnimationFrame(countRaf);
    if (reduce) { els.forEach(function (el, i) { el.textContent = to[i]; }); return; }
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 1300), e = 1 - Math.pow(1 - k, 3);
      els.forEach(function (el, i) { el.textContent = Math.round(to[i] * e); });
      if (k < 1) countRaf = requestAnimationFrame(step);
    }
    els.forEach(function (el) { el.textContent = 0; });
    countRaf = requestAnimationFrame(step);
  }

  function applyMotion(m, store) {
    motion = m;
    reduce = m === 'gentle';
    document.documentElement.setAttribute('data-motion', m);
    if (store) { try { localStorage.setItem('anniv-motion', m); } catch (e) { } }
    var b = $('#motionBtn');
    if (b) {
      b.setAttribute('aria-pressed', reduce ? 'false' : 'true');
      $('span', b).textContent = reduce ? 'Effects: gentle' : 'Effects: full';
    }
    if (reduce) { var layer = $('#fx'); if (layer) layer.innerHTML = ''; }
  }

  function initInteractive() {
    var btn = $('#motionBtn');
    applyMotion(motion, false);
    if (btn) btn.addEventListener('click', function () { applyMotion(reduce ? 'full' : 'gentle', true); });

    var art = $('.heart-art');
    if (art) art.addEventListener('animationend', function (e) { if (e.animationName === 'thump') art.classList.remove('thump'); });

    document.addEventListener('pointerdown', function (e) {
      var t = e.target;
      var rt = t.closest('.btn, .menu-btn, .tl-item, .game-tab');
      if (rt) ripple(rt, e);
      if (reduce || t.closest('input, textarea, #motionBtn, .heart-stage, .lightbox, .panel')) return;
      burst(e.clientX, e.clientY, 7, 1);
    });

    // pointer: the scene drifts, cards tilt, a heart trail follows the mouse
    var px = 0, py = 0, raf = 0, lastTrail = 0, tiltEl = null;
    function applyPointer() {
      raf = 0;
      var root = document.documentElement;
      root.style.setProperty('--mx', px.toFixed(3));
      root.style.setProperty('--my', py.toFixed(3));
    }
    function resetTilt(el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
    document.addEventListener('pointermove', function (e) {
      if (reduce) return;
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(applyPointer);
      if (e.pointerType !== 'mouse') return;
      var t = e.target.closest('[data-tilt]');
      if (tiltEl && tiltEl !== t) resetTilt(tiltEl);
      tiltEl = t;
      if (t) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(1) + 'deg');
        t.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 14).toFixed(1) + 'deg');
      }
      var now = Date.now();
      if (now - lastTrail > 75) {
        lastTrail = now;
        spawnFx('fx-trail ' + (Math.random() < 0.5 ? 'fx-spark' : 'fx-heart'),
          e.clientX + (Math.random() * 16 - 8), e.clientY + (Math.random() * 16 - 8),
          { '--s': Math.round(6 + Math.random() * 7) + 'px', '--dx': Math.round(Math.random() * 30 - 15) + 'px' });
      }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () {
      if (tiltEl) { resetTilt(tiltEl); tiltEl = null; }
    });

    // swipe left or right on a phone to move between memories and game photos
    function onSwipe(el, cb) {
      if (!el) return;
      var x0 = 0, y0 = 0, on = false;
      el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; x0 = e.clientX; y0 = e.clientY; on = true; });
      el.addEventListener('pointerup', function (e) {
        if (!on) return;
        on = false;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) cb(dx < 0 ? 1 : -1);
      });
      el.addEventListener('pointercancel', function () { on = false; });
    }
    onSwipe($('#panel'), function (d) { stepPanel(d); });
    onSwipe($('#lightbox'), function (d) { stepLightbox(d); });
    onSwipe($('.game-display'), function (d) { showPhoto(photoIdx + d); });

    var cur = $('.screen.active');
    if (cur && cur.id === 'screen-menu') countUp();
  }

  /* ══ 11. Start ════════════════════════════════════════════════════ */

  initDecor();
  initPetals();
  renderCounter();
  buildCollections();
  buildGallery();
  buildGames();
  initSplit();
  initAnim();
  showFromHash();
  initInteractive();
  armReveals($('.screen.active'));
  // Images that already failed before this script ran
  $$('.media > img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) img.closest('.media').classList.add('img-missing');
  });
})();