(function () {
  'use strict';
  var mobile = window.matchMedia('(max-width: 820px)');

  /* ---------- floppy: tetris in a new window ---------- */
  var disk = document.querySelector('.hero__disk');
  if (disk) disk.addEventListener('click', function (e) {
    /* phones/tablets: no popup windows there -> open the game in the same tab (closing it returns to the site) */
    if (mobile.matches || window.matchMedia('(pointer: coarse)').matches) { e.preventDefault(); location.href = disk.href; return; }
    var w = Math.min(760, screen.availWidth - 40), h = Math.min(940, screen.availHeight - 60);
    var win = window.open(disk.href, 'klappol-tetris',
      'popup=yes,width=' + w + ',height=' + h + ',left=' + Math.round((screen.availWidth - w) / 2) + ',top=' + Math.round((screen.availHeight - h) / 2));
    if (win) { e.preventDefault(); win.focus(); } /* blocked popup -> normal new tab via target=_blank */
  });

  /* ---------- toast ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-err', !!isErr);
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200);
  }

  /* ---------- floating K + contact sign (as in klappol_website_v2) ----------
     K: scrolls with the page until its top reaches 59px, then it is replaced
        by the black-box K pinned at 40px.
     @: scrolls with the page until it is the same distance below the K as in
        the header, then stays. During the last 500px of scrolling it glides
        into the footer and grows to the footer size. */
  var k = document.querySelector('.float-k');
  var at = document.querySelector('.float-at');
  var kSlot = document.querySelector('.hero__k-slot');
  var atSlot = document.querySelector('.hero__at-slot');
  var footSlot = document.querySelector('.footer__at');
  var STICK = 59, BOX_TOP = 40, RANGE = 500;
  var kTop, atTop, atLeft, footTop, footLeft, footScale;

  function ease(t) { return t * t * (3 - 2 * t); }

  function measure() {
    if (mobile.matches) { k.style.top = ''; k.classList.remove('is-boxed'); return; }
    var y = window.scrollY;
    var ks = kSlot.getBoundingClientRect(), as = atSlot.getBoundingClientRect(), fs = footSlot.getBoundingClientRect();
    kTop = ks.top + y;
    atTop = as.top + y; atLeft = as.left;
    footTop = fs.top + y; footLeft = fs.left;
    footScale = fs.width / as.width;
    update();
  }

  function update() {
    if (mobile.matches || kTop == null) return;
    var s = window.scrollY;
    var stuck = kTop - s < STICK;
    k.classList.toggle('is-boxed', stuck);
    k.style.top = (stuck ? BOX_TOP : kTop - s) + 'px';

    var maxS = document.documentElement.scrollHeight - window.innerHeight;
    var t = ease(Math.min(1, Math.max(0, (s - (maxS - RANGE)) / RANGE)));
    var sy = Math.max(atTop - s, STICK + (atTop - kTop));
    var fy = footTop - maxS;
    var x = atLeft + (footLeft - atLeft) * t;
    var yy = sy + (fy - sy) * t;
    var sc = 1 + (footScale - 1) * t;
    at.style.transform = 'translate(' + x + 'px,' + yy + 'px) scale(' + sc + ')';
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', measure);
  mobile.addEventListener('change', measure);
  window.addEventListener('load', measure);
  measure();

  /* ---------- Miért pont mi face: left eye turns right, now and then ---------- */
  var eye = document.querySelector('.eye-l');
  function wink() {
    setTimeout(function () {
      eye.classList.remove('is-wink');
      void eye.getBoundingClientRect();
      eye.classList.add('is-wink');
      wink();
    }, 7000 + Math.random() * 13000);
  }
  if (eye && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) wink();

  /* ---------- "miben segíthetünk?" box -> web3forms ----------
     3 fixed rows: 1 = "miben segíthetünk?", 2 = text + blinking cursor, 3 = empty.
     The grey "kattints ide és írj valamit" shows while the box is empty and not
     clicked into. Enter with text: row 3 says "Köszönjük, elmentettük az
     ötletedet:)". Enter with no text: the cursor drops to row 3 and the visitor
     can keep typing there straight away (no grey hint).
     A real <input> is used (Safari will not focus an empty contenteditable);
     its native caret is hidden and the blinking block is drawn at the caret. */
  var form = document.getElementById('ask');
  var input = document.getElementById('ask-q');
  var cur = form.querySelector('.ask__cur2');
  var msgEl = document.getElementById('ask-msg');
  var measure = document.createElement('canvas').getContext('2d');
  var sending = false;

  function placeCursor() {
    var cs = getComputedStyle(input);
    measure.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var pos = input.selectionStart == null ? input.value.length : input.selectionStart;
    var x = measure.measureText(input.value.slice(0, pos)).width - input.scrollLeft;
    x = Math.max(0, Math.min(x, input.clientWidth - 3));
    cur.style.left = x + 'px';
    // restart the blink so the cursor is solid while moving / typing
    cur.style.animation = 'none'; void cur.offsetWidth; cur.style.animation = '';
  }

  function syncHint() {
    var show = !input.value && document.activeElement !== input && !form.classList.contains('is-sent');
    form.classList.toggle('show-hint', show);
  }

  function setState(state, msg, isErr) {
    form.classList.toggle('is-down', state === 'down');
    form.classList.toggle('is-sent', state === 'sent');
    form.classList.toggle('is-error', !!isErr);
    msgEl.textContent = msg || '';
    syncHint();
  }

  function focusEnd() {
    input.focus();
    var n = input.value.length;
    input.setSelectionRange(n, n);
    input.scrollLeft = input.scrollWidth;
    placeCursor();
  }

  form.addEventListener('mousedown', function (e) {
    if (sending) return;
    if (form.classList.contains('is-sent')) input.value = '';
    if (form.classList.contains('is-sent')) setState('idle');
    if (e.target !== input) { e.preventDefault(); focusEnd(); }
    syncHint();
  });

  input.addEventListener('focus', function () { syncHint(); placeCursor(); });
  input.addEventListener('blur', function () {
    // leaving an empty box that had dropped to row 3: back to the start
    if (form.classList.contains('is-down') && !input.value) setState('idle');
    syncHint(); placeCursor();
  });
  ['input', 'keyup', 'click', 'select', 'scroll'].forEach(function (t) {
    input.addEventListener(t, function () { requestAnimationFrame(placeCursor); });
  });
  document.addEventListener('selectionchange', function () {
    if (document.activeElement === input) requestAnimationFrame(placeCursor);
  });
  input.addEventListener('input', function () {
    if (form.classList.contains('is-error')) setState('idle');
    syncHint();
  });

  input.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    send();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
  window.addEventListener('load', placeCursor);
  syncHint();
  placeCursor();

  function send() {
    if (sending) return;
    var msg = input.value.trim();
    if (!msg) {
      input.value = '';
      setState('down');
      focusEnd();
      return;
    }
    sending = true;
    input.blur();
    input.scrollLeft = 0;
    setState('sent', 'küldés…'); // text goes back to row 2, message in row 3
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: '70fc7373-e44d-4a4d-9f7c-8e5fa97d73b4',
        subject: 'Új ötlet a klappol weboldalról',
        from_name: 'klappol weboldal',
        message: msg
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success) throw new Error(d.message || 'error');
        setState('sent', 'Köszönjük, elmentettük az ötletedet:)');
      })
      .catch(function () {
        // keep the text so nothing is lost; Enter tries again
        setState('idle', 'Nem sikerült elküldeni, nyomj újra Entert.', true);
        focusEnd();
      })
      .finally(function () { sending = false; });
  }

  /* ---------- reviews ---------- */
  var c = document.querySelector('.carousel');
  var slides = c.querySelectorAll('.review');
  var i = 2; // design opens on Lilla
  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, idx) { s.classList.toggle('is-off', idx !== i); s.setAttribute('aria-hidden', idx !== i); });
  }
  c.querySelector('.carousel__btn--prev').addEventListener('click', function () { show(i - 1); });
  c.querySelector('.carousel__btn--next').addEventListener('click', function () { show(i + 1); });
  show(i);
})();
