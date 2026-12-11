// Αρχεία εκτύπωσης για τα μπλουζάκια ζωδίων του /eshop/ (ίδιο σχέδιο με τις μακέτες static/merch/*.webp).
// PNG με διάφανο φόντο, για μαύρο ύφασμα, χωρίς το όνομα του site (ζήτημα του Νίκου, 11/12/2026). Το κενό περιθώριο κόβεται μετά (βλ. merch-print-trim). Προεπιλογή 4500×5400 (15×18 ίντσες στα 300 dpi).
// Χρήση: node scripts/merch-print.mjs <φάκελος εξόδου> [slug ...]
// MERCH_VARIANT=dark (προεπιλογή, μαύρο μπλουζάκι/φούτερ) · light (σκούρα γράμματα για μπεζ τσάντα tote) · cap (οριζόντιο, σκούρα γράμματα, λευκό καπέλο)
// Θέλει Playwright (global npm). Γραμματοσειρές του site (Commissioner, Noto Sans Symbols· OFL, επιτρέπεται εμπορική χρήση).
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { SIGNS } from '../src/content/signs.js';
import { SLOGANS } from '../src/site/merch.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require(join(execSync('npm root -g').toString().trim(), 'playwright'));

const out = resolve(process.argv[2] || 'merch-print');
const only = process.argv.slice(3);
mkdirSync(out, { recursive: true });

const VARIANT = process.env.MERCH_VARIANT || 'dark';
const W = 4500, H = VARIANT === 'cap' ? 2200 : 5400;
const EL = VARIANT === 'dark'
  ? { fire: ['#ff7d5c', 'ΦΩΤΙΑ'], earth: ['#5fd6a0', 'ΓΗ'], air: ['#f6cf6a', 'ΑΕΡΑΣ'], water: ['#8fb0ff', 'ΝΕΡΟ'] }
  : { fire: ['#d4472a', 'ΦΩΤΙΑ'], earth: ['#1e8a5a', 'ΓΗ'], air: ['#b47a00', 'ΑΕΡΑΣ'], water: ['#2f5fc4', 'ΝΕΡΟ'] }; // για ανοιχτό ύφασμα
const INK = VARIANT === 'dark' ? '#f6f2ff' : '#1d1a2e';
const font = (f) => pathToFileURL(join(ROOT, 'static/assets/fonts', f)).href;
const upper = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

const b64 = (f) => readFileSync(join(ROOT, 'static/assets/fonts', f)).toString('base64');
const FONT_C = b64('commissioner.woff2'), FONT_S = b64('noto-sans-symbols.woff2');

// Απλό σχέδιο (11/12/2026, ο Νίκος): χοντρό δαχτυλίδι με το σύμβολο, όνομα και ατάκα, χωρίς μικρά στοιχεία.
function html(s) {
  const [c] = EL[s.element];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:C;src:url(data:font/woff2;base64,${FONT_C}) format('woff2');font-weight:100 900}
@font-face{font-family:S;src:url(data:font/woff2;base64,${FONT_S}) format('woff2')}
html,body{margin:0;background:transparent}
</style></head><body>
${VARIANT === 'cap' ? `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="C">
<circle cx="1000" cy="1100" r="820" fill="none" stroke="${c}" stroke-width="90"/>
<text x="1000" y="1100" text-anchor="middle" dominant-baseline="central" font-family="S" font-size="900" fill="${c}" stroke="${c}" stroke-width="30" stroke-linejoin="round">${s.symbol}︎</text>
<text x="2050" y="1150" font-size="640" font-weight="800" letter-spacing="16" fill="${INK}" class="fit" data-max="2350">${upper(s.name)}</text>
<text x="2060" y="1600" font-size="300" font-weight="700" fill="${c}" class="fit" data-max="2350">${SLOGANS[s.slug]}</text>
` : `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="C">
<circle cx="2250" cy="1500" r="1150" fill="none" stroke="${c}" stroke-width="110"/>
<text x="2250" y="1500" text-anchor="middle" dominant-baseline="central" font-family="S" font-size="1250" fill="${c}" stroke="${c}" stroke-width="40" stroke-linejoin="round">${s.symbol}︎</text>
<text x="2250" y="3520" text-anchor="middle" font-size="${upper(s.name).length > 8 ? 620 : 720}" font-weight="800" letter-spacing="20" fill="${INK}" class="fit" data-max="3900">${upper(s.name)}</text>
<text x="2250" y="4080" text-anchor="middle" font-size="340" font-weight="700" fill="${c}" class="fit" data-max="3900">${SLOGANS[s.slug]}</text>
`}</svg><script>for(const t of document.querySelectorAll('.fit')){const m=+t.dataset.max,w=t.getComputedTextLength(),f=+t.getAttribute('font-size');if(w>m)t.setAttribute('font-size',String(Math.floor(f*m/w)))}</script></body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const [i, s] of SIGNS.entries()) {
  if (only.length && !only.includes(s.slug)) continue;
  await page.setContent(html(s), { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; for (const t of document.querySelectorAll('.fit')) { const m = +t.dataset.max, w = t.getComputedTextLength(), f = +t.getAttribute('font-size'); if (w > m) t.setAttribute('font-size', String(Math.floor(f * m / w))); } });
  const file = join(out, `zodia-simera-${s.slug}${VARIANT === 'dark' ? '' : '-' + VARIANT}-print.png`);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
  console.log(file);
}
await browser.close();
