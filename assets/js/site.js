/* Love, London Sweets concept: small vanilla JS. Content works without it. */
(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Loader: ribbon draws exactly where the hero ribbon sits, bow ties, name lands, hold, lid lifts. */
  var loader = document.querySelector('.loader');
  if (loader) {
    var seen = false;
    try { seen = sessionStorage.getItem('lls-intro') === '1'; } catch (e) {}
    if (seen || /[?&]nointro/.test(location.search)) {
      loader.hidden = true;
    } else {
      try { sessionStorage.setItem('lls-intro', '1'); } catch (e) {}
      var rib = document.querySelector('.hero .ribbon'), bowEl = document.querySelector('.hero .ribbon__bow');
      if (rib) {
        var rr = rib.getBoundingClientRect(), vh = window.innerHeight;
        var ry = rr.top + rr.height / 2;
        loader.style.setProperty('--ry', ry + 'px');
        if (bowEl) { var br = bowEl.getBoundingClientRect(); loader.style.setProperty('--bx', (br.left + br.width / 2) + 'px'); }
        var markH = Math.min(448, window.innerWidth * .72) * 0.352;
        /* Centre the name in the larger white space, above or below the ribbon */
        var my = (ry > vh - ry) ? (ry - markH) / 2 : ry + (vh - ry - markH) / 2;
        loader.style.setProperty('--my', Math.max(24, my) + 'px');
      }
      var done = false;
      var onKey = function (e) { if (e.key === 'Escape') finish(); };
      var finish = function () {
        if (done) return; done = true;
        loader.classList.add('is-leaving');
        document.removeEventListener('keydown', onKey);
        loader.removeEventListener('click', finish);
        setTimeout(function () { loader.hidden = true; }, reduce ? 250 : 1150);
      };
      setTimeout(finish, reduce ? 450 : 2600);
      loader.addEventListener('click', finish);
      document.addEventListener('keydown', onKey);
    }
  }

  /* Header hairline after scrolling */
  var header = document.querySelector('.site-header');
  var onScrollHeader = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
  var heroActions = document.querySelector('.hero__lid .actions, .page-head .actions');
  if (header && heroActions && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      var e = en[0];
      if (document.body.hasAttribute('data-quiet-header')) return;
      header.classList.toggle('past-hero', !e.isIntersecting && e.boundingClientRect.top < 0);
    }).observe(heroActions);
  } else if (header) { header.classList.add('past-hero'); }
  window.addEventListener('scroll', onScrollHeader, { passive: true }); onScrollHeader();

  /* Phone menu */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Pages';
    });
  }

  /* Order sheet */
  var sheet = document.getElementById('order-sheet');
  var lastFocus = null;
  function openSheet(e) {
    if (!sheet) return;
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (nav) nav.classList.remove('is-open');
    var title = sheet.querySelector('#sheet-title');
    setTimeout(function () { if (title) title.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet() {
    if (!sheet || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-order]').forEach(function (b) { b.addEventListener('click', openSheet); });
  if (sheet) {
    sheet.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeSheet); });
    sheet.querySelectorAll('.route').forEach(function (r) { r.addEventListener('click', function () { setTimeout(closeSheet, 50); }); });
    document.addEventListener('keydown', function (e) {
      if (!sheet.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeSheet(); return; }
      if (e.key === 'Tab') {
        var f = sheet.querySelectorAll('a[href], button');
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }

  /* Sticky phone action: only when no other order button is on screen */
  var sticky = document.querySelector('.sticky-order');
  if (sticky && document.body.dataset.stickyLabel) {
    var sb = sticky.querySelector('a');
    sb.textContent = document.body.dataset.stickyLabel;
    sb.setAttribute('href', document.body.dataset.stickyHref);
    sb.removeAttribute('data-order');
  }
  if (sticky && 'IntersectionObserver' in window) {
    var visible = new Set();
    var watch = document.querySelectorAll('[data-order]:not(.sticky-order [data-order]):not(.nav [data-order]), #inquire, .page-head .actions, .menu-end .actions, .party-row .prices a');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      var show = visible.size === 0 && window.scrollY > 200;
      sticky.classList.toggle('is-shown', show);
      document.body.classList.toggle('has-sticky', true);
    }, { threshold: 0 });
    watch.forEach(function (el) { io.observe(el); });
    window.addEventListener('scroll', function () {
      if (window.scrollY <= 200) sticky.classList.remove('is-shown');
      else if (visible.size === 0) sticky.classList.add('is-shown');
    }, { passive: true });
  }

  /* Depth moment: her table photo settles as you scroll past (transform only) */
  var heroImg = document.querySelector('.hero__photo img');
  var sheen = document.querySelector('.ribbon__sheen');
  if (heroImg && !reduce) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = heroImg.parentElement.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      /* Scale 1.10 -> 1.05 with a drift that never exceeds the overhang, so no gap ever shows */
      var s = 1.1 - 0.05 * p;
      heroImg.style.transform = 'translate3d(0,' + (p * r.height * 0.025).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
      if (sheen) sheen.style.transform = 'translate3d(' + (p * 300).toFixed(1) + '%,0,0)';
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* Menu category bar: smooth jump and active state */
  var catLinks = document.querySelectorAll('.catbar a');
  if (catLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    catLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          catLinks.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
          var a = map[en.target.id];
          if (a) { a.classList.add('is-active'); a.setAttribute('aria-current', 'true'); var ul = a.closest('ul'); if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: Math.max(0, a.offsetLeft - ul.offsetLeft - 8), behavior: reduce ? 'auto' : 'smooth' }); }
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) cio.observe(s); });
    catLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = document.getElementById(a.getAttribute('href').slice(1));
        if (!t) return;
        e.preventDefault();
        t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', a.getAttribute('href'));
      });
    });
  }

  /* Inquiry form: a prototype, so it never sends */
  var form = document.querySelector('form[data-prototype]');
  if (form) {
    var params = new URLSearchParams(location.search);
    var type = params.get('type'), party = params.get('party');
    var sel = form.querySelector('#f-type');
    if (sel && type) { sel.value = type; }
    var details = form.querySelector('#f-details');
    if (details && party && !details.value) { details.value = 'Party: ' + party + '\n'; }
    document.querySelectorAll('a[href^="?type="]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = new URLSearchParams(a.getAttribute('href').split('#')[0]).get('type');
        if (sel && t) sel.value = t;
        var target = document.getElementById('inquire');
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', a.getAttribute('href')); }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.querySelectorAll('.err').forEach(function (n) { n.remove(); });
      var first = form.querySelector('#f-first'), email = form.querySelector('#f-email'), phone = form.querySelector('#f-phone');
      var bad = null;
      var say = function (el, text) { var m = document.createElement('p'); m.className = 'err'; m.id = el.id + '-err'; m.textContent = text; el.parentNode.appendChild(m); el.setAttribute('aria-describedby', m.id); el.setAttribute('aria-invalid', 'true'); bad = bad || el; };
      if (!first.value.trim()) say(first, 'Add your first name.');
      if (!email.value.trim() && !phone.value.trim()) say(email, 'Add an email or a phone number so Stephanie can reply.');
      if (bad) { form.querySelector('.form__done').hidden = true; bad.focus(); return; }
      form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); });
      var msg = form.querySelector('.form__done');
      if (msg) { msg.hidden = false; msg.focus(); }
    });
    /* Keep the field, what's typed and the Send button above the phone keyboard (design-standard 6b item 11) */
    var vv = window.visualViewport;
    var syncVV = function () {
      var h = vv ? vv.height : window.innerHeight;
      doc.style.setProperty('--vv-h', h + 'px');
      doc.classList.toggle('kb-open', !!vv && (window.innerHeight - vv.height > 150) && form.contains(document.activeElement));
    };
    if (vv) { vv.addEventListener('resize', syncVV); vv.addEventListener('scroll', syncVV); }
    var foot = form.querySelector('.form__foot');
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      el.addEventListener('focus', function () {
        setTimeout(function () {
          syncVV();
          var visibleH = vv ? vv.height : window.innerHeight;
          var r = el.getBoundingClientRect();
          var target = el;
          /* For the last field, bring the Send button into view with it when both fit */
          if (el.id === 'f-details' && foot) {
            var fr = foot.getBoundingClientRect();
            if (fr.bottom - r.top + 32 < visibleH - 72) target = foot;
          }
          var tr = target.getBoundingClientRect();
          var over = tr.bottom - (visibleH - 24);
          if (over > 0) window.scrollBy(0, over);
          else if (r.top < 80) window.scrollBy(0, r.top - 96);
        }, 350);
      });
      el.addEventListener('blur', function () { setTimeout(syncVV, 100); });
    });
  }

  /* Footer year */
  document.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
})();
