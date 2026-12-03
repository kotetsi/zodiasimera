// Ταρώ ημέρας: μία κάρτα των Μεγάλων Αρκάνων για τη μέρα και μία για κάθε ζώδιο,
// σταθερή για όλους όλη τη μέρα, και μία μόνιμη σελίδα για κάθε κάρτα.
import { SIGNS } from '../content/signs.js';
import { TAROT, YESNO } from '../content/tarot-texts.js';
import { fmtIsoLong } from '../horoscope.js';
import { page, esc, glyph, adSlot, articleLd, breadcrumbLd, crumbs } from './layout.js';

const VERDICT = { yes: 'Ναι', maybe: 'Ίσως', no: 'Όχι' };
// Η ετυμηγορία φαίνεται ήδη μεγάλη, οπότε δεν την επαναλαμβάνουμε στην αρχή του κειμένου
const ynText = (slug) => YESNO[slug][1].replace(/^(Ναι|Όχι)\. /, '');

function hash(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const cardOfDay = (iso, key = 'day') => TAROT[hash(`${iso}:tarot:${key}`) % TAROT.length];
const cardPath = (c) => `taro/${c.slug}/index.html`;
const cardFace = (c, h = 'h3') => `<div class="tarot-card"><span class="num">${c.num}</span><span class="g">${c.sym}︎</span><${h}>${esc(c.name)}</${h}><p class="muted" style="color:#c9bff0">${c.keywords.join(' · ')}</p></div>`;

export function tarotIndexPage(iso) {
  const path = 'taro/index.html';
  const root = '../';
  const day = cardOfDay(iso);
  const perSign = SIGNS.map((s) => {
    const c = cardOfDay(iso, s.slug);
    return `<article class="panel stack el-${s.element}"><h3>${glyph(s.symbol)} ${s.name}: <a href="${root}${cardPath(c)}">${esc(c.name)}</a></h3><p>${esc(c.advice)}</p></article>`;
  }).join('');
  const all = TAROT.map((c) => `<a class="sign-card" href="${root}${cardPath(c)}"><span class="g">${c.sym}︎</span><strong>${esc(c.name)}</strong><small>${c.num} · ${c.keywords[0]}</small></a>`).join('');
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Ταρώ ημέρας', path]];
  const content = `
${crumbs(trail, root)}
<section class="split">
  <div class="stack">
    <p class="eyebrow">${esc(fmtIsoLong(iso))}</p>
    <h1>Ταρώ ημέρας: ${esc(day.name)}</h1>
    <p class="lede">${esc(day.meaning)}</p>
    <p><strong>Στον έρωτα:</strong> ${esc(day.love)}</p>
    <p><strong>Στη δουλειά:</strong> ${esc(day.work)}</p>
    <p class="advice">${esc(day.advice)}</p>
    <p>Έχεις μια συγκεκριμένη ερώτηση; Δοκίμασε την <a href="${root}taro/nai-i-oxi/index.html">ταρώ Ναι ή Όχι</a>.</p>
  </div>
  ${cardFace(day, 'h2')}
</section>
${adSlot()}
<section class="stack-lg"><h2>Η κάρτα της ημέρας για κάθε ζώδιο</h2><div class="readings">${perSign}</div></section>
<section class="stack"><h2>Πώς λειτουργεί</h2><p>Κάθε μέρα «τραβάμε» μία κάρτα από τα 22 Μεγάλα Αρκάνα για τη μέρα και μία για κάθε ζώδιο. Η κάρτα μένει ίδια για όλους μέχρι τα μεσάνυχτα. Η ταρώ εδώ είναι για ψυχαγωγία και για λίγο αναστοχασμό: μια αφορμή να σκεφτείς τη μέρα σου από άλλη οπτική.</p>
<p class="chips"><a class="chip" href="${root}taro/nai-i-oxi/index.html">Ταρώ Ναι ή Όχι</a><a class="chip" href="${root}index.html">Ζώδια σήμερα</a><a class="chip" href="${root}zodia-avrio/index.html">Ζώδια αύριο</a></p></section>
<section class="stack-lg"><h2>Οι 22 κάρτες των Μεγάλων Αρκάνων</h2><div class="signs">${all}</div></section>`;
  const title = `Ταρώ ημέρας: ${day.name}, η κάρτα για σήμερα και για κάθε ζώδιο`;
  const description = `Ταρώ ημέρας, ${fmtIsoLong(iso)}: ${day.name} (${day.keywords.join(', ')}). Τι σημαίνει για έρωτα και δουλειά, και η κάρτα της ημέρας για κάθε ζώδιο.`;
  return { path, ...page({ path, title, titleExact: false, description, content, ogType: 'article', jsonLd: [articleLd({ path, headline: title, description, modified: iso }), breadcrumbLd(trail)] }) };
}

export function tarotCardPage(k) {
  const c = TAROT[k];
  const path = cardPath(c);
  const root = '../../';
  const prev = TAROT[(k + TAROT.length - 1) % TAROT.length], next = TAROT[(k + 1) % TAROT.length];
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Ταρώ', 'taro/index.html'], [c.name, path]];
  const content = `
${crumbs(trail, root)}
<section class="split">
  <div class="stack">
    <p class="eyebrow">Μεγάλα Αρκάνα · ${c.num}</p>
    <h1>${esc(c.name)}: η σημασία της κάρτας στην ταρώ</h1>
    <p class="lede">${esc(c.meaning)}</p>
  </div>
  ${cardFace(c, 'h2')}
</section>
<section class="trio">
  <div class="panel stack"><h2>Στον έρωτα</h2><p>${esc(c.love)}</p></div>
  <div class="panel stack"><h2>Στη δουλειά</h2><p>${esc(c.work)}</p></div>
  <div class="panel stack"><h2>Η συμβουλή</h2><p>${esc(c.advice)}</p></div>
</section>
${adSlot()}
<section class="stack"><h2>Λέξεις-κλειδιά</h2><p class="chips">${c.keywords.map((w) => `<span class="chip">${esc(w)}</span>`).join('')}</p>
<p><a href="${root}taro/index.html">Ποια κάρτα βγήκε σήμερα; Δες την ταρώ ημέρας</a></p></section>
<nav class="month-nav" aria-label="Άλλες κάρτες"><a href="${root}${cardPath(prev)}">← ${esc(prev.name)}</a><a href="${root}taro/index.html">Όλες οι κάρτες</a><a href="${root}${cardPath(next)}">${esc(next.name)} →</a></nav>`;
  const title = `${c.name} στην ταρώ: σημασία για έρωτα, δουλειά και συμβουλή`;
  const description = `${c.name} (${c.num}) στην ταρώ: ${c.keywords.join(', ')}. Τι σημαίνει η κάρτα γενικά, στον έρωτα και στη δουλειά, και ποια είναι η συμβουλή της.`;
  return { path, lastmod: '2026-11-07', ...page({ path, title, description, content, ogType: 'article', jsonLd: [articleLd({ path, headline: title, description, published: '2026-11-07' }), breadcrumbLd(trail)] }) };
}

// ── Ταρώ «Ναι ή Όχι»: ο επισκέπτης τραβά μία κάρτα στον browser ───────────
const YN_FAQ = [
  ['Πώς κάνω σωστά την ερώτηση;', 'Ρώτα κάτι συγκεκριμένο που απαντιέται με ναι ή όχι, για το εγγύς μέλλον, π.χ. «Θα πάει καλά η συνέντευξη της Πέμπτης;». Απόφυγε τις διπλές ερωτήσεις και τις ερωτήσεις για άλλους ανθρώπους χωρίς να σε αφορούν.'],
  ['Μπορώ να ρωτήσω ξανά το ίδιο;', 'Μπορείς, αλλά η παράδοση λέει να σεβαστείς την πρώτη κάρτα. Αν ξαναρωτάς μέχρι να βγει το «ναι», η απάντηση ήδη υπάρχει μέσα σου.'],
  ['Αποθηκεύεται η ερώτησή μου;', 'Όχι. Η ερώτηση δεν στέλνεται και δεν αποθηκεύεται πουθενά· η κάρτα επιλέγεται τυχαία μέσα στον browser σου.'],
  ['Είναι πρόβλεψη;', 'Όχι. Η ταρώ εδώ είναι για ψυχαγωγία και αναστοχασμό: μια αφορμή να δεις την ερώτησή σου από άλλη οπτική. Για σοβαρές αποφάσεις υγείας, χρημάτων ή νομικών θεμάτων μίλα με ειδικό.'],
];
export function tarotYesNoPage() {
  const path = 'taro/nai-i-oxi/index.html';
  const root = '../../';
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Ταρώ', 'taro/index.html'], ['Ναι ή Όχι', path]];
  const data = TAROT.map((c) => ({ s: c.slug, n: c.name, u: c.num, y: c.sym, a: YESNO[c.slug][0], t: ynText(c.slug), d: c.advice }));
  const rows = TAROT.map((c) => `<tr><td><a href="${root}${cardPath(c)}">${esc(c.name)}</a></td><td><span class="yn-tag yn-${YESNO[c.slug][0]}">${VERDICT[YESNO[c.slug][0]]}</span></td><td>${esc(ynText(c.slug))}</td></tr>`).join('');
  const script = `(function(){var C=${JSON.stringify(data)},V=${JSON.stringify(VERDICT)},R='${root}';
var btn=document.getElementById('yn-draw'),out=document.getElementById('yn-result'),q=document.getElementById('yn-q');
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function pick(){var a=new Uint32Array(1);(window.crypto||window.msCrypto).getRandomValues(a);return C[a[0]%C.length]}
btn.addEventListener('click',function(){var c=pick(),qs=q.value.trim();btn.disabled=true;out.innerHTML='<p class="muted">Ανακατεύω την τράπουλα…</p>';
setTimeout(function(){out.innerHTML='<div class="split yn-out"><div class="tarot-card"><span class="num">'+c.u+'</span><span class="g">'+c.y+'︎</span><h3>'+esc(c.n)+'</h3></div><div class="stack">'+(qs?'<p class="muted">Η ερώτησή σου: «'+esc(qs)+'»</p>':'')+'<p class="yn-verdict yn-'+c.a+'">'+V[c.a]+'</p><p>'+esc(c.t)+'</p><p class="advice">'+esc(c.d)+'</p><p class="chips"><a class="chip" href="'+R+'taro/'+c.s+'/index.html">Τι σημαίνει '+esc(c.n)+'</a><a class="chip" href="'+R+'taro/index.html">Ταρώ ημέρας</a></p></div></div>';
btn.disabled=false;btn.textContent='Κάνε νέα ερώτηση';out.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})},700)});})();`;
  const content = `
${crumbs(trail, root)}
<section class="stack"><p class="eyebrow">Ταρώ για ψυχαγωγία</p><h1>Ταρώ Ναι ή Όχι</h1>
<p class="lede">Σκέψου μια ερώτηση που απαντιέται με «ναι» ή «όχι», συγκεντρώσου για λίγο και τράβηξε μία κάρτα από τα 22 Μεγάλα Αρκάνα. Η κάρτα δίνει την απάντηση και μια συμβουλή.</p></section>
<div class="panel stack yn-box">
  <label class="field"><span>Η ερώτησή σου <small class="muted">(προαιρετικά, δεν αποθηκεύεται)</small></span><input id="yn-q" type="text" maxlength="140" placeholder="π.χ. Θα πάει καλά η αυριανή συνάντηση;"></label>
  <div><button id="yn-draw" type="button" class="btn">Τράβηξε μια κάρτα</button></div>
  <noscript><p>Το τράβηγμα της κάρτας χρειάζεται JavaScript.</p></noscript>
</div>
<div id="yn-result" class="stack-lg" aria-live="polite"></div>
${adSlot()}
<section class="stack-lg"><h2>Τι απαντά κάθε κάρτα</h2>
<div class="reading"><p>Στην ταρώ «ναι ή όχι» κάθε κάρτα έχει μια παραδοσιακή απάντηση. Οι φωτεινές κάρτες, όπως ο Ήλιος, το Αστέρι και ο Κόσμος, λένε καθαρό «ναι». Ο Πύργος, ο Διάβολος και ο Θάνατος λένε «όχι». Κάποιες, όπως η Ιέρεια και η Σελήνη, λένε «ίσως»: η απάντηση δεν έχει φανεί ακόμα ή εξαρτάται από σένα.</p></div>
<div class="table-wrap"><table><thead><tr><th>Κάρτα</th><th>Απάντηση</th><th>Τι σημαίνει</th></tr></thead><tbody>${rows}</tbody></table></div></section>
<section class="stack"><h2>Συχνές ερωτήσεις</h2>
${YN_FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}</section>
<script>${script}</script>`;
  const title = 'Ταρώ Ναι ή Όχι: κάνε την ερώτησή σου, τράβηξε μια κάρτα';
  const description = 'Δωρεάν ταρώ Ναι ή Όχι: σκέψου μια ερώτηση και τράβηξε μία από τις 22 κάρτες των Μεγάλων Αρκάνων. Δες την απάντηση και τι σημαίνει κάθε κάρτα.';
  const jsonLd = [breadcrumbLd(trail), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: YN_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return { path, ...page({ path, title, description, content, jsonLd }) };
}

export const tarotPages = (iso) => [tarotIndexPage(iso), tarotYesNoPage(), ...TAROT.map((_, k) => tarotCardPage(k))];

