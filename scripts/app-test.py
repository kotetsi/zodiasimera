# Έλεγχοι εφαρμογής κινητού πάνω στο dist/ (πρώτα: node src/build.js). Θέλει python playwright + google-chrome. Το OneSignal είναι ψεύτικο.
import http.server, threading, functools, sys, os
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f'http://localhost:{srv.server_port}'; F = []; N = [0]
def ck(n, c):
    N[0] += 1
    if not c: F.append(n); print('FAIL', n)
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1'
AND = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
STUB = "(()=>{const log=x=>{const a=JSON.parse(localStorage.calls||'[]');a.push(x);localStorage.calls=JSON.stringify(a)};const OS={init:o=>{log(['init',o.serviceWorkerPath]);return Promise.resolve()},User:{addTag:(k,v)=>log(['tag',k,v]),PushSubscription:{optIn:()=>log(['in']),optOut:()=>{log(['out']);return Promise.resolve()}}}};const q=window.OneSignalDeferred||[];window.OneSignalDeferred={push:f=>f(OS)};q.forEach(f=>f(OS));})()"
SHOT = os.environ.get('SHOTS')
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    def ctx(app=True, ua=IOS, ans='granted', perm='default', cookies=True, store=None, w=375, dark=False):
        c = br.new_context(user_agent=ua, viewport=dict(width=w, height=740), device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme='dark' if dark else 'light')
        if cookies: c.add_cookies(CK)
        pre = ''.join(f"if(localStorage['{k}']===undefined&&!sessionStorage.boot)localStorage['{k}']='{v}';" for k, v in (store or {}).items())
        c.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false});" + ("Object.defineProperty(navigator,'standalone',{value:true});" if app else '') + f"window.zsWait=30;{pre}sessionStorage.boot=1;const P=()=>localStorage.perm||'{perm}';window.Notification=class{{static get permission(){{return P()}}static requestPermission(){{localStorage.gesture=navigator.userActivation.isActive;localStorage.perm='{ans}';return Promise.resolve('{ans}')}}}};")
        q = c.new_page(); q.errs = []; q.on('pageerror', lambda e: q.errs.append(str(e))); q.sdk = 0
        def sdk(r): q.sdk += 1; r.fulfill(body=STUB, content_type='text/javascript')
        c.route('https://cdn.onesignal.com/**', sdk); c.route('https://www.googletagmanager.com/**', lambda r: r.abort())
        return c, q
    def go(q, p): q.goto(B + p); q.wait_for_timeout(350)
    calls = lambda q: q.evaluate("JSON.parse(localStorage.calls||'[]')")
    n = lambda q, s: q.locator(s).count()
    here = lambda q: q.evaluate('location.pathname')
    def fits(q): return q.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.zs-tabs a,.zs-card button,.zs-grid button')].every(b=>b.scrollWidth<=b.clientWidth+1)")
    def shot(q, name):
        if SHOT: q.screenshot(path=f'{SHOT}/{name}.png')

    # Η απάντηση στα cookies, όπως τη γράφει το ίδιο το site
    c, q = ctx(app=False, cookies=False, ua='desktop'); go(q, '/'); q.click('#cc-main [data-role=necessary]'); q.wait_for_timeout(200); CK = [dict(name=x['name'], value=x['value'], url=B) for x in c.cookies() if x['name'] == 'cc_cookie']; c.close()

    # Πρώτο άνοιγμα → ζώδιο → πρόβλεψη → ειδοποίηση
    c, q = ctx(); go(q, '/?utm_source=pwa&utm_medium=app'); ck('picker', n(q, '#zs-pick') == 1 and n(q, '.zs-grid button') == 12); ck('one window', n(q, '#zs-card') == 0); ck('fits picker', fits(q)); shot(q, '1-pick')
    q.click('[data-s=leon]'); q.wait_for_url('**/zodia/leon/'); q.wait_for_timeout(400); ck('asks push', 'Λέων' in q.inner_text('#zs-card') and '8:30' in q.inner_text('#zs-card')); ck('no sdk before yes', q.sdk == 0); ck('tabs', n(q, '.zs-tabs a') == 5 and q.inner_text('.zs-tabs [aria-current]') == 'Σήμερα'); ck('fits sign', fits(q)); ck('bell off', 'κλειστή' in q.inner_text('#zs-bell')); shot(q, '2-ask')
    q.click('.zs-yes'); q.wait_for_timeout(300); ck('gesture', q.evaluate('localStorage.gesture') == 'true'); ck('calls ' + str(calls(q)), calls(q) == [['init', 'push/onesignal/OneSignalSDKWorker.js'], ['in'], ['tag', 'sign', 'leon']]); ck('done', 'Έγινε' in q.inner_text('#zs-card')); ck('bell on', 'ανοιχτή' in q.inner_text('#zs-bell')); shot(q, '3-done')
    go(q, '/?utm_source=pwa&utm_medium=app'); ck('opens own sign ' + q.url, here(q) == '/zodia/leon/' and 'utm_source=pwa' in q.url); ck('quiet after yes', n(q, '#zs-card') == 0); ck('no retag', len([x for x in calls(q) if x[0] == 'tag']) == 1)
    go(q, '/zodia/krios/'); q.click('.my-sign-btn'); q.wait_for_timeout(250); ck('retag on change', calls(q)[-1] == ['tag', 'sign', 'krios'] or ['tag', 'sign', 'krios'] in calls(q)); ck('tab follows', q.get_attribute('.zs-tabs a >> nth=0', 'href') == '/zodia/krios/')
    q.click('#zs-bell'); ck('settings', 'ανοιχτή' in q.inner_text('#zs-card')); q.click('.zs-no'); q.wait_for_timeout(200); ck('opt out', ['out'] in calls(q) and 'κλειστή' in q.inner_text('#zs-bell'))
    go(q, '/zodia/krios/'); ck('quiet after stop', n(q, '#zs-card') == 0); q.click('#zs-bell'); q.click('.zs-yes'); q.wait_for_timeout(250); ck('can turn on again', calls(q)[-1] == ['tag', 'sign', 'krios'] and 'ανοιχτή' in q.inner_text('#zs-bell')); ck('errs ' + str(q.errs), not q.errs); c.close()
    # Δεν απάντησε → ξαναρωτά στο επόμενο άνοιγμα, όχι σε κάθε σελίδα. Είπε όχι → όχι ξανά
    c, q = ctx(store={'zs-sign': 'zygos'}); go(q, '/zodia/zygos/'); ck('asked', n(q, '#zs-card') == 1); go(q, '/taro/'); ck('once per opening', n(q, '#zs-card') == 0); ck('taro tab', q.inner_text('.zs-tabs [aria-current]') == 'Ταρώ'); q.evaluate("sessionStorage.removeItem('zs-asked')"); go(q, '/zodia/zygos/'); ck('next opening asks', n(q, '#zs-card') == 1); q.click('.zs-no'); q.evaluate("sessionStorage.removeItem('zs-asked')"); go(q, '/zodia/zygos/'); ck('no is no', n(q, '#zs-card') == 0)
    for p, t in {'/zodia-avrio/': 'Αύριο', '/symvatotita/': 'Ταιριάζουμε;', '/symvatotita/krios-leon/': 'Ταιριάζουμε;', '/': 'Όλα τα ζώδια'}.items():
        go(q, p); ck('tab ' + p, n(q, '.zs-tabs [aria-current]') == 1 and q.inner_text('.zs-tabs [aria-current]') == t); ck('fits ' + p, fits(q))
    shot(q, '4-home'); ck('menu moved', q.evaluate("document.querySelector('nav.main').getBoundingClientRect().top>document.querySelector('main').getBoundingClientRect().bottom-1")); q.locator('nav.main summary').first.click(); ck('menu works', q.locator('.nav-group[open] a').first.is_visible()); q.evaluate("window.scrollTo(0,9e6)"); q.wait_for_timeout(600); ck('footer above tabs', q.evaluate("document.querySelector('footer.site').getBoundingClientRect().bottom<=document.querySelector('.zs-tabs').getBoundingClientRect().top+1")); c.close()
    # Cookies πρώτα
    c, q = ctx(cookies=False); go(q, '/'); q.wait_for_timeout(500); ck('cookies first', n(q, '#zs-pick') == 0 and n(q, '#cc-main') == 1); q.click('#cc-main [data-role=necessary]'); q.wait_for_timeout(300); ck('then picker', n(q, '#zs-pick') == 1); c.close()
    # Άρνηση άδειας, χαλασμένη αποθήκευση, στενή οθόνη, σκούρο θέμα
    c, q = ctx(ans='denied', store={'zs-sign': 'leon'}); go(q, '/zodia/leon/'); q.click('.zs-yes'); q.wait_for_timeout(150); ck('denied', q.sdk == 0 and 'κλειστές' in q.inner_text('#zs-card')); c.close()
    c, q = ctx(store={'zs-sign': '<img>'}); go(q, '/?utm_source=pwa'); ck('bad stored sign', here(q) == '/' and n(q, '#zs-pick') == 1 and not q.errs); c.close()
    c, q = ctx(w=320, dark=True, store={'zs-sign': 'aigokeros'}); go(q, '/zodia/aigokeros/'); ck('fits 320', fits(q)); shot(q, '5-dark320'); c.close()
    # Απλό site
    c, q = ctx(app=False); go(q, '/'); ck('ios install', 'Κοινή χρήση' in q.inner_text('#zs-card') and n(q, '.zs-tabs') == 0 and n(q, '#zs-pick') == 0); shot(q, '6-install'); q.click('.zs-x'); go(q, '/'); ck('install hidden', n(q, '#zs-card') == 0); ck('follow box stays', q.locator('.follow').first.is_visible() if n(q, '.follow') else True); c.close()
    c, q = ctx(app=False, ua=AND); go(q, '/'); ck('android waits', n(q, '#zs-card') == 0); q.evaluate("(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.prompted=1};dispatchEvent(e)})()"); q.wait_for_timeout(150); q.click('.zs-yes'); ck('android prompt', q.evaluate('window.prompted') == 1); c.close()
    for nm, ua in dict(facebook=IOS + ' [FBAN/FBIOS;FBAV/450]', desktop='Mozilla/5.0 (Windows NT 10.0) Chrome/140').items():
        c, q = ctx(app=False, ua=ua); go(q, '/'); ck('silent ' + nm, n(q, '#zs-card') == 0 and not q.errs); c.close()
    br.close()
print(f'{N[0] - len(F)}/{N[0]} PASS'); sys.exit(bool(F))
