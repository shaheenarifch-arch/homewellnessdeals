/* Inner pages: arrows for the product rows, and the room list closes when you click away. */
(function () {
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('.railbox,.gsr').forEach(function (box) {
    var row = box.querySelector('.rail,.gsr-rail'), b = box.querySelectorAll('.prev,.next,.gsr-nav button');
    if (!row || b.length < 2) return;
    function state() { b[0].disabled = row.scrollLeft < 4; b[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4; }
    [-1, 1].forEach(function (d, i) { b[i].addEventListener('click', function () { row.scrollBy({ left: d * row.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' }); }); });
    row.addEventListener('scroll', state, { passive: true }); addEventListener('resize', state); state();
  });
  var clock = document.querySelector('.clock');
  if (clock) document.addEventListener('click', function (e) { if (!clock.contains(e.target)) clock.open = false; });
  /* The page list: closed on phones, and never taller than the article beside it. */
  document.querySelectorAll('.toc').forEach(function (toc) {
    var list = toc.querySelector('ol,ul'), name = toc.querySelector('h2,strong');
    if (!list || !name) return;
    if (matchMedia('(max-width:860px)').matches) {
      var b = document.createElement('button'), sign = document.createElement('span');
      b.type = 'button'; b.textContent = name.textContent; b.appendChild(sign); name.replaceWith(b);
      var set = function (on) { list.hidden = !on; b.setAttribute('aria-expanded', on); sign.textContent = on ? '\u2212' : '+'; };
      b.addEventListener('click', function () { set(list.hidden); }); set(false);
    } else if (toc.parentNode.tagName === 'ARTICLE') toc.parentNode.style.setProperty('--toc', toc.offsetHeight + 'px');
  });
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
