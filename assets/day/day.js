/* A day at home: the clock follows the scroll, tabs switch shelves, search covers every room.
   Help: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/tab_role */
(function () {
  var D = document, $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  D.documentElement.classList.add('js');
  var rooms = $$('.room'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Shelves */
  function pick(room, i, focus) {
    $$('.shelf', room).forEach(function (s, n) { s.hidden = n !== i; });
    $$('[role=tab]', room).forEach(function (t, n) {
      t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1;
      if (n === i && focus) { t.focus({ preventScroll: true }); t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); }
    });
    arrows(room);
  }
  function rail(room) { return $('.shelf:not([hidden]) .rail', room); }
  function arrows(room) {
    var r = rail(room); if (!r) return;
    $('.pv', room).disabled = r.scrollLeft < 4; $('.nx', room).disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 4;
  }
  rooms.forEach(function (room) {
    var tabs = $$('[role=tab]', room);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(room, i, true); });
      t.addEventListener('keydown', function (e) {
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n === undefined) return; e.preventDefault(); pick(room, (n + tabs.length) % tabs.length, true);
      });
    });
    $$('.rail', room).forEach(function (r) { r.addEventListener('scroll', function () { arrows(room); }, { passive: true }); });
    [['.pv', -1], ['.nx', 1]].forEach(function (a) {
      $(a[0], room).addEventListener('click', function () { var r = rail(room); r.scrollBy({ left: a[1] * r.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' }); });
    });
    pick(room, 0);
  });
  /* Old section links (#furniture and so on) open the right shelf. */
  function hash() {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && D.getElementById(id); if (!el) return;
    var shelf = el.closest('.shelf');
    if (shelf) { var room = shelf.closest('.room'); pick(room, $$('.shelf', room).indexOf(shelf)); el = $('.shop', room); }
    el.scrollIntoView({ behavior: 'instant' });
  }
  addEventListener('hashchange', hash); if (location.hash) hash();

  /* Clock */
  var clock = $('.clock'), hh = $('.hh'), mm = $('.mm'), label = $('.clock button span'), list = $('#hours'), btn = $('.clock button');
  var now = window.__hour === undefined ? 7 : window.__hour, times = [];
  rooms.forEach(function (r, i) { var t = i ? +r.dataset.h : now; if (i) while (t < times[i - 1]) t += 24; times.push(t); });
  var busy = false, mark = -1;
  function tick() {
    busy = false;
    var y = innerHeight * .55, i = 0, k = 0, box = rooms.map(function (r) { return r.getBoundingClientRect(); });
    for (var n = 0; n < rooms.length; n++) if (box[n].top <= y) i = n;
    if (i < rooms.length - 1) k = Math.min(1, Math.max(0, -box[i].top / (box[i].height - y)));
    var t = i < rooms.length - 1 ? times[i] + (times[i + 1] - times[i]) * k : times[i];
    hh.style.transform = 'rotate(' + t * 30 + 'deg)'; mm.style.transform = 'rotate(' + t * 360 + 'deg)';
    var q = Math.floor((t * 60 + .01) / 5) * 5; if (!i && k < .01) q = Math.floor(t * 60 + .01);
    var H = Math.floor(q / 60) % 24, M = q % 60;
    label.textContent = (H % 12 || 12) + ':' + (M < 10 ? '0' : '') + M + (H < 12 ? ' am' : ' pm');
    clock.classList.toggle('night', H >= 19 || H < 6);
    clock.classList.toggle('done', box[rooms.length - 1].bottom < innerHeight * .8);
    if (i !== mark) { mark = i; $$('a', list).forEach(function (a) { if (a.hash === '#' + rooms[i].id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    if (!calm) rooms.forEach(function (r, n) { if (n && box[n].top < innerHeight && box[n].bottom > 0) r.style.setProperty('--dim', Math.min(.72, Math.max(0, box[n].top / innerHeight)).toFixed(2)); });
  }
  function ask() { if (!busy) { busy = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', function () { ask(); rooms.forEach(arrows); }); tick();
  function menu(on) { list.hidden = !on; btn.setAttribute('aria-expanded', on); }
  btn.addEventListener('click', function () { menu(list.hidden); });
  D.addEventListener('click', function (e) { if (!clock.contains(e.target) || e.target.closest('#hours a')) menu(false); });

  /* Search */
  var box = $('#finder'), open = $('.find'), input = $('#search'), hits = $('.hits'), said = $('#search-status'), all = null;
  function show(on) {
    box.hidden = !on; open.setAttribute('aria-expanded', on); D.documentElement.style.overflow = on ? 'hidden' : '';
    [$('.top'), $('main'), $('footer'), clock].forEach(function (x) { x.inert = on; });
    (on ? input : open).focus();
  }
  open.addEventListener('click', function () { show(true); }); $('.shut').addEventListener('click', function () { show(false); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!box.hidden) show(false); if (!list.hidden) { menu(false); btn.focus(); } } });
  input.addEventListener('input', function () {
    all = all || $$('.it').map(function (a) { return [a, (a.textContent + ' ' + $('h3', a.closest('.shelf')).textContent + ' ' + a.closest('.room').dataset.name).toLowerCase()]; });
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean).map(function (w) { return w.length > 3 ? w.replace(/s$/, '') : w; });
    hits.textContent = ''; if (!words.length) { said.textContent = ''; return; }
    var got = all.filter(function (p) { return words.every(function (w) { return p[1].indexOf(w) > -1; }); });
    got.slice(0, 60).forEach(function (p) { hits.appendChild(p[0].cloneNode(true)); });
    said.textContent = got.length ? got.length + (got.length === 1 ? ' product' : ' products') + (got.length > 60 ? ', first 60 shown' : '') : 'Nothing matches. Try a simpler word, such as lamp or sofa.';
  });

  /* Email sign-up. It sits in its own small frame because some password managers scan the whole page
     when they find an email field, and that froze this long page for several seconds.
     Help: https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/srcdoc */
  var slot = $('.signup'), base = location.href.replace(/[^/]*([?#].*)?$/, '');
  if (slot) {
    var fr = D.createElement('iframe');
    fr.title = 'Email sign-up';
    fr.srcdoc = '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><style>@font-face{font-family:RC;src:url(' + base + 'assets/fonts/radio-canada-latin-wght-normal.woff2) format("woff2");font-weight:300 700}' +
      'body{margin:0;padding:3px;font:400 17px/1.5 RC,system-ui,sans-serif;color:#1c1e2e;background:#eceef4}label{display:block;font-weight:500;margin-bottom:6px}div{display:flex;gap:8px}' +
      'input[type=email]{flex:1;min-width:0;min-height:50px;box-sizing:border-box;border:1px solid #5f6478;background:#fff;border-radius:4px;padding:0 14px;font:inherit;color:inherit}' +
      'button{min-height:50px;padding:0 22px;border:0;border-radius:4px;background:#1c1e2e;color:#fff;font:inherit;cursor:pointer}:focus-visible{outline:3px solid #3f6ff0}p{margin:8px 0 0}</style>' +
      '<form><input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true"><label for="email">Email address</label>' +
      '<div><input name="email" id="email" type="email" autocomplete="email" required><button>Subscribe</button></div><p role="status"></p></form></html>';
    fr.addEventListener('load', function () {
      var d = fr.contentDocument, form = d.querySelector('form'), ok = d.querySelector('p'), b = d.querySelector('button');
      form.addEventListener('submit', function (e) {
        e.preventDefault(); b.disabled = true; ok.textContent = 'Sending';
        var f = new FormData(form);
        f.append('site', 'homewellnessdeals.com'); f.append('from_name', 'HomeWellnessDeals'); f.append('subject', 'HomeWellnessDeals - New newsletter signup'); f.append('source_page', '/');
        fetch('https://bostondaily.us/api/subscribe', { method: 'POST', body: f, headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw 0; form.reset(); ok.textContent = 'You are subscribed.'; })
          .catch(function () { ok.textContent = 'That did not go through. Check the address and try again.'; }).then(function () { b.disabled = false; });
      });
    });
    slot.appendChild(fr);
  }
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();
