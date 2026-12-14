// Καθημερινό YouTube Short «Ζώδια σήμερα» (1080×1920, ~75″, με μουσική).
// Δομή: ερώτηση-άγκιστρο από το 1ο δευτερόλεπτο («ποιο ζώδιο είναι σήμερα το πιο τυχερό;») με τα 12 σύμβολα,
// ένα καρέ ανά ζώδιο με την τύχη της ημέρας, αποκάλυψη του πιο τυχερού στο τέλος και ερώτηση για σχόλια (αλλάζει κάθε μέρα).
// Το τελευταίο καρέ μοιάζει με το πρώτο, ώστε η επανάληψη του Short να «δένει».
// Χρήση: node scripts/short-video.mjs [ΕΕΕΕ-ΜΜ-ΗΗ] [έξοδος.mp4]
// Χρειάζεται: google-chrome + Playwright (global npm, π.χ. από @playwright/mcp), ffmpeg, python3 με numpy.
// Γράφει δίπλα στο mp4 και ένα .json με τίτλο, περιγραφή και tags για το ανέβασμα.
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { skyForDay, horoscopeFor, todayInAthens, fmtTime, fmtIsoLong } from '../src/horoscope.js';
import { SIGNS } from '../src/content/signs.js';
import { luckFor } from '../src/site/luck.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const iso = process.argv[2] || todayInAthens();
const out = resolve(process.argv[3] || `zodia-simera-${iso}.mp4`);
const TMP = join(tmpdir(), `zs-short-${iso}`);
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

// Playwright από όπου υπάρχει (το repo δεν έχει dependencies)
function loadPlaywright() {
  const req = createRequire(import.meta.url);
  const tries = ['playwright', ...[process.env.NODE_PATH, execFileSync('npm', ['root', '-g']).toString().trim()]
    .filter(Boolean).flatMap((p) => [join(p, 'playwright'), join(p, '@playwright/mcp/node_modules/playwright')])];
  for (const t of tries) { try { return req(t); } catch { /* επόμενο */ } }
  throw new Error('Δεν βρέθηκε το Playwright');
}

const sky = skyForDay(iso);
const dateLong = fmtIsoLong(iso).replace(/ \d{4}$/, '');
const EL = { fire: ['#ff7d5c', '#4a2018'], earth: ['#3fd394', '#12382a'], air: ['#ffcf4a', '#3f3214'], water: ['#6aa5ff', '#172c55'] };
const VS = '︎';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fonts = (f) => pathToFileURL(join(ROOT, 'static/assets/fonts', f)).href;

const moon = sky.pos.moon;
const ing = sky.moonIngress;
const moonLine = ing ? `Η Σελήνη ${SIGNS[ing.from].inSign}, στις ${fmtTime(ing.date)} μπαίνει ${SIGNS[ing.sign].inSign}`
  : `Η Σελήνη ${SIGNS[moon.sign].inSign}`;

const css = `
@font-face{font-family:C;src:url(${fonts('commissioner.woff2')});font-weight:400 700}
@font-face{font-family:D;src:url(${fonts('comfortaa.woff2')});font-weight:500 700}
@font-face{font-family:S;src:url(${fonts('noto-sans-symbols.woff2')})}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;font-family:C,sans-serif;color:#f6f2ff;
 background:radial-gradient(120% 90% at 80% 0%,#3a1f8f 0%,#1a1050 55%,#0e0830 100%)}
.stars{position:absolute;inset:0}
.wrap{position:absolute;left:90px;right:150px;top:250px;bottom:460px;display:flex;flex-direction:column;justify-content:center;gap:42px}
.kick{font-weight:700;font-size:40px;letter-spacing:4px;color:#ff6fb2;text-transform:uppercase}
.brand{position:absolute;left:90px;top:130px;font-family:D;font-weight:700;font-size:44px;color:#ffd166}
.url{position:absolute;left:90px;bottom:330px;font-size:40px;color:#c9bff0}
h1{font-family:D;font-weight:700;font-size:120px;line-height:1.05}
.big{font-family:D;font-weight:700;font-size:150px;line-height:1}
.sym{font-family:S;flex-shrink:0;width:300px;height:300px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:190px;border:8px solid}
.dates{font-size:42px;color:#c9bff0}
.rate{display:grid;grid-template-columns:auto 1fr;gap:14px 30px;font-size:44px;align-items:center}
.dots{letter-spacing:10px;font-size:46px}
.adv{font-size:56px;line-height:1.35;font-weight:500}
.p{font-size:54px;line-height:1.35}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:26px 0;justify-items:center}
.g{font-family:S;width:170px;height:170px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:104px;border:6px solid}
.q{font-family:D;font-weight:700;font-size:104px;line-height:1.08}
.hl{color:#ffd166}
.luck{font-size:46px;font-weight:700}
.moon{width:220px;height:220px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fffbea,#f3e6b6 70%,#d8c58a);box-shadow:0 0 90px #fff3c470}
`;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stars = `<svg class="stars" width="1080" height="1920">${Array.from({ length: 160 }, () => `<circle cx="${(rnd() * 1080).toFixed(0)}" cy="${(rnd() * 1920).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="#fff" opacity="${(0.2 + rnd() * 0.6).toFixed(2)}"/>`).join('')}</svg>`;
const doc = (inner) => `<!doctype html><html lang="el"><head><meta charset="utf-8"><style>${css}</style></head><body>${stars}<div class="brand">☉ Ζώδια Σήμερα</div>${inner}<div class="url">zodiasimera.com</div></body></html>`;
const dots = (n) => `<span class="dots">${'●'.repeat(n)}<span style="opacity:.25">${'●'.repeat(5 - n)}</span></span>`;

const frames = [];
const rows = SIGNS.map((s, i) => { const h = horoscopeFor(i, sky); return { s, i, h, luck: luckFor(i, iso, h.ratings) }; });
const best = [...rows].sort((a, b) => b.luck.percent - a.luck.percent || a.i - b.i)[0];
const symGrid = (hi = -1) => `<div class="grid">${SIGNS.map((s, i) => { const [c, soft] = EL[s.element];
  return `<div class="g" style="background:${soft};border-color:${c};color:${c};${hi >= 0 && i !== hi ? 'opacity:.3' : ''}">${s.symbol}${VS}</div>`; }).join('')}</div>`;
// Άγκιστρο: ορατό από το πρώτο καρέ, χωρίς εισαγωγή
frames.push({ dur: 3, html: doc(`<div class="wrap" style="gap:48px"><div class="kick">${esc(dateLong)}</div><div class="q">Ποιο ζώδιο είναι σήμερα <span class="hl">το πιο τυχερό;</span></div>${symGrid()}<div class="p" style="font-size:46px">Βρες το δικό σου · η απάντηση στο τέλος ✨</div></div>`) });
const lines = [];
rows.forEach(({ s, h, luck }) => {
  const [c, soft] = EL[s.element];
  // Η πρώτη παράγραφος αλλάζει ανά ζώδιο (οίκος της Σελήνης): 1–2 προτάσεις
  const sent = h.paras[0].split(/(?<=[.!;])\s/);
  const text = sent[0].length < 90 && sent[1] ? `${sent[0]} ${sent[1]}` : sent[0];
  lines.push(`${s.symbol} ${s.name} (τύχη ${luck.percent}%): ${text}`);
  frames.push({ dur: 5.3, html: doc(`<div class="wrap">
<div style="display:flex;align-items:center;gap:50px"><div class="sym" style="background:${soft};border-color:${c};color:${c}">${s.symbol}${VS}</div>
<div><div class="big" style="font-size:124px;white-space:nowrap">${esc(s.name)}</div><div class="dates" style="margin-top:16px">${esc(s.dates)}</div></div></div>
<div class="luck">Τύχη ημέρας <span class="hl">${luck.percent}%</span></div>
<div class="rate"><span>Έρωτας</span>${dots(h.ratings.love)}<span>Δουλειά</span>${dots(h.ratings.work)}<span>Διάθεση</span>${dots(h.ratings.mood)}</div>
<div class="adv" style="font-size:${text.length > 170 ? 48 : 54}px">${esc(text)}</div>
<div class="p" style="font-size:42px;font-weight:700;color:#ffd166">Ολόκληρη η πρόβλεψη: link στο πρώτο σχόλιο 👇</div></div>`) });
});
{ // Αποκάλυψη του πιο τυχερού ζωδίου
  const [c, soft] = EL[best.s.element];
  frames.push({ dur: 4, html: doc(`<div class="wrap" style="align-items:flex-start"><div class="kick">Το πιο τυχερό ζώδιο σήμερα</div>
<div class="sym" style="width:380px;height:380px;font-size:240px;background:${soft};border-color:${c};color:${c}">${best.s.symbol}${VS}</div>
<div class="big">${esc(best.s.name)}</div><div class="luck" style="font-size:64px">Τύχη <span class="hl">${best.luck.percent}%</span></div></div>`) });
}
// Αφορμή για επίσκεψη στο site (Νίκος, 8/12/2026): ο τυχερός αριθμός και το χρώμα κάθε ζωδίου υπάρχουν μόνο στο site,
// όχι στο βίντεο. Τα καρέ των ζωδίων κόντυναν 5,5″ → 5,3″ ώστε η διάρκεια και το μέγεθος να μένουν ίδια.
frames.push({ dur: 3.5, html: doc(`<div class="wrap" style="gap:56px"><div class="kick">Πριν φύγεις</div>
<div class="q" style="font-size:96px">Ο τυχερός σου <span class="hl">αριθμός</span> και το τυχερό σου <span class="hl">χρώμα</span> για σήμερα;</div>
<div style="display:flex;gap:40px">${['?', '?'].map((x, k) => `<div class="sym" style="width:230px;height:230px;font-family:D;font-size:150px;background:${k ? '#ffd16622' : '#ffffff14'};border-color:#ffd166;color:#ffd166">${x}</div>`).join('')}</div>
<div class="p" style="font-size:62px;font-weight:700">Το link είναι <span class="hl">στο πρώτο σχόλιο</span> 👇</div>
<div class="p" style="font-size:46px">Πάτα το ζώδιό σου ✨</div></div>`) });
// Νίκος (14/12/2026): τα καρέ στέλνουν στο πρώτο σχόλιο, όπου η καθημερινή εργασία «Ζώδια Σήμερα: σχόλιο με link…»
// βάζει το link με UTM (utm_medium=reel). Τα σχόλια με link έφεραν ~34 επισκέψεις/ημέρα από 10/12.
// Ερώτηση για σχόλια (διάδραση): προσωπική, απαντιέται με μία λέξη, αριθμό ή emoji, και αλλάζει κάθε μέρα.
// Ο Νίκος (2/12/2026): το Reel «Ζώδια 2027» με ερώτηση προς τον αναγνώστη έφερε 163 likes και πολλές απαντήσεις.
// [ερώτηση στο καρέ (HTML), ίδια ερώτηση σε απλό κείμενο για λεζάντες]
const QUESTIONS = [
  ['Συμφωνείς με τη <span class="hl">σημερινή σου πρόβλεψη;</span>', 'Συμφωνείς με τη σημερινή σου πρόβλεψη; Γράψε ναι ή όχι και το ζώδιό σου 👇'],
  ['Από το 1 ως το 10, πόσο <span class="hl">τυχερός νιώθεις</span> σήμερα;', 'Από το 1 ως το 10, πόσο τυχερός νιώθεις σήμερα; Γράψε αριθμό και ζώδιο 👇'],
  ['Τι ζώδιο είναι <span class="hl">ο κολλητός σου;</span>', 'Τι ζώδιο είναι ο κολλητός σου; Κάνε του tag να δει την πρόβλεψή του 👇'],
  ['Με ένα emoji: <span class="hl">πώς πάει η μέρα σου;</span>', 'Με ένα emoji: πώς πάει η μέρα σου; Γράψε και το ζώδιό σου 👇'],
  ['Ποιο ζώδιο <span class="hl">σε τρελαίνει</span> περισσότερο;', 'Ποιο ζώδιο σε τρελαίνει περισσότερο (με την καλή ή την κακή έννοια); 👇'],
  ['Εσύ και ο άνθρωπός σου: <span class="hl">τι ζώδια είστε;</span>', 'Εσύ και ο άνθρωπός σου: τι ζώδια είστε; Γράψτε τα στα σχόλια να δούμε αν ταιριάζετε 👇'],
  ['Ποιο ζώδιο <span class="hl">σε κερδίζει</span> πιο εύκολα;', 'Ποιο ζώδιο σε κερδίζει πιο εύκολα; Γράψ\' το στα σχόλια 👇'],
];
const dayNum = Math.round((Date.UTC(...iso.split('-').map((v, k) => (k === 1 ? v - 1 : +v))) - Date.UTC(2026, 0, 1)) / 864e5);
const [qHtml, question] = QUESTIONS[((dayNum % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];
// Τελευταίο καρέ: η ερώτηση μεγάλη, με τα 12 σύμβολα όπως στο πρώτο καρέ, για να δένει η επανάληψη
frames.push({ dur: 5, html: doc(`<div class="wrap" style="gap:44px"><div class="q" style="font-size:88px">${qHtml}</div>${symGrid()}<div class="p" style="font-size:58px;font-weight:700">Γράψ' το <span class="hl">στα σχόλια</span> 👇</div><div class="p" style="font-size:44px">Τυχερός αριθμός και χρώμα: <b class="hl">link στο πρώτο σχόλιο</b></div></div>`) });

// Καρέ με Chrome
const { chromium } = loadPlaywright();
const browser = await chromium.launch({ executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
for (const [k, f] of frames.entries()) {
  const file = join(TMP, `f${k}.html`);
  writeFileSync(file, f.html);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  // Το όνομα του ζωδίου να χωρά πριν από τη ζώνη των κουμπιών του YouTube (δεξιά 150px)
  await page.evaluate(() => { for (const el of document.querySelectorAll('.big')) { let fs = parseFloat(getComputedStyle(el).fontSize); while (el.getBoundingClientRect().right > 930 && fs > 60) { fs -= 2; el.style.fontSize = fs + 'px'; } } });
  await page.screenshot({ path: join(TMP, `f${k}.png`) });
}
await browser.close();

// Βίντεο: κάθε καρέ ως clip, crossfade 0,5″, μουσική
const X = 0.5;
const total = frames.reduce((a, f) => a + f.dur, 0) - X * (frames.length - 1);
const music = join(TMP, 'music.wav');
execFileSync('python3', [join(ROOT, 'scripts/short-music.py'), music, String(Math.ceil(total) + 1)]);
const args = ['-y'];
frames.forEach((f, k) => args.push('-loop', '1', '-t', String(f.dur), '-i', join(TMP, `f${k}.png`)));
args.push('-i', music);
let chain = '', last = '[0:v]', offset = 0;
frames.forEach((f, k) => { chain += `[${k}:v]fps=30,format=yuv420p,setsar=1[v${k}];`; });
last = '[v0]';
for (let k = 1; k < frames.length; k++) {
  offset += frames[k - 1].dur - X;
  chain += `${last}[v${k}]xfade=transition=fade:duration=${X}:offset=${offset.toFixed(2)}[x${k}];`;
  last = `[x${k}]`;
}
chain += `[${frames.length}:a]atrim=0:${total.toFixed(2)},afade=t=out:st=${(total - 2).toFixed(2)}:d=2[a]`;
args.push('-filter_complex', chain, '-map', last, '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '27', '-maxrate', '350k', '-bufsize', '700k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', total.toFixed(2), out);
execFileSync('ffmpeg', ['-v', 'error', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });

// Τίτλος / περιγραφή για το YouTube
const [y, mo, d] = iso.split('-').map(Number);
const MONTHS = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const meta = {
  title: `Ζώδια σήμερα ${d} ${MONTHS[mo - 1]} ${y} ✨ Προβλέψεις για τα 12 ζώδια #shorts`,
  description: `Τα ζώδια σήμερα, ${fmtIsoLong(iso)}: έρωτας, δουλειά και διάθεση για τα 12 ζώδια. ${moonLine}.\n\nΟ τυχερός σου αριθμός, το τυχερό σου χρώμα και ολόκληρη η πρόβλεψη: https://zodiasimera.com/\n\n${lines.join('\n')}\n\n⭐ Το πιο τυχερό ζώδιο σήμερα: ${best.s.name} (${best.luck.percent}%).\n\n💬 ${question}\n\nΟι προβλέψεις υπολογίζονται από τις πραγματικές θέσεις των πλανητών και είναι για ψυχαγωγικούς σκοπούς.\n\n#ζώδια #ζωδιασημερα #ωροσκόπιο #αστρολογία #shorts`,
  cta: 'Ο τυχερός σου αριθμός και το χρώμα σου για σήμερα: zodiasimera.com', // γραμμή για τις λεζάντες (από 8/12/2026)
  question, // η ερώτηση της ημέρας για τις λεζάντες (Facebook, Instagram)
  best: `${best.s.name} ${best.luck.percent}%`,
  tags: ['ζώδια', 'ζώδια σήμερα', 'ωροσκόπιο', 'αστρολογία', 'προβλέψεις ζωδίων', 'zodia simera'],
  duration: +total.toFixed(1),
};
writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify(meta, null, 2));
rmSync(TMP, { recursive: true, force: true });
console.log(`Έτοιμο: ${out} (${meta.duration}″)`);
