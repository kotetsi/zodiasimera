// Παραγγελία προσωπικού ωροσκοπίου (PDF): τα στοιχεία γέννησης κωδικοποιούνται
// και περνούν στη σελίδα πληρωμής της Stripe ως client_reference_id.
// Μετά την πληρωμή, ένα αυτόματο job διαβάζει την παραγγελία, φτιάχνει το PDF και το στέλνει με email.
import { initFields, readFields, ensurePlace, loadSavedBirth, fillFields } from './birth-form.js';
import config from './config.js';

const $ = (id) => document.getElementById(id);

// Ελληνικά (U+0386–U+03CE) → ένα byte (όπως στο ISO-8859-7), για να χωράει η παραγγελία στους 200 χαρακτήρες της Stripe
function toBytes(s) {
  const out = [];
  for (const ch of s.normalize('NFC')) {
    const c = ch.codePointAt(0);
    if (c >= 0x386 && c <= 0x3ce) { out.push(c - 0x2d0); continue; }
    if (c < 128) { if (ch !== '|') out.push(c); continue; }
    const plain = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    for (const p of plain) if (p.codePointAt(0) < 128 && p !== '|') out.push(p.codePointAt(0));
  }
  return out;
}

const clip = (s, n) => s.replace(/\s+/g, ' ').trim().slice(0, n);

export function encodeOrder(o) {
  const parts = ['1', o.g, o.d.replace(/-/g, '') + o.t.replace(':', ''), Math.round(o.lat * 1e4), Math.round(o.lon * 1e4), o.tz, clip(o.name, 28), clip(o.p, 28)];
  const b = [];
  parts.forEach((x, i) => { if (i) b.push(124); b.push(...toBytes(String(x))); });
  let bin = '';
  for (const x of b) bin += String.fromCharCode(x);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function startOrderPage() {
  initFields('or');
  // Το PDF θέλει οίκους και ωροσκόπο, άρα η ώρα γέννησης είναι υποχρεωτική
  const nt = $('or-notime');
  if (nt) { nt.checked = false; nt.closest('label').hidden = true; }
  const saved = loadSavedBirth();
  if (saved && saved.date && saved.place) fillFields('or', { ...saved, timeKnown: !!saved.time });

  const err = (msg) => { $('or-error').textContent = msg || ''; $('or-error').hidden = !msg; };
  $('or-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    await ensurePlace('or');
    const r = readFields('or');
    if (r.error) return err(r.error);
    const v = r.value;
    if (!v.name) return err('Γράψε το όνομα που θα γράφει το ωροσκόπιο.');
    if (!v.time) return err('Χρειάζεται η ώρα γέννησης, έστω κατά προσέγγιση. Θα τη βρεις στη ληξιαρχική πράξη γέννησης.');
    const g = (document.querySelector('input[name="or-g"]:checked') || {}).value;
    if (!g) return err('Διάλεξε αν το κείμενο θα απευθύνεται σε γυναίκα ή σε άνδρα.');
    if (!$('or-terms').checked || !$('or-auto').checked) return err('Για να συνεχίσεις, τσέκαρε τα δύο κουτάκια πιο πάνω από το κουμπί.');
    if (!config.horoscopeCheckoutUrl) return err('Οι παραγγελίες ανοίγουν σύντομα.');
    err('');
    const ref = encodeOrder({ g, d: v.date, t: v.time, lat: v.place.lat, lon: v.place.lon, tz: v.place.tz, name: v.name, p: v.place.name.split(',')[0] });
    const url = new URL(config.horoscopeCheckoutUrl);
    url.searchParams.set('client_reference_id', ref);
    url.searchParams.set('locale', 'el');
    $('or-submit').disabled = true;
    $('or-submit').textContent = 'Μεταφορά στην πληρωμή…';
    location.href = url.toString();
  });
}
