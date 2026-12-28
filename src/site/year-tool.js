// «Ο μήνας σου το ΕΤΟΣ»: ημέρα + μήνας γέννησης → ζώδιο → κατάταξη, λέξη της χρονιάς, ο μήνας σου,
// καλύτεροι μήνες για έρωτα/χρήματα και μήνες προσοχής. Τα δεδομένα υπολογίζονται στο build
// (ίδια βαθμολογία με τις σελίδες /zodia-ΕΤΟΣ/ και τα βίντεο της κατάταξης) και μπαίνουν ως JSON στη σελίδα.
// Στόχος: λόγος να μπει ο κόσμος από τα reels («δες τον δικό σου μήνα») και αποτέλεσμα που κοινοποιείται (?z=ζώδιο).
import { SIGNS } from '../content/signs.js';
import { houseOf } from '../forecast.js';
import { yearForecast, yearPath } from './year-pages.js';
import { page, esc, glyph, adSlot, articleLd } from './layout.js';

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const JUP_BONUS = [4, 4, 2, 2, 4, 2, 4, 2, 4, 4, 4, 0];
const WORD = ['Τόλμη', 'Χρήματα', 'Ιδέες', 'Σπίτι', 'Έρωτας', 'Ανανέωση', 'Δέσμευση', 'Αλλαγή', 'Ταξίδια', 'Καριέρα', 'Φίλοι', 'Ηρεμία'];
const sum = (a) => a.reduce((x, y) => x + y, 0);
export const yearToolPath = (year) => `zodia-${year}/o-minas-sou/index.html`;

export function yearToolData(ys) {
  const clip = (s) => ({ ...s, a: s.from < ys.from ? ys.from : s.from, b: s.to > ys.to ? ys.to : s.to });
  const jupMain = ys.spans.jupiter.map(clip).reduce((x, s) => ((s.b - s.a) > (x.b - x.a) ? s : x));
  const fcs = SIGNS.map((_, i) => yearForecast(ys, i));
  const jh = (i) => houseOf(i, jupMain.sign);
  const total = (i) => sum(fcs[i].score.love) + sum(fcs[i].score.work) + JUP_BONUS[jh(i)] - 1.5 * fcs[i].care.length;
  const order = SIGNS.map((_, i) => i).sort((a, b) => total(b) - total(a) || a - b);
  return SIGNS.map((s, i) => {
    const fc = fcs[i];
    const careMonths = fc.care.map(([m]) => m);
    // Ο μήνας σου: ο μήνας με τη μεγαλύτερη βαθμολογία έρωτα + δουλειάς που δεν θέλει προσοχή (ισοπαλία → νωρίτερος)
    let mine = -1;
    for (let m = 0; m < 12; m++) {
      if (careMonths.includes(m)) continue;
      const v = fc.score.love[m] + fc.score.work[m];
      if (mine < 0 || v > fc.score.love[mine] + fc.score.work[mine]) mine = m;
    }
    return {
      slug: s.slug, name: s.name, symbol: s.symbol, dates: s.dates, inSign: s.inSign,
      rank: order.indexOf(i) + 1, word: WORD[jh(i)], mine,
      love: fc.best.love, work: fc.best.work, care: fc.care,
      url: `/${yearPath(ys.year, s).replace(/index\.html$/, '')}`,
    };
  });
}

// Κατάταξη χρονιάς και top 3 έρωτα/χρημάτων (ίδιοι υπολογισμοί με τα βίντεο της κατάταξης)
export function yearRankings(ys) {
  const clip = (s) => ({ ...s, a: s.from < ys.from ? ys.from : s.from, b: s.to > ys.to ? ys.to : s.to });
  const jupMain = ys.spans.jupiter.map(clip).reduce((x, s) => ((s.b - s.a) > (x.b - x.a) ? s : x));
  const fcs = SIGNS.map((_, i) => yearForecast(ys, i));
  const jh = (i) => houseOf(i, jupMain.sign);
  const ranked = (key) => SIGNS.map((_, i) => i).sort((a, b) => key(b) - key(a) || a - b);
  const rank = ranked((i) => sum(fcs[i].score.love) + sum(fcs[i].score.work) + JUP_BONUS[jh(i)] - 1.5 * fcs[i].care.length);
  const love = ranked((i) => sum(fcs[i].score.love) + (jh(i) === 4 || jh(i) === 6 ? 3 : 0)).slice(0, 3);
  const money = ranked((i) => sum(fcs[i].score.work) + ([1, 7, 9].includes(jh(i)) ? 3 : 0)).slice(0, 3);
  return { rank, love, money, fcs };
}

export function yearRankingsHtml(ys, root) {
  const { rank, love, money, fcs } = yearRankings(ys);
  const link = (i) => `<a href="${root}${yearPath(ys.year, SIGNS[i])}">${glyph(SIGNS[i].symbol)} ${SIGNS[i].name}</a>`;
  const top = (arr, key) => `<ol class="plain stack">${arr.map((i, k) => `<li><strong>Νο ${k + 1}</strong> · ${link(i)} <span class="muted">(${fcs[i].best[key].map((m) => MONTHS[m]).join(', ') || '—'})</span></li>`).join('')}</ol>`;
  return `<section class="stack-lg" id="katataxi"><h2>Η κατάταξη του ${ys.year}: από το πιο τυχερό ζώδιο στο λιγότερο</h2>
<ol class="plain stack">${rank.map((i, k) => `<li><strong>${k + 1}.</strong> ${link(i)}${k === 0 ? ' 🏆' : ''}</li>`).join('')}</ol>
<div class="split"><div class="panel stack" id="erotas"><h3>❤️ Τα 3 ζώδια με τον καλύτερο έρωτα το ${ys.year}</h3>${top(love, 'love')}</div>
<div class="panel stack" id="xrimata"><h3>💰 Τα 3 ζώδια με τα περισσότερα χρήματα το ${ys.year}</h3>${top(money, 'work')}</div></div>
<p><a class="btn" href="${root}${yearToolPath(ys.year)}">✨ Βάλε τα γενέθλιά σου: η λέξη σου και ο μήνας σου το ${ys.year}</a></p>
<p class="muted" style="font-size:.85rem">Η κατάταξη βγαίνει από τους μήνες που ξεχωρίζουν για έρωτα και δουλειά, τη θέση του Δία μέσα στη χρονιά και τους μήνες που θέλουν προσοχή, μετρημένα από το ηλιακό ζώδιο.</p></section>`;
}

export function yearToolPage(ys) {
  const year = ys.year;
  const path = yearToolPath(year);
  const root = '../../';
  const data = yearToolData(ys);
  const dayOpts = Array.from({ length: 31 }, (_, k) => `<option value="${k + 1}">${k + 1}</option>`).join('');
  const monOpts = MONTHS.map((m, k) => `<option value="${k + 1}">${m}</option>`).join('');
  const chips = SIGNS.map((s) => `<a class="chip" href="?z=${s.slug}#apotelesma">${glyph(s.symbol)} ${s.name}</a>`).join('');
  const title = `Ο μήνας σου το ${year}: βάλε τα γενέθλιά σου`;
  const content = `
<section class="stack"><p class="eyebrow">Ζώδια ${year}</p><h1>Ο μήνας σου το ${year}</h1>
<p class="lede">Βάλε τη μέρα και τον μήνα που γεννήθηκες: σου δείχνουμε το ζώδιό σου, σε ποια θέση είναι στην κατάταξη του ${year}, τη λέξη της χρονιάς σου και τον μήνα που ξεχωρίζει για σένα.</p></section>
<form id="ym-form" class="panel stack" autocomplete="off">
  <div class="split">
    <label class="field"><span>Μέρα γέννησης</span><select id="ym-day" required><option value="">Μέρα</option>${dayOpts}</select></label>
    <label class="field"><span>Μήνας γέννησης</span><select id="ym-month" required><option value="">Μήνας</option>${monOpts}</select></label>
  </div>
  <p><button class="btn" type="submit">Δες τον μήνα σου ✨</button></p>
  <p id="ym-error" class="muted" hidden></p>
</form>
<section id="apotelesma" class="stack-lg" aria-live="polite"><div id="ym-result"></div></section>
${adSlot()}
<section class="stack"><h2>Ή διάλεξε κατευθείαν το ζώδιό σου</h2><div class="chips">${chips}</div>
<p><a href="${root}${yearPath(year)}">Ζώδια ${year}: οι προβλέψεις για όλα τα ζώδια</a> · <a href="${root}ti-zodio-eimai/index.html">Τι ζώδιο είμαι;</a></p>
<p class="muted" style="font-size:.85rem">Η κατάταξη και οι μήνες βγαίνουν από τις πραγματικές κινήσεις των πλανητών μέσα στο ${year}, μετρημένες από το ηλιακό ζώδιο. Αν γεννήθηκες τη μέρα που ο Ήλιος αλλάζει ζώδιο, έλεγξε το ζώδιό σου με την ώρα γέννησης στο «Τι ζώδιο είμαι;».</p></section>
<script>(function(){
var D=${JSON.stringify(data).replace(/</g, '\\u003c')},M=${JSON.stringify(MONTHS)},Y=${year};
var $=function(i){return document.getElementById(i)};
// Αρχή κάθε ζωδίου (μήνας, μέρα), από τον Αιγόκερω
var START=[[1,20,10],[2,19,11],[3,21,0],[4,20,1],[5,21,2],[6,21,3],[7,23,4],[8,23,5],[9,23,6],[10,23,7],[11,22,8],[12,22,9]];
function signOf(d,m){var k=9;for(var j=0;j<START.length;j++){var s=START[j];if(m>s[0]||(m===s[0]&&d>=s[1]))k=s[2];}return k}
function cusp(d,m){for(var j=0;j<START.length;j++){var s=START[j];if(m===s[0]&&Math.abs(d-s[1])<=1)return true}return false}
function names(a){return a.length?a.map(function(x){return '<span class="chip">'+M[x]+'</span>'}).join(''):'<span class="muted">Κανένας δεν ξεχωρίζει ιδιαίτερα.</span>'}
function show(k,note){var s=D[k];
var care=s.care.length?'<ul class="plain">'+s.care.map(function(c){return '<li><strong>'+M[c[0]]+'</strong>: '+c[1].join(', ')+'</li>'}).join('')+'</ul>':'<p class="muted">Καμία περίοδος δεν ξεχωρίζει ιδιαίτερα.</p>';
var share=location.origin+location.pathname+'?z='+s.slug;
$('ym-result').innerHTML='<div class="panel stack"><p class="eyebrow">Το '+Y+' για '+(s.inSign.replace(/^στ/,'τ'))+'</p><h2><span class="g">'+s.symbol+'\\uFE0E</span> '+s.name+' · #'+s.rank+' στα 12 ζώδια</h2><p class="muted">'+s.dates+'</p>'+(note||'')+
'<p class="lede">Η λέξη σου για το '+Y+': <strong>'+s.word+'</strong></p>'+
(s.mine>=0?'<p class="lede">Ο μήνας σου: <strong>'+M[s.mine]+'</strong> ✨</p>':'')+
'<div class="trio"><div class="panel stack"><h3>❤️ Έρωτας</h3><div class="chips">'+names(s.love)+'</div></div><div class="panel stack"><h3>💰 Δουλειά και χρήματα</h3><div class="chips">'+names(s.work)+'</div></div><div class="panel stack"><h3>⚠️ Πρόσεξε</h3>'+care+'</div></div>'+
'<p><a class="btn" href="'+s.url+'">Όλο το '+Y+' '+s.inSign+' μήνα μήνα</a></p>'+
'<p class="chips"><button type="button" class="btn-ghost" id="ym-share">📩 Στείλ\\' το σε φίλο</button><a class="btn-ghost" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(share)+'">Κοινοποίηση στο Facebook</a><a class="btn-ghost" target="_blank" rel="noopener" href="viber://forward?text='+encodeURIComponent('Δες τι σου φέρνει το '+Y+': '+share)+'">Viber</a></p></div>';
$('ym-share').onclick=function(){var t='Ο μήνας μου το '+Y+' ✨ Δες και τον δικό σου:';if(navigator.share){navigator.share({title:document.title,text:t,url:share}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(t+' '+share);this.textContent='✓ Αντιγράφηκε το link'}};
try{localStorage.setItem('zs-sign',s.slug)}catch(e){}
if(window.gtag)gtag('event','year_tool',{sign:s.slug});
}
$('ym-form').addEventListener('submit',function(ev){ev.preventDefault();var d=+$('ym-day').value,m=+$('ym-month').value,err=$('ym-error');
if(!d||!m){err.textContent='Διάλεξε μέρα και μήνα.';err.hidden=false;return}
if(d>[31,29,31,30,31,30,31,31,30,31,30,31][m-1]){err.textContent='Αυτή η ημερομηνία δεν υπάρχει.';err.hidden=false;return}
err.hidden=true;var k=signOf(d,m);
show(k,cusp(d,m)?'<p class="muted">Γεννήθηκες κοντά στην αλλαγή ζωδίου· αν δεν είσαι σίγουρος, έλεγξε με την ώρα γέννησης στο <a href="${root}ti-zodio-eimai/index.html">«Τι ζώδιο είμαι;»</a>.</p>':'');
$('apotelesma').scrollIntoView({behavior:'smooth'});});
var q=(location.search.match(/[?&]z=([a-z]+)/)||[])[1];
if(q){for(var j=0;j<D.length;j++)if(D[j].slug===q){show(j);break}}
})();</script>`;
  return { path, ...page({
    path, title, titleExact: true,
    description: `Ζώδια ${year}: βάλε μέρα και μήνα γέννησης και δες σε ποια θέση είναι το ζώδιό σου στην κατάταξη του ${year}, τη λέξη της χρονιάς σου, τον μήνα σου και τους καλύτερους μήνες για έρωτα και χρήματα.`,
    content,
    jsonLd: articleLd({ path, headline: title, description: `Ο μήνας σου το ${year}, από την ημερομηνία γέννησης.` }),
  }) };
}
