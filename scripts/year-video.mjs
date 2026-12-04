// Βίντεο «Ζώδια <έτος>» από τα ίδια δεδομένα με τις σελίδες /zodia-<έτος>/ του site.
// Χρήση:
//   node scripts/year-video.mjs <έτος> short <slug|όλα> [φάκελος]  → κάθετο Short ~30″ ανά ζώδιο (1080×1920)
//   node scripts/year-video.mjs <έτος> long [φάκελος]             → οριζόντιο βίντεο ~6′ με κεφάλαια (1920×1080)
// Δίπλα σε κάθε mp4 γράφει .json με τίτλο, περιγραφή (με κεφάλαια για το μεγάλο) και tags.
// Χρειάζεται ό,τι και το scripts/short-video.mjs: google-chrome + Playwright, ffmpeg, python3 με numpy.
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { SIGNS } from '../src/content/signs.js';
import { HOUSE_AREA } from '../src/content/daily-texts.js';
import * as Y from '../src/content/year-texts.js';
import { yearSky, houseOf } from '../src/forecast.js';
import { yearForecast } from '../src/site/year-pages.js';
import { fmtDate } from '../src/horoscope.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [yearArg, mode = 'short', a3, a4] = process.argv.slice(2);
const year = +yearArg;
if (!year || !['short', 'long'].includes(mode)) { console.error('Χρήση: node scripts/year-video.mjs <έτος> short <slug|όλα> [φάκελος] | long [φάκελος]'); process.exit(1); }
const outDir = resolve((mode === 'short' ? a4 : a3) || '.');
mkdirSync(outDir, { recursive: true });

function loadPlaywright() {
  const req = createRequire(import.meta.url);
  const tries = ['playwright', ...[process.env.NODE_PATH, execFileSync('npm', ['root', '-g']).toString().trim()]
    .filter(Boolean).flatMap((p) => [join(p, 'playwright'), join(p, '@playwright/mcp/node_modules/playwright')])];
  for (const t of tries) { try { return req(t); } catch { /* επόμενο */ } }
  throw new Error('Δεν βρέθηκε το Playwright');
}

// ---------- δεδομένα ----------
const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const day = (d) => fmtDate(d, { day: 'numeric', month: 'long' });
const ys = yearSky(year);
const sent = (t, n) => t.split(/(?<=[.!;·])\s/).slice(0, n).join(' ');
// Το διάστημα με τη μεγαλύτερη διάρκεια μέσα στη χρονιά (π.χ. πού είναι ο Δίας τον περισσότερο καιρό)
const mainSpan = (spans) => spans.map((s) => ({ ...s, a: s.from < ys.from ? ys.from : s.from, b: s.to > ys.to ? ys.to : s.to }))
  .reduce((x, s) => ((s.b - s.a) > (x.b - x.a) ? s : x));
const when = (sp, spans) => (spans.length === 1 ? `Όλο το ${year}` : sp.a <= ys.from ? `Έως ${day(sp.b)}` : sp.b >= ys.to ? `Από ${day(sp.a)}` : `${day(sp.a)} – ${day(sp.b)}`);

function signData(i) {
  const s = SIGNS[i];
  const fc = yearForecast(ys, i);
  const jup = mainSpan(ys.spans.jupiter), sat = mainSpan(ys.spans.saturn);
  return {
    s, fc,
    jup: { when: when(jup, ys.spans.jupiter), where: SIGNS[jup.sign].inSign, text: sent(Y.JUPITER_YEAR[houseOf(i, jup.sign)], 2) },
    sat: { when: when(sat, ys.spans.saturn), where: SIGNS[sat.sign].inSign, text: sent(Y.SATURN_YEAR[houseOf(i, sat.sign)], 2) },
    care: fc.care.slice(0, 3).map(([m, why]) => ({ m: MONTHS[m], why: why[0][0].toUpperCase() + why[0].slice(1) })),
    url: `zodiasimera.com/zodia-${year}/${s.slug}/`,
  };
}

// ---------- εμφάνιση ----------
const EL = { fire: ['#ff7d5c', '#4a2018'], earth: ['#3fd394', '#12382a'], air: ['#ffcf4a', '#3f3214'], water: ['#6aa5ff', '#172c55'] };
const VS = '︎';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fonts = (f) => pathToFileURL(join(ROOT, 'static/assets/fonts', f)).href;
const V = mode === 'short' ? { W: 1080, H: 1920 } : { W: 1920, H: 1080 };
const css = `
@font-face{font-family:C;src:url(${fonts('commissioner.woff2')});font-weight:400 700}
@font-face{font-family:D;src:url(${fonts('comfortaa.woff2')});font-weight:500 700}
@font-face{font-family:S;src:url(${fonts('noto-sans-symbols.woff2')})}
*{box-sizing:border-box;margin:0}
body{width:${V.W}px;height:${V.H}px;overflow:hidden;font-family:C,sans-serif;color:#f6f2ff;
 background:radial-gradient(120% 90% at 80% 0%,#3a1f8f 0%,#1a1050 55%,#0e0830 100%)}
.stars{position:absolute;inset:0}
.brand{position:absolute;left:90px;top:${mode === 'short' ? 130 : 60}px;font-family:D;font-weight:700;font-size:44px;color:#ffd166}
.url{position:absolute;left:90px;${mode === 'short' ? 'bottom:330px' : 'bottom:60px'};font-size:40px;color:#c9bff0}
.wrap{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:40px;
 ${mode === 'short' ? 'left:90px;right:150px;top:250px;bottom:460px' : 'left:120px;right:120px;top:150px;bottom:150px'}}
.row{display:flex;align-items:center;gap:60px}
.kick{font-weight:700;font-size:40px;letter-spacing:4px;color:#ff6fb2;text-transform:uppercase}
.q{font-family:D;font-weight:700;font-size:100px;line-height:1.08}
.big{font-family:D;font-weight:700;font-size:130px;line-height:1;white-space:nowrap}
.h{font-family:D;font-weight:700;font-size:68px;line-height:1.15}
.hl{color:#ffd166}
.p{font-size:54px;line-height:1.38}
.muted{color:#c9bff0;font-size:42px}
.sym{font-family:S;flex-shrink:0;width:300px;height:300px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:190px;border:8px solid}
.sym.sm{width:170px;height:170px;font-size:104px;border-width:6px}
.grid{display:grid;grid-template-columns:repeat(${mode === 'short' ? 4 : 6},1fr);gap:26px 0;justify-items:center}
.chips{display:flex;flex-wrap:wrap;gap:22px}
.chip{font-family:D;font-weight:700;font-size:62px;padding:18px 38px;border-radius:999px;background:#ffffff1a;border:4px solid #ffd166;color:#ffd166}
.care{display:grid;gap:26px}
.care div{font-size:48px;line-height:1.3}.care b{color:#ffd166}
`;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stars = `<svg class="stars" width="${V.W}" height="${V.H}">${Array.from({ length: 170 }, () => `<circle cx="${(rnd() * V.W).toFixed(0)}" cy="${(rnd() * V.H).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="#fff" opacity="${(0.2 + rnd() * 0.6).toFixed(2)}"/>`).join('')}</svg>`;
const doc = (inner, url = 'zodiasimera.com') => `<!doctype html><html lang="el"><head><meta charset="utf-8"><style>${css}</style></head><body>${stars}<div class="brand">☉ Ζώδια Σήμερα</div><div class="wrap">${inner}</div><div class="url">${esc(url)}</div></body></html>`;
const sym = (s, cls = '') => { const [c, soft] = EL[s.element]; return `<div class="sym ${cls}" style="background:${soft};border-color:${c};color:${c}">${s.symbol}${VS}</div>`; };
const grid = () => `<div class="grid">${SIGNS.map((s) => sym(s, 'sm')).join('')}</div>`;
const chips = (ms) => (ms.length ? `<div class="chips">${ms.map((m) => `<span class="chip">${MONTHS[m]}</span>`).join('')}</div>` : '<div class="p">Κανένας μήνας δεν ξεχωρίζει ιδιαίτερα: η χρονιά κυλά πιο ομαλά.</div>');
const careHtml = (d) => (d.care.length ? `<div class="care">${d.care.map((c) => `<div><b>${c.m}</b> · ${esc(c.why)}</div>`).join('')}</div>` : '<div class="p">Καμία περίοδος δεν ξεχωρίζει ιδιαίτερα.</div>');

// Καρέ για ένα ζώδιο (κοινά για Short και μεγάλο βίντεο)
function signFrames(d, { hook }) {
  const { s } = d;
  const head = (k) => `<div class="row">${sym(s, mode === 'short' ? 'sm' : '')}<div><div class="kick">${esc(s.name)} ${year}</div><div class="h">${k}</div></div></div>`;
  const fr = [];
  fr.push({ dur: hook ? 3 : 3.5, html: doc(hook
    ? `<div class="kick">Ζώδια ${year}</div>${sym(s)}<div class="big">${esc(s.name)} ${year}</div><div class="q" style="font-size:84px">Τι σου φέρνει <span class="hl">η νέα χρονιά;</span></div><div class="muted">${esc(s.dates)} · δες ως το τέλος ✨</div>`
    : `<div class="row">${sym(s)}<div><div class="kick">Ζώδια ${year}</div><div class="big">${esc(s.name)} ${year}</div><div class="muted" style="margin-top:20px">${esc(s.dates)}</div></div></div>`, d.url) });
  fr.push({ dur: 7, html: doc(`${head('♃ Πού έρχεται η τύχη')}<div class="muted">${esc(d.jup.when)}: ο Δίας ${esc(d.jup.where)}</div><div class="p">${esc(d.jup.text)}</div>`, d.url) });
  fr.push({ dur: 6.5, html: doc(`${head('♄ Πού θέλει υπομονή')}<div class="muted">${esc(d.sat.when)}: ο Κρόνος ${esc(d.sat.where)}</div><div class="p">${esc(d.sat.text)}</div>`, d.url) });
  fr.push({ dur: 5, html: doc(`${head('Οι καλύτεροι μήνες για <span class="hl">έρωτα</span>')}${chips(d.fc.best.love)}`, d.url) });
  fr.push({ dur: 5, html: doc(`${head('Οι καλύτεροι μήνες για <span class="hl">δουλειά και χρήματα</span>')}${chips(d.fc.best.work)}`, d.url) });
  fr.push({ dur: 6, html: doc(`${head('Πότε να προσέχεις')}${careHtml(d)}`, d.url) });
  return fr;
}

// ---------- απόδοση ----------
async function render(frames, out, { xfade }) {
  const TMP = join(tmpdir(), `zs-year-${process.pid}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(TMP, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
  const page = await browser.newPage({ viewport: { width: V.W, height: V.H } });
  const maxRight = mode === 'short' ? 930 : V.W - 100; // στο Short, έξω από τη ζώνη των κουμπιών του YouTube
  for (const [k, f] of frames.entries()) {
    const file = join(TMP, `f${k}.html`);
    writeFileSync(file, f.html);
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate((mr) => { for (const el of document.querySelectorAll('.big')) { let fs = parseFloat(getComputedStyle(el).fontSize); const right = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; }; while (right() > mr && fs > 60) { fs -= 2; el.style.fontSize = fs + 'px'; } } }, maxRight);
    // Αν το κείμενο ξεχειλίζει κάθετα, μίκρυνε τις παραγράφους
    await page.evaluate(() => { const w = document.querySelector('.wrap'); let n = 0; while (w.scrollHeight > w.clientHeight + 2 && n++ < 20) for (const el of w.querySelectorAll('.p,.care div,.chip')) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 0.95) + 'px'; });
    await page.screenshot({ path: join(TMP, `f${k}.png`) });
  }
  await browser.close();

  const X = xfade ? 0.5 : 0;
  const total = frames.reduce((a, f) => a + f.dur, 0) - X * (frames.length - 1);
  const music = join(TMP, 'music.wav');
  execFileSync('python3', [join(ROOT, 'scripts/short-music.py'), music, String(Math.ceil(total) + 1)]);
  // Το μεγάλο βίντεο μένει κάτω από ~3,7 MB (όριο ανεβάσματος της καθημερινής εργασίας): σταθερά καρέ, 12 fps, μονοφωνικός ήχος
  const enc = mode === 'short'
    ? ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '27', '-maxrate', '350k', '-bufsize', '700k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart']
    : ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '33', '-g', '600', '-sc_threshold', '40', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '1', '-ar', '32000', '-b:a', '22k', '-movflags', '+faststart'];
  const afade = `atrim=0:${total.toFixed(2)},afade=t=out:st=${(total - 2).toFixed(2)}:d=2`;
  if (xfade) {
    const args = ['-y'];
    frames.forEach((f, k) => args.push('-loop', '1', '-t', String(f.dur), '-i', join(TMP, `f${k}.png`)));
    args.push('-i', music);
    let chain = '', last = '[v0]', offset = 0;
    frames.forEach((f, k) => { chain += `[${k}:v]fps=30,format=yuv420p,setsar=1[v${k}];`; });
    for (let k = 1; k < frames.length; k++) {
      offset += frames[k - 1].dur - X;
      chain += `${last}[v${k}]xfade=transition=fade:duration=${X}:offset=${offset.toFixed(2)}[x${k}];`;
      last = `[x${k}]`;
    }
    chain += `[${frames.length}:a]${afade}[a]`;
    args.push('-filter_complex', chain, '-map', last, '-map', '[a]', ...enc, '-t', total.toFixed(2), out);
    execFileSync('ffmpeg', ['-v', 'error', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
  } else {
    // Πολλά καρέ: λίστα concat (χωρίς μεταβάσεις), ελαφρύ για βίντεο λίγων λεπτών
    const list = frames.map((f, k) => `file '${join(TMP, `f${k}.png`)}'\nduration ${f.dur}`).join('\n') + `\nfile '${join(TMP, `f${frames.length - 1}.png`)}'\n`;
    writeFileSync(join(TMP, 'list.txt'), list);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.txt'), '-i', music,
      '-filter_complex', `[0:v]fps=12,format=yuv420p,setsar=1[v];[1:a]${afade}[a]`, '-map', '[v]', '-map', '[a]', ...enc, '-t', total.toFixed(2), out], { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  rmSync(TMP, { recursive: true, force: true });
  return total;
}

const TAGS = [`ζώδια ${year}`, `προβλέψεις ${year}`, 'ετήσιες προβλέψεις', 'ωροσκόπιο', 'αστρολογία', 'ζώδια', 'zodia'];
const DISCLAIMER = 'Οι προβλέψεις υπολογίζονται από τις πραγματικές κινήσεις των πλανητών μέσα στη χρονιά, μετρημένες από κάθε ζώδιο (ηλιακοί οίκοι), και είναι για ψυχαγωγικούς σκοπούς.';
const listMonths = (ms) => (ms.length ? ms.map((m) => MONTHS[m]).join(', ') : '—');

if (mode === 'short') {
  const which = !a3 || a3 === 'όλα' || a3 === 'all' ? SIGNS.map((_, i) => i) : [SIGNS.findIndex((s) => s.slug === a3)];
  if (which.includes(-1)) { console.error(`Άγνωστο ζώδιο: ${a3} (slugs: ${SIGNS.map((s) => s.slug).join(', ')})`); process.exit(1); }
  for (const i of which) {
    const d = signData(i);
    const frames = signFrames(d, { hook: true });
    // Ερώτηση για σχόλια (διάδραση): το «τι περιμένεις από το 2027;» έφερε 163 likes και πολλές απαντήσεις στο Facebook (2/12/2026),
    // οπότε μένει η βάση και εναλλάσσεται με παρόμοιες προσωπικές ερωτήσεις ανά ζώδιο.
    // Κλητική για να απευθύνεται στον αναγνώστη: «Καρκίνε, τι περιμένεις…»
    const VOC = { krios: 'Κριέ', tavros: 'Ταύρε', didymoi: 'Δίδυμοι', karkinos: 'Καρκίνε', leon: 'Λέοντα', parthenos: 'Παρθένε', zygos: 'Ζυγέ', skorpios: 'Σκορπιέ', toxotis: 'Τοξότη', aigokeros: 'Αιγόκερε', ydrochoos: 'Υδροχόε', ichthyes: 'Ιχθύες' };
    const pl = VOC[d.s.slug] || d.s.name;
    const YQ = [
      [`Τι περιμένεις <span class="hl">από το ${year};</span>`, `${pl}, τι περιμένεις από το ${year}; Γράψ' το στα σχόλια 👇`],
      [`Ποιον μήνα του ${year} <span class="hl">περιμένεις πιο πολύ;</span>`, `${pl}, ποιον μήνα του ${year} περιμένεις πιο πολύ; Γράψ' τον στα σχόλια 👇`],
      [`Με μία λέξη: <span class="hl">τι θέλεις να σου φέρει</span> το ${year};`, `${pl}, με μία λέξη: τι θέλεις να σου φέρει το ${year}; 👇`],
      [`Το ${year - 1} με ένα emoji: <span class="hl">πώς ήταν για σένα;</span>`, `${pl}, πώς ήταν για σένα το ${year - 1}; Πες το με ένα emoji και γράψε τι περιμένεις από το ${year} 👇`],
    ];
    const [qHtml, question] = YQ[i % YQ.length];
    frames.push({ dur: 5, html: doc(`<div class="kick">${esc(d.s.name)} ${year}</div><div class="q" style="font-size:88px">${qHtml}</div><div class="p" style="font-size:58px;font-weight:700">Γράψ' το <span class="hl">στα σχόλια</span> 👇</div><div class="p" style="font-size:44px">Όλη η πρόβλεψη μήνα μήνα: <b class="hl">${esc(d.url)}</b></div>`, d.url) });
    const out = join(outDir, `zodia-${year}-${d.s.slug}.mp4`);
    const total = await render(frames, out, { xfade: true });
    const meta = {
      title: `${d.s.name} ${year}: τι σου φέρνει η χρονιά ✨ Ζώδια ${year} #shorts`,
      description: `${d.s.name} ${year}: η ετήσια πρόβλεψη σε 30 δευτερόλεπτα. Πού έρχεται η τύχη, πού θέλει υπομονή, οι καλύτεροι μήνες για έρωτα και δουλειά και πότε να προσέχεις.\n\nΌλη η πρόβλεψη μήνα μήνα: https://${d.url}\n\n♃ ${d.jup.when}: ο Δίας ${d.jup.where}. ${d.jup.text}\n♄ ${d.sat.when}: ο Κρόνος ${d.sat.where}.\nΈρωτας: ${listMonths(d.fc.best.love)}\nΔουλειά και χρήματα: ${listMonths(d.fc.best.work)}\n${d.care.length ? `Προσοχή: ${d.care.map((c) => c.m).join(', ')}\n` : ''}\n💬 ${question}\n\n${DISCLAIMER}\n\n#ζώδια${year} #${d.s.name.replace(/\s/g, '')} #ζώδια #ωροσκόπιο #αστρολογία #shorts`,
      question, // η ερώτηση για τις λεζάντες (Facebook, Instagram)
      tags: [`${d.s.name} ${year}`, ...TAGS],
      duration: +total.toFixed(1),
    };
    writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify(meta, null, 2));
    console.log(`Έτοιμο: ${out} (${meta.duration}″)`);
  }
} else {
  const frames = [], chapters = [];
  let t = 0;
  const add = (fr, label) => { if (label) chapters.push([t, label]); for (const f of fr) { frames.push(f); t += f.dur; } };
  const jupLine = ys.spans.jupiter.map((sp, k) => `${k === 0 ? (ys.spans.jupiter.length > 1 ? `έως ${day(sp.to)}` : 'όλη τη χρονιά') : `από ${day(sp.from)}`} ${SIGNS[sp.sign].inSign}`).join(' και ');
  const satLine = ys.spans.saturn.map((sp) => SIGNS[sp.sign].inSign).join(' και ');
  add([
    { dur: 5, html: doc(`<div class="kick">Ετήσιες προβλέψεις</div><div class="q">Ζώδια ${year}: <span class="hl">τι φέρνει η χρονιά</span> σε κάθε ζώδιο</div>${grid()}`, `zodiasimera.com/zodia-${year}/`) },
    { dur: 9, html: doc(`<div class="h">Ο ουρανός του ${year}</div><div class="care">
<div><b>♃ Δίας</b> · ${esc(jupLine)}</div><div><b>♄ Κρόνος</b> · ${esc(satLine)}</div>
<div><b>Εκλείψεις</b> · ${ys.eclipses.map((e) => `${day(e.date)} (${e.type === 'solar' ? 'Ηλίου' : 'Σελήνης'})`).join(', ')}</div>
<div><b>Ανάδρομος Ερμής</b> · ${ys.retro.mercury.map((r) => `${day(r.from)} – ${day(r.to)}`).join(', ')}</div></div><div class="muted">Βρες το ζώδιό σου στα κεφάλαια του βίντεο</div>`, `zodiasimera.com/zodia-${year}/`) },
  ], 'Ο ουρανός του ' + year);
  for (let i = 0; i < 12; i++) { const d = signData(i); add(signFrames(d, { hook: false }), `${d.s.name} ${year}`); }
  add([{ dur: 6, html: doc(`<div class="q" style="font-size:90px">Όλη η πρόβλεψη <span class="hl">μήνα μήνα</span> για το ζώδιό σου</div><div class="p hl" style="font-weight:700">zodiasimera.com/zodia-${year}/</div><div class="p">Γράψε στα σχόλια το ζώδιό σου και γίνε συνδρομητής για τα ζώδια κάθε μέρα ✨</div>${grid()}`, `zodiasimera.com/zodia-${year}/`) }], 'Όλη η πρόβλεψη');
  const out = join(outDir, `zodia-${year}.mp4`);
  const total = await render(frames, out, { xfade: false });
  const ts = (x) => { const s = Math.floor(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const meta = {
    title: `Ζώδια ${year}: ετήσιες προβλέψεις για τα 12 ζώδια ✨ Έρωτας, δουλειά, τύχη`,
    description: `Ζώδια ${year}: τι φέρνει η νέα χρονιά σε κάθε ζώδιο. Πού έρχεται η τύχη με τον Δία, πού θέλει υπομονή με τον Κρόνο, οι καλύτεροι μήνες για έρωτα και για δουλειά και χρήματα, και πότε να προσέχεις (εκλείψεις, ανάδρομος Ερμής).\n\nΌλη η πρόβλεψη μήνα μήνα για κάθε ζώδιο: https://zodiasimera.com/zodia-${year}/\n\nΚεφάλαια:\n${chapters.map(([x, l]) => `${ts(x)} ${l}`).join('\n')}\n\nΓράψε στα σχόλια το ζώδιό σου: τι περιμένεις από το ${year};\n\n${DISCLAIMER}\n\n#ζώδια${year} #ζώδια #ωροσκόπιο #αστρολογία #προβλέψεις`,
    tags: [...TAGS, ...SIGNS.map((s) => `${s.name} ${year}`)].slice(0, 20),
    duration: +total.toFixed(1),
    chapters: chapters.map(([x, l]) => [ts(x), l]),
  };
  writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify(meta, null, 2));
  console.log(`Έτοιμο: ${out} (${meta.duration}″)`);
}
