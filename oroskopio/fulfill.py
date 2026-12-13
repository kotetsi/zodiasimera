"""Αυτόματη παράδοση του προσωπικού ωροσκοπίου.

Τρέχει στο GitHub Actions κάθε λίγα λεπτά:
1. ρωτά τη Stripe για ολοκληρωμένες πληρωμές του Payment Link,
2. αποκωδικοποιεί τα στοιχεία γέννησης από το client_reference_id,
3. φτιάχνει το PDF και το στέλνει με email (SMTP),
4. σημειώνει την πληρωμή (metadata στο PaymentIntent) ώστε να μη σταλεί ξανά.

Στα logs γράφεται μόνο το id της συνεδρίας, ποτέ στοιχεία πελάτη.

Μεταβλητές περιβάλλοντος (GitHub secrets):
  STRIPE_SECRET_KEY    κλειδί Stripe (sk_... ή restricted rk_...)
  STRIPE_PAYMENT_LINK  id του Payment Link (plink_...), προαιρετικό φίλτρο
  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
  NOTIFY_EMAIL         πού πάει ειδοποίηση αν κάτι αποτύχει (π.χ. info@zodiasimera.com)
"""
import base64, datetime, json, os, smtplib, ssl, sys, tempfile, time, unicodedata
import urllib.parse, urllib.request
from email.message import EmailMessage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

API = 'https://api.stripe.com/v1/'
MAX_TRIES = 3


# ── Αποκωδικοποίηση παραγγελίας (το αντίστροφο του src/order-ui.js) ──────
def decode_order(ref):
    raw = base64.urlsafe_b64decode(ref + '=' * (-len(ref) % 4))
    s = ''.join(chr(b + 0x2D0) if 0xB6 <= b <= 0xFE else chr(b) for b in raw)
    v, g, dt, lat, lon, tz, name, place = s.split('|')
    if v != '1' or g not in ('f', 'm') or len(dt) != 12 or not dt.isdigit():
        raise ValueError('bad order')
    lat, lon = int(lat) / 1e4, int(lon) / 1e4
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError('bad coords')
    datetime.datetime(int(dt[:4]), int(dt[4:6]), int(dt[6:8]), int(dt[8:10]), int(dt[10:12]))
    return {'name': name.strip() or 'Φίλε', 'g': g, 'd': f'{dt[:4]}-{dt[4:6]}-{dt[6:8]}', 't': f'{dt[8:10]}:{dt[10:12]}',
            'p': place.strip(), 'lat': lat, 'lon': lon, 'tz': tz}


# ── Stripe ───────────────────────────────────────────────────────────────
def stripe(method, path, params=None):
    key = os.environ['STRIPE_SECRET_KEY']
    data = None
    url = API + path
    if params and method == 'GET':
        url += '?' + urllib.parse.urlencode(params, doseq=True)
    elif params:
        data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(url, data=data, method=method, headers={'Authorization': 'Bearer ' + key})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def paid_sessions(days=7):
    params = {'status': 'complete', 'limit': 100, 'created[gte]': int(time.time()) - days * 86400, 'expand[]': 'data.payment_intent'}
    if os.environ.get('STRIPE_PAYMENT_LINK'):
        params['payment_link'] = os.environ['STRIPE_PAYMENT_LINK']
    out, after = [], None
    while True:
        if after:
            params['starting_after'] = after
        page = stripe('GET', 'checkout/sessions', params)
        out += [s for s in page['data'] if s.get('payment_status') == 'paid' and s.get('client_reference_id')]
        if not page.get('has_more'):
            return out
        after = page['data'][-1]['id']


def mark(pi_id, **meta):
    stripe('POST', f'payment_intents/{pi_id}', {f'metadata[{k}]': v for k, v in meta.items()})


# ── Email ────────────────────────────────────────────────────────────────
def slug(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    tr = str.maketrans('αβγδεζηθικλμνξοπρσςτυφχψω', 'abgdeziuiklmnxoprsstyfxco')
    s = s.lower().replace('ου', 'ou').translate(tr)
    s = ''.join(c if c.isalnum() else '-' for c in s)
    return '-'.join(p for p in s.split('-') if p)[:40] or 'oroskopio'


def body_text(o):
    hi = 'Γεια σου' + (f' {o["name"].split()[0]}' if o['name'] else '')
    return f"""{hi},

ευχαριστούμε για την παραγγελία! Στο συνημμένο PDF θα βρεις το προσωπικό σου ωροσκόπιο, φτιαγμένο από τον γενέθλιο χάρτη σου ({o['d'][8:10]}/{o['d'][5:7]}/{o['d'][:4]}, {o['t']}, {o['p']}).

Αν κάποιο στοιχείο γέννησης είναι λάθος, απάντησε σε αυτό το email μέσα σε 14 ημέρες και θα σου στείλουμε δωρεάν διορθωμένο ωροσκόπιο. Αν δεν μείνεις ικανοποιημένος/η, απάντησε επίσης και σου επιστρέφουμε τα χρήματα.

Θυμίζουμε ότι πρόκειται για αυτόματη ανάλυση, για ψυχαγωγία και αυτογνωσία.

Με αγάπη,
Ζώδια Σήμερα
https://zodiasimera.com
"""


def send(to, o, pdf_path):
    msg = EmailMessage()
    msg['Subject'] = 'Το προσωπικό σου ωροσκόπιο ✨'
    msg['From'] = os.environ.get('SMTP_FROM') or os.environ['SMTP_USER']
    msg['To'] = to
    if os.environ.get('REPLY_TO'):
        msg['Reply-To'] = os.environ['REPLY_TO']
    msg.set_content(body_text(o))
    with open(pdf_path, 'rb') as f:
        msg.add_attachment(f.read(), maintype='application', subtype='pdf', filename=f'oroskopio-{slug(o["name"])}.pdf')
    smtp_send(msg)


def smtp_send(msg):
    host = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
    port = int(os.environ.get('SMTP_PORT', '465'))
    ctx = ssl.create_default_context()
    if port == 465:
        s = smtplib.SMTP_SSL(host, port, context=ctx, timeout=60)
    else:
        s = smtplib.SMTP(host, port, timeout=60)
        s.starttls(context=ctx)
    with s:
        s.login(os.environ['SMTP_USER'], os.environ['SMTP_PASS'])
        s.send_message(msg)


def notify(subject, text):
    to = os.environ.get('NOTIFY_EMAIL')
    if not to:
        return
    msg = EmailMessage()
    msg['Subject'] = subject
    msg['From'] = os.environ.get('SMTP_FROM') or os.environ['SMTP_USER']
    msg['To'] = to
    msg.set_content(text)
    try:
        smtp_send(msg)
    except Exception:
        print('notify failed')


# ── Κύρια ροή ────────────────────────────────────────────────────────────
def process(session, make, send_fn):
    """Επιστρέφει 'sent', 'skip' ή 'error'."""
    pi = session.get('payment_intent') or {}
    meta = pi.get('metadata') or {}
    if meta.get('oroskopio_sent') or int(meta.get('oroskopio_tries') or 0) >= MAX_TRIES:
        return 'skip'
    tries = int(meta.get('oroskopio_tries') or 0) + 1
    email = (session.get('customer_details') or {}).get('email')
    try:
        order = decode_order(session['client_reference_id'])
        if not email:
            raise ValueError('no email')
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, 'oroskopio.pdf')
            make(order, out)
            send_fn(email, order, out)
    except Exception as e:
        print(f'{session["id"]}: error ({type(e).__name__})')
        if pi.get('id'):
            mark(pi['id'], oroskopio_tries=str(tries))
        if tries >= MAX_TRIES or isinstance(e, ValueError):
            if pi.get('id'):
                mark(pi['id'], oroskopio_tries=str(MAX_TRIES))
            notify('Ωροσκόπιο: αποτυχία παράδοσης',
                   f'Η παραγγελία {session["id"]} δεν παραδόθηκε ({type(e).__name__}: {e}).\n'
                   f'Δες τη στη Stripe και στείλε το PDF χειροκίνητα ή κάνε επιστροφή χρημάτων.')
        return 'error'
    mark(pi['id'], oroskopio_sent=datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'))
    print(f'{session["id"]}: sent')
    return 'sent'


def main():
    if not os.environ.get('STRIPE_SECRET_KEY'):
        print('STRIPE_SECRET_KEY missing: nothing to do')
        return
    from generate import make
    sessions = paid_sessions()
    stats = {'sent': 0, 'skip': 0, 'error': 0}
    for s in sessions:
        stats[process(s, make, send)] += 1
    print(json.dumps(stats))


if __name__ == '__main__':
    main()
