// Πρωινή ειδοποίηση της εφαρμογής κινητού: μία ανά ζώδιο, μόνο σε όσους έχουν διαλέξει αυτό το ζώδιο (OneSignal, ετικέτα sign).
//   node scripts/app-push.mjs dry  [YYYY-MM-DD]   τυπώνει τα κείμενα χωρίς να στείλει τίποτα
//   node scripts/app-push.mjs send [YYYY-MM-DD]   προγραμματίζει για τις 08:30 ώρα Αθήνας της ημέρας
// Χωρίς ημερομηνία: μετά τις 14:00 η επόμενη μέρα, αλλιώς η σημερινή. Το ίδιο idempotency_key ανά ημέρα και ζώδιο
// σημαίνει ότι όσες φορές κι αν τρέξει, κάθε ειδοποίηση φεύγει μία φορά. Secret: ONESIGNAL_API_KEY. Βλ. docs/app.md.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import config from '../src/config.js';
import { SIGNS } from '../src/content/signs.js';
import { skyForDay, horoscopeFor, addDays } from '../src/horoscope.js';
import { dailyEditorial, firstSentence } from '../src/site/daily-editorial.js';
import { luckFor } from '../src/site/luck.js';

const ATH = 'Europe/Athens';
const parts = (t) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ATH, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((p) => [p.type, p.value]));
// 08:30 ώρα Αθήνας → στιγμή UTC (χειμώνα και καλοκαίρι)
export function sendAt(iso) {
  for (const off of ['+02:00', '+03:00']) { const t = new Date(`${iso}T08:30:00${off}`); const p = parts(t); if (p.hour === '08' && p.minute === '30') return t; }
  throw new Error(`Δεν βρέθηκε ώρα αποστολής για ${iso}`);
}
export function targetDay(now = new Date()) {
  const p = parts(now), today = `${p.year}-${p.month}-${p.day}`;
  return +p.hour >= 14 ? addDays(today, 1) : today;
}
// Σταθερό UUID ανά ημέρα και ζώδιο
export function keyFor(iso, slug) {
  const h = createHash('sha256').update(`zodiasimera-app:${iso}:${slug}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const MAX = 130;
export function shorten(t) {
  if (t.length <= MAX) return t;
  const cut = t.slice(0, MAX - 3); return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:·–-]+$/, '') + '...';
}
export function messages(iso) {
  const sky = skyForDay(iso), [y, m, d] = iso.split('-').map(Number);
  const day = new Intl.DateTimeFormat('el-GR', { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
  return SIGNS.map((s, i) => {
    const h = horoscopeFor(i, sky), e = dailyEditorial(iso, s.slug);
    const text = firstSentence(e ? e.general[0] : h.paras[0]);
    return { slug: s.slug, written: !!e, title: `${s.symbol} ${s.name}, ${day} ${d}/${m}`, body: `${shorten(text)} Τύχη ${luckFor(i, iso, h.ratings).percent}%`,
      url: `${config.siteUrl}/zodia/${s.slug}/?utm_source=push&utm_medium=app` };
  });
}
export const payload = (iso, m) => ({
  app_id: config.onesignalAppId, target_channel: 'push', name: `${iso} ${m.slug}`, idempotency_key: keyFor(iso, m.slug),
  filters: [{ field: 'tag', key: 'sign', relation: '=', value: m.slug }],
  headings: { en: m.title, el: m.title }, contents: { en: m.body, el: m.body }, url: m.url,
  send_after: sendAt(iso).toISOString(), ttl: 12 * 3600, web_push_topic: 'zodio-tis-imeras',
});

async function main() {
  const mode = process.argv[2] || 'dry', iso = process.argv[3] || targetDay();
  const list = messages(iso);
  if (mode !== 'send') { for (const m of list) console.log(`${m.title}\n  ${m.body}\n  ${m.url}`); console.log(`\nΏρα αποστολής: ${sendAt(iso).toISOString()}`); return; }
  const key = String(process.env.ONESIGNAL_API_KEY || '').trim();
  if (!key || !config.onesignalAppId) { console.log('Λείπει το ONESIGNAL_API_KEY ή το App ID: δεν στάλθηκε τίποτα.'); return; }
  // Αν καθυστέρησε πολύ, καλύτερα καμία ειδοποίηση παρά «καλημέρα» το απόγευμα
  if (Date.now() > sendAt(iso).getTime() + 4 * 3600e3) { console.log(`Πέρασε η ώρα για ${iso}: δεν στάλθηκε τίποτα.`); return; }
  // Το απόγευμα περιμένουμε τα γραμμένα κείμενα της επόμενης μέρας. Αν λείπουν ακόμα, η πρωινή εκτέλεση στέλνει τα αυτόματα
  if (Date.now() < sendAt(iso).getTime() - 5 * 3600e3 && list.some((m) => !m.written)) { console.log(`Δεν έχουν γραφτεί ακόμα τα κείμενα για ${iso}: θα ξαναδοκιμάσει αργότερα.`); return; }
  let bad = 0;
  for (const m of list) {
    try {
      const r = await fetch('https://api.onesignal.com/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Key ${key}` }, body: JSON.stringify(payload(iso, m)), signal: AbortSignal.timeout(20000) });
      const j = await r.json().catch(() => ({}));
      const err = JSON.stringify(j.errors || '');
      if (r.ok && j.id) console.log(`${m.slug}: προγραμματίστηκε`);
      else if (/not subscribed|no subscri/i.test(err)) console.log(`${m.slug}: κανένας εγγεγραμμένος ακόμα`);
      else { bad++; console.log(`${m.slug}: ΣΦΑΛΜΑ ${r.status} ${err.slice(0, 200)}`); }
    } catch (e) { bad++; console.log(`${m.slug}: ΣΦΑΛΜΑ ${e.name}`); }
  }
  if (bad) process.exitCode = 1;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
