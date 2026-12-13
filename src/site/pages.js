import * as E from '../ephemeris.js';
import { LOVE_GUIDES } from '../content/love-guides.js';
import { buildDate } from './seo.js';
import { SIGNS, BODY_NAMES, ASPECT_NAMES, ELEMENTS, MODALITIES, PHASE_NAMES } from '../content/signs.js';
import * as C from '../content/compatibility-texts.js';
import { ASC_SIGN, MOON_SIGN, VENUS_SIGN, MARS_SIGN } from '../content/natal-texts.js';
import { horoscopeFor, fmtTime, fmtDate, fmtIsoLong } from '../horoscope.js';
import config from '../config.js';
import { page, esc, glyph, adSlot, FEATURED_YEAR, newsletterBox, ogImage, articleLd, breadcrumbLd, crumbs, ORG_LD, followBox } from './layout.js';
import { luckFor, luckHtml } from './luck.js';
import { latestPostsHtml } from './blog-pages.js';
import { dailyEditorial, firstSentence } from './daily-editorial.js';
import { signBirthdays, bdayPath } from './birthday-pages.js';
import { fmtDeg, wheelSvg as drawWheel } from '../chart-svg.js';

export { fmtDeg };
const wheelSvg = (pos) => drawWheel(pos, {
  aspects: E.aspectsBetween(pos, ['sun', ...PLANETS], 0.6),
  label: 'Ζωδιακός τροχός με τις σημερινές θέσεις του Ήλιου, της Σελήνης και των πλανητών',
});

const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ALL = ['sun', 'moon', ...PLANETS, 'node'];

// «Το ζώδιό μου»: το ζώδιο του επισκέπτη μένει μόνο στον browser του (localStorage «zs-sign»)
const MY_SIGN_HOME_JS = `(function(){var K='zs-sign',box=document.getElementById('my-sign'),grid=document.querySelector('.signs');if(!box||!grid)return;
var cards=[].slice.call(grid.querySelectorAll('.sign-card'));
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function set(v){try{if(v)localStorage.setItem(K,v);else localStorage.removeItem(K)}catch(e){}}
function render(){var slug=get(),mine=null;cards.forEach(function(c){var on=c.getAttribute('data-sign')===slug;c.classList.toggle('mine',on);if(on)mine=c});
box.innerHTML='';
if(mine){var h=document.createElement('p');h.className='eyebrow';h.textContent='Το ζώδιό σου σήμερα';box.appendChild(h);
var c=mine.cloneNode(true);c.classList.add('my-sign-card');box.appendChild(c);
var b=document.createElement('button');b.type='button';b.className='btn-ghost';b.textContent='Άλλαξε ζώδιο';b.onclick=function(){set(null);render()};box.appendChild(b);}
else{var row=document.createElement('label');row.className='my-sign-row';row.appendChild(document.createTextNode('Διάλεξε το ζώδιό σου μία φορά και θα το βλέπεις πρώτο κάθε μέρα: '));
var sel=document.createElement('select');sel.innerHTML='<option value="">Το ζώδιό μου…</option>';cards.forEach(function(c){var o=document.createElement('option');o.value=c.getAttribute('data-sign');o.textContent=c.querySelector('strong').textContent;sel.appendChild(o)});
sel.onchange=function(){if(sel.value){set(sel.value);render()}};row.appendChild(sel);box.appendChild(row);}
box.hidden=false}
render()})();`;
const MY_SIGN_BTN_JS = `(function(){var K='zs-sign',b=document.querySelector('.my-sign-btn');if(!b)return;
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function draw(){var on=get()===b.getAttribute('data-sign');b.textContent=on?'★ Το ζώδιό μου':'☆ Αυτό είναι το ζώδιό μου';b.setAttribute('aria-pressed',on?'true':'false')}
b.hidden=false;draw();b.addEventListener('click',function(){try{if(get()===b.getAttribute('data-sign'))localStorage.removeItem(K);else localStorage.setItem(K,b.getAttribute('data-sign'))}catch(e){}draw()})})();`;

let HAS_PROFILES = false;
export const setProfilesAvailable = (v) => { HAS_PROFILES = v; };
const fmtWhen = (d) => `${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmtTime(d)}`;
const dots = (n) => `<span class="dots" role="img" aria-label="${n} από 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const retroPill = (b) => (b.retro ? ' <span class="pill" title="Ανάδρομος">R</span>' : '');
const signLink = (root, s) => `${root}zodia/${s.slug}/index.html`;
const pairSlug = (i, j) => (i <= j ? `${SIGNS[i].slug}-${SIGNS[j].slug}` : `${SIGNS[j].slug}-${SIGNS[i].slug}`);
const fem = (b) => b === 'venus' || b === 'moon';
// «7/11» για τίτλους
export const dm = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d}/${m}`; };


// Γεγονότα ουρανού στο διάστημα, με κατηγορία και στοιχεία για κάρτες
// cat: 'moon' (φάσεις Σελήνης), 'retro' (στάσεις: ανάδρομος/ορθός), 'ingress' (αλλαγή ζωδίου)
const cap = (x) => x[0].toUpperCase() + x.slice(1);
function upcomingEvents(from, days, allPhases = false) {
  const to = new Date(from.getTime() + days * 86400000);
  const ev = [];
  const phaseGlyph = { new: '●', first: '◐', full: '○', last: '◑' };
  for (const p of E.lunarPhases(from, to)) {
    const major = p.kind === 'new' || p.kind === 'full';
    if (!major && !allPhases) continue;
    ev.push({ date: p.date, cat: 'moon', kind: p.kind, sign: p.sign, deg: p.deg, glyph: phaseGlyph[p.kind],
      title: `${PHASE_NAMES[p.kind]} ${SIGNS[p.sign].inSign}`,
      text: `${glyph(phaseGlyph[p.kind])} ${PHASE_NAMES[p.kind]} ${SIGNS[p.sign].inSign}${major ? ` (${fmtDeg(p.deg)})` : ''}` });
  }
  for (const b of PLANETS) for (const st of E.stations(b, from, to)) {
    const word = st.kind === 'retrograde' ? (fem(b) ? 'ανάδρομη' : 'ανάδρομος') : (fem(b) ? 'ορθή' : 'ορθός');
    const t = `${cap(BODY_NAMES[b].nom)} γίνεται ${word} ${SIGNS[st.sign].inSign}`;
    ev.push({ date: st.date, cat: 'retro', kind: st.kind, body: b, sign: st.sign, deg: st.deg, glyph: BODY_NAMES[b].glyph, title: t, text: `${glyph(BODY_NAMES[b].glyph)} ${t}` });
  }
  for (const b of ['sun', ...PLANETS]) for (const i of E.ingresses(b, from, to)) {
    const t = `${cap(BODY_NAMES[b].nom)} μπαίνει ${SIGNS[i.sign].inSign}${i.retro ? ' (ανάδρομα)' : ''}`;
    ev.push({ date: i.date, cat: 'ingress', body: b, sign: i.sign, from: i.from, retro: i.retro, glyph: BODY_NAMES[b].glyph, title: t, text: `${glyph(BODY_NAMES[b].glyph)} ${t}` });
  }
  return ev.sort((a, b) => a.date - b.date);
}

// «Τι είναι» (υπολογισμός) και «Τι σημαίνει» (ερμηνεία) για κάθε κάρτα της Εφημερίδας
const PLANET_THEME = {
  sun: 'ταυτότητα και ζωτικότητα', mercury: 'επικοινωνία, συμβόλαια, ταξίδια και τεχνολογία', venus: 'σχέσεις, χρήματα και ομορφιά',
  mars: 'ενέργεια, δράση και συγκρούσεις', jupiter: 'ανάπτυξη, ευκαιρίες και πεποιθήσεις', saturn: 'ευθύνες, όρια και δομές',
  uranus: 'αλλαγές και ελευθερία', neptune: 'όνειρα, έμπνευση και ευαισθησία', pluto: 'βαθιές αλλαγές και δύναμη',
};
const PHASE_WHAT = {
  new: 'Η Σελήνη βρίσκεται ανάμεσα στη Γη και τον Ήλιο, οπότε δεν φαίνεται στον ουρανό.',
  first: 'Η Σελήνη έχει διανύσει το ένα τέταρτο του κύκλου της και φωτίζεται το μισό της δίσκου.',
  full: 'Η Σελήνη βρίσκεται ακριβώς απέναντι από τον Ήλιο, οπότε φωτίζεται όλος ο δίσκος της.',
  last: 'Η Σελήνη έχει διανύσει τα τρία τέταρτα του κύκλου της και φωτίζεται ξανά το μισό της δίσκου.',
};
const PHASE_MEANS = {
  new: 'Ώρα για νέα ξεκινήματα και προθέσεις',
  first: 'Ώρα για δράση και διορθώσεις σε ό,τι ξεκίνησε στη Νέα Σελήνη',
  full: 'Ώρα ολοκλήρωσης και ξεκαθαρίσματος',
  last: 'Ώρα να κλείσεις εκκρεμότητες πριν από τον επόμενο κύκλο',
};
const themeOf = (sign) => SIGNS[sign].keywords.slice(0, 3).join(', ');
function eventCard(e, root) {
  let what, means, links;
  const signLink = `<a href="${root}zodia/${SIGNS[e.sign].slug}/index.html">${SIGNS[e.sign].name}: η πρόβλεψη της ημέρας →</a>`;
  if (e.cat === 'moon') {
    what = PHASE_WHAT[e.kind];
    means = `${PHASE_MEANS[e.kind]}, με έμφαση στα θέματα ${SIGNS[e.sign].gen}: ${themeOf(e.sign)}.`;
    links = `${signLink} · <a href="${root}prosopiko/index.html">Πώς επηρεάζει τον χάρτη μου →</a>`;
  } else if (e.cat === 'retro') {
    what = e.kind === 'retrograde'
      ? `Από τη Γη, ${BODY_NAMES[e.body].nom} φαίνεται να σταματά και να αρχίζει να κινείται προς τα πίσω στον ζωδιακό. Είναι οπτικό φαινόμενο.`
      : `${cap(BODY_NAMES[e.body].nom)} σταματά τη φαινομενική πορεία προς τα πίσω και ξαναρχίζει να κινείται προς τα εμπρός.`;
    means = e.kind === 'retrograde'
      ? `Περίοδος αναθεώρησης σε θέματα όπως ${PLANET_THEME[e.body]}.`
      : `Όσα είχαν κολλήσει σε θέματα όπως ${PLANET_THEME[e.body]} αρχίζουν σιγά σιγά να κινούνται.`;
    links = `<a href="${root}anadromoi/index.html">Όλοι οι ανάδρομοι πλανήτες →</a>`;
  } else {
    what = `${cap(BODY_NAMES[e.body].nom)} περνά από ${SIGNS[e.from].acc} ${SIGNS[e.sign].inSign}${e.retro ? ', κινούμενος φαινομενικά προς τα πίσω' : ''}.`;
    means = e.body === 'sun'
      ? `Ξεκινά η περίοδος ${SIGNS[e.sign].gen}, με θέματα: ${themeOf(e.sign)}.`
      : `Τα θέματα του πλανήτη (${PLANET_THEME[e.body]}) χρωματίζονται από το ύφος ${SIGNS[e.sign].gen}: ${themeOf(e.sign)}.`;
    links = signLink;
  }
  const catName = { moon: 'Φάσεις Σελήνης', retro: 'Ανάδρομοι', ingress: 'Αλλαγές ζωδίου' }[e.cat];
  const degText = e.deg != null ? ` · ${fmtDeg(e.deg)} ${SIGNS[e.sign].gen}` : '';
  return `<article class="ev-card cat-${e.cat}" data-cat="${e.cat}">
  <p class="ev-when num">${fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${fmtTime(e.date)}</p>
  <p><span class="ev-tag">${catName}</span></p>
  <h3>${glyph(e.glyph)} ${e.title}<span class="muted ev-deg">${degText}</span></h3>
  <p><strong>Τι είναι:</strong> ${what}</p>
  <p><strong>Τι σημαίνει αστρολογικά:</strong> ${means}</p>
  <p class="ev-links">${links}</p>
</article>`;
}

function moonFacts(sky) {
  const m = sky.pos.moon;
  const phase = (() => {
    const e = E.elongation(sky.noon);
    if (e < 10 || e > 350) return 'Νέα Σελήνη';
    if (e < 80) return 'Αύξων μηνίσκος';
    if (e < 100) return 'Πρώτο τέταρτο';
    if (e < 170) return 'Αύξουσα Σελήνη';
    if (e < 190) return 'Πανσέληνος';
    if (e < 260) return 'Φθίνουσα Σελήνη';
    if (e < 280) return 'Τελευταίο τέταρτο';
    return 'Φθίνων μηνίσκος';
  })();
  return { m, phase, lit: Math.round(sky.illumination * 100) };
}

function ratingsHtml(r) {
  return `<div class="ratings"><span class="rating r-love">Αγάπη ${dots(r.love)}</span><span class="rating r-work">Δουλειά ${dots(r.work)}</span><span class="rating r-mood">Διάθεση ${dots(r.mood)}</span></div>`;
}

// ── Αρχική ───────────────────────────────────────────────────────────────
export function homePage(sky, skyTomorrow) {
  const path = 'index.html';
  const root = '';
  const { m, phase, lit } = moonFacts(sky);
  const retros = PLANETS.filter((b) => sky.pos[b].retro);
  const events = upcomingEvents(sky.start, 30).slice(0, 10);
  const cards = SIGNS.map((s, i) => {
    const h = horoscopeFor(i, sky);
    // Μία πρόταση της ημέρας σε κάθε κάρτα: η αρχική έχει έτσι πραγματικό κείμενο για το «ζώδια σήμερα»
    const ed = dailyEditorial(sky.iso, s.slug);
    const line = ed ? firstSentence(ed.general[0]) : h.paras[0].split(/(?<=[.!;])\s/)[0].trim();
    return `<a class="sign-card el-${s.element}" data-sign="${s.slug}" href="${signLink(root, s)}">${glyph(s.symbol)}<strong>${s.name}</strong><small>${s.dates}</small><span></span>${ratingsHtml(h.ratings)}<p class="card-line">${esc(line)}</p></a>`;
  }).join('');
  const content = `
<section class="split night">
  <div class="stack-lg">
    <div class="stack">
      <p class="eyebrow">${esc(fmtIsoLong(sky.iso))}</p>
      <h1>Ζώδια σήμερα: ημερήσιες προβλέψεις</h1>
      <p>Διάλεξε το ζώδιό σου για σήμερα και αύριο ή δες τις εβδομαδιαίες και μηνιαίες προβλέψεις. Οι ώρες των αστρονομικών γεγονότων αναφέρονται στην Ελλάδα.</p>
      <a class="btn" href="#zodia">Διάλεξε το ζώδιό σου</a>
      <h2>Ο ουρανός σήμερα</h2>
      <p class="lede">Η Σελήνη βρίσκεται ${SIGNS[m.sign].inSign}${sky.moonIngress ? ` και στις ${fmtTime(sky.moonIngress.date)} περνά ${SIGNS[sky.moonIngress.sign].inSign}` : ''}. ${retros.length ? `Ανάδρομοι: ${retros.map((b) => BODY_NAMES[b].short).join(', ')}.` : 'Κανένας πλανήτης δεν είναι ανάδρομος.'}</p>
    </div>
    <dl class="facts">
      <div><dt>Ήλιος</dt><dd>${glyph('☉')} ${fmtDeg(sky.pos.sun.deg)} ${SIGNS[sky.pos.sun.sign].name}</dd></div>
      <div><dt>Σελήνη</dt><dd>${glyph('☽')} ${fmtDeg(m.deg)} ${SIGNS[m.sign].name}</dd></div>
      <div><dt>Φάση</dt><dd>${phase} · φωτισμένη κατά <span class="num">${lit}%</span></dd></div>
      <div><dt>Ανάδρομοι</dt><dd>${retros.length ? retros.map((b) => `${glyph(BODY_NAMES[b].glyph)} ${BODY_NAMES[b].short}`).join(', ') : '—'}</dd></div>
    </dl>
    <p class="muted" style="font-size:.85rem">Θέσεις για τις 12:00 ώρα Αθήνας. <a href="ouranos/index.html">Όλες οι θέσεις και οι όψεις</a></p>
  </div>
  ${wheelSvg(sky.pos)}
</section>
${adSlot()}
<section class="stack-lg">
  <div class="stack"><h2 id="zodia">Διάλεξε το ζώδιό σου</h2><p class="muted">Διάλεξε το ζώδιό σου για την πρόβλεψη της ημέρας και της αυριανής. Νέο: <a href="zodia-${FEATURED_YEAR}/index.html">οι ετήσιες προβλέψεις για το ${FEATURED_YEAR}</a>.</p>
  <p class="chips"><a class="chip" href="zodia-simera/${sky.iso}/index.html">Όλα τα ζώδια σε μία σελίδα</a><a class="chip" href="zodia-avrio/index.html">Ζώδια αύριο ${dm(skyTomorrow.iso)}</a><a class="chip" href="taro/index.html">Ταρώ ημέρας</a><a class="chip" href="zodia-simera/index.html">Αρχείο</a></p></div>
  <div id="my-sign" class="my-sign" aria-live="polite" hidden></div>
  <div class="signs">${cards}</div>
</section>
<script>${MY_SIGN_HOME_JS}</script>
<section class="stack"><h2>Εργαλεία και προβλέψεις</h2><div class="chips">${[
    ['ti-zodio-eimai', 'Τι ζώδιο είμαι;'], ['oroskopos', 'Ο ωροσκόπος μου'], ['selinako-zodio', 'Σεληνιακό ζώδιο'], ['afroditi-zodio', 'Αφροδίτη'], ['aris-zodio', 'Άρης'], ['xartis', 'Γενέθλιος χάρτης'], ['synastria', 'Συναστρία και Χάρτης Σχέσης'],
    [`zodia-${FEATURED_YEAR}`, `Ζώδια ${FEATURED_YEAR}`], ['evdomadiaia', 'Εβδομαδιαίες προβλέψεις'], ['miniaia', 'Μηνιαίες προβλέψεις'],
    ['panselinoi', 'Πανσέληνοι'], [`ekleipseis-${FEATURED_YEAR}`, `Εκλείψεις ${FEATURED_YEAR}`], ['genethlia', 'Γεννημένοι μέρα προς μέρα'], ['taro', 'Ταρώ ημέρας'], ['taro/nai-i-oxi', 'Ταρώ Ναι ή Όχι'], ['kouiz/poio-zodio-eisai', 'Κουίζ: Ποιο ζώδιο είσαι;'], [`anadromos-ermis-${FEATURED_YEAR}`, `Ανάδρομος Ερμής ${FEATURED_YEAR}`], ['kinezika-zodia', 'Κινέζικο ωροσκόπιο'], ['arithmologia', 'Αριθμολογία'],
  ].map(([h, l]) => `<a class="chip" href="${h}/index.html">${l}</a>`).join('')}</div></section>
${latestPostsHtml(root)}
${followBox()}
${newsletterBox()}
<section class="stack-lg">
  <h2>Επόμενες 30 ημέρες</h2>
  <div class="table-wrap"><table><thead><tr><th>Πότε</th><th>Γεγονός</th></tr></thead><tbody>
  ${events.map((e) => `<tr><td class="num" style="white-space:nowrap">${fmtWhen(e.date)}</td><td>${e.text}</td></tr>`).join('')}
  </tbody></table></div>
</section>`;
  const description = `Ζώδια σήμερα ${fmtIsoLong(sky.iso)}: ημερήσιες προβλέψεις για τα 12 ζώδια από τις πραγματικές θέσεις των πλανητών. Σελήνη ${SIGNS[m.sign].inSign}, φάση και ανάδρομοι.`;
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${config.siteUrl}/#site`, name: config.siteName, alternateName: 'zodiasimera.com', url: `${config.siteUrl}/`, inLanguage: 'el', publisher: { '@id': `${config.siteUrl}/#org` } },
    { '@context': 'https://schema.org', ...ORG_LD() },
  ];
  return { path, ...page({ path, title: `Ζώδια σήμερα ${dm(sky.iso)}: Προβλέψεις για τα 12 ζώδια`, titleExact: true, description, content, jsonLd }) };
}

// ── Σελίδα ζωδίου ────────────────────────────────────────────────────────
export function signPage(i, sky, skyTomorrow) {
  const s = SIGNS[i];
  const path = `zodia/${s.slug}/index.html`;
  const root = '../../';
  const today = horoscopeFor(i, sky);
  const tomorrow = horoscopeFor(i, skyTomorrow);
  // τα κείμενα είναι γραμμένα για «σήμερα»· για την αυριανή πρόβλεψη αλλάζει η λέξη
  const toTomorrow = (t) => t.replaceAll('Σήμερα', 'Αύριο').replaceAll('σήμερα', 'αύριο');
  tomorrow.paras = tomorrow.paras.map(toTomorrow);
  tomorrow.advice = toTomorrow(tomorrow.advice);
  const edToday = dailyEditorial(sky.iso, s.slug);
  const edTomorrow = dailyEditorial(skyTomorrow.iso, s.slug);
  // Γραμμένο κείμενο της ημέρας (αν υπάρχει) σε τρεις ενότητες· αλλιώς τα αυτόματα κείμενα
  const reading = (h, ed, when) => ed
    ? `<div class="reading"><h3>Γενικά</h3>${ed.general.map((p) => `<p>${esc(p)}</p>`).join('')}
<h3>${s.name} ${when} στα αισθηματικά</h3><p>${esc(ed.love)}</p>
<h3>${s.name} ${when} στα επαγγελματικά και οικονομικά</h3><p>${esc(ed.work)}</p></div>`
    : `<div class="reading">${h.paras.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="advice">${esc(h.advice)}</p></div>`;
  const day = (h, label, iso, ed) => `
<article class="panel stack-lg" id="${label === 'Σήμερα' ? 'simera' : 'avrio'}">
  <div class="day-head"><h2>${label}</h2><span class="muted">${esc(fmtIsoLong(iso))}</span></div>
  ${ratingsHtml(h.ratings)}
  ${reading(h, ed, label === 'Σήμερα' ? 'σήμερα' : 'αύριο')}
  ${luckHtml(luckFor(i, iso, h.ratings))}
</article>`;
  // «Σήμερα με κάθε ζώδιο»: συμβατότητα των ζωδίων στην αγάπη + η σημερινή βαθμολογία αγάπης του άλλου ζωδίου
  const withScore = SIGNS.map((o, j) => ({ j, v: compatScores(i, j).love + horoscopeFor(j, sky).ratings.love * 0.8 })).filter((x) => x.j !== i)
    .sort((a, b) => b.v - a.v || a.j - b.j);
  const chip = ({ j }) => `<a class="chip" href="${root}symvatotita/${pairSlug(i, j)}/index.html">${glyph(SIGNS[j].symbol)} ${SIGNS[j].name}</a>`;
  const withToday = `<section class="stack" id="me-kathe-zodio"><h2>${s.name} σήμερα με κάθε ζώδιο</h2>
<p><strong>Ταιριάζεις πιο εύκολα σήμερα με:</strong></p><div class="chips">${withScore.slice(0, 3).map(chip).join('')}</div>
<p><strong>Θέλει λίγη υπομονή σήμερα με:</strong></p><div class="chips">${withScore.slice(-2).map(chip).join('')}</div>
<p class="muted" style="font-size:.85rem">Από τη συμβατότητα των ζωδίων στην αγάπη και τη σημερινή διάθεση κάθε ζωδίου στον έρωτα. Πάτα ένα ζώδιο για την πλήρη ανάλυση.</p></section>`;
  const others = SIGNS.map((o, j) => `<a class="chip" href="${root}symvatotita/${pairSlug(i, j)}/index.html">${glyph(o.symbol)} ${o.name}</a>`).join('');
  const products = (config.products[s.slug] || []);
  const trail = [['Ζώδια Σήμερα', 'index.html'], [`${s.name} σήμερα`, path]];
  const content = `
${crumbs(trail, root)}
<section class="hero-sign el-${s.element}">${glyph(s.symbol)}<h1>${s.name} σήμερα <span class="h1-date">${dm(sky.iso)}</span></h1><p class="muted">${s.dates} · ${ELEMENTS[s.element].name} · ${MODALITIES[s.modality].name} · Κυβερνήτης: ${BODY_NAMES[s.ruler].short}</p><p><button type="button" class="btn-ghost my-sign-btn" data-sign="${s.slug}" aria-pressed="false" hidden>☆ Αυτό είναι το ζώδιό μου</button></p></section>
<script>${MY_SIGN_BTN_JS}</script>
<nav class="chips" aria-label="Προβλέψεις ${s.gen}"><a class="chip" href="#simera">Σήμερα</a><a class="chip" href="#me-kathe-zodio">Με κάθε ζώδιο</a><a class="chip" href="#avrio">Αύριο</a><a class="chip" href="#xaraktiristika">Χαρακτηριστικά</a><a class="chip" href="${root}zodia/${s.slug}/evdomada/index.html">Εβδομάδα</a><a class="chip" href="${root}zodia/${s.slug}/minas/index.html">Μήνας</a><a class="chip" href="${root}zodia-${FEATURED_YEAR}/${s.slug}/index.html">${FEATURED_YEAR}</a></nav>
${day(today, 'Σήμερα', sky.iso, edToday)}
${withToday}
${adSlot()}
${day(tomorrow, 'Αύριο', skyTomorrow.iso, edTomorrow)}
<p class="chips"><a class="chip" href="${root}zodia-simera/${sky.iso}/index.html">Όλα τα ζώδια σήμερα ${dm(sky.iso)}</a><a class="chip" href="${root}zodia-avrio/index.html">Ζώδια αύριο</a><a class="chip" href="${root}taro/index.html">Ταρώ ημέρας</a><a class="chip" href="${root}zodia-simera/index.html">Αρχείο προβλέψεων</a></p>
<section class="stack-lg">
  <h2 id="xaraktiristika">Ο χαρακτήρας ${s.gen}</h2>
  <div class="reading"><p>${esc(s.intro)}</p></div>
  <div class="split">
    <div class="stack"><h3>Στον έρωτα</h3><p>${esc(s.love)}</p>${HAS_PROFILES ? `<p><a href="${root}zodia/${s.slug}/erotas/index.html">${s.name} στον έρωτα</a> · <a href="${root}zodia/${s.slug}/gynaika/index.html">Η γυναίκα ${({ didymoi: 'Δίδυμος', ichthyes: 'Ιχθύς' })[s.slug] || s.name}</a> · <a href="${root}zodia/${s.slug}/antras/index.html">Ο άντρας ${({ didymoi: 'Δίδυμος', ichthyes: 'Ιχθύς' })[s.slug] || s.name}</a></p>` : ''}</div>
    <div class="stack"><h3>Στη δουλειά</h3><p>${esc(s.work)}</p></div>
  </div>
  <div class="split">
    <div class="stack"><h3>Δυνατά σημεία</h3><ul class="plain">${s.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="stack"><h3>Προκλήσεις</h3><ul class="plain">${s.challenges.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </div>
</section>
<section class="stack">
  <h2>Γεννημένοι ${s.inSign} μέρα προς μέρα</h2>
  <div class="chips">${signBirthdays(i).map(([m, d, label]) => `<a class="chip" href="${root}${bdayPath(m, d)}">${label}</a>`).join('')}</div>
</section>
${products.length ? `<section class="stack"><h2>Για ${s.acc}</h2><ul class="plain">${products.map((p) => `<li><a href="${esc(p.url)}" rel="sponsored noopener" target="_blank">${esc(p.title)}</a>${p.note ? ` · <span class="muted">${esc(p.note)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}
${followBox()}
${newsletterBox(s.slug)}
<section class="stack">
  <h2>Συμβατότητα ${s.gen}</h2>
  <div class="chips">${others}</div>
</section>`;
  const first = edToday ? firstSentence(edToday.general[0]).replace(/[.!;]$/, '') : today.paras[0].split('. ')[0];
  const title = `${s.name} σήμερα ${dm(sky.iso)}: ημερήσια πρόβλεψη`;
  const description = `${s.name} σήμερα, ${fmtIsoLong(sky.iso)}: ${first}.`;
  const image = ogImage(s.slug);
  const jsonLd = [articleLd({ path, headline: title, description, modified: sky.iso, image }), breadcrumbLd(trail)];
  return { path, ...page({ path, title, description, content, image, ogType: 'article', jsonLd }) };
}

// ── Ο ουρανός (θέσεις & όψεις) ───────────────────────────────────────────
export function skyPage(sky) {
  const path = 'ouranos/index.html';
  const rows = ALL.map((b) => {
    const p = sky.pos[b];
    return `<tr><td>${glyph(BODY_NAMES[b].glyph)} ${BODY_NAMES[b].short}</td><td>${glyph(SIGNS[p.sign].symbol)} ${SIGNS[p.sign].name}</td><td class="num">${fmtDeg(p.deg)}</td><td class="num">${p.speed >= 0 ? '+' : '−'}${Math.abs(p.speed).toFixed(3)}°</td><td>${b === 'node' ? '<span class="muted">πάντα ανάδρομος</span>' : p.retro ? '<span class="pill">Ανάδρομος</span>' : ''}</td></tr>`;
  }).join('');
  const asps = E.aspectsBetween(sky.pos, ['sun', ...PLANETS], 0.75)
    .map((a) => `<tr><td>${glyph(BODY_NAMES[a.a].glyph)} ${BODY_NAMES[a.a].short}</td><td>${glyph(ASPECT_NAMES[a.aspect].glyph)} ${ASPECT_NAMES[a.aspect].name}</td><td>${glyph(BODY_NAMES[a.b].glyph)} ${BODY_NAMES[a.b].short}</td><td class="num">${fmtDeg(a.orb)}</td></tr>`).join('');
  const content = `
<section class="stack"><p class="eyebrow">${esc(fmtIsoLong(sky.iso))} · 12:00 ώρα Αθήνας</p><h1>Οι θέσεις των πλανητών σήμερα</h1>
<p class="lede">Τροπικός ζωδιακός, γεωκεντρικές θέσεις. Η ημερήσια κίνηση δείχνει πόσες μοίρες διανύει κάθε σώμα σε 24 ώρες· όταν είναι αρνητική, ο πλανήτης είναι ανάδρομος.</p></section>
<section class="split">
  <div class="table-wrap"><table><thead><tr><th>Σώμα</th><th>Ζώδιο</th><th>Μοίρες</th><th>Κίνηση/ημέρα</th><th><span class="sr-only">Κατεύθυνση</span></th></tr></thead><tbody>${rows}</tbody></table></div>
  ${wheelSvg(sky.pos)}
</section>
${adSlot()}
<section class="stack-lg"><h2>Όψεις μεταξύ πλανητών</h2>
<div class="table-wrap"><table><thead><tr><th>Πλανήτης</th><th>Όψη</th><th>Πλανήτης</th><th>Απόκλιση</th></tr></thead><tbody>${asps || '<tr><td colspan="4" class="muted">Καμία κύρια όψη σε στενή απόκλιση.</td></tr>'}</tbody></table></div>
<p class="muted">Η απόκλιση δείχνει πόσο απέχει η όψη από το ακριβές. Όσο μικρότερη, τόσο πιο ισχυρή θεωρείται.</p></section>`;
  return { path, ...page({ path, title: 'Θέσεις πλανητών σήμερα', description: `Οι θέσεις του Ήλιου, της Σελήνης και των πλανητών σήμερα, ${fmtIsoLong(sky.iso)}, με μοίρες, ανάδρομους και όψεις.`, content }) };
}

// ── Σελήνη: ημερολόγιο φάσεων ────────────────────────────────────────────
export function moonPage(sky) {
  const path = 'selini/index.html';
  const from = sky.start, to = new Date(from.getTime() + 380 * 86400000);
  const phases = E.lunarPhases(from, to);
  const { m, phase, lit } = moonFacts(sky);
  const nextFull = phases.find((p) => p.kind === 'full');
  const nextNew = phases.find((p) => p.kind === 'new');
  const rows = phases.map((p) => `<tr${p.kind === 'new' || p.kind === 'full' ? '' : ' class="muted"'}><td class="num" style="white-space:nowrap">${fmtDate(p.date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</td><td class="num">${fmtTime(p.date)}</td><td>${PHASE_NAMES[p.kind]}</td><td>${glyph(SIGNS[p.sign].symbol)} ${SIGNS[p.sign].name} ${fmtDeg(p.deg)}</td></tr>`).join('');
  const content = `
<section class="stack"><p class="eyebrow">Ημερολόγιο Σελήνης</p><h1>Φάσεις της Σελήνης</h1>
<p class="lede">Σήμερα η Σελήνη είναι ${SIGNS[m.sign].inSign}, ${phase.toLowerCase()}, φωτισμένη κατά ${lit}%. Επόμενη Πανσέληνος: ${fmtWhen(nextFull.date)} ${SIGNS[nextFull.sign].inSign}. Επόμενη Νέα Σελήνη: ${fmtWhen(nextNew.date)} ${SIGNS[nextNew.sign].inSign}.</p></section>
${adSlot()}
<p><a class="btn-ghost" href="../panselinoi/index.html">Όλες οι Πανσέληνοι με ημερομηνίες και τι σημαίνουν</a></p>
<section class="stack-lg"><h2>Οι επόμενοι 12 μήνες</h2>
<div class="table-wrap"><table><thead><tr><th>Ημερομηνία</th><th>Ώρα</th><th>Φάση</th><th>Ζώδιο</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="muted">Ώρες Ελλάδας. Η Νέα Σελήνη ευνοεί τα ξεκινήματα και η Πανσέληνος την ολοκλήρωση και το ξεκαθάρισμα.</p></section>`;
  return { path, ...page({ path, title: 'Πανσέληνος και Νέα Σελήνη: ημερολόγιο', description: `Πότε είναι η επόμενη Πανσέληνος: ${fmtWhen(nextFull.date)} ${SIGNS[nextFull.sign].inSign}. Όλες οι φάσεις της Σελήνης για τους επόμενους 12 μήνες σε ώρα Ελλάδας.`, content }) };
}

// ── Ανάδρομοι πλανήτες ───────────────────────────────────────────────────
export function retroPage(sky) {
  const path = 'anadromoi/index.html';
  const year = +sky.iso.slice(0, 4);
  const from = new Date(Date.UTC(year - 1, 9, 1)), to = new Date(Date.UTC(year + 2, 0, 1));
  const sections = PLANETS.map((b) => {
    const st = E.stations(b, from, to);
    const periods = [];
    for (let k = 0; k < st.length; k++) {
      if (st[k].kind === 'retrograde') periods.push({ start: st[k], end: st[k + 1] && st[k + 1].kind === 'direct' ? st[k + 1] : null });
    }
    const relevant = periods.filter((p) => (p.end ? p.end.date : to) >= new Date(Date.UTC(year, 0, 1)));
    if (!relevant.length) return '';
    return `<tr><th scope="rowgroup" colspan="3" style="padding-top:18px">${glyph(BODY_NAMES[b].glyph)} ${BODY_NAMES[b].short}${sky.pos[b].retro ? ' <span class="pill">Ανάδρομος τώρα</span>' : ''}</th></tr>${relevant.map((p) => `<tr><td class="num">${fmtDate(p.start.date)}</td><td class="num">${p.end ? fmtDate(p.end.date) : '—'}</td><td>${fmtDeg(p.start.deg)} ${SIGNS[p.start.sign].name} → ${p.end ? `${fmtDeg(p.end.deg)} ${SIGNS[p.end.sign].name}` : ''}</td></tr>`).join('')}`;
  }).join('');
  const now = PLANETS.filter((b) => sky.pos[b].retro);
  const content = `
<section class="stack"><p class="eyebrow">${year}–${year + 1}</p><h1>Ανάδρομοι πλανήτες</h1>
<p class="lede">Ένας πλανήτης λέγεται ανάδρομος όταν, όπως φαίνεται από τη Γη, μοιάζει να κινείται προς τα πίσω στον ζωδιακό. Στην αστρολογία οι περίοδοι αυτές θεωρούνται κατάλληλες για αναθεώρηση. ${now.length ? `Σήμερα ανάδρομοι είναι: ${now.map((b) => BODY_NAMES[b].short).join(', ')}.` : ''}</p><p><a class="btn-ghost" href="../anadromos-ermis-${new Date().getUTCMonth() >= 9 ? new Date().getUTCFullYear() + 1 : new Date().getUTCFullYear()}/index.html">Ανάδρομος Ερμής ${new Date().getUTCMonth() >= 9 ? new Date().getUTCFullYear() + 1 : new Date().getUTCFullYear()}: ημερομηνίες και σκιές</a></p></section>
${adSlot()}
<section class="stack-lg"><div class="table-wrap"><table><thead><tr><th>Ανάδρομος από</th><th>Ορθή φορά από</th><th>Από → Έως</th></tr></thead><tbody>${sections}</tbody></table></div>
<p class="muted">Ημερομηνίες σε ώρα Ελλάδας. Ο ανάδρομος Ερμής, τρεις φορές τον χρόνο, συνδέεται με καθυστερήσεις στην επικοινωνία, τα ταξίδια και την τεχνολογία.</p></section>`;
  return { path, ...page({ path, title: `Ανάδρομος Ερμής ${year} και ανάδρομοι πλανήτες`, description: `Πότε είναι ο ανάδρομος Ερμής ${year} και ${year + 1}; Ημερομηνίες και μοίρες για όλους τους ανάδρομους πλανήτες σε ώρα Ελλάδας.`, content }) };
}

// ── Συμβατότητα ──────────────────────────────────────────────────────────
export function compatScores(i, j) {
  const k = Math.min(Math.abs(i - j), 12 - Math.abs(i - j));
  return { k, ...C.DISTANCE[k].scores };
}

export function compatIndexPage() {
  const path = 'symvatotita/index.html';
  const root = '../';
  const head = `<tr><th></th>${SIGNS.map((s) => `<th title="${s.name}">${glyph(s.symbol)}</th>`).join('')}</tr>`;
  const body = SIGNS.map((a, i) => `<tr><th style="text-align:left;white-space:nowrap">${glyph(a.symbol)} ${a.name}</th>${SIGNS.map((b, j) => {
    const sc = compatScores(i, j);
    return `<td><a href="${pairSlug(i, j)}/index.html" title="${a.name} και ${b.name}: αγάπη ${sc.love}/5"><span class="score num">${sc.love}</span></a></td>`;
  }).join('')}</tr>`).join('');
  const content = `
<section class="stack"><p class="eyebrow">Ζώδια και σχέσεις</p><h1>Συμβατότητα ζωδίων</h1>
<p class="lede">Η συμβατότητα βασίζεται στην παραδοσιακή γεωμετρία του ζωδιακού: στην απόσταση των δύο ζωδίων, στο στοιχείο και στην ποιότητά τους. Ο αριθμός είναι η βαθμολογία στην αγάπη από 1 έως 5. Πάτησε έναν συνδυασμό για την ανάλυση.</p></section>
<section class="compat-grid"><table><thead>${head}</thead><tbody>${body}</tbody></table></section>
${adSlot()}
<section class="stack"><h2>Όλα τα ζώδια</h2><div class="chips">${SIGNS.map((s) => `<a class="chip" href="${root}zodia/${s.slug}/index.html">${glyph(s.symbol)} ${s.name}</a>`).join('')}</div></section>`;
  return { path, ...page({ path, title: 'Συμβατότητα ζωδίων', description: 'Ποια ζώδια ταιριάζουν; Πίνακας συμβατότητας για όλους τους 78 συνδυασμούς ζωδίων στην αγάπη, τη φιλία και τη δουλειά.', content }) };
}

export function compatPairPage(i, j) {
  const a = SIGNS[i], b = SIGNS[j];
  const slug = pairSlug(i, j);
  const path = `symvatotita/${slug}/index.html`;
  const root = '../../';
  const sc = compatScores(i, j);
  const el = [a.element, b.element].sort().join('-');
  const mo = (() => { const order = ['cardinal', 'fixed', 'mutable']; return [a.modality, b.modality].sort((x, y) => order.indexOf(x) - order.indexOf(y)).join('-'); })();
  const same = i === j;
  const title = same ? `${a.name} και ${a.name}` : `${a.name} και ${b.name}`;
  const rulers = same
    ? `Και οι δύο έχουν κυβερνήτη ${BODY_NAMES[a.ruler].acc}, οπότε μοιράζονται τον ίδιο τρόπο να κινούνται στη ζωή.`
    : a.ruler === b.ruler
      ? `Και τα δύο ζώδια κυβερνώνται από ${BODY_NAMES[a.ruler].acc}, κάτι που τους δίνει μια κοινή βάση παρά τις διαφορές.`
      : `${BODY_NAMES[a.ruler].nom[0].toUpperCase() + BODY_NAMES[a.ruler].nom.slice(1)} ${a.gen} συναντά ${BODY_NAMES[b.ruler].acc} ${b.gen}: δύο διαφορετικές ενέργειες που, όταν συνεργάζονται, συμπληρώνουν η μία την άλλη.`;
  const content = `
<section class="stack"><p class="eyebrow">Συμβατότητα · ${C.DISTANCE[sc.k].title}</p>
<h1>${glyph(a.symbol)} ${title} ${glyph(b.symbol)}</h1>
<div class="ratings"><span class="rating">Αγάπη ${dots(sc.love)}</span><span class="rating">Φιλία ${dots(sc.friendship)}</span><span class="rating">Δουλειά ${dots(sc.work)}</span></div></section>
<section class="reading">
<p>${esc(C.DISTANCE[sc.k].text)}</p>
<h2>Τα στοιχεία: ${ELEMENTS[a.element].name}${same || a.element === b.element ? '' : ` και ${ELEMENTS[b.element].name}`}</h2>
<p>${esc(C.ELEMENT_PAIR[el])}</p>
<h2>Οι ποιότητες</h2>
<p>${esc(C.MODALITY_PAIR[mo])}</p>
<h2>Οι κυβερνήτες</h2>
<p>${esc(rulers)}</p>
</section>
${adSlot()}
<section class="split">
  <div class="stack"><h3><a href="${root}zodia/${a.slug}/index.html">${a.name}</a></h3><p class="muted">${a.dates}</p><p>${esc(a.love)}</p></div>
  ${same ? '' : `<div class="stack"><h3><a href="${root}zodia/${b.slug}/index.html">${b.name}</a></h3><p class="muted">${b.dates}</p><p>${esc(b.love)}</p></div>`}
</section>
<p><a href="${root}synastria/index.html">Σύγκρινε τους δύο γενέθλιους χάρτες στη δωρεάν συναστρία</a>. Η σύγκριση ηλιακών ζωδίων είναι μια γενική αστρολογική προσέγγιση· οι βαθμολογίες δεν είναι πιθανότητες επιτυχίας μιας σχέσης.</p>
<p><a href="../index.html">Όλοι οι συνδυασμοί ζωδίων</a></p>`;
  return { path, ...page({ path, title: `${title}: συμβατότητα`, description: `Ταιριάζουν ${title.replace(' και ', ' με ')}; Συμβατότητα στην αγάπη (${sc.love}/5), τη φιλία και τη δουλειά.`, content }) };
}

export function aboutPage() {
  const path = 'sxetika/index.html';
  const root = '../';
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Σχετικά', path]];
  const content = `
${crumbs(trail, root)}
<section class="stack"><p class="eyebrow">Πώς δουλεύουμε</p><h1>Σχετικά με το Ζώδια Σήμερα</h1>
<p class="lede">Το Ζώδια Σήμερα γράφει ημερήσιες προβλέψεις για τα 12 ζώδια ξεκινώντας από αυτό που πραγματικά συμβαίνει στον ουρανό: πού βρίσκονται σήμερα ο Ήλιος, η Σελήνη και οι πλανήτες, ποιοι είναι ανάδρομοι και ποιες όψεις σχηματίζουν.</p></section>
<section class="split">
  <div class="panel stack">
    <h2>Οι υπολογισμοί</h2>
    <p>Κάθε βράδυ, λίγο μετά τα μεσάνυχτα, υπολογίζουμε τις θέσεις για την ώρα Αθήνας με το Astronomy Engine, μια ανοιχτή αστρονομική βιβλιοθήκη που βασίζεται στα μοντέλα VSOP87 και στο NOVAS του US Naval Observatory, με ακρίβεια περίπου ενός λεπτού της μοίρας.</p>
    <p>Οι φάσεις της Σελήνης ελέγχθηκαν με τα επίσημα στοιχεία του US Naval Observatory για το 2026, με απόκλιση περίπου ενός λεπτού. Από τους ίδιους υπολογισμούς βγαίνουν οι ανάδρομοι πλανήτες, οι αλλαγές ζωδίου, οι Πανσέληνοι και οι εκλείψεις.</p>
  </div>
  <div class="panel stack">
    <h2>Οι προβλέψεις</h2>
    <p>Οι ημερήσιες προβλέψεις στηρίζονται στους ηλιακούς οίκους: το ζώδιό σου θεωρείται πρώτος οίκος και κάθε επόμενο ζώδιο ο επόμενος. Όταν η Σελήνη ή ένας πλανήτης περνά από έναν οίκο, ενεργοποιεί τον αντίστοιχο τομέα της ζωής.</p>
    <p>Τα κείμενα είναι γραμμένα από εμάς στα ελληνικά, για κάθε θέση της Σελήνης, κάθε ανάδρομο πλανήτη και κάθε όψη, και συνδυάζονται κάθε μέρα ανάλογα με τον ουρανό. Οι βαθμολογίες για αγάπη, δουλειά και διάθεση προκύπτουν από τις όψεις της Σελήνης προς την Αφροδίτη, τον Ερμή, τον Δία, τον Κρόνο και τον Άρη.</p>
  </div>
</section>
<section class="stack">
  <h2>Τι θα βρεις εδώ</h2>
  <ul class="plain">
    <li><a href="${root}index.html">Ζώδια σήμερα</a>, <a href="${root}zodia-avrio/index.html">ζώδια αύριο</a>, <a href="${root}evdomadiaia/index.html">εβδομαδιαίες</a> και <a href="${root}miniaia/index.html">μηνιαίες</a> προβλέψεις, και <a href="${root}zodia-simera/index.html">αρχείο</a> όλων των ημερών</li>
    <li>Δωρεάν <a href="${root}xartis/index.html">γενέθλιος χάρτης</a>, <a href="${root}oroskopos/index.html">ωροσκόπος</a>, <a href="${root}prosopiko/index.html">προσωπικό ωροσκόπιο</a> και <a href="${root}synastria/index.html">συναστρία</a>, που υπολογίζονται στον browser σου: η ημερομηνία και η ώρα γέννησης δεν στέλνονται πουθενά</li>
    <li><a href="${root}efimerida/index.html">Εφημερίδα πλανητών</a>, <a href="${root}selini/index.html">ημερολόγιο Σελήνης</a>, <a href="${root}anadromoi/index.html">ανάδρομοι πλανήτες</a> και <a href="${root}ekleipseis-${FEATURED_YEAR}/index.html">εκλείψεις</a></li>
    <li><a href="${root}genethlia/index.html">Γεννημένοι μέρα προς μέρα</a>, <a href="${root}symvatotita/index.html">συμβατότητα ζωδίων</a>, <a href="${root}kinezika-zodia/index.html">κινέζικα ζώδια</a>, <a href="${root}arithmologia/index.html">αριθμολογία</a> και <a href="${root}taro/index.html">ταρώ ημέρας</a></li>
  </ul>
  <p>Αν ανοίγεις γενέθλιο χάρτη πρώτη φορά, δες τον οδηγό <a href="${root}odigos/pos-diavazo-genethlio-xarti/index.html">Πώς διαβάζω τον γενέθλιο χάρτη μου;</a></p>
</section>
<section class="panel stack">
  <h2>Ποιοι είμαστε</h2>
  <p>Το Ζώδια Σήμερα ανήκει στην ${esc(config.company.name)}, ${esc(config.company.address)}. Για σχόλια, διορθώσεις ή συνεργασίες γράψε μας στο <a href="mailto:${esc(config.company.email)}">${esc(config.company.email)}</a> ή από τη σελίδα <a href="${root}epikoinonia/index.html">επικοινωνίας</a>.</p>
  <p class="muted">Η αστρολογία δεν είναι επιστήμη. Οι προβλέψεις του site έχουν ψυχαγωγικό χαρακτήρα και δεν υποκαθιστούν επαγγελματικές συμβουλές για υγεία, οικονομικά ή νομικά θέματα.</p>
</section>`;
  const jsonLd = [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Σχετικά με το Ζώδια Σήμερα', url: `${config.siteUrl}/sxetika/`, inLanguage: 'el', about: ORG_LD() }, breadcrumbLd(trail)];
  return { path, ...page({ path, title: 'Σχετικά: πώς υπολογίζονται οι προβλέψεις', description: 'Πώς δουλεύει το Ζώδια Σήμερα: πραγματικές θέσεις πλανητών με τα μοντέλα VSOP87 και NOVAS, ηλιακοί οίκοι, ελληνικά κείμενα και ποιοι είμαστε.', content, jsonLd }) };
}

// ── Φόρμα στοιχείων γέννησης (κοινή) ─────────────────────────────────────
// Πεδία γέννησης με πρόθεμα (nc για ένα πρόσωπο, sa/sb για συναστρία)
const birthFields = (px, nameLabel = 'Όνομα <small class="muted">(προαιρετικά)</small>') => `
  <label class="field wide"><span>${nameLabel}</span><input id="${px}-name" type="text" autocomplete="off" maxlength="60"></label>
  <label class="field"><span>Ημερομηνία γέννησης</span><input id="${px}-date" type="date" min="1800-01-01" max="2050-12-31" required></label>
  <label class="field"><span>Ώρα γέννησης</span><input id="${px}-time" type="time" step="60"></label>
  <label class="check"><input id="${px}-notime" type="checkbox"> Δεν ξέρω την ώρα</label>
  <label class="field wide"><span>Τόπος γέννησης</span><input id="${px}-place" type="text" list="${px}-cities" placeholder="Γράψε πόλη ή χωριό, π.χ. Μαρούσι" autocomplete="off"><datalist id="${px}-cities"></datalist></label>
  <details id="${px}-custom" class="wide"><summary>Άλλος τόπος (με συντεταγμένες)</summary>
    <div class="custom-grid">
      <label class="field"><span>Γεωγραφικό πλάτος</span><input id="${px}-lat" type="text" inputmode="decimal" placeholder="π.χ. 38.25"></label>
      <label class="field"><span>Γεωγραφικό μήκος</span><input id="${px}-lon" type="text" inputmode="decimal" placeholder="π.χ. 21.73"></label>
      <label class="field"><span>Ζώνη ώρας</span><select id="${px}-tz"></select></label>
    </div>
    <p class="muted" style="font-size:.85rem">Βόρεια και ανατολικά με θετικό πρόσημο, νότια και δυτικά με αρνητικό. Η αλλαγή θερινής ώρας στη χρονιά γέννησης υπολογίζεται αυτόματα.</p>
  </details>`;

const birthFormHtml = (button) => `
<form id="nc-form" class="panel natal-form" novalidate>${birthFields('nc')}
  <p id="nc-error" class="error wide" role="alert" hidden></p>
  <label class="check wide"><input id="nc-remember" type="checkbox" checked> Θυμήσου τα στοιχεία μου σε αυτή τη συσκευή</label>
  <div class="wide"><button type="submit" class="btn">${button}</button></div>
</form>`;

// ── Γενέθλιος χάρτης (υπολογίζεται στον browser) ─────────────────────────
// Ερωτήσεις: εμφανίζονται στη σελίδα και ως FAQPage structured data (ίδιο κείμενο)
const NATAL_FAQ = [
  ['Είναι πραγματικά δωρεάν ο γενέθλιος χάρτης;', 'Ναι. Ο υπολογισμός και οι ερμηνείες είναι δωρεάν, χωρίς εγγραφή και χωρίς email.'],
  ['Μπορώ να βγάλω χάρτη χωρίς ώρα γέννησης;', 'Ναι, αλλά χωρίς ωροσκόπο και οίκους, γιατί αυτοί αλλάζουν μέσα σε λίγα λεπτά. Οι θέσεις των πλανητών στα ζώδια βγαίνουν σωστά. Η Σελήνη αλλάζει ζώδιο κάθε δυόμισι μέρες περίπου, οπότε αν γεννήθηκες τη μέρα της αλλαγής, το ζώδιό της μπορεί να διαφέρει ανάλογα με την ώρα.'],
  ['Βάζω τον τόπο γέννησης ή εκεί που μένω τώρα;', 'Τον τόπο γέννησης. Ο χάρτης δείχνει τον ουρανό όπως φαινόταν από εκεί τη στιγμή που γεννήθηκες.'],
  ['Στέλνονται κάπου τα στοιχεία μου;', 'Όχι. Ο υπολογισμός γίνεται στη συσκευή σου και η ημερομηνία και η ώρα γέννησης δεν στέλνονται πουθενά. Αν επιλέξεις «Θυμήσου τα στοιχεία μου», αποθηκεύονται μόνο στον browser σου.'],
  ['Γιατί ο χάρτης μου διαφέρει από άλλο site;', 'Σύγκρινε πρώτα ημερομηνία, ώρα, τόπο και ζώνη ώρας. Οι θέσεις των πλανητών πρέπει να συμφωνούν· οι οίκοι μπορεί να διαφέρουν αν το άλλο site χρησιμοποιεί άλλο σύστημα οίκων. Εδώ χρησιμοποιούμε Placidus.'],
];
export function natalPage(script) {
  const path = 'xartis/index.html';
  const content = `
<section class="stack"><p class="eyebrow">Δωρεάν υπολογισμός</p><h1>Γενέθλιος χάρτης</h1>
<p class="lede">Βάλε ημερομηνία, ώρα και τόπο γέννησης για να δεις πού βρίσκονταν ο Ήλιος, η Σελήνη και οι πλανήτες τη στιγμή που γεννήθηκες, τον ωροσκόπο και τους οίκους σου. Ο υπολογισμός γίνεται στη συσκευή σου· η ημερομηνία και η ώρα γέννησης δεν στέλνονται πουθενά.</p></section>
${birthFormHtml('Υπολόγισε τον χάρτη')}
<p class="muted">Πρώτη φορά; <a href="../odigos/pos-diavazo-genethlio-xarti/index.html">Πώς διαβάζω τον γενέθλιο χάρτη μου</a>: οδηγός βήμα βήμα με παράδειγμα.</p>
${adSlot()}
<div id="nc-result" class="stack-lg"><noscript><p>Ο υπολογισμός του χάρτη χρειάζεται JavaScript.</p></noscript></div>
<section class="stack-lg"><h2>Τι είναι ο γενέθλιος χάρτης</h2>
<div class="reading"><p>Ο γενέθλιος χάρτης (ή ωροσκόπιο γέννησης) είναι μια «φωτογραφία» του ουρανού τη στιγμή που γεννήθηκες, όπως φαινόταν από τον τόπο γέννησής σου. Δείχνει σε ποιο ζώδιο βρίσκονταν ο Ήλιος, η Σελήνη και οι πλανήτες, ποιο ζώδιο ανέτελλε στον ορίζοντα (ο ωροσκόπος) και πώς μοιράζονται όλα αυτά στους δώδεκα οίκους.</p>
<p>Το ζώδιο που ξέρουμε όλοι είναι μόνο η θέση του Ήλιου. Ο χάρτης δείχνει ολόκληρη την εικόνα: η Σελήνη μιλά για τα συναισθήματα και τις ανάγκες σου, ο ωροσκόπος για το πώς σε βλέπουν οι άλλοι, η Αφροδίτη για τον έρωτα, ο Άρης για τη δράση και ο Ερμής για τον τρόπο που σκέφτεσαι και επικοινωνείς.</p></div></section>
<section class="stack-lg"><h2>Τι χρειάζεσαι για να τον υπολογίσεις</h2>
<div class="reading"><p><strong>Ημερομηνία γέννησης</strong>: αρκεί για το ζώδιο του Ήλιου και τις θέσεις των πλανητών.</p>
<p><strong>Ώρα γέννησης</strong>: χρειάζεται για τον ωροσκόπο, το μεσουράνημα και τους οίκους, που αλλάζουν μέσα σε λίγα λεπτά. Τη βρίσκεις συνήθως στη ληξιαρχική πράξη γέννησης.</p>
<p><strong>Τόπος γέννησης</strong>: η πόλη όπου γεννήθηκες, όχι εκεί που ζεις σήμερα. Από αυτή προκύπτουν οι συντεταγμένες και η τοπική ώρα, μαζί με τη θερινή ώρα εκείνης της χρονιάς.</p></div></section>
<section class="stack-lg"><h2>Τι θα δεις στον χάρτη σου</h2>
<div class="reading"><p>Τον τροχό του χάρτη με τα δώδεκα ζώδια, τους πλανήτες και τους οίκους, τα «τρία βασικά» (Ήλιο, Σελήνη, ωροσκόπο), τη θέση κάθε πλανήτη σε ζώδιο και οίκο και τις σημαντικές όψεις ανάμεσά τους, με ερμηνείες στα ελληνικά. Οι οίκοι υπολογίζονται με το σύστημα Placidus· σε πολύ βόρεια ή νότια γεωγραφικά πλάτη, όπου το Placidus δεν ορίζεται, χρησιμοποιούνται ίσοι οίκοι. Μπορείς να κατεβάσεις τον χάρτη σου ως εικόνα PNG.</p></div></section>
<section class="stack"><h2>Συχνές ερωτήσεις</h2>
${NATAL_FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
</section>
<section class="stack"><h2>Συνέχισε με</h2><div class="chips"><a class="chip" href="../odigos/pos-diavazo-genethlio-xarti/index.html">Πώς διαβάζω τον χάρτη μου</a><a class="chip" href="../oroskopos/index.html">Υπολογισμός ωροσκόπου</a><a class="chip" href="../selinako-zodio/index.html">Σεληνιακό ζώδιο</a><a class="chip" href="../afroditi-zodio/index.html">Αφροδίτη</a><a class="chip" href="../aris-zodio/index.html">Άρης</a><a class="chip" href="../synastria/index.html">Συναστρία: ταιριάζουμε;</a><a class="chip" href="../prosopiko/index.html">Προσωπικό ημερήσιο ωροσκόπιο</a></div></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: NATAL_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return { path, ...page({ path, title: 'Γενέθλιος χάρτης δωρεάν', description: 'Υπολόγισε δωρεάν τον γενέθλιο χάρτη σου: ωροσκόπος, Σελήνη, θέσεις πλανητών, οίκοι και όψεις, με ερμηνείες στα ελληνικά.', content, jsonLd }) };
}

// ── Τι ζώδιο είμαι; ─────────────────────────────────────────────────────
// Ζώνες ώρας για τα απλά εργαλεία που θέλουν μόνο ημερομηνία (χωρίς πόλη)
const BIRTH_ZONES = [['Europe/Athens', 'Ελλάδα / Κύπρος'], ['Europe/London', 'Ηνωμένο Βασίλειο'], ['Europe/Berlin', 'Γερμανία, Ιταλία, Γαλλία κ.ά.'], ['America/New_York', 'ΗΠΑ (Ανατολική ακτή)'], ['America/Chicago', 'ΗΠΑ (Κεντρικές)'], ['America/Los_Angeles', 'ΗΠΑ (Δυτική ακτή)'], ['Australia/Melbourne', 'Αυστραλία (Μελβούρνη, Σίδνεϊ)'], ['America/Toronto', 'Καναδάς (Τορόντο)']];

export function sunSignPage(script) {
  const path = 'ti-zodio-eimai/index.html';
  const zones = BIRTH_ZONES;
  const rows = SIGNS.map((s) => `<tr><td>${glyph(s.symbol)} <a href="zodia/${s.slug}/index.html">${s.name}</a></td><td>${s.dates}</td><td>${ELEMENTS[s.element].name}</td><td>${BODY_NAMES[s.ruler].short}</td></tr>`).join('').replace(/href="zodia\//g, 'href="../zodia/');
  const content = `
<section class="stack"><p class="eyebrow">Δωρεάν υπολογισμός</p><h1>Τι ζώδιο είμαι;</h1>
<p class="lede">Βάλε την ημερομηνία γέννησής σου για να δεις το ζώδιό σου. Αν γεννήθηκες τη μέρα που ο Ήλιος αλλάζει ζώδιο, βάλε και την ώρα: υπολογίζουμε την ακριβή στιγμή της αλλαγής για τη χρονιά σου.</p></section>
<form id="ss-form" class="panel natal-form" novalidate>
  <label class="field"><span>Ημερομηνία γέννησης</span><input id="ss-date" type="date" min="1800-01-01" max="2050-12-31" required></label>
  <label class="field"><span>Ώρα <small class="muted">(προαιρετικά)</small></span><input id="ss-time" type="time" step="60"></label>
  <label class="field wide"><span>Πού γεννήθηκες</span><select id="ss-tz">${zones.map(([z, l]) => `<option value="${z}">${l}</option>`).join('')}</select></label>
  <p id="ss-error" class="error wide" role="alert" hidden></p>
  <div class="wide"><button type="submit" class="btn">Βρες το ζώδιό μου</button></div>
</form>
<div id="ss-result" class="stack-lg" aria-live="polite"></div>
${adSlot()}
<section class="stack-lg"><h2>Τα ζώδια και οι ημερομηνίες τους</h2>
<div class="table-wrap"><table><thead><tr><th>Ζώδιο</th><th>Ημερομηνίες</th><th>Στοιχείο</th><th>Κυβερνήτης</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="reading"><p>Οι ημερομηνίες είναι κατά προσέγγιση: η στιγμή που ο Ήλιος περνά από ζώδιο σε ζώδιο μετακινείται λίγο κάθε χρόνο, συνήθως μεταξύ 19 και 23 του μήνα. Γι’ αυτό όσοι γεννήθηκαν κοντά στην αλλαγή χρειάζονται τη χρονιά και την ώρα γέννησης για να είναι σίγουροι.</p>
<p>Το ζώδιο του Ήλιου είναι μόνο η αρχή. Για πιο πλήρη εικόνα δες τον <a href="../oroskopos/index.html">ωροσκόπο</a> σου και ολόκληρο τον <a href="../xartis/index.html">γενέθλιο χάρτη</a>.</p></div></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  return { path, ...page({ path, title: 'Τι ζώδιο είμαι; Βρες το ζώδιό σου από την ημερομηνία γέννησης', description: 'Τι ζώδιο είμαι; Βάλε την ημερομηνία γέννησης και δες το ζώδιό σου, με ακριβή υπολογισμό για όσους γεννήθηκαν τη μέρα αλλαγής ζωδίου. Πίνακας με τα ζώδια και τις ημερομηνίες τους.', content }) };
}

// ── Υπολογισμός ωροσκόπου ────────────────────────────────────────────────
export function ascPage(script) {
  const path = 'oroskopos/index.html';
  const list = SIGNS.map((s, i) => `<div class="stack"><h3>${glyph(s.symbol)} Ωροσκόπος ${s.name}</h3><p>${esc(ASC_SIGN[i])}</p></div>`).join('');
  const content = `
<section class="stack"><p class="eyebrow">Δωρεάν υπολογισμός</p><h1>Υπολόγισε τον ωροσκόπο σου</h1>
<p class="lede">Ο ωροσκόπος είναι το ζώδιο που ανέτελλε στον ανατολικό ορίζοντα τη στιγμή που γεννήθηκες. Μαζί με τον Ήλιο και τη Σελήνη είναι ένα από τα τρία βασικά σημεία του χάρτη σου. Βάλε ημερομηνία, ακριβή ώρα και τόπο γέννησης.</p></section>
${birthFormHtml('Βρες τον ωροσκόπο μου')}
${adSlot()}
<div id="nc-result" class="stack-lg"><noscript><p>Ο υπολογισμός χρειάζεται JavaScript.</p></noscript></div>
<section class="stack"><h2>Συχνές ερωτήσεις για τον υπολογισμό</h2>
<details class="faq"><summary>Μπορώ να βρω ωροσκόπο χωρίς ώρα γέννησης;</summary><p>Χρειάζεται η ώρα γέννησης. Μια πρόχειρη εκτίμηση μπορεί να δώσει διαφορετικό αποτέλεσμα, ιδίως κοντά στην αλλαγή ζωδίου. Αν δεν την ξέρεις, ο <a href="../xartis/index.html">γενέθλιος χάρτης</a> επιτρέπει υπολογισμό χωρίς ωροσκόπο και οίκους.</p></details>
<details class="faq"><summary>Βάζω τον τόπο γέννησης ή τον τόπο κατοικίας;</summary><p>Τον τόπο όπου γεννήθηκες. Η γεωγραφική θέση και η τοπική ώρα εκείνης της ημερομηνίας συμμετέχουν στον υπολογισμό.</p></details>
<details class="faq"><summary>Πρέπει να αφαιρέσω τη θερινή ώρα;</summary><p>Καταχώρισε την τοπική ώρα που αναγράφεται στα στοιχεία γέννησης. Το εργαλείο υπολογίζει τη διαφορά ώρας για την επιλεγμένη τοποθεσία και ημερομηνία. Έλεγξε τη γραμμή στοιχείων στο αποτέλεσμα.</p></details>
<details class="faq"><summary>Γιατί διαφέρει το αποτέλεσμα από άλλο εργαλείο;</summary><p>Σύγκρινε πρώτα ημερομηνία, ώρα, τοποθεσία και ζώνη ώρας. Χωρίς τα ίδια δεδομένα δεν συγκρίνεις τον ίδιο υπολογισμό. Δες τον <a href="../odigos/pos-diavazo-genethlio-xarti/index.html">οδηγό ανάγνωσης χάρτη</a>.</p></details></section>
<section class="stack-lg"><h2>Τι σημαίνει ο ωροσκόπος</h2>
<div class="reading"><p>Το ζώδιο του Ήλιου (αυτό που λέμε απλώς «ζώδιο») δείχνει τον πυρήνα σου. Ο ωροσκόπος δείχνει τη «βιτρίνα»: πώς σε αντιλαμβάνονται οι άλλοι με την πρώτη ματιά, πώς αντιδράς αυθόρμητα και πώς ξεκινάς κάτι καινούργιο. Επειδή ο ουρανός γυρίζει, ο ωροσκόπος αλλάζει ζώδιο κάθε δύο ώρες περίπου, γι’ αυτό χρειάζεται ακριβής ώρα γέννησης.</p>
<p>Ο ωροσκόπος ορίζει και τον 1ο οίκο του χάρτη, άρα από αυτόν ξεκινά η διάταξη όλων των οίκων.</p></div>
<div class="readings">${list}</div></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  return { path, ...page({ path, title: 'Υπολογισμός ωροσκόπου: ποιος είναι ο ωροσκόπος μου;', description: 'Βρες δωρεάν τον ωροσκόπο σου από την ημερομηνία, την ώρα και τον τόπο γέννησης. Τι σημαίνει ο ωροσκόπος σε κάθε ζώδιο, με ερμηνείες στα ελληνικά.', content }) };
}

// ── Σελήνη / Αφροδίτη / Άρης: σε ποιο ζώδιο είναι; (υπολογίζεται στον browser) ──
export const PLANET_SIGN_PAGES = {
  moon: {
    slug: 'selinako-zodio', btn: 'Βρες τη Σελήνη μου', texts: MOON_SIGN, name: 'Σελήνη', inName: 'η Σελήνη', label: 'Σεληνιακό ζώδιο', h3: (s) => `Σελήνη ${s.inSign}`,
    h1: 'Σεληνιακό ζώδιο: σε ποιο ζώδιο είναι η Σελήνη μου;',
    title: 'Σεληνιακό ζώδιο: υπολόγισε δωρεάν πού είναι η Σελήνη σου',
    description: 'Βρες δωρεάν το σεληνιακό σου ζώδιο από την ημερομηνία γέννησης. Τι λέει η Σελήνη σε κάθε ζώδιο για τα συναισθήματα και τις ανάγκες σου.',
    lede: 'Η Σελήνη δείχνει τον συναισθηματικό σου κόσμο: τι χρειάζεσαι για να νιώσεις ασφάλεια, πώς αντιδράς όταν πληγώνεσαι και τι σε ηρεμεί. Μαζί με τον Ήλιο και τον ωροσκόπο είναι ένα από τα τρία βασικά σημεία του χάρτη σου.',
    about: ['Το «ζώδιο» που ξέρουν όλοι είναι η θέση του Ήλιου τη μέρα που γεννήθηκες. Η Σελήνη όμως κινείται πολύ πιο γρήγορα: αλλάζει ζώδιο κάθε δυόμισι μέρες περίπου. Γι’ αυτό δύο άνθρωποι με το ίδιο ζώδιο μπορεί να έχουν εντελώς διαφορετική Σελήνη και να αντιδρούν πολύ διαφορετικά στα συναισθήματα.',
      'Αν ο Ήλιος δείχνει ποιος θέλεις να είσαι, η Σελήνη δείχνει ποιος είσαι όταν κανείς δεν σε κοιτάζει: στο σπίτι, στην κούραση, σε μια δύσκολη στιγμή. Πολλοί αναγνωρίζουν τον εαυτό τους περισσότερο στην περιγραφή της Σελήνης τους παρά σε εκείνη του ζωδίου τους.'],
    faq: [
      ['Χρειάζομαι την ώρα γέννησης;', 'Συνήθως όχι. Η Σελήνη μένει περίπου δυόμισι μέρες σε κάθε ζώδιο, οπότε τις περισσότερες μέρες η ημερομηνία αρκεί. Αν τη μέρα που γεννήθηκες άλλαξε ζώδιο, το εργαλείο σού δείχνει την ώρα της αλλαγής και τις δύο εκδοχές· τότε η ώρα γέννησης δίνει την ακριβή απάντηση.'],
      ['Ποια η διαφορά σεληνιακού ζωδίου και ωροσκόπου;', 'Το σεληνιακό ζώδιο είναι το ζώδιο όπου βρισκόταν η Σελήνη όταν γεννήθηκες και μιλά για τα συναισθήματα. Ο ωροσκόπος είναι το ζώδιο που ανέτελλε στον ορίζοντα και μιλά για το πώς σε βλέπουν οι άλλοι. Ο ωροσκόπος θέλει πάντα ακριβή ώρα και τόπο γέννησης.'],
      ['Ποια χώρα να διαλέξω;', 'Τη χώρα όπου γεννήθηκες, για να μετατραπεί σωστά η ώρα. Για ακόμα μεγαλύτερη ακρίβεια με πόλη γέννησης, άνοιξε τον γενέθλιο χάρτη.'],
    ],
  },
  venus: {
    slug: 'afroditi-zodio', btn: 'Βρες την Αφροδίτη μου', texts: VENUS_SIGN, name: 'Αφροδίτη', inName: 'η Αφροδίτη', label: 'Αφροδίτη', h3: (s) => `Αφροδίτη ${s.inSign}`,
    h1: 'Σε ποιο ζώδιο είναι η Αφροδίτη μου;',
    title: 'Αφροδίτη στο ζώδιο: πώς αγαπάς; Υπολογισμός δωρεάν',
    description: 'Βρες σε ποιο ζώδιο ήταν η Αφροδίτη όταν γεννήθηκες. Τι λέει για το πώς αγαπάς, τι σε ελκύει και πώς δείχνεις τρυφερότητα, για τα 12 ζώδια.',
    lede: 'Η Αφροδίτη είναι ο πλανήτης της αγάπης και της έλξης. Το ζώδιο όπου βρισκόταν όταν γεννήθηκες δείχνει πώς ερωτεύεσαι, τι σε τραβά σε έναν άνθρωπο και πώς δείχνεις ότι νοιάζεσαι.',
    about: ['Η Αφροδίτη δεν απομακρύνεται ποτέ πολύ από τον Ήλιο, γι’ αυτό βρίσκεται είτε στο ίδιο ζώδιο με το δικό σου είτε έως δύο ζώδια πριν ή μετά. Μένει περίπου έναν μήνα σε κάθε ζώδιο, εκτός από τις περιόδους που γίνεται ανάδρομη και μένει περισσότερο.',
      'Αν θέλεις να καταλάβεις πώς αγαπά ένας άνθρωπος, η Αφροδίτη του λέει περισσότερα από το ζώδιό του. Σύγκρινέ την και με τον <a href="../aris-zodio/index.html">Άρη</a>: η Αφροδίτη δείχνει τι σε ελκύει, ο Άρης πώς το διεκδικείς.'],
    faq: [
      ['Χρειάζομαι την ώρα γέννησης;', 'Σχεδόν ποτέ. Η Αφροδίτη μένει περίπου έναν μήνα σε κάθε ζώδιο. Μόνο αν γεννήθηκες τη μέρα που άλλαξε ζώδιο χρειάζεται η ώρα, και το εργαλείο σού το λέει.'],
      ['Τι σημαίνει ανάδρομη Αφροδίτη στον χάρτη;', 'Περίπου κάθε 18 μήνες η Αφροδίτη φαίνεται να κινείται ανάποδα για περίπου 40 μέρες. Όσοι γεννήθηκαν τότε συχνά εκφράζουν την αγάπη πιο εσωτερικά και ξανασκέφτονται πολύ τι θέλουν σε μια σχέση. Το εργαλείο σού δείχνει αν η δική σου ήταν ανάδρομη.'],
      ['Μπορώ να δω την Αφροδίτη του συντρόφου μου;', 'Ναι, βάλε τη δική του ημερομηνία γέννησης. Για πλήρη σύγκριση δύο χαρτών δοκίμασε τη <a href="../synastria/index.html">συναστρία</a>.'],
    ],
  },
  mars: {
    slug: 'aris-zodio', btn: 'Βρες τον Άρη μου', texts: MARS_SIGN, name: 'Άρης', inName: 'ο Άρης', label: 'Άρης', h3: (s) => `Άρης ${s.inSign}`,
    h1: 'Σε ποιο ζώδιο είναι ο Άρης μου;',
    title: 'Άρης στο ζώδιο: πώς διεκδικείς; Υπολογισμός δωρεάν',
    description: 'Βρες σε ποιο ζώδιο ήταν ο Άρης όταν γεννήθηκες. Τι λέει για το πώς δρας, πώς διεκδικείς, πώς θυμώνεις και τι σε κινεί, για τα 12 ζώδια.',
    lede: 'Ο Άρης είναι ο πλανήτης της ενέργειας και της διεκδίκησης. Το ζώδιο όπου βρισκόταν όταν γεννήθηκες δείχνει πώς κυνηγάς αυτό που θέλεις, πώς αντιδράς στη σύγκρουση και τι σου δίνει κίνητρο.',
    about: ['Ο Άρης κινείται πιο αργά από τον Ήλιο και μένει περίπου ενάμιση με δύο μήνες σε κάθε ζώδιο. Όταν γίνεται ανάδρομος, κάθε δύο χρόνια περίπου, μπορεί να μείνει στο ίδιο ζώδιο και επτά μήνες. Γι’ αυτό ο Άρης σου συχνά είναι σε άλλο ζώδιο από τον Ήλιο σου.',
      'Ο Άρης δείχνει τη δύναμή σου στη δουλειά, στον αθλητισμό και στον έρωτα. Διάβασέ τον μαζί με την <a href="../afroditi-zodio/index.html">Αφροδίτη</a>: η Αφροδίτη δείχνει τι σε ελκύει, ο Άρης πώς το διεκδικείς.'],
    faq: [
      ['Χρειάζομαι την ώρα γέννησης;', 'Σχεδόν ποτέ. Ο Άρης μένει εβδομάδες ή μήνες σε κάθε ζώδιο. Μόνο αν γεννήθηκες τη μέρα που άλλαξε ζώδιο χρειάζεται η ώρα, και το εργαλείο σού το λέει.'],
      ['Τι σημαίνει ανάδρομος Άρης στον χάρτη;', 'Περίπου κάθε δύο χρόνια ο Άρης φαίνεται να κινείται ανάποδα για δύο με δυόμισι μήνες. Όσοι γεννήθηκαν τότε συχνά σκέφτονται πολύ πριν δράσουν και στρέφουν την ενέργειά τους προς τα μέσα. Το εργαλείο σού δείχνει αν ο δικός σου ήταν ανάδρομος.'],
      ['Ο Άρης μου είναι στο ίδιο ζώδιο με το ζώδιό μου. Τι σημαίνει;', 'Ότι ο τρόπος που δρας ταιριάζει πολύ με αυτό που είσαι: τα χαρακτηριστικά του ζωδίου σου φαίνονται ακόμα πιο έντονα στις πράξεις σου.'],
    ],
  },
};

export function planetSignPage(body, script) {
  const P = PLANET_SIGN_PAGES[body];
  const path = `${P.slug}/index.html`;
  const others = Object.entries(PLANET_SIGN_PAGES).filter(([k]) => k !== body).map(([, o]) => `<a class="chip" href="../${o.slug}/index.html">${o.label}</a>`).join('');
  const list = SIGNS.map((s, i) => `<div class="stack" id="${s.slug}"><h3>${glyph(s.symbol)} ${P.h3(s)}</h3><p>${esc(P.texts[i])}</p></div>`).join('');
  const content = `
<section class="stack"><p class="eyebrow">Δωρεάν υπολογισμός</p><h1>${P.h1}</h1>
<p class="lede">${P.lede}</p></section>
<form id="ps-form" class="panel natal-form" novalidate>
  <label class="field"><span>Ημερομηνία γέννησης</span><input id="ps-date" type="date" min="1800-01-01" max="2050-12-31" required></label>
  <label class="field"><span>Ώρα <small class="muted">(προαιρετικά)</small></span><input id="ps-time" type="time" step="60"></label>
  <label class="field wide"><span>Πού γεννήθηκες</span><select id="ps-tz">${BIRTH_ZONES.map(([z, l]) => `<option value="${z}">${l}</option>`).join('')}</select></label>
  <p id="ps-error" class="error wide" role="alert" hidden></p>
  <div class="wide"><button type="submit" class="btn">${P.btn}</button></div>
</form>
<div id="ps-result" class="stack-lg" aria-live="polite"><noscript><p>Ο υπολογισμός χρειάζεται JavaScript.</p></noscript></div>
${adSlot()}
<section class="stack-lg"><h2>Τι δείχνει ${P.inName} στον χάρτη</h2>
<div class="reading">${P.about.map((t) => `<p>${t}</p>`).join('')}</div>
<div class="readings">${list}</div></section>
<section class="stack"><h2>Συχνές ερωτήσεις</h2>
${P.faq.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}</section>
<section class="stack"><h2>Συνέχισε με</h2><div class="chips">${others}<a class="chip" href="../oroskopos/index.html">Ωροσκόπος</a><a class="chip" href="../xartis/index.html">Γενέθλιος χάρτης</a></div></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  const strip = (h) => h.replace(/<[^>]+>/g, '');
  const jsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: P.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) };
  return { path, ...page({ path, title: P.title, description: P.description, content, jsonLd }) };
}

// ── Προσωπικό ημερήσιο ωροσκόπιο (υπολογίζεται στον browser) ─────────────
export function dailyPage(script) {
  const path = 'prosopiko/index.html';
  const content = `
<section class="stack"><p class="eyebrow">Από τον δικό σου χάρτη</p><h1>Προσωπικό ωροσκόπιο</h1>
<p class="lede">Η πρόβλεψη αυτή δεν βγαίνει από το ζώδιο, αλλά από το πώς κινούνται σήμερα η Σελήνη και οι πλανήτες σε σχέση με τις θέσεις τους τη στιγμή που γεννήθηκες. Βάλε μία φορά τα στοιχεία σου και η σελίδα θα σε θυμάται σε αυτή τη συσκευή.</p></section>
<details id="nc-details" class="birth-details"><summary>Τα στοιχεία γέννησής σου</summary>
${birthFormHtml('Δες το ωροσκόπιό μου')}
</details>
${adSlot()}
<div id="nc-result" class="stack-lg"><div class="panel stack"><h2>Ξεκίνα από τα στοιχεία γέννησης</h2><p>Συμπλήρωσε ημερομηνία, ώρα και τόπο γέννησης. Θα δεις τις ώρες της ημέρας που η Σελήνη αγγίζει τον χάρτη σου, τις επιρροές των γρήγορων πλανητών και τις μεγάλες περιόδους από τον Δία, τον Κρόνο και τους εξωτερικούς πλανήτες.</p><p class="muted">Ο υπολογισμός γίνεται στη συσκευή σου· η ημερομηνία και η ώρα γέννησης δεν στέλνονται πουθενά.</p></div><noscript><p>Το ωροσκόπιο χρειάζεται JavaScript.</p></noscript></div>
<section class="stack"><h2>Πώς διαβάζεις το αποτέλεσμα</h2><p>Ξεκίνα από τις όψεις της ημέρας και διάβασε ποια σημεία του γενέθλιου χάρτη σου συγκρίνονται με τους σημερινούς πλανήτες. Μια αστρολογική ερμηνεία για την επικοινωνία, για παράδειγμα, είναι αφορμή αναστοχασμού και δεν προβλέπει συγκεκριμένο γεγονός ή έκβαση.</p><p>Αν δεν γνωρίζεις την ώρα γέννησης, οι οίκοι και ο ωροσκόπος δεν μπορούν να χρησιμοποιηθούν με ακρίβεια. Για τις βασικές έννοιες δες <a href="../odigos/pos-diavazo-genethlio-xarti/index.html">πώς διαβάζεται ο γενέθλιος χάρτης</a> ή άνοιξε τον <a href="../xartis/index.html">γενέθλιο χάρτη σου</a>.</p></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  return { path, ...page({ path, title: 'Προσωπικό ημερήσιο ωροσκόπιο', description: 'Δωρεάν προσωπικό ωροσκόπιο από τον γενέθλιο χάρτη σου: οι όψεις της Σελήνης και των πλανητών με τον χάρτη σου, ώρα προς ώρα.', content }) };
}

// ── Συναστρία (υπολογίζεται στον browser) ────────────────────────────────
export function synastryPage(script) {
  const path = 'synastria/index.html';
  const content = `
<section class="stack"><p class="eyebrow">Δύο χάρτες μαζί</p><h1>Συναστρία</h1>
<p class="lede">Η συναστρία συγκρίνει τους γενέθλιους χάρτες δύο ανθρώπων: πώς ο Ήλιος, η Σελήνη, η Αφροδίτη και ο Άρης του ενός συναντούν τους πλανήτες του άλλου. Δείχνει πού υπάρχει έλξη, πού κατανόηση και πού χρειάζεται δουλειά.</p>
<p>Νέο: <strong>Χάρτης Σχέσης</strong>. Από τα ίδια στοιχεία φτιάχνουμε και τον σύνθετο χάρτη του ζευγαριού, με διαδραστικό τροχό: πατάς έναν πλανήτη ή μια όψη και βλέπεις τι σημαίνει για τη σχέση.</p></section>
<form id="syn-form" class="syn-form" novalidate>
  <fieldset class="panel natal-form"><legend>Πρόσωπο Α</legend>${birthFields('sa', 'Όνομα')}</fieldset>
  <fieldset class="panel natal-form"><legend>Πρόσωπο Β</legend>${birthFields('sb', 'Όνομα')}</fieldset>
  <p id="syn-error" class="error wide" role="alert" hidden></p>
  <div class="wide syn-actions"><button type="submit" class="btn">Σύγκρινε τους χάρτες</button> <button type="button" class="btn-ghost" id="syn-example">Δες ένα παράδειγμα</button> <span class="muted" style="font-size:.85rem">Ο υπολογισμός γίνεται στη συσκευή σου· η ημερομηνία και η ώρα δεν στέλνονται πουθενά.</span></div>
</form>
${adSlot()}
<div id="syn-result" class="stack-lg"><div class="panel stack"><h2>Συμπλήρωσε τα στοιχεία και των δύο</h2><p>Θα δεις δύο τρόπους σύγκρισης. Στη <strong>Συναστρία</strong>: βαθμολογίες για την έλξη, τη συναισθηματική σύνδεση, την επικοινωνία και τη σταθερότητα, τις σημαντικότερες όψεις ανάμεσα στους δύο χάρτες και σε ποιους οίκους του ενός πέφτουν οι πλανήτες του άλλου. Στον <strong>Χάρτη Σχέσης</strong>: τον σύνθετο χάρτη του ζευγαριού, με εξηγήσεις για κάθε πλανήτη και όψη.</p><p class="muted">Χωρίς ώρα γέννησης η συναστρία γίνεται κανονικά, απλώς χωρίς ωροσκόπο και οίκους.</p></div><noscript><p>Η συναστρία χρειάζεται JavaScript.</p></noscript></div>
<section class="stack"><h2>Πώς διαβάζεις τη σύγκριση</h2><p>Η συναστρία συγκρίνει θέσεις στους δύο χάρτες. Ο σύνθετος Χάρτης Σχέσης είναι διαφορετική αστρολογική κατασκευή: βασίζεται στα μεσοδιαστήματα των θέσεων των δύο ανθρώπων.</p><p>Ως παράδειγμα ανάγνωσης, μια ένδειξη για την επικοινωνία σε καλεί να σκεφτείς πώς ακούτε και εκφράζετε τις ανάγκες σας. Δεν αποτελεί μέτρηση της ποιότητας της σχέσης. Οι βαθμολογίες δεν είναι ποσοστά επιτυχίας και καμία όψη δεν καθορίζει αν δύο άνθρωποι θα μείνουν μαζί.</p><p>Πάτησε «Δες ένα παράδειγμα» για υπολογισμένο αποτέλεσμα ή διάλεξε έναν <a href="../symvatotita/index.html">συνδυασμό ηλιακών ζωδίων</a> για μια γενικότερη εισαγωγή. Για τα σύμβολα δες τον <a href="../odigos/pos-diavazo-genethlio-xarti/index.html">οδηγό του γενέθλιου χάρτη</a>.</p></section>
<script src="../assets/astronomy.min.js"></script>
<script>${script}</script>`;
  return { path, ...page({ path, title: 'Συναστρία και Χάρτης Σχέσης: ταιριάζουμε;', description: 'Δωρεάν συναστρία και σύνθετος Χάρτης Σχέσης για δύο γενέθλιους χάρτες: έλξη, επικοινωνία, σταθερότητα και ο χαρακτήρας της σχέσης, με διαδραστικό τροχό και ερμηνείες στα ελληνικά.', content }) };
}

// ── Εφημερίδα πλανητών (ανά μήνα) ────────────────────────────────────────
const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const MONTHS_GEN = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const WEEKDAYS = ['Κυ', 'Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα'];

export function ephemerisMonths(iso, count = 12) {
  const [y, m] = iso.split('-').map(Number);
  return Array.from({ length: count }, (_, k) => { const d = new Date(Date.UTC(y, m - 1 + k, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 }; });
}
const monthPath = (mo) => `efimerida/${mo.y}-${String(mo.m).padStart(2, '0')}/index.html`;

export function ephemerisIndexPage(months, iso) {
  const current = iso.slice(0, 7);
  const content = `<section class="stack"><h1>Εφημερίδα πλανητών</h1><p class="lede">Διάλεξε μήνα για τις ημερήσιες θέσεις των πλανητών, τις φάσεις της Σελήνης και τους ανάδρομους. Οι πίνακες θέσεων αναφέρονται στις 00:00 UTC και τα γεγονότα σε ώρα Ελλάδας.</p><p><a class="btn" href="${current}/index.html">Ο τρέχων μήνας</a></p></section><section class="stack"><h2>Μήνες και αρχείο</h2><div class="chips">${months.map(m => `<a class="chip" href="../${monthPath(m)}">${MONTHS[m.m - 1]} ${m.y}</a>`).join('')}</div></section>`;
  return { path: 'efimerida/index.html', ...page({ path: 'efimerida/index.html', title: 'Εφημερίδα πλανητών: θέσεις και αρχείο ανά μήνα', description: 'Θέσεις πλανητών ανά ημέρα και μήνα, φάσεις Σελήνης, ανάδρομοι και αστρονομικά γεγονότα σε ώρα Ελλάδας. Διάλεξε μήνα από το αρχείο.', content }) };
}

export function ephemerisPage(months, k) {
  const mo = months[k];
  const path = monthPath(mo, k === 0);
  const root = '../../';
  const days = new Date(Date.UTC(mo.y, mo.m, 0)).getUTCDate();
  const cell = (p) => `<td class="num${p.retro ? ' rx' : ''}">${Math.floor(p.deg)}${glyph(SIGNS[p.sign].symbol)}${String(Math.floor((p.deg % 1) * 60)).padStart(2, '0')}${p.retro ? '<sup>R</sup>' : ''}</td>`;
  const rows = [];
  for (let d = 1; d <= days; d++) {
    const date = new Date(Date.UTC(mo.y, mo.m - 1, d, 0, 0));
    const pos = E.positions(date);
    rows.push(`<tr><th scope="row" class="num">${d} <span class="muted">${WEEKDAYS[date.getUTCDay()]}</span></th>${ALL.map((b) => cell(pos[b])).join('')}</tr>`);
  }
  const start = new Date(Date.UTC(mo.y, mo.m - 1, 1)), end = new Date(Date.UTC(mo.y, mo.m, 1));
  const events = upcomingEvents(start, (end - start) / 86400000, true);
  const nav = (j, label) => (months[j] ? `<a href="${root}${monthPath(months[j], j === 0)}">${label}</a>` : '<span></span>');
  const title = `${MONTHS[mo.m - 1]} ${mo.y}`;
  const content = `
<section class="stack"><p class="eyebrow">Εφημερίδα πλανητών</p><h1>${title}</h1>
<p class="lede">Οι θέσεις του Ήλιου, της Σελήνης, των πλανητών και του Βόρειου Δεσμού για κάθε μέρα του ${MONTHS_GEN[mo.m - 1]} ${mo.y}, στις 00:00 παγκόσμια ώρα (${mo.m === 3 || mo.m === 10 ? '02:00 ή 03:00, ανάλογα με τη θερινή ώρα' : mo.m >= 4 && mo.m <= 9 ? '03:00' : '02:00'} ώρα Ελλάδας). Το R σημαίνει ανάδρομη κίνηση.</p>
<div class="month-nav">${nav(k - 1, `‹ ${months[k - 1] ? MONTHS[months[k - 1].m - 1] : ''}`)}${nav(k + 1, `${months[k + 1] ? MONTHS[months[k + 1].m - 1] : ''} ›`)}</div></section>
<section class="table-wrap eph"><table><thead><tr><th>Ημέρα</th>${ALL.map((b) => `<th title="${BODY_NAMES[b].short}">${glyph(BODY_NAMES[b].glyph)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></section>
${adSlot()}
<section class="stack-lg" id="events"><h2>Τα γεγονότα του μήνα</h2>
<div class="ev-filters" role="group" aria-label="Φίλτρο γεγονότων">
${[['all', 'Όλα', events.length], ['moon', 'Φάσεις Σελήνης', events.filter((e) => e.cat === 'moon').length], ['retro', 'Ανάδρομοι', events.filter((e) => e.cat === 'retro').length], ['ingress', 'Αλλαγές ζωδίου', events.filter((e) => e.cat === 'ingress').length]]
  .map(([key, label, n]) => `<button type="button" class="ev-filter${key === 'all' ? ' is-on' : ''}" data-filter="${key}" aria-pressed="${key === 'all'}"${n === 0 && key !== 'all' ? ' disabled' : ''}>${label} <span class="num">${n}</span></button>`).join('')}
</div>
<div class="ev-list">${events.map((e) => eventCard(e, root)).join('')}</div>
<p class="muted">Ώρες Ελλάδας. «Τι είναι» = ο αστρονομικός υπολογισμός, «Τι σημαίνει» = η αστρολογική ερμηνεία.</p>
<script>(function(){var KEY='zs-eph-filter',btns=document.querySelectorAll('.ev-filter'),cards=document.querySelectorAll('.ev-card');
function apply(f){btns.forEach(function(b){var on=b.dataset.filter===f;b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',on)});cards.forEach(function(c){c.hidden=!(f==='all'||c.dataset.cat===f)})}
var saved='all';try{saved=localStorage.getItem(KEY)||'all'}catch(e){}
var ok=[].some.call(btns,function(b){return b.dataset.filter===saved&&!b.disabled});apply(ok?saved:'all');
btns.forEach(function(b){b.addEventListener('click',function(){apply(b.dataset.filter);try{localStorage.setItem(KEY,b.dataset.filter)}catch(e){}})});})();</script>
</section>
<section class="stack"><h2>Άλλοι μήνες</h2><div class="chips">${months.map((x, j) => `<a class="chip"${j === k ? ' aria-current="page"' : ''} href="${root}${monthPath(x, j === 0)}">${MONTHS[x.m - 1]} ${x.y}</a>`).join('')}</div></section>`;
  return { path, ...page({ path, title: `Εφημερίδα πλανητών ${title}`, description: `Θέσεις πλανητών ${MONTHS_GEN[mo.m - 1]} ${mo.y}: Ήλιος, Σελήνη, Ερμής, Αφροδίτη, Άρης, Δίας, Κρόνος, Ουρανός, Ποσειδώνας, Πλούτωνας και Δεσμός για κάθε μέρα, με ανάδρομους, φάσεις Σελήνης και εισόδους σε ζώδια.`, content }) };
}

// ── Νομικές σελίδες και επικοινωνία ──────────────────────────────────────
const C_ = () => config.company;

export function privacyPage() {
  const path = 'apporito/index.html';
  const c = C_();
  const content = `
<section class="stack"><p class="eyebrow">Τελευταία ενημέρωση: 14 Δεκεμβρίου 2026</p><h1>Πολιτική απορρήτου</h1>
<p class="lede">Πώς χειριζόμαστε τα δεδομένα σου όταν χρησιμοποιείς το ${esc(config.siteName)}.</p></section>
<section class="reading legal">
<h2>Υπεύθυνος επεξεργασίας</h2>
<p>${esc(c.name)}, ${esc(c.address)}. Email: <strong>${esc(c.email)}</strong></p>
<h2>Στοιχεία γέννησης</h2>
<p>Ο γενέθλιος χάρτης, το προσωπικό ωροσκόπιο και η συναστρία υπολογίζονται μέσα στον browser σου. Η ημερομηνία και η ώρα γέννησης που συμπληρώνεις δεν στέλνονται σε κανέναν server και δεν τις βλέπουμε. Για να βρεθούν οι συντεταγμένες ενός τόπου που δεν υπάρχει στη λίστα πόλεων του site, μόνο το όνομα του τόπου που γράφεις αναζητείται στη δωρεάν υπηρεσία Open-Meteo Geocoding (open-meteo.com), χωρίς κανένα άλλο στοιχείο. Αν επιλέξεις «Θυμήσου τα στοιχεία μου», αποθηκεύονται μόνο στη συσκευή σου (στη μνήμη του browser) και μπορείς να τα σβήσεις όποτε θέλεις, ξετσεκάροντας την επιλογή ή διαγράφοντας τα δεδομένα του site από τον browser. Το ίδιο ισχύει για το «Το ζώδιό μου»: το ζώδιο που διαλέγεις φυλάσσεται μόνο στον browser σου, για να το δείχνει πρώτο η αρχική σελίδα. Τα στοιχεία του δεύτερου προσώπου στη συναστρία δεν αποθηκεύονται ποτέ.</p>
${config.newsletterAction ? `<h2>Newsletter</h2>
<p>Αν γραφτείς στο newsletter, το email σου και το ζώδιο που διαλέγεις αποθηκεύονται στην υπηρεσία MailerLite (MailerLite Limited, Ιρλανδία), που στέλνει για λογαριασμό μας την ημερήσια πρόβλεψη. Νομική βάση είναι η συγκατάθεσή σου, την οποία μπορείς να ανακαλέσεις οποτεδήποτε με τον σύνδεσμο διαγραφής σε κάθε email.</p>` : ''}
<h2>Προσωπικό ωροσκόπιο σε PDF</h2>
<p>Αν παραγγείλεις το προσωπικό ωροσκόπιο, το όνομα, το φύλο (για τη γραμματική του κειμένου), η ημερομηνία, η ώρα και ο τόπος γέννησης στέλνονται μαζί με την παραγγελία στη Stripe Payments Europe Ltd (Ιρλανδία), που επεξεργάζεται την πληρωμή και το email σου. Τα χρησιμοποιούμε μόνο για να φτιάξουμε και να σου στείλουμε το PDF. Νομική βάση είναι η εκτέλεση της σύμβασης. Το PDF στέλνεται με email μέσω της Google (Gmail) και δεν το κρατάμε σε δικό μας server. Τα στοιχεία της πληρωμής φυλάσσονται στη Stripe όσο απαιτεί η φορολογική νομοθεσία. Για διαγραφή των υπόλοιπων στοιχείων, γράψε μας.</p>
<h2>Google Analytics</h2>
<p>Αν αποδεχτείς τα cookies μέτρησης (κουμπί «Αποδοχή όλων» ή από τις «Ρυθμίσεις»), χρησιμοποιούμε το Google Analytics της Google Ireland Ltd για να μετράμε ανώνυμα την επισκεψιμότητα: ποιες σελίδες διαβάζονται, από ποια χώρα και συσκευή, πώς έφτασες στο site. Το Google Analytics χρησιμοποιεί cookies και επεξεργάζεται τη διεύθυνση IP σου. Νομική βάση είναι η συγκατάθεσή σου. Αν πατήσεις «Απόρριψη», δεν αποθηκεύεται κανένα cookie μέτρησης. Η επιλογή σου φυλάσσεται για έξι μήνες σε ένα απαραίτητο cookie (cc_cookie), ώστε να μη σε ρωτάμε σε κάθε σελίδα. Μπορείς να αλλάξεις την επιλογή σου οποιαδήποτε στιγμή από τον σύνδεσμο «Ρυθμίσεις cookies» στο κάτω μέρος κάθε σελίδας.</p>
<h2>Φιλοξενία</h2>
<p>Το site φιλοξενείται στο GitHub Pages της GitHub, Inc. Όπως κάθε server, καταγράφει τεχνικά στοιχεία των επισκέψεων (διεύθυνση IP, browser) για λόγους ασφάλειας και λειτουργίας, σύμφωνα με τη δική του πολιτική απορρήτου.</p>
<h2>Διαφημίσεις</h2>
<p>Στο μέλλον το site ενδέχεται να προβάλλει διαφημίσεις μέσω του Google AdSense. Πριν συμβεί αυτό θα ενημερωθεί η παρούσα πολιτική και θα σου ζητηθεί ξεχωριστή συγκατάθεση για εξατομικευμένες διαφημίσεις.</p>
<h2>Τα δικαιώματά σου</h2>
<p>Σύμφωνα με τον Γενικό Κανονισμό Προστασίας Δεδομένων (ΓΚΠΔ), έχεις δικαίωμα πρόσβασης, διόρθωσης, διαγραφής, περιορισμού, φορητότητας και εναντίωσης, καθώς και δικαίωμα να ανακαλέσεις τη συγκατάθεσή σου. Για οτιδήποτε, γράψε μας στο ${esc(c.email)}. Έχεις επίσης δικαίωμα να υποβάλεις καταγγελία στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα (www.dpa.gr).</p>
</section>`;
  return { path, ...page({ path, title: 'Πολιτική απορρήτου', description: `Πολιτική απορρήτου του ${config.siteName}: ποια cookies χρησιμοποιούμε, πώς τα ελέγχεις και γιατί τα στοιχεία γέννησης στα εργαλεία δεν στέλνονται πουθενά.`, content }) };
}

export function termsPage() {
  const path = 'oroi/index.html';
  const c = C_();
  const content = `
<section class="stack"><p class="eyebrow">Τελευταία ενημέρωση: 14 Δεκεμβρίου 2026</p><h1>Όροι χρήσης</h1></section>
<section class="reading legal">
<h2>Ποιος είμαστε</h2>
<p>Το ${esc(config.siteName)} λειτουργεί από την ${esc(c.name)}, ${esc(c.address)}.</p>
<h2>Ψυχαγωγικός χαρακτήρας</h2>
<p>Οι αστρολογικές προβλέψεις, οι ερμηνείες, οι βαθμολογίες και η συμβατότητα ζωδίων παρέχονται αποκλειστικά για ψυχαγωγία. Η αστρολογία δεν είναι επιστήμη. Το περιεχόμενο δεν αποτελεί συμβουλή για υγεία, οικονομικά, νομικά θέματα, σχέσεις ή οποιαδήποτε απόφαση, και δεν φέρουμε ευθύνη για αποφάσεις που παίρνονται με βάση αυτό.</p>
<h2>Ακρίβεια υπολογισμών</h2>
<p>Οι θέσεις των πλανητών υπολογίζονται με αστρονομικά μοντέλα υψηλής ακρίβειας, χωρίς όμως εγγύηση ότι είναι απαλλαγμένες από λάθη. Οι χρόνοι αναφέρονται σε ώρα Ελλάδας, εκτός αν σημειώνεται διαφορετικά.</p>
<h2>Πνευματικά δικαιώματα</h2>
<p>Τα κείμενα, ο σχεδιασμός και ο κώδικας του site ανήκουν στην ${esc(c.name)}. Επιτρέπεται η κοινοποίηση συνδέσμων. Η αναδημοσίευση κειμένων επιτρέπεται μόνο με αναφορά και σύνδεσμο προς την πηγή.</p>
<h2>Σύνδεσμοι προς τρίτους</h2>
<p>Το site μπορεί να περιέχει συνδέσμους προς καταστήματα ή άλλα sites, ορισμένοι από τους οποίους είναι συνεργατικοί (affiliate): αν αγοράσεις κάτι μέσα από αυτούς, ενδέχεται να λάβουμε προμήθεια, χωρίς επιβάρυνση για σένα. Δεν ευθυνόμαστε για το περιεχόμενο των sites τρίτων.</p>
<h2 id="oroskopio">Προσωπικό ωροσκόπιο σε PDF</h2>
<p>Το «Προσωπικό ωροσκόπιο» είναι ψηφιακό προϊόν που πωλεί η ${esc(c.name)} στην τιμή των 9,90 € (με ΦΠΑ). Είναι <strong>αυτόματη ανάλυση</strong>: ο γενέθλιος χάρτης υπολογίζεται από τα στοιχεία γέννησης που δίνεις και τα κείμενα συντίθενται αυτόματα από βιβλιοθήκη ερμηνειών. Δεν συντάσσεται προσωπικά από αστρολόγο. Παρέχεται για ψυχαγωγία και δεν αποτελεί συμβουλή για υγεία, οικονομικά, νομικά θέματα ή αποφάσεις ζωής.</p>
<p><strong>Πληρωμή:</strong> με κάρτα, Apple Pay ή Google Pay μέσω της Stripe Payments Europe Ltd. Δεν βλέπουμε και δεν αποθηκεύουμε στοιχεία κάρτας. Η απόδειξη στέλνεται με email από τη Stripe.</p>
<p><strong>Παράδοση:</strong> το PDF στέλνεται στο email που δίνεις στη σελίδα πληρωμής, συνήθως μέσα σε λίγα λεπτά και το αργότερο μέσα σε μία ώρα. Αν δεν το λάβεις μέσα σε 24 ώρες, γράψε μας και θα το ξαναστείλουμε ή θα σου επιστρέψουμε τα χρήματα.</p>
<p><strong>Ακρίβεια στοιχείων:</strong> το αποτέλεσμα βασίζεται στα στοιχεία που συμπληρώνεις. Αν έκανες λάθος στην ημερομηνία, την ώρα ή τον τόπο, γράψε μας μέσα σε 14 ημέρες και θα σου στείλουμε δωρεάν διορθωμένο ωροσκόπιο.</p>
<p><strong>Επιστροφή χρημάτων:</strong> επειδή το προϊόν είναι ψηφιακό περιεχόμενο που παραδίδεται αμέσως, με την παραγγελία ζητάς ρητά την άμεση παράδοσή του, οπότε κατά τον νόμο δεν ισχύει το δικαίωμα υπαναχώρησης. Παρ' όλα αυτά, αν δεν μείνεις ικανοποιημένος/η, γράψε μας στο ${esc(c.email)} μέσα σε 14 ημέρες από την αγορά και σου επιστρέφουμε όλο το ποσό, χωρίς ερωτήσεις.</p>
<p><strong>Χρήση:</strong> το PDF προορίζεται για προσωπική χρήση. Μπορείς να το δώσεις στο πρόσωπο για το οποίο το παρήγγειλες (π.χ. δώρο), όχι να το μεταπωλήσεις.</p>
<h2>Επικοινωνία</h2>
<p>Για ερωτήσεις σχετικά με τους όρους: ${esc(c.email)}.</p>
</section>`;
  return { path, ...page({ path, title: 'Όροι χρήσης', description: `Όροι χρήσης του ${config.siteName}: ψυχαγωγικός χαρακτήρας των προβλέψεων, πνευματικά δικαιώματα, εξωτερικοί σύνδεσμοι και ευθύνη για τη χρήση του site.`, content }) };
}

export function contactPage() {
  const path = 'epikoinonia/index.html';
  const c = C_();
  const content = `
<section class="stack"><p class="eyebrow">Είμαστε εδώ</p><h1>Επικοινωνία</h1>
<p class="lede">Για ερωτήσεις, παρατηρήσεις, προτάσεις ή συνεργασίες, γράψε μας.</p></section>
<section class="panel stack">
<p><strong>Email:</strong> <span class="num" style="user-select:all">${esc(c.email)}</span></p>
<p><strong>Εταιρεία:</strong> ${esc(c.name)}</p>
<p><strong>Διεύθυνση:</strong> ${esc(c.address)}</p>
</section>
<p class="muted">Οι προβλέψεις υπολογίζονται αυτόματα από τις θέσεις των πλανητών, οπότε δεν μπορούμε να απαντάμε σε προσωπικές αστρολογικές ερωτήσεις. Για τον δικό σου χάρτη δοκίμασε τον <a href="../xartis/index.html">γενέθλιο χάρτη</a> και το <a href="../prosopiko/index.html">προσωπικό ωροσκόπιο</a>.</p>`;
  return { path, ...page({ path, title: 'Επικοινωνία', description: `Επικοινωνία με το ${config.siteName}: γράψε μας για ερωτήσεις, παρατηρήσεις, προτάσεις ή συνεργασίες. Email, στοιχεία εταιρείας και διεύθυνση.`, content }) };
}

// ── Αναζήτηση (Pagefind: το ευρετήριο φτιάχνεται στο GitHub Actions μετά το build) ──
// ── Σελίδα 404 (το GitHub Pages τη σερβίρει για κάθε διεύθυνση που δεν υπάρχει) ──
// Τα links γράφονται σχετικά με τη ρίζα· το build τα κάνει απόλυτα («/…»), γιατί η σελίδα εμφανίζεται σε οποιοδήποτε βάθος.
export function notFoundPage() {
  const path = '404.html';
  const content = `
<section class="stack"><p class="eyebrow">Σφάλμα 404</p><h1>Η σελίδα δεν βρέθηκε</h1>
<p class="lede">Η διεύθυνση που άνοιξες δεν υπάρχει ή έχει αλλάξει. Διάλεξε το ζώδιό σου για την πρόβλεψη της ημέρας ή ψάξε αυτό που θέλεις.</p>
<p><a class="btn" href="index.html">Ζώδια σήμερα</a> <a class="btn-ghost" href="anazitisi/index.html">Αναζήτηση</a></p></section>
<section class="stack"><h2>Ζώδια σήμερα</h2><div class="chips">${SIGNS.map((s) => `<a class="chip" href="zodia/${s.slug}/index.html">${glyph(s.symbol)} ${s.name}</a>`).join('')}</div></section>
<section class="stack"><h2>Δημοφιλή</h2><div class="chips"><a class="chip" href="zodia-avrio/index.html">Ζώδια αύριο</a><a class="chip" href="xartis/index.html">Γενέθλιος χάρτης</a><a class="chip" href="symvatotita/index.html">Συμβατότητα ζωδίων</a><a class="chip" href="taro/index.html">Ταρώ ημέρας</a><a class="chip" href="zodia-simera/index.html">Αρχείο προβλέψεων</a></div></section>`;
  return { path, ...page({ path, title: 'Η σελίδα δεν βρέθηκε', description: 'Η σελίδα δεν βρέθηκε. Δες τα ζώδια σήμερα ή ψάξε στο site.', content, noindex: true }) };
}

export function searchPage() {
  const path = 'anazitisi/index.html';
  const T = {
    placeholder: 'Ψάξε ζώδιο, πλανήτη, ημερομηνία…', clear_search: 'Καθαρισμός', load_more: 'Περισσότερα αποτελέσματα',
    search_label: 'Αναζήτηση στο site', filters_label: 'Φίλτρα', zero_results: 'Δεν βρέθηκε τίποτα για «[SEARCH_TERM]»',
    many_results: '[COUNT] αποτελέσματα για «[SEARCH_TERM]»', one_result: '[COUNT] αποτέλεσμα για «[SEARCH_TERM]»',
    alt_search: 'Δεν βρέθηκε τίποτα για «[SEARCH_TERM]». Αποτελέσματα για «[DIFFERENT_TERM]»',
    search_suggestion: 'Δεν βρέθηκε τίποτα για «[SEARCH_TERM]». Δοκίμασε κάτι άλλο:', searching: 'Αναζήτηση για «[SEARCH_TERM]»…',
  };
  const content = `
<section class="stack"><p class="eyebrow">Βρες γρήγορα</p><h1>Αναζήτηση</h1>
<p class="lede">Ψάξε σε όλες τις σελίδες: ζώδια, προβλέψεις, πλανήτες, Σελήνη, ταρώ, γενέθλια και συμβατότητα.</p></section>
<link rel="stylesheet" href="../pagefind/pagefind-ui.css">
<section class="panel zs-search"><div id="zs-search"></div>
<noscript><p>Η αναζήτηση χρειάζεται JavaScript.</p></noscript>
<p id="zs-search-off" class="muted" hidden>Η αναζήτηση δεν είναι διαθέσιμη αυτή τη στιγμή. Δοκίμασε το <a href="../index.html">μενού</a>.</p></section>
<script src="../pagefind/pagefind-ui.js" onerror="document.getElementById('zs-search-off').hidden=false"></script>
<script>window.addEventListener('DOMContentLoaded',function(){if(!window.PagefindUI)return;var ui=new PagefindUI({element:'#zs-search',showSubResults:true,showImages:false,resetStyles:false,translations:${JSON.stringify(T)}});var q=new URLSearchParams(location.search).get('q');if(q)ui.triggerSearch(q);var i=document.querySelector('#zs-search input');if(i)i.focus();});</script>`;
  return { path, ...page({ path, title: 'Αναζήτηση', description: `Αναζήτηση σε όλες τις σελίδες του ${config.siteName}: ζώδια, προβλέψεις, πλανήτες, Σελήνη, ταρώ και συμβατότητα.`, content, noindex: true }) };
}

// ── Οδηγός: Πώς διαβάζω τον γενέθλιο χάρτη μου; ──────────────────────────
export function guideNatalPage() {
  const path = 'odigos/pos-diavazo-genethlio-xarti/index.html';
  const r = '../../';
  const fig = (file, alt, cap) => `<figure class="shot"><img src="../${file}" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${cap}</figcaption></figure>`;
  const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const content = `
<article class="guide stack-lg">
<header class="stack"><p class="eyebrow">Οδηγός για αρχάριους</p><h1>Πώς διαβάζω τον γενέθλιο χάρτη μου;</h1>
<p class="lede">Ο γενέθλιος χάρτης είναι μια φωτογραφία του ουρανού τη στιγμή που γεννήθηκες: πού βρίσκονταν ο Ήλιος, η Σελήνη και οι πλανήτες, όπως φαίνονταν από τον τόπο γέννησής σου. Εδώ ανοίγουμε μαζί έναν χάρτη στο <a href="${r}xartis/index.html">εργαλείο μας</a> και τον διαβάζουμε βήμα βήμα.</p></header>

<div class="panel stack"><h2>Πριν ξεκινήσουμε: θέσεις και ερμηνείες</h2>
<p><strong>Οι θέσεις είναι υπολογισμός.</strong> Ότι ο Ήλιος βρισκόταν στις 24° των Διδύμων είναι αστρονομικό δεδομένο, που το εργαλείο υπολογίζει με αστρονομικά μοντέλα (VSOP87 και NOVAS του US Naval Observatory).</p>
<p><strong>Οι ερμηνείες είναι αστρολογία.</strong> Τι «σημαίνει» ο Ήλιος στους Διδύμους είναι παράδοση και ερμηνεία, με ψυχαγωγικό χαρακτήρα.</p>
<p>Στο εργαλείο, οι πίνακες και ο τροχός δείχνουν τις θέσεις. Οι κάρτες με κείμενο («Τα τρία βασικά», «Οι πλανήτες σου») δείχνουν τις ερμηνείες.</p></div>

<section class="stack"><h2>Το παράδειγμά μας</h2>
<p>Χρησιμοποιούμε έναν φανταστικό χάρτη: γέννηση <strong>15 Ιουνίου 1985, 08:30, Θεσσαλονίκη</strong>. Βάλε τα ίδια στοιχεία στον <a href="${r}xartis/index.html">γενέθλιο χάρτη</a> για να βλέπεις ό,τι περιγράφουμε, ή βάλε κατευθείαν τα δικά σου.</p>
${fig('1-forma.webp', 'Η φόρμα του γενέθλιου χάρτη συμπληρωμένη με 15/06/1985, 08:30, Θεσσαλονίκη', 'Η φόρμα με τα στοιχεία του παραδείγματος. Με ροζ: ο τόπος γέννησης και η επιλογή «Δεν ξέρω την ώρα».')}</section>

<section class="stack"><h2>Βήμα 1: Έλεγξε τη γραμμή με τα στοιχεία</h2>
<p>Κάτω από τον τίτλο του χάρτη υπάρχει μια γκρι γραμμή με την ημερομηνία, τον τόπο, τη διαφορά ώρας και τις συντεταγμένες. Κοίτα κυρίως το <strong>UTC+03:00</strong>: δείχνει πόσες ώρες μπροστά από την παγκόσμια ώρα ήταν τα ρολόγια στον τόπο και τη χρονιά γέννησης. Τον Ιούνιο του 1985 η Ελλάδα είχε θερινή ώρα, άρα +3. Το εργαλείο το βρίσκει μόνο του, αλλά αν δεις κάτι που δεν σου φαίνεται λογικό, εδώ θα το εντοπίσεις.</p>
${fig('2-stoixeia.webp', 'Η γραμμή στοιχείων κάτω από τον τίτλο του χάρτη', 'Η γραμμή στοιχείων: ημερομηνία, τόπος, UTC+03:00, συντεταγμένες, σύστημα οίκων.')}</section>

<section class="stack"><h2>Βήμα 2: Ο Ήλιος, το ζώδιό σου</h2>
<p>Στον πίνακα δίπλα στον τροχό, η πρώτη γραμμή είναι:</p>
<div class="table-wrap"><table><thead><tr><th>Σώμα</th><th>Ζώδιο</th><th>Μοίρες</th><th>Οίκος</th></tr></thead><tbody>${row(['Ήλιος', 'Δίδυμοι', '24°04′', '12'])}</tbody></table></div>
<p><strong>Η θέση:</strong> τη στιγμή της γέννησης ο Ήλιος βρισκόταν 24 μοίρες και 4 πρώτα λεπτά μέσα στο ζώδιο των Διδύμων. Κάθε ζώδιο έχει 30 μοίρες και κάθε μοίρα 60 πρώτα λεπτά (′).</p>
<p><strong>Η ερμηνεία:</strong> ο Ήλιος δείχνει το «ζώδιο» με την καθημερινή έννοια, τον βασικό σου χαρακτήρα και τι σε κινητοποιεί. Στην κάρτα «Ήλιος» της ενότητας «Τα τρία βασικά» διαβάζεις: «Εκφράζεις την ταυτότητά σου και κυνηγάς τους στόχους σου με περιέργεια, ευελιξία και πολλή κουβέντα, αλλάζοντας εύκολα κατεύθυνση.» Από την κάρτα πας και στη <a href="${r}zodia/didymoi/index.html">σημερινή πρόβλεψη των Διδύμων</a>.</p>
${fig('3-ilios.webp', 'Οι κάρτες Ήλιος, Σελήνη και Ωροσκόπος του παραδείγματος', 'Τα τρία βασικά. Με ροζ: η κάρτα του Ήλιου.')}</section>

<section class="stack"><h2>Βήμα 3: Η Σελήνη, τα συναισθήματά σου</h2>
<div class="table-wrap"><table><thead><tr><th>Σώμα</th><th>Ζώδιο</th><th>Μοίρες</th><th>Οίκος</th></tr></thead><tbody>${row(['Σελήνη', 'Ταύρος', '17°24′', '11'])}</tbody></table></div>
<p><strong>Η θέση:</strong> η Σελήνη ήταν στις 17°24′ του Ταύρου. Είναι το πιο γρήγορο σώμα του χάρτη: αλλάζει ζώδιο περίπου κάθε δυόμισι μέρες.</p>
<p><strong>Η ερμηνεία:</strong> η Σελήνη μιλά για το τι χρειάζεσαι για να νιώσεις ασφάλεια και πώς αντιδράς συναισθηματικά. Πολλοί αναγνωρίζουν τον εαυτό τους περισσότερο στη Σελήνη παρά στον Ήλιο. Στην κάρτα «Σελήνη» διαβάζεις ότι βρίσκεις ηρεμία στη σταθερότητα, στο καλό φαγητό και στη σωματική επαφή.</p></section>

<section class="stack"><h2>Βήμα 4: Ο ωροσκόπος, πώς σε βλέπουν</h2>
<div class="table-wrap"><table><thead><tr><th>Σημείο</th><th>Ζώδιο</th><th>Μοίρες</th></tr></thead><tbody>${row(['Ωροσκόπος', 'Καρκίνος', '26°03′'])}${row(['Μεσουράνημα', 'Κριός', '9°40′'])}</tbody></table></div>
<p><strong>Η θέση:</strong> ο ωροσκόπος είναι το σημείο του ζωδιακού που ανέτειλε στον ανατολικό ορίζοντα τη στιγμή της γέννησης. Στον τροχό είναι η χοντρή γραμμή αριστερά με την ένδειξη <strong>ΩΡ</strong>. Το μεσουράνημα είναι το ψηλότερο σημείο του ουρανού εκείνη τη στιγμή, η χοντρή γραμμή επάνω με την ένδειξη <strong>ΜΟ</strong>.</p>
<p><strong>Η ερμηνεία:</strong> ο ωροσκόπος δείχνει την πρώτη εντύπωση που δίνεις και τον τρόπο που ξεκινάς κάτι νέο. Με ωροσκόπο Καρκίνο, η κάρτα γράφει ότι δίνεις αρχικά μια εικόνα συγκρατημένη και τρυφερή.</p>
<p>Ο ωροσκόπος αλλάζει ζώδιο περίπου κάθε δύο ώρες, και μία μοίρα περίπου κάθε τέσσερα λεπτά. Γι’ αυτό η ακριβής ώρα γέννησης μετράει.</p>
${fig('4-trochos.webp', 'Ο ζωδιακός τροχός του παραδείγματος με κυκλωμένες τις ενδείξεις ΩΡ και ΜΟ', 'Ο τροχός: ΩΡ = ωροσκόπος (αριστερά), ΜΟ = μεσουράνημα (επάνω). Οι αριθμοί 1–12 στο εσωτερικό είναι οι οίκοι.')}</section>

<section class="stack"><h2>Βήμα 5: Οι οίκοι, σε ποιον τομέα της ζωής</h2>
<p>Η στήλη <strong>Οίκος</strong> λέει σε ποιον από τους 12 οίκους πέφτει κάθε πλανήτης. Οι οίκοι χωρίζουν τον ουρανό σε 12 τομείς της ζωής, ξεκινώντας από τον ωροσκόπο: ο 1ος είναι ο εαυτός, ο 7ος οι σχέσεις, ο 10ος η καριέρα κ.λπ.</p>
<p>Στο παράδειγμα ο Ήλιος είναι στον <strong>12ο οίκο</strong>. Στην ενότητα «Οι πλανήτες σου» διαβάζεις: «Η ζωτικότητα και η ανάγκη σου να ξεχωρίσεις στρέφονται στον τομέα της ξεκούρασης και του εσωτερικού σου κόσμου.» Κάθε κάρτα εκεί συνδυάζει το ζώδιο του πλανήτη (πώς εκφράζεται) με τον οίκο του (πού εκφράζεται). Για το πού ακριβώς ξεκινά κάθε οίκος, άνοιξε τις «Ακμές οίκων» κάτω από τον πίνακα.</p>
${fig('5-planites.webp', 'Η ενότητα Οι πλανήτες σου με την κάρτα Ο Ήλιος στον 12ο οίκο', 'Οι πλανήτες σου. Με ροζ: ο Ήλιος στον 12ο οίκο.')}</section>

<section class="stack"><h2>Βήμα 6: Ο τροχός με μια ματιά</h2>
<ul class="plain">
<li><strong>Εξωτερικός δακτύλιος:</strong> τα 12 ζώδια, με χρώμα ανά στοιχείο (φωτιά, γη, αέρας, νερό).</li>
<li><strong>Σύμβολα στο εσωτερικό:</strong> οι πλανήτες. Μια μικρή γραμμή δείχνει την ακριβή τους μοίρα. Αν περάσεις το ποντίκι από πάνω, βλέπεις όνομα, μοίρες και ζώδιο.</li>
<li><strong>Μικρό «R»:</strong> ο πλανήτης ήταν ανάδρομος (βήμα 8).</li>
<li><strong>Γραμμές στο κέντρο:</strong> οι όψεις. Συνεχείς μωβ για τις αρμονικές, διακεκομμένες ροζ για τις τεταμένες.</li>
</ul></section>

<section class="stack"><h2>Βήμα 7: Οι όψεις, πώς «μιλάνε» οι πλανήτες μεταξύ τους</h2>
<p>Όψη λέγεται μια συγκεκριμένη γωνία ανάμεσα σε δύο πλανήτες: 0° (σύνοδος), 60° (εξάγωνο), 90° (τετράγωνο), 120° (τρίγωνο), 180° (αντίθεση). Ο πίνακας «Όψεις» τις δείχνει με τη στενότερη πρώτη.</p>
<p>Παράδειγμα από τον χάρτη μας: <strong>Σελήνη □ Δίας, απόκλιση 0°34′</strong>. Η απόκλιση λέει πόσο απέχει η γωνία από το ακριβές τετράγωνο: όσο μικρότερη, τόσο πιο έντονη θεωρείται η όψη. Η στήλη «Σημασία» δίνει τη γενική ερμηνεία του τύπου όψης.</p></section>

<section class="stack"><h2>Βήμα 8: Τι σημαίνει το «R»</h2>
<p>Στο παράδειγμα, Δίας, Κρόνος, Ουρανός, Ποσειδώνας και Πλούτωνας έχουν <strong>R</strong>: ήταν ανάδρομοι. Από τη Γη έμοιαζαν να κινούνται προς τα πίσω στον ζωδιακό. Είναι οπτικό φαινόμενο, όχι πραγματική αλλαγή πορείας. Αστρολογικά θεωρείται ότι η ενέργεια του πλανήτη στρέφεται περισσότερο προς τα μέσα. Δες και πότε είναι ανάδρομοι οι πλανήτες αυτή την περίοδο στη σελίδα <a href="${r}anadromoi/index.html">Ανάδρομοι πλανήτες</a>.</p></section>

<section class="stack"><h2>Αν δεν ξέρεις την ώρα γέννησης</h2>
<p>Τσέκαρε <strong>«Δεν ξέρω την ώρα»</strong>. Το εργαλείο υπολογίζει τότε τις θέσεις για το μεσημέρι (12:00) της ημέρας γέννησης και:</p>
<ul class="plain">
<li><strong>Δεν δείχνει ωροσκόπο, μεσουράνημα και οίκους.</strong> Η κάρτα «Ωροσκόπος» γράφει «Χρειάζεται ώρα», η στήλη «Οίκος» έχει παύλες και λείπουν οι «Ακμές οίκων».</li>
<li><strong>Οι αργοί πλανήτες μένουν σχεδόν ίδιοι.</strong> Στο παράδειγμα ο Κρόνος είναι 22°41′ Σκορπιός στις 12:00 και 22°42′ στις 08:30.</li>
<li><strong>Η Σελήνη μπορεί να διαφέρει αρκετά.</strong> Στο παράδειγμα είναι 19°08′ Ταύρος στις 12:00 αντί για 17°24′ στις 08:30. Μέσα σε μια μέρα κινείται έως και 15°, οπότε αν βρίσκεται κοντά στην αρχή ή στο τέλος ενός ζωδίου, το εργαλείο σε προειδοποιεί ότι μπορεί να ήταν στο διπλανό.</li>
</ul>
<p>Την ακριβή ώρα θα τη βρεις στη ληξιαρχική πράξη γέννησης.</p>
${fig('6-xoris-ora.webp', 'Οι κάρτες του παραδείγματος χωρίς ώρα γέννησης, με την κάρτα Χρειάζεται ώρα', 'Χωρίς ώρα γέννησης: η κάρτα του ωροσκόπου γράφει «Χρειάζεται ώρα».')}</section>

<section class="panel stack"><h2>Τι να κάνεις μετά</h2>
<ul class="plain">
<li>Δες πώς κινούνται σήμερα οι πλανήτες πάνω στον χάρτη σου στο <a href="${r}prosopiko/index.html">Προσωπικό ωροσκόπιο</a>. Αν τσέκαρες «Θυμήσου τα στοιχεία μου», ανοίγει κατευθείαν.</li>
<li>Σύγκρινε τον χάρτη σου με κάποιον άλλο στη <a href="${r}synastria/index.html">Συναστρία</a>.</li>
<li>Δες πού βρίσκονται οι πλανήτες κάθε μέρα του μήνα στην <a href="${r}efimerida/index.html">Εφημερίδα πλανητών</a>.</li>
</ul>
<p><a class="btn" href="${r}xartis/index.html">Φτιάξε τον χάρτη σου</a></p></section>
</article>`;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'Article', headline: 'Πώς διαβάζω τον γενέθλιο χάρτη μου;', inLanguage: 'el', datePublished: '2026-11-05', author: { '@type': 'Organization', name: config.siteName }, publisher: { '@type': 'Organization', name: config.company.name } };
  return { path, ...page({ path, title: 'Πώς διαβάζω τον γενέθλιο χάρτη μου; Οδηγός για αρχάριους', titleExact: true, description: 'Βήμα βήμα: Ήλιος, Σελήνη, ωροσκόπος, οίκοι και όψεις στον δωρεάν γενέθλιο χάρτη του Ζώδια Σήμερα, με παράδειγμα και τι αλλάζει αν δεν ξέρεις την ώρα.', content, jsonLd }) };
}

// ── Ο Χ στον έρωτα / Η γυναίκα Χ / Ο άντρας Χ ──────────────────────────
export function profilePages(PROFILES) {
  const out = [];
  SIGNS.forEach((s, i) => {
    const P = PROFILES[s.slug];
    if (!P) return;
    const root = '../../../';
    const one = { didymoi: 'Δίδυμος', ichthyes: 'Ιχθύς' }[s.slug] || s.name; // «η γυναίκα Δίδυμος», «ο άντρας Ιχθύς»
    const best = SIGNS.map((o, j) => [compatScores(i, j).love, j]).filter(([, j]) => j !== i).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3)
      .map(([, j]) => `<a class="chip" href="${root}symvatotita/${pairSlug(i, j)}/index.html">${glyph(SIGNS[j].symbol)} ${SIGNS[j].name}</a>`).join('');
    const tabs = (cur) => `<nav class="chips" aria-label="Το ζώδιο ${s.gen}">${[['erotas', `${s.name} στον έρωτα`], ['gynaika', `Η γυναίκα ${one}`], ['antras', `Ο άντρας ${one}`]].map(([k, l]) => `<a class="chip"${k === cur ? ' aria-current="page"' : ''} href="${root}zodia/${s.slug}/${k}/index.html">${l}</a>`).join('')}<a class="chip" href="${root}zodia/${s.slug}/index.html">Σήμερα</a></nav>`;
    const faq = `<section class="stack"><h2>Συχνές ερωτήσεις</h2>${P.faq.map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>`;
    const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: P.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
    const common = `<section class="stack"><h2>Ταιριάζει περισσότερο με</h2><div class="chips">${best}</div><p class="muted" style="font-size:.85rem">Από τη συμβατότητα των ηλιακών ζωδίων. Για ακριβή εικόνα δοκίμασε τη <a href="${root}synastria/index.html">συναστρία</a>.</p></section>`;
    const hero = (h1, sub) => `<section class="hero-sign el-${s.element}">${glyph(s.symbol)}<h1>${h1}</h1><p class="muted">${sub}</p></section>`;
    const P_ = (t) => `<p>${esc(t)}</p>`;
    {
      const path = `zodia/${s.slug}/erotas/index.html`;
      const L = P.love;
      const content = `${hero(`${s.name} στον έρωτα`, `${s.dates} · ${ELEMENTS[s.element].name}`)}${tabs('erotas')}
<section class="reading">${P_(s.love)}<h2>Πώς ${s.pluralName ? 'ερωτεύονται' : 'ερωτεύεται'}</h2>${P_(L.style)}<h2>Τι ${s.pluralName ? 'χρειάζονται' : 'χρειάζεται'} σε μια σχέση</h2>${P_(L.needs)}<h2>Ως ${s.pluralName ? 'σύντροφοι' : 'σύντροφος'}</h2>${P_(L.inRelationship)}<h2>Τι ${s.pluralName ? 'τους' : 'τον'} απωθεί</h2>${P_(L.turnoffs)}<h2>Πώς να κερδίσεις την καρδιά ${s.gen}</h2>${P_(L.win)}</section>
${adSlot()}${common}${faq}`;
      out.push({ path, ...page({ path, title: `${s.name} στον έρωτα: πώς ${s.pluralName ? 'ερωτεύονται και τι χρειάζονται' : 'ερωτεύεται και τι χρειάζεται'}`, description: `${s.name} στον έρωτα: ${L.style.split('. ')[0]}. Τι χρειάζεται σε μια σχέση, πώς να κερδίσεις την καρδιά ${s.gen} και με ποια ζώδια ταιριάζει.`.slice(0, 300), content, jsonLd: faqLd }) });
    }
    for (const [k, who, art] of [['gynaika', P.woman, 'Η γυναίκα'], ['antras', P.man, 'Ο άντρας']]) {
      const path = `zodia/${s.slug}/${k}/index.html`;
      const pr = k === 'gynaika' ? 'την' : 'τον';
      const guide = LOVE_GUIDES[`${s.slug}/${k}`];
      const guideDate = guide && guide.date <= buildDate ? guide.date : undefined;
      const content = `${hero(`${art} ${one}`, `${s.dates} · ${ELEMENTS[s.element].name} · Κυβερνήτης: ${BODY_NAMES[s.ruler].short}`)}${tabs(k)}
<section class="reading">${P_(who.intro)}<h2>Στον έρωτα</h2>${P_(who.love)}<h2>Στη δουλειά</h2>${P_(who.work)}<h2>Πώς να ${pr} πλησιάσεις</h2>${P_(who.approach)}</section>
${guide ? guide.sections.map((x) => `<section class="stack prose"><h2>${esc(x.h)}</h2>${x.html}</section>`).join('') : ''}
<section class="split"><div class="stack"><h3>Δυνατά σημεία</h3><ul class="plain">${s.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="stack"><h3>Προκλήσεις</h3><ul class="plain">${s.challenges.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></section>
${adSlot()}${common}${guide && guide.faq ? `<section class="stack"><h2>Συχνές ερωτήσεις</h2>${guide.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>` : ''}`;
      const title = guide ? guide.title : `${art} ${one}: χαρακτήρας, έρωτας και πώς να ${pr} κατακτήσεις`;
      const description = guide ? guide.description : `${art} ${one}: ${who.intro.split('. ')[0]}. Στον έρωτα, στη δουλειά και πώς να ${pr} πλησιάσεις.`.slice(0, 300);
      out.push({ path, ...page({ path, title, description, content, ...(guide ? { ogType: 'article', jsonLd: articleLd({ path, headline: title, description, published: guideDate, modified: guideDate, image: ogImage(s.slug) }) } : {}) }) });
    }
  });
  return out;
}


// ── Προσωπικό ωροσκόπιο σε PDF (πληρωμένο, 9,90 €) ───────────────────────
const ORDER_FAQ = [
  ['Ποιος γράφει το ωροσκόπιο;', 'Είναι αυτόματη ανάλυση. Ο χάρτης υπολογίζεται με ακρίβεια από την ημερομηνία, την ώρα και τον τόπο γέννησής σου, και τα κείμενα συντίθενται αυτόματα από βιβλιοθήκη ερμηνειών που γράψαμε για κάθε θέση και όψη. Δεν το γράφει προσωπικά αστρολόγος.'],
  ['Πότε θα το λάβω;', 'Συνήθως μέσα σε λίγα λεπτά μετά την πληρωμή, και το αργότερο μέσα σε μία ώρα, στο email που θα δώσεις στη σελίδα πληρωμής. Αν δεν το βρεις, κοίτα και στα ανεπιθύμητα (spam) ή γράψε μας.'],
  ['Τι γίνεται αν δεν ξέρω την ώρα γέννησης;', 'Χρειάζεται η ώρα, έστω κατά προσέγγιση, γιατί από αυτή βγαίνουν ο ωροσκόπος και οι δώδεκα οίκοι, που είναι μεγάλο μέρος του ωροσκοπίου. Θα τη βρεις στη ληξιαρχική πράξη γέννησης.'],
  ['Μπορώ να το κάνω δώρο;', 'Ναι. Συμπλήρωσε τα στοιχεία του ανθρώπου που θα το πάρει και το email σου στη σελίδα πληρωμής. Το PDF θα έρθει σε σένα για να του το προωθήσεις.'],
  ['Κι αν δεν μου αρέσει;', `Γράψε μας στο ${config.company.email} μέσα σε 14 ημέρες και σου επιστρέφουμε όλα τα χρήματα, χωρίς ερωτήσεις.`],
  ['Είναι ασφαλής η πληρωμή;', 'Η πληρωμή γίνεται στη σελίδα της Stripe, με κάρτα, Apple Pay ή Google Pay. Εμείς δεν βλέπουμε ποτέ τα στοιχεία της κάρτας σου.'],
];
const ORDER_PRICE = '9,90 €';

export function orderPage(script) {
  const path = 'prosopiko-oroskopio/index.html';
  const root = '../';
  const content = `
<section class="stack"><p class="eyebrow">PDF 26+ σελίδων · ${ORDER_PRICE}</p><h1>Το προσωπικό σου ωροσκόπιο</h1>
<p class="lede">Ο γενέθλιος χάρτης σου, ερμηνευμένος σε ένα όμορφο PDF στα ελληνικά: χαρακτήρας, έρωτας, καριέρα, οικογένεια, οι δώδεκα οίκοι, οι όψεις των πλανητών σου και οι επόμενοι 12 μήνες μήνα προς μήνα, με ημερομηνίες. Στο email σου σε λίγα λεπτά.</p></section>
<div class="oro-previews" style="display:grid;grid-template-columns:repeat(3,1fr);gap:.6rem">
${[['exofyllo', 'Εξώφυλλο'], ['xartis', 'Ο χάρτης σου'], ['minas', 'Οι μήνες της χρονιάς']].map(([f, alt]) => `<figure style="margin:0"><img src="${root}oroskopio/${f}.webp" width="745" height="1053" alt="Δείγμα: ${alt}" loading="lazy" style="width:100%;height:auto;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.18)"><figcaption class="muted" style="font-size:.8rem;text-align:center">${alt}</figcaption></figure>`).join('')}
</div>
<section class="stack-lg"><h2>Τι περιέχει</h2>
<div class="reading"><ul>
<li><strong>Ο χάρτης σου</strong>: τροχός, θέσεις πλανητών, ωροσκόπος, μεσουράνημα και οίκοι (Placidus).</li>
<li><strong>Ποιος είσαι</strong>: Ήλιος, Σελήνη, ωροσκόπος, Ερμής, Αφροδίτη, Άρης, στοιχεία και τρόποι.</li>
<li><strong>Έρωτας και σχέσεις</strong>: τι χρειάζεσαι, με ποια ζώδια ταιριάζεις, συμβουλές.</li>
<li><strong>Καριέρα και χρήματα</strong>: δυνατά σημεία, επαγγέλματα που σου ταιριάζουν.</li>
<li><strong>Οικογένεια, φίλοι, ευεξία</strong> και τα τυχερά σου (μέρα, χρώμα, αριθμοί).</li>
<li><strong>Οι 12 οίκοι και οι 10 σημαντικότερες όψεις</strong> του χάρτη σου.</li>
<li><strong>Οι επόμενοι 12 μήνες</strong>: οι μεγάλες διελεύσεις, νέες σελήνες και πανσέληνοι, εκλείψεις, ανάδρομοι πλανήτες και οι καλύτερες μέρες κάθε μήνα.</li>
</ul></div></section>
<form id="or-form" class="panel natal-form" novalidate>${birthFields('or', 'Όνομα <small class="muted">(όπως θα γράφει το ωροσκόπιο)</small>')}
  <fieldset class="field wide" style="border:0;padding:0;margin:0"><legend style="padding:0;margin-bottom:.3rem">Το κείμενο να απευθύνεται σε</legend>
    <label class="check"><input type="radio" name="or-g" value="f"> Γυναίκα</label>
    <label class="check"><input type="radio" name="or-g" value="m"> Άνδρα</label>
  </fieldset>
  <label class="check wide"><input id="or-terms" type="checkbox"> <span>Διάβασα και αποδέχομαι τους <a href="${root}oroi/index.html#oroskopio">όρους</a> και την <a href="${root}apporito/index.html">πολιτική απορρήτου</a>.</span></label>
  <label class="check wide"><input id="or-auto" type="checkbox"> <span>Καταλαβαίνω ότι πρόκειται για αυτόματη ανάλυση για ψυχαγωγία, που παραδίδεται αμέσως με email.</span></label>
  <p id="or-error" class="error wide" role="alert" hidden></p>
  <div class="wide"><button id="or-submit" type="submit" class="btn">Συνέχεια στην πληρωμή · ${ORDER_PRICE}</button></div>
  <p class="muted wide" style="font-size:.85rem">Πληρωμή με κάρτα, Apple Pay ή Google Pay στη σελίδα της Stripe. Το email σου το δίνεις εκεί. Δεν ικανοποιήθηκες; Επιστροφή χρημάτων μέσα σε 14 ημέρες.</p>
</form>
<section class="stack-lg"><h2>Με ειλικρίνεια</h2>
<div class="reading"><p>Το ωροσκόπιο είναι <strong>αυτόματη ανάλυση</strong>: ο χάρτης υπολογίζεται με αστρονομική ακρίβεια και τα κείμενα συντίθενται από τη βιβλιοθήκη ερμηνειών μας για τις θέσεις και τις όψεις του δικού σου χάρτη. Δεν το γράφει προσωπικά αστρολόγος. Η αστρολογία δεν είναι επιστήμη: διάβασέ το για ψυχαγωγία και αυτογνωσία, όχι ως συμβουλή για υγεία, χρήματα ή αποφάσεις ζωής.</p></div></section>
<section class="stack"><h2>Συχνές ερωτήσεις</h2>
${ORDER_FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>
<p class="muted">Θέλεις πρώτα να δεις τον χάρτη σου δωρεάν; <a href="${root}xartis/index.html">Γενέθλιος χάρτης</a>.</p>
<script src="${root}assets/astronomy.min.js"></script>
<script>${script}</script>`;
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: ORDER_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'Product', name: 'Προσωπικό ωροσκόπιο (PDF)', description: 'Αυτόματη ερμηνεία γενέθλιου χάρτη με πρόβλεψη 12 μηνών, σε PDF στα ελληνικά.', brand: { '@type': 'Brand', name: config.siteName }, offers: { '@type': 'Offer', price: '9.90', priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: `${config.siteUrl}/prosopiko-oroskopio/` } },
  ];
  return { path, ...page({ path, title: 'Προσωπικό ωροσκόπιο σε PDF', description: 'Το προσωπικό σου ωροσκόπιο από τον γενέθλιο χάρτη σου: χαρακτήρας, έρωτας, καριέρα, οίκοι, όψεις και οι επόμενοι 12 μήνες, σε PDF στα ελληνικά. 9,90 €.', content, jsonLd }) };
}

export function orderThanksPage() {
  const path = 'prosopiko-oroskopio/efcharistoume/index.html';
  const c = C_();
  const content = `
<section class="stack"><p class="eyebrow">Η πληρωμή ολοκληρώθηκε</p><h1>Ευχαριστούμε!</h1>
<p class="lede">Το προσωπικό σου ωροσκόπιο ετοιμάζεται και θα έρθει στο email που έδωσες, συνήθως μέσα σε λίγα λεπτά και το αργότερο μέσα σε μία ώρα.</p></section>
<section class="panel stack">
<p>Αν δεν το βρεις, κοίτα και στα <strong>ανεπιθύμητα (spam)</strong> ή στις «Προωθήσεις».</p>
<p>Για οτιδήποτε, γράψε μας στο <strong class="num" style="user-select:all">${esc(c.email)}</strong>. Η απόδειξη πληρωμής έρχεται ξεχωριστά από τη Stripe.</p>
</section>
<p><a class="btn" href="../../index.html">Πίσω στα ζώδια σήμερα</a></p>`;
  return { path, ...page({ path, title: 'Ευχαριστούμε για την παραγγελία', description: 'Η παραγγελία του προσωπικού σου ωροσκοπίου ολοκληρώθηκε.', content, noindex: true }) };
}
