(function () {
  var D = document;
  /* Email sign-up. It sits in its own small frame because some password managers scan the whole page
     when they find an email field, and that froze this long page for several seconds.
     Help: https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/srcdoc */
  var slot = D.querySelector('.signup'), font = new URL('../fonts/radio-canada-latin-wght-normal.woff2', D.currentScript.src).href;
  if (slot) {
    var fr = D.createElement('iframe');
    fr.title = 'Email sign-up';
    fr.srcdoc = '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><style>@font-face{font-family:RC;src:url(' + font + ') format("woff2");font-weight:300 700}' +
      'body{margin:0;padding:3px;font:400 17px/1.5 RC,system-ui,sans-serif;color:#1c1e2e;background:transparent}label{display:block;font-weight:500;margin-bottom:6px}div{display:flex;gap:8px}' +
      'input[type=email]{flex:1;min-width:0;min-height:50px;box-sizing:border-box;border:1px solid #5f6478;background:#fff;border-radius:4px;padding:0 14px;font:inherit;color:inherit}' +
      'button{min-height:50px;padding:0 22px;border:0;border-radius:4px;background:#1c1e2e;color:#fff;font:inherit;cursor:pointer}:focus-visible{outline:3px solid #3f6ff0}p{margin:8px 0 0}</style>' +
      '<form><input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true"><label for="email">Email address</label>' +
      '<div><input name="email" id="email" type="email" autocomplete="email" required><button>Subscribe</button></div><p role="status"></p></form></html>';
    fr.addEventListener('load', function () {
      var d = fr.contentDocument, form = d.querySelector('form'), ok = d.querySelector('p'), b = d.querySelector('button');
      form.addEventListener('submit', function (e) {
        e.preventDefault(); b.disabled = true; ok.textContent = 'Sending';
        var f = new FormData(form);
        f.append('site', 'homewellnessdeals.com'); f.append('from_name', 'HomeWellnessDeals'); f.append('subject', 'HomeWellnessDeals - New newsletter signup'); f.append('source_page', location.pathname);
        fetch('https://bostondaily.us/api/subscribe', { method: 'POST', body: f, headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw 0; form.reset(); ok.textContent = 'You are subscribed.'; })
          .catch(function () { ok.textContent = 'That did not go through. Check the address and try again.'; }).then(function () { b.disabled = false; });
      });
    });
    slot.appendChild(fr);
  }
})();
