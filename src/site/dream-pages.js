// Ονειροκρίτης: αρχική με «όνειρο της ημέρας», αναζήτηση και όλα τα όνειρα ανά κατηγορία,
// και μία μόνιμη σελίδα για κάθε όνειρο (/oneirokritis/<slug>/).
import { DREAMS, DREAM_CATS } from '../content/dream-texts.js';
import { fmtIsoLong } from '../horoscope.js';
import { page, esc, adSlot, articleLd, breadcrumbLd, crumbs } from './layout.js';

const BASE = 'oneirokritis';
const PUBLISHED = '2026-12-13';
// Ο πρώτος τίτλος/περιγραφή που χωρά στο όριο (το SEO check δεν δέχεται κομμένα κείμενα)
const fits = (max, ...opts) => opts.find((t) => t.length <= max) || opts[opts.length - 1].slice(0, max);
const dreamPath = (d) => `${BASE}/${d.slug}/index.html`;
const bySlug = Object.fromEntries(DREAMS.map((d) => [d.slug, d]));

function hash(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const dreamOfDay = (iso) => DREAMS[hash(`${iso}:dream`) % DREAMS.length];

const NOTE = 'Οι ερμηνείες βασίζονται στη λαϊκή παράδοση και σε μια πιο σύγχρονη, ψυχολογική ανάγνωση των συμβόλων. Είναι για ψυχαγωγία και για λίγο αναστοχασμό, όχι πρόβλεψη. Αν ένα όνειρο επαναλαμβάνεται και σε αναστατώνει, μίλα με κάποιον που εμπιστεύεσαι ή με έναν ειδικό.';

const FAQ = [
  ['Βγαίνουν αληθινά τα όνειρα;', 'Τα όνειρα δεν προβλέπουν το μέλλον. Καθρεφτίζουν όμως σκέψεις, φόβους και επιθυμίες της μέρας, γι’ αυτό αξίζει να τα προσέχουμε: συχνά δείχνουν τι μας απασχολεί πριν το παραδεχτούμε.'],
  ['Γιατί η παράδοση λέει ότι κάποια όνειρα «βγαίνουν ανάποδα»;', 'Στη λαϊκή παράδοση πολλά όνειρα διαβάζονταν αντίστροφα: το κλάμα έφερνε γέλιο, η κηδεία γάμο. Ήταν ένας τρόπος να ηρεμήσει κανείς μετά από ένα άσχημο όνειρο.'],
  ['Γιατί ξεχνάω τα όνειρά μου;', 'Τα περισσότερα όνειρα σβήνουν λίγα λεπτά μετά το ξύπνημα. Αν θέλεις να τα θυμάσαι, κράτα ένα σημειωματάριο δίπλα στο κρεβάτι και γράψε δυο λέξεις μόλις ανοίξεις τα μάτια σου.'],
  ['Τι κάνω αν δεν βρίσκω το όνειρό μου;', 'Ψάξε με τη βασική λέξη (π.χ. «νερό», «σκύλος»). Προσθέτουμε συνεχώς νέα όνειρα· γράψε μας στη σελίδα μας στο Facebook τι ονειρεύτηκες και ίσως είναι το επόμενο.'],
];

const card = (d, root) => `<a class="sign-card dream-card" href="${root}${dreamPath(d)}" data-q="${esc((d.name + ' ' + d.phrase).toLowerCase())}"><strong>${esc(d.name)}</strong><small>${esc(d.short)}</small></a>`;

export function dreamIndexPage(iso) {
  const path = `${BASE}/index.html`;
  const root = '../';
  const today = dreamOfDay(iso);
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Ονειροκρίτης', path]];
  const sections = DREAM_CATS.map(([id, label, list]) => `<section class="stack-lg dream-cat" id="${id}"><h2>${esc(label)}</h2><div class="signs">${[...list].sort((a, b) => a.name.localeCompare(b.name, 'el')).map((d) => card(d, root)).join('')}</div></section>`).join('');
  const script = `(function(){var q=document.getElementById('dream-q'),cards=[].slice.call(document.querySelectorAll('.dream-card')),cats=[].slice.call(document.querySelectorAll('.dream-cat')),none=document.getElementById('dream-none');
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/ς/g,'σ')}
q.addEventListener('input',function(){var v=norm(q.value.trim()),n=0;cards.forEach(function(c){var ok=!v||norm(c.getAttribute('data-q')).indexOf(v)>-1;c.hidden=!ok;if(ok)n++});cats.forEach(function(s){s.hidden=!s.querySelector('.dream-card:not([hidden])')});none.hidden=n>0});})();`;
  const content = `
${crumbs(trail, root)}
<section class="stack"><p class="eyebrow">Ονειροκρίτης</p>
<h1>Ονειροκρίτης: τι σημαίνει το όνειρό σου</h1>
<p class="lede">Είδες φίδι, ότι πέφτουν τα δόντια σου ή έναν αγαπημένο που έφυγε; Γράψε μια λέξη από το όνειρο και δες τι λέει η λαϊκή παράδοση και τι μια πιο σύγχρονη ματιά. ${DREAMS.length} όνειρα, και προσθέτουμε κάθε μέρα.</p>
<label class="field"><span>Τι ονειρεύτηκες;</span><input id="dream-q" type="search" placeholder="π.χ. φίδι, νερό, γάμος" autocomplete="off"></label>
<p id="dream-none" class="muted" hidden>Δεν το βρήκαμε ακόμα. Δοκίμασε άλλη λέξη ή γράψε μας στο Facebook τι ονειρεύτηκες.</p></section>
<section class="panel stack"><p class="eyebrow">Το όνειρο της ημέρας · ${esc(fmtIsoLong(iso))}</p>
<h2><a href="${root}${dreamPath(today)}">Τι σημαίνει όταν βλέπεις ${esc(today.phrase)}</a></h2>
<p>${esc(today.short)}</p></section>
${adSlot()}
${sections}
<section class="stack"><h2>Πώς διαβάζουμε τα όνειρα</h2><p>${esc(NOTE)}</p></section>
<section class="stack"><h2>Συχνές ερωτήσεις</h2>
${FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}</section>
<script>${script}</script>`;
  const title = 'Ονειροκρίτης: τι σημαίνει το όνειρό σου';
  const description = `Ονειροκρίτης με ${DREAMS.length} όνειρα: φίδι, δόντια που πέφτουν, νερό, γάμος, πεθαμένοι και άλλα, με λαϊκή παράδοση και σύγχρονη ερμηνεία.`;
  const jsonLd = [breadcrumbLd(trail), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return { path, lastmod: iso, ...page({ path, title, description, content, jsonLd }) };
}

export function dreamPage(k, iso = PUBLISHED) {
  const d = DREAMS[k];
  const pub = iso < PUBLISHED ? iso : PUBLISHED;
  const path = dreamPath(d);
  const root = '../../';
  const cat = DREAM_CATS.find(([id]) => id === d.cat);
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Ονειροκρίτης', `${BASE}/index.html`], [d.name, path]];
  const related = d.related.map((s) => bySlug[s]).filter(Boolean);
  const sameCat = cat[2].filter((x) => x.slug !== d.slug && !d.related.includes(x.slug)).slice(0, 6);
  const faq = d.cases.slice(0, 3).map(([q, a]) => [`Τι σημαίνει: ${q.toLowerCase()};`, a]);
  const content = `
${crumbs(trail, root)}
<section class="stack"><p class="eyebrow">Ονειροκρίτης · ${esc(cat[1])}</p>
<h1>Τι σημαίνει όταν βλέπεις ${esc(d.phrase)} στον ύπνο σου</h1>
<p class="lede">${esc(d.short)}</p>
<div class="reading"><p>${esc(d.meaning)}</p></div></section>
${adSlot()}
<section class="stack-lg"><h2>${esc(d.name)} στο όνειρο: ανάλογα με το τι είδες</h2>
<div class="readings">${d.cases.map(([c, t]) => `<article class="panel stack"><h3>${esc(c)}</h3><p>${esc(t)}</p></article>`).join('')}</div></section>
<section class="stack"><h2>Σχετικά όνειρα</h2><div class="signs">${related.map((x) => card(x, root)).join('')}</div></section>
${sameCat.length ? `<section class="stack"><h2>Άλλα όνειρα: ${esc(cat[1].toLowerCase())}</h2><p class="chips">${sameCat.map((x) => `<a class="chip" href="${root}${dreamPath(x)}">${esc(x.name)}</a>`).join('')}</p></section>` : ''}
<section class="stack"><p class="muted">${esc(NOTE)}</p>
<p class="chips"><a class="chip" href="${root}${BASE}/index.html">Όλα τα όνειρα</a><a class="chip" href="${root}index.html">Τα ζώδια σήμερα</a><a class="chip" href="${root}taro/index.html">Ταρώ ημέρας</a></p></section>`;
  const title = fits(60, `${d.name} στον ύπνο: τι σημαίνει το όνειρο`, `${d.name}: τι σημαίνει στο όνειρο`, `${d.name} στο όνειρο`);
  const description = fits(155, `Τι σημαίνει όταν βλέπεις ${d.phrase} στον ύπνο σου: ${d.short} Ερμηνείες για κάθε περίπτωση.`,
    `Τι σημαίνει όταν βλέπεις ${d.phrase} στον ύπνο σου: ${d.short}`, `${d.name} στο όνειρο: ${d.short}`, d.short);
  const jsonLd = [articleLd({ path, headline: title, description, published: pub }), breadcrumbLd(trail),
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return { path, lastmod: pub, ...page({ path, title, description, content, ogType: 'article', jsonLd }) };
}

export const dreamPages = (iso) => [dreamIndexPage(iso), ...DREAMS.map((_, k) => dreamPage(k, iso))];
