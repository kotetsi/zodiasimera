// Σημειώσεις ουρανού για τη συγγραφή των ημερήσιων κειμένων (src/content/daily/<ημερομηνία>.json).
// Τυπώνει για κάθε ζώδιο τι συμβαίνει τη συγκεκριμένη μέρα, με οίκους μετρημένους από το ζώδιο (ηλιακοί οίκοι),
// ώστε τα κείμενα να βασίζονται μόνο σε υπολογισμένα δεδομένα. Δεν γράφει αρχεία.
//
//   node scripts/daily-brief.mjs 2026-12-09
import * as E from '../src/ephemeris.js';
import { SIGNS, BODY_NAMES, ASPECT_NAMES } from '../src/content/signs.js';
import { skyForDay, horoscopeFor, fmtTime, todayInAthens } from '../src/horoscope.js';
import { luckFor } from '../src/site/luck.js';

const iso = process.argv[2] || todayInAthens();
const sky = skyForDay(iso);
const FAST = ['sun', 'mercury', 'venus', 'mars'];
const SLOW = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const house = (i, sign) => ((sign - i + 12) % 12) + 1;
const nm = (b) => BODY_NAMES[b].short;

// Όψεις που γίνονται ακριβείς μέσα στη μέρα (ή είναι σε απόκλιση < 1° το μεσημέρι), με τουλάχιστον έναν γρήγορο πλανήτη
const exact = [];
const pairs = [];
for (const a of FAST) for (const b of [...FAST, ...SLOW]) if (a !== b && !pairs.some(([x, y]) => x === b && y === a)) pairs.push([a, b]);
for (const [a, b] of pairs) {
  for (const asp of [0, 60, 90, 120, 180]) {
    const off = (d) => { const x = ((E.longitude(a, d) - E.longitude(b, d)) % 360 + 360) % 360; return Math.min(Math.abs(x - asp), Math.abs(x - (360 - asp))); };
    let best = null;
    for (let t = sky.start.getTime(); t <= sky.end.getTime(); t += 1800e3) { const o = off(new Date(t)); if (!best || o < best.o) best = { o, t }; }
    if (best && best.o < 0.6) {
      const name = Object.values(ASPECT_NAMES)[[0, 60, 90, 120, 180].indexOf(asp)];
      exact.push({ a, b, aspect: Object.keys(ASPECT_NAMES)[[0, 60, 90, 120, 180].indexOf(asp)], name: name.name, time: best.o < 0.15 ? fmtTime(new Date(best.t)) : null, orb: best.o });
    }
  }
}

const out = [];
out.push(`# Ουρανός ${iso} (θέσεις 12:00 Αθήνας)`);
out.push(['sun', 'moon', ...FAST.slice(1), ...SLOW].map((b) => `${nm(b)} ${Math.floor(sky.pos[b].deg)}° ${SIGNS[sky.pos[b].sign].name}${sky.pos[b].retro ? ' (ανάδρομος)' : ''}`).join(' · '));
if (sky.moonIngress) out.push(`Σελήνη: στις ${fmtTime(sky.moonIngress.date)} μπαίνει ${SIGNS[sky.moonIngress.sign].inSign} (από ${SIGNS[sky.moonIngress.from].inSign})`);
for (const p of sky.phases) if (p.kind === 'new' || p.kind === 'full') out.push(`${p.kind === 'new' ? 'Νέα Σελήνη' : 'Πανσέληνος'} ${SIGNS[p.sign].inSign} στις ${fmtTime(p.date)}`);
for (const s of sky.stations) out.push(`Στάση: ${nm(s.body)} γίνεται ${s.kind === 'retrograde' ? 'ανάδρομος' : 'ορθός'} ${SIGNS[s.sign].inSign}`);
for (const g of sky.ingresses) out.push(`Είσοδος: ${nm(g.body)} μπαίνει ${SIGNS[g.sign].inSign} στις ${fmtTime(g.date)}`);
out.push(`Όψεις της ημέρας: ${exact.map((x) => `${nm(x.a)} ${x.name} ${nm(x.b)}${x.time ? ` (ακριβής ${x.time})` : ''}`).join(' · ') || '—'}`);
{ // τι έρχεται τις επόμενες 5 μέρες (για αναφορές του τύπου «τα ξημερώματα της Τετάρτης»)
  const to = new Date(sky.end.getTime() + 5 * 86400e3);
  const next = [
    ...E.lunarPhases(sky.end, to).filter((p) => p.kind === 'new' || p.kind === 'full').map((p) => ({ d: p.date, t: `${p.kind === 'new' ? 'Νέα Σελήνη' : 'Πανσέληνος'} ${SIGNS[p.sign].inSign}` })),
    ...['mercury', 'venus', 'mars', ...SLOW].flatMap((b) => E.stations(b, sky.end, to).map((s) => ({ d: s.date, t: `${nm(b)} ${s.kind === 'retrograde' ? 'ανάδρομος' : 'ορθός'} ${SIGNS[s.sign].inSign}` }))),
    ...['sun', 'mercury', 'venus', 'mars'].flatMap((b) => E.ingresses(b, sky.end, to).map((g) => ({ d: g.date, t: `${nm(b)} μπαίνει ${SIGNS[g.sign].inSign}` }))),
  ].sort((a, b) => a.d - b.d);
  const fmt = (d) => new Intl.DateTimeFormat('el-GR', { timeZone: 'Europe/Athens', weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  out.push(`Επόμενες 5 μέρες: ${next.map((x) => `${x.t} (${fmt(x.d)})`).join(' · ') || '—'}`);
}
out.push(`Όψεις Σελήνης: ${sky.moonAspects.map((x) => `${x.aspect} ${nm(x.b)} (${x.orb.toFixed(1)}°)`).join(' · ') || '—'}`);
out.push('');
SIGNS.forEach((s, i) => {
  const h = horoscopeFor(i, sky);
  const l = luckFor(i, iso, h.ratings);
  const H = (b) => house(i, sky.pos[b].sign);
  out.push(`## ${s.name} (${s.slug})`);
  out.push(`Βαθμοί: αγάπη ${h.ratings.love}/5 · δουλειά ${h.ratings.work}/5 · διάθεση ${h.ratings.mood}/5 · τύχη ${l.percent}%`);
  out.push(`Σελήνη ${H('moon')}ος οίκος${sky.moonIngress ? ` → ${house(i, sky.moonIngress.sign)}ος από τις ${fmtTime(sky.moonIngress.date)}` : ''} · Ήλιος ${H('sun')}ος · Ερμής ${H('mercury')}ος · Αφροδίτη ${H('venus')}ος · Άρης ${H('mars')}ος · Δίας ${H('jupiter')}ος · Κρόνος ${H('saturn')}ος`);
  for (const p of sky.phases) if (p.kind === 'new' || p.kind === 'full') out.push(`${p.kind === 'new' ? 'Νέα Σελήνη' : 'Πανσέληνος'} στον ${house(i, p.sign)}ο οίκο`);
  for (const st of sky.stations) out.push(`Στάση ${nm(st.body)} στον ${house(i, st.sign)}ο οίκο`);
  for (const x of exact) out.push(`Όψη ${nm(x.a)} (${H(x.a)}ος) ${x.name} ${nm(x.b)} (${H(x.b)}ος)`);
  out.push('');
});
console.log(out.join('\n'));
