// Αρχεία εκτύπωσης για τα μπλουζάκια ζωδίων του /eshop/ (ίδιο σχέδιο με τις μακέτες static/merch/*.webp).
// PNG με διάφανο φόντο, για μαύρο ύφασμα, χωρίς το όνομα του site (ζήτημα του Νίκου, 11/12/2026). Το κενό περιθώριο κόβεται μετά (βλ. merch-print-trim). Προεπιλογή 4500×5400 (15×18 ίντσες στα 300 dpi).
// Χρήση: node scripts/merch-print.mjs <φάκελος εξόδου> [slug ...]
// Θέλει Playwright (global npm) και DejaVu Serif (ελεύθερη άδεια, επιτρέπεται εμπορική χρήση).
import { mkdirSync } from 'node:fs';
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

const W = 4500, H = 5400;
const EL = {
  fire: ['#ff7d5c', 'ΦΩΤΙΑ'], earth: ['#5fd6a0', 'ΓΗ'], air: ['#f6cf6a', 'ΑΕΡΑΣ'], water: ['#8fb0ff', 'ΝΕΡΟ'],
};
const font = (f) => pathToFileURL(join(ROOT, 'static/assets/fonts', f)).href;
const upper = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function html(s, i) {
  const [c, el] = EL[s.element];
  const ticks = Array.from({ length: 4 }, (_, k) => {
    const a = (k * Math.PI) / 2 + Math.PI / 4, r = 1120;
    return `<text x="${2250 + Math.cos(a) * r * 0.62}" y="${1900 + Math.sin(a) * r * 0.62 + 40}" font-size="160" fill="#f6f2ff" text-anchor="middle">✦</text>`;
  }).join('') + [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y]) =>
    `<text x="${2250 + x * 760}" y="${1900 + y * 760 + 35}" font-size="140" fill="#f6f2ff" text-anchor="middle">✦</text>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(${font('noto-sans-symbols.woff2')})}
html,body{margin:0;background:transparent}
</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Serif">
<text x="2250" y="560" text-anchor="middle" font-size="200" font-weight="700" letter-spacing="24" fill="${c}">${String(i + 1).padStart(2, '0')}   /   ${el}</text>
<circle cx="2250" cy="1900" r="1180" fill="none" stroke="${c}" stroke-width="64"/>
<circle cx="2250" cy="1900" r="1080" fill="none" stroke="#f6f2ff" stroke-opacity=".85" stroke-width="26"/>
${ticks}
<text x="2250" y="2300" text-anchor="middle" font-family="S" font-size="1150" fill="${c}" stroke="${c}" stroke-width="36" stroke-linejoin="round">${s.symbol}︎</text>
<text x="2250" y="3720" text-anchor="middle" font-size="${upper(s.name).length > 8 ? 540 : 620}" font-weight="800" letter-spacing="10" fill="#f6f2ff">${upper(s.name)}</text>
<text x="2250" y="4230" text-anchor="middle" font-size="320" font-weight="700" fill="#f6f2ff" class="fit">${SLOGANS[s.slug]}</text>
<rect x="1600" y="4520" width="1300" height="44" rx="22" fill="${c}"/>
</svg><script>for(const t of document.querySelectorAll('.fit')){const w=t.getComputedTextLength();if(w>4200)t.setAttribute('font-size',String(Math.floor(320*4200/w)))}</script></body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const [i, s] of SIGNS.entries()) {
  if (only.length && !only.includes(s.slug)) continue;
  await page.setContent(html(s, i), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = join(out, `zodia-simera-${s.slug}-print.png`);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
  console.log(file);
}
await browser.close();
