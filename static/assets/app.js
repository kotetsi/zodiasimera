/* Ζώδια Σήμερα: εφαρμογή κινητού (PWA). Βλ. docs/app.md. Στο απλό site κάνει μόνο πρόταση εγκατάστασης. */
(function (w, d, n) {
  if (w.zsApp) return; w.zsApp = 1;
  var self = d.currentScript || d.querySelector('script[data-os]'), APP = (self && self.getAttribute('data-os')) || '';
  var SIGNS = [['krios', 'Κριός', '♈', '21/3–19/4'], ['tavros', 'Ταύρος', '♉', '20/4–20/5'], ['didymoi', 'Δίδυμοι', '♊', '21/5–20/6'], ['karkinos', 'Καρκίνος', '♋', '21/6–22/7'],
    ['leon', 'Λέων', '♌', '23/7–22/8'], ['parthenos', 'Παρθένος', '♍', '23/8–22/9'], ['zygos', 'Ζυγός', '♎', '23/9–22/10'], ['skorpios', 'Σκορπιός', '♏', '23/10–21/11'],
    ['toxotis', 'Τοξότης', '♐', '22/11–21/12'], ['aigokeros', 'Αιγόκερως', '♑', '22/12–19/1'], ['ydrochoos', 'Υδροχόος', '♒', '20/1–18/2'], ['ichthyes', 'Ιχθύες', '♓', '19/2–20/3']];
  var VS = '\uFE0E', path = location.pathname, ua = n.userAgent;
  var app = n.standalone === true || !!(w.matchMedia && w.matchMedia('(display-mode: standalone)').matches);
  var ios = /iPhone|iPod/.test(ua), inApp = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Viber|Line\//i.test(ua);
  function get(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v); } catch (e) {} }
  function info(slug) { for (var i = 0; i < 12; i++) if (SIGNS[i][0] === slug) return SIGNS[i]; return null; }
  function mine() { return info(get('zs-sign')); }
  function wait(ms) { return w.zsWait === undefined ? ms : w.zsWait; }
  function track(name, p) { if (w.gtag) w.gtag('event', name, p || {}); }
  if ('serviceWorker' in n) n.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});

  var css = d.createElement('style');
  css.textContent = '.zs-card{position:fixed;left:8px;right:8px;bottom:8px;z-index:60;max-width:28rem;margin:auto;padding:18px 16px 14px;border-radius:18px;background:#241763;color:#f6f2ff;font:400 16px/1.45 var(--body);box-shadow:0 12px 40px -8px #0008}' +
    '.zs-card strong,.zs-pick h2{display:block;font:700 1.25rem/1.25 var(--display)}.zs-card p{margin:4px 0 14px;color:#e2dafc}.zs-card b{font-weight:700;color:#fff}' +
    '.zs-card button,.zs-pick button{font:700 1rem var(--body);cursor:pointer}.zs-yes,.zs-no{display:block;width:100%;min-height:48px;border:0;border-radius:999px}.zs-yes{background:#ffb703;color:#241763}.zs-no{margin-top:4px;background:none;color:#f6f2ff;font-weight:500!important}' +
    '.zs-inst{display:flex;gap:12px;align-items:flex-start}.zs-inst img{flex:none;border-radius:12px;border:1px solid #fff3}.zs-inst>div{flex:1;min-width:0}.zs-inst p{margin-bottom:0}.zs-inst .zs-yes{margin-top:10px}.zs-x{flex:none;width:44px;height:44px;margin:-10px -8px 0 -8px;border:0;background:none;color:#f6f2ff;font-size:26px!important;line-height:1!important}' +
    '.zs-pick{position:fixed;inset:0;z-index:70;overflow:auto;background:#241763;color:#f6f2ff;padding:max(28px,env(safe-area-inset-top)) 16px max(24px,env(safe-area-inset-bottom));display:grid;align-content:center;gap:18px}.zs-pick h2{font-size:1.7rem;text-align:center;margin:0}.zs-pick>p{margin:0 auto;text-align:center;color:#e2dafc}.zs-pick a{color:#ffd166}' +
    '.zs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:28rem;width:100%;margin:auto}.zs-grid button{display:grid;justify-items:center;gap:2px;min-height:96px;padding:10px 2px;border:1px solid #ffffff38;border-radius:16px;background:#ffffff14;color:#f6f2ff}.zs-grid i{font:normal 1.9rem/1.1 var(--sym);color:#ffd166}.zs-grid small{font:400 .75rem var(--body);color:#d3c9f7}.zs-grid button:active{background:#ffffff33}' +
    '.zs-tabs{position:fixed;left:0;right:0;bottom:0;z-index:50;display:grid;grid-template-columns:repeat(5,1fr);padding-bottom:env(safe-area-inset-bottom);background:var(--surface);border-top:1px solid var(--line)}.zs-tabs a{display:grid;justify-items:center;align-content:center;gap:3px;min-height:58px;color:var(--muted);text-decoration:none;font:500 .69rem/1.1 var(--body);text-align:center}.zs-tabs svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.zs-tabs a[aria-current]{color:var(--violet);font-weight:700}' +
    '.zs-app body{padding-bottom:calc(58px + env(safe-area-inset-bottom))}.zs-app .zs-card{bottom:calc(66px + env(safe-area-inset-bottom))}.zs-app .follow{display:none}.zs-bell{margin:8px 8px 0 0}.zs-app header.site{padding-block:10px 8px}.zs-app .brand{font-size:1.35rem}.zs-app main{padding-top:16px;gap:28px}.zs-app .crumbs{display:none}.zs-app nav.main{border-top:1px solid var(--line);padding-block:20px}';
  d.head.appendChild(css);

  function close(id) { var e = d.getElementById(id); if (e) e.parentNode.removeChild(e); }
  function card(html, label) {
    close('zs-card'); var c = d.createElement('div'); c.id = 'zs-card'; c.className = 'zs-card'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', label); c.innerHTML = html; d.body.appendChild(c); return c;
  }
  /* Πρώτα τα cookies, μετά οι δικές μας ερωτήσεις: ποτέ δύο παράθυρα μαζί */
  function afterCookies(fn) {
    var done; function go() { if (!done) { done = 1; fn(); } }
    function ok() { return !w.CookieConsent || w.CookieConsent.validConsent(); }
    function start() { if (ok()) go(); else w.addEventListener('cc:onConsent', go); }
    if (d.readyState === 'complete') start(); else w.addEventListener('load', start);
  }

  /* ---------- Απλό site: πρόταση εγκατάστασης ---------- */
  if (!app) {
    if (inApp || !(ios || /Android/i.test(ua))) return;
    var show = function (install) {
      if (Date.now() - (+get('zs-app-hide') || 0) < 30 * 864e5) return;
      var share = '<svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.6" style="vertical-align:-3px" aria-hidden="true"><path d="M8 12V1.5M4.8 4.5 8 1.5l3.2 3M4.5 7.5H2v9h12v-9h-2.5"/></svg>';
      var c = card('<div class="zs-inst"><img src="/app/icon-192.png" width="52" height="52" alt=""><div><strong>Το ζώδιό σου κάθε πρωί στο κινητό</strong>' +
        (install ? '<p>Δωρεάν εφαρμογή, μπαίνει σε λίγα δευτερόλεπτα.</p><button type="button" class="zs-yes">Εγκατάσταση</button>' : '<p>1. Πάτα <b>≡</b> ή <b>•••</b> δίπλα στη διεύθυνση<br>2. Κοινή χρήση ' + share + '<br>3. «Προσθήκη στην οθόνη Αφετηρίας»</p>') +
        '</div><button type="button" class="zs-x" aria-label="Κλείσιμο">×</button></div>', 'Εγκατάσταση εφαρμογής');
      var hide = function () { close('zs-card'); set('zs-app-hide', Date.now()); };
      c.querySelector('.zs-x').onclick = hide;
      if (install) c.querySelector('.zs-yes').onclick = function () { hide(); install.prompt(); };
      w.addEventListener('appinstalled', hide);
    };
    if (ios) afterCookies(function () { setTimeout(function () { show(null); }, wait(8000)); });
    else w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); afterCookies(function () { setTimeout(function () { show(e); }, wait(8000)); }); });
    w.addEventListener('appinstalled', function () { track('app_install'); });
    return;
  }

  /* ---------- Μέσα στην εφαρμογή ---------- */
  d.documentElement.classList.add('zs-app');
  var signPath = /^\/zodia\/([a-z]+)\/$/.exec(path), bar;
  function tabs() {
    var m = mine(), today = m ? '/zodia/' + m[0] + '/' : '/';
    var T = [[today, 'Σήμερα', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'],
      ['/zodia-avrio/' + (m ? '#' + m[0] : ''), 'Αύριο', '<path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 3v3M4.5 7.5 6 9M19.5 7.5 18 9"/>'],
      ['/symvatotita/', 'Ταιριάζουμε;', '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/>'],
      ['/taro/', 'Ταρώ', '<rect x="4" y="5" width="10" height="15" rx="2"/><path d="m16 5.5 3.200.8a1.5 1.5 0 0 1 1 1.9L17 19.5"/>'],
      ['/#zodia', 'Όλα τα ζώδια', '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>']];
    if (!bar) { bar = d.createElement('nav'); bar.className = 'zs-tabs'; bar.setAttribute('aria-label', 'Μενού εφαρμογής'); d.body.appendChild(bar); }
    var hit = 0;
    bar.innerHTML = T.map(function (t) {
      var to = t[0].split('#')[0], on = !hit && (to === path || (to !== '/' && to.indexOf('/zodia/') !== 0 && path.indexOf(to) === 0)); if (on) hit = 1;
      return '<a href="' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[2] + '</svg>' + t[1] + '</a>';
    }).join('');
  }
  tabs();
  /* Το μεγάλο μενού του site πάει στο τέλος της σελίδας, ώστε η πρόβλεψη να φαίνεται αμέσως */
  var menu = d.querySelector('header.site nav.main'), foot = d.querySelector('footer.site');
  if (menu && foot) foot.parentNode.insertBefore(menu, foot);

  function pick() {
    if (d.getElementById('zs-pick')) return;
    var p = d.createElement('div'); p.id = 'zs-pick'; p.className = 'zs-pick'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-labelledby', 'zs-pick-t');
    p.innerHTML = '<h2 id="zs-pick-t">Ποιο είναι το ζώδιό σου;</h2><div class="zs-grid">' + SIGNS.map(function (s) { return '<button type="button" data-s="' + s[0] + '"><i aria-hidden="true">' + s[2] + VS + '</i>' + s[1] + '<small>' + s[3] + '</small></button>'; }).join('') + '</div><p><a href="/ti-zodio-eimai/">Δεν είμαι σίγουρος για το ζώδιό μου</a></p>';
    d.body.appendChild(p);
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; set('zs-sign', b.getAttribute('data-s')); track('app_sign', { sign: b.getAttribute('data-s') }); location.assign('/zodia/' + b.getAttribute('data-s') + '/'); });
  }

  /* ---------- Πρωινή ειδοποίηση ---------- */
  var can = /^[0-9a-f-]{36}$/.test(APP) && 'Notification' in w && 'serviceWorker' in n && 'PushManager' in w, ready;
  function isOn() { return can && w.Notification.permission === 'granted' && get('zs-push') === 'on'; }
  function sdk(fn) {
    ready = ready || new Promise(function (ok, no) {
      w.OneSignalDeferred = w.OneSignalDeferred || [];
      w.OneSignalDeferred.push(function (OS) {
        OS.init({ appId: APP, autoResubscribe: true, notifyButton: { enable: false }, welcomeNotification: { disable: true }, promptOptions: { slidedown: { prompts: [] } },
          serviceWorkerPath: 'push/onesignal/OneSignalSDKWorker.js', serviceWorkerParam: { scope: '/push/onesignal/' },
          notificationClickHandlerMatch: 'origin', notificationClickHandlerAction: 'navigate' }).then(function () { ok(OS); }, no);
      });
      var s = d.createElement('script'); s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; s.onerror = no; d.head.appendChild(s);
    });
    return Promise.race([ready, new Promise(function (a, no) { setTimeout(no, 20000); })]).then(fn);
  }
  /* Το OneSignal μαθαίνει το ζώδιο μόνο όταν άλλαξε */
  function sync() {
    var m = mine(); if (!isOn() || !m || get('zs-push-sign') === m[0]) return Promise.resolve();
    return sdk(function (OS) { return OS.User.addTag('sign', m[0]); }).then(function () { set('zs-push-sign', m[0]); });
  }
  function say(t, stay) { var c = card('<p role="status" style="margin:0 0 4px;text-align:center">' + t + '</p>', 'Ειδοποιήσεις'); if (!stay) setTimeout(function () { if (c.parentNode) close('zs-card'); }, 4500); }
  var BAD = 'Κάτι δεν πήγε καλά. Δοκίμασε ξανά αργότερα.', OFF = 'Οι ειδοποιήσεις είναι κλειστές. Τις ανοίγεις από τις ρυθμίσεις του κινητού.';
  function yes() {
    /* Η άδεια ζητιέται αμέσως με το πάτημα, αλλιώς το iPhone την αρνείται */
    var ask = w.Notification.permission === 'granted' ? Promise.resolve('granted') : w.Notification.requestPermission();
    ask.then(function (p) {
      if (p !== 'granted') { set('zs-push', 'off'); bell(); say(OFF); return; }
      say('Μισό λεπτό…', 1);
      return sdk(function (OS) { return OS.User.PushSubscription.optIn(); }).then(function () { set('zs-push', 'on'); set('zs-push-sign', null); return sync(); }).then(function () {
        track('app_push_on'); bell(); say('Έγινε! Κάθε πρωί στις 8:30 θα έχεις την πρόβλεψη για το ζώδιό σου (' + mine()[1] + ').');
      });
    }).catch(function () { say(BAD); });
  }
  function ask() {
    var m = mine(); if (!m) return pick();
    var c = card('<strong>Θέλεις την πρόβλεψή σου κάθε πρωί;</strong><p>Μία ειδοποίηση στις 8:30, μόνο για το ζώδιό σου: <b>' + m[1] + '</b>.</p><button type="button" class="zs-yes">Ναι, στείλε μου</button><button type="button" class="zs-no">Όχι τώρα</button>', 'Πρωινή ειδοποίηση');
    c.querySelector('.zs-yes').onclick = yes;
    c.querySelector('.zs-no').onclick = function () { set('zs-push', 'off'); close('zs-card'); bell(); };
  }
  function settings() {
    if (w.Notification.permission === 'denied') return say(OFF);
    if (!isOn()) return ask();
    var c = card('<strong>Πρωινή ειδοποίηση: ανοιχτή</strong><p>Κάθε πρωί στις 8:30 για το ζώδιό σου: <b>' + (mine() || ['', ''])[1] + '</b>.</p><button type="button" class="zs-yes">Εντάξει</button><button type="button" class="zs-no">Σταμάτα τις ειδοποιήσεις</button>', 'Πρωινή ειδοποίηση');
    c.querySelector('.zs-yes').onclick = function () { close('zs-card'); };
    c.querySelector('.zs-no').onclick = function () { say('Μισό λεπτό…', 1); sdk(function (OS) { return OS.User.PushSubscription.optOut(); }).then(function () { set('zs-push', 'off'); bell(); say('Σταμάτησαν οι ειδοποιήσεις.'); }).catch(function () { say(BAD); }); };
  }
  /* Κουμπί ρυθμίσεων ψηλά στη σελίδα κάθε ζωδίου και στην αρχική, για να μη χρειάζεται ψάξιμο */
  function bell() {
    if (!can) return;
    var b = d.getElementById('zs-bell'), at = d.querySelector('.my-sign-btn') || d.getElementById('my-sign');
    if (!b && at) { b = d.createElement('button'); b.id = 'zs-bell'; b.type = 'button'; b.className = 'btn-ghost zs-bell'; b.onclick = settings; at.parentNode.insertBefore(b, at.nextSibling); }
    if (b) b.textContent = isOn() ? 'Πρωινή ειδοποίηση: ανοιχτή' : 'Πρωινή ειδοποίηση: κλειστή';
  }
  bell();
  d.addEventListener('click', function () { setTimeout(function () { tabs(); sync().catch(function () {}); }, 0); });
  d.addEventListener('change', function () { setTimeout(function () { tabs(); sync().catch(function () {}); }, 0); });
  if (isOn()) { sdk(function () {}).catch(function () {}); sync().catch(function () {}); }
  afterCookies(function () {
    if (!mine()) { if (path === '/') pick(); return; }
    if (can && get('zs-push') === null && w.Notification.permission !== 'denied') {
      var seen; try { seen = w.sessionStorage.getItem('zs-asked'); } catch (e) {}
      if (!seen) setTimeout(function () { if (d.getElementById('zs-card')) return; try { w.sessionStorage.setItem('zs-asked', '1'); } catch (e) {} ask(); }, wait(3000));
    }
  });
})(window, document, navigator);
