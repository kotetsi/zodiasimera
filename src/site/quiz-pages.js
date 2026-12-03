// Κουίζ «Ποιο ζώδιο είσαι στ' αλήθεια;»: 10 ερωτήσεις στον browser.
// Οι 6 πρώτες μετρούν το στοιχείο (Φωτιά, Γη, Αέρας, Νερό) και οι 4 τελευταίες την ποιότητα
// (παρορμητικό, σταθερό, μεταβλητό). Στοιχείο + ποιότητα δίνουν ακριβώς ένα από τα 12 ζώδια.
import { SIGNS, ELEMENTS } from '../content/signs.js';
import { page, esc, glyph, adSlot, breadcrumbLd, crumbs } from './layout.js';
import { publishedPosts } from './blog-pages.js';

// [ερώτηση, [απάντηση, τιμή], …]
const ELEMENT_Q = [
  ['Παρασκευή βράδυ. Τι διαλέγεις;', [['Έξοδο μέχρι το πρωί, όσο πιο ζωντανά τόσο καλύτερα', 'fire'], ['Καλό φαγητό στο αγαπημένο μου μαγαζί', 'earth'], ['Παρέα με πολλή κουβέντα και γέλιο', 'air'], ['Σπίτι, με ταινία και τους ανθρώπους μου', 'water']]],
  ['Ένας φίλος σου περνά δύσκολα. Τι κάνεις;', [['Τον σηκώνω να κάνουμε κάτι αμέσως για να ξεχαστεί', 'fire'], ['Του βρίσκω μια πρακτική λύση', 'earth'], ['Το συζητάμε από όλες τις πλευρές', 'air'], ['Τον ακούω και νιώθω μαζί του', 'water']]],
  ['Τι σε εκνευρίζει περισσότερο;', [['Να περιμένω', 'fire'], ['Η προχειρότητα και η σπατάλη', 'earth'], ['Η βαρεμάρα και η στενομυαλιά', 'air'], ['Η ψυχρότητα και η αδιαφορία', 'water']]],
  ['Οι ιδανικές διακοπές;', [['Περιπέτεια: βουνό, θάλασσα, κάτι καινούργιο κάθε μέρα', 'fire'], ['Ξεκούραση σε όμορφο μέρος με καλό φαγητό', 'earth'], ['Μια μεγάλη πόλη με κόσμο, μουσεία και βόλτες', 'air'], ['Ένα ήσυχο νησί, δίπλα στο κύμα', 'water']]],
  ['Πώς παίρνεις μια σημαντική απόφαση;', [['Με το ένστικτο, γρήγορα', 'fire'], ['Με λογική και αριθμούς', 'earth'], ['Ζυγίζω τα υπέρ και τα κατά και ρωτάω άλλους', 'air'], ['Με αυτό που νιώθω', 'water']]],
  ['Ποιο κομπλιμέντο σού αρέσει περισσότερο;', [['«Είσαι θαρραλέος»', 'fire'], ['«Μπορώ να βασιστώ πάνω σου»', 'earth'], ['«Είσαι πανέξυπνος»', 'air'], ['«Έχεις μεγάλη καρδιά»', 'water']]],
];
const MODALITY_Q = [
  ['Ξεκινά ένα καινούργιο project. Ποιος είσαι;', [['Αυτός που το ξεκινά και βάζει τον στόχο', 'cardinal'], ['Αυτός που το φέρνει εις πέρας ό,τι κι αν γίνει', 'fixed'], ['Αυτός που προσαρμόζεται όταν αλλάζουν τα πράγματα', 'mutable']]],
  ['Τα σχέδια αλλάζουν την τελευταία στιγμή.', [['Παίρνω το τιμόνι και φτιάχνω νέο πλάνο', 'cardinal'], ['Με χαλάει, προτιμούσα το αρχικό', 'fixed'], ['Κανένα πρόβλημα, πάμε για κάτι άλλο', 'mutable']]],
  ['Στην παρέα είσαι…', [['Αυτός που προτείνει και οργανώνει', 'cardinal'], ['Ο σταθερός βράχος που είναι πάντα εκεί', 'fixed'], ['Αυτός που ταιριάζει με όλους', 'mutable']]],
  ['Ποιο είναι το μότο σου;', [['«Πάμε!»', 'cardinal'], ['«Ό,τι αρχίζω, το τελειώνω»', 'fixed'], ['«Βλέποντας και κάνοντας»', 'mutable']]],
];
const MOD_NAME = { cardinal: 'παρορμητικό', fixed: 'σταθερό', mutable: 'μεταβλητό' };

export function quizPage() {
  const path = 'kouiz/poio-zodio-eisai/index.html';
  const root = '../../';
  // Link σε άρθρο του blog μόνο αν έχει ήδη δημοσιευτεί (αλλιώς απλό κείμενο)
  const live = new Set(publishedPosts().map((p) => p.slug));
  const post = (slug, text) => (live.has(slug) ? `<a href="${root}blog/${slug}/index.html">${text}</a>` : text);
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Κουίζ: Ποιο ζώδιο είσαι;', path]];
  // «Είμαι Δίδυμος / Ιχθύς»: ενικός για τα ζώδια με όνομα στον πληθυντικό
  const ME = { didymoi: 'Δίδυμος', ichthyes: 'Ιχθύς' };
  const signs = SIGNS.map((s) => ({ s: s.slug, n: s.name, i: ME[s.slug] || s.name, y: s.symbol, e: s.element, m: s.modality, a: s.acc, t: s.intro.split('. ').slice(0, 2).join('. ') + '.', g: s.strengths.map((x, k) => (k ? x.toLocaleLowerCase('el') : x)) }));
  const qs = [...ELEMENT_Q.map(([q, a]) => ({ q, a, k: 'e' })), ...MODALITY_Q.map(([q, a]) => ({ q, a, k: 'm' }))];
  const els = Object.fromEntries(Object.entries(ELEMENTS).map(([k, v]) => [k, v.name]));
  const script = `(function(){var Q=${JSON.stringify(qs)},S=${JSON.stringify(signs)},EL=${JSON.stringify(els)},MO=${JSON.stringify(MOD_NAME)},R='${root}';
var box=document.getElementById('qz'),i=0,ans=[];
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function shuf(a){a=a.slice();for(var j=a.length-1;j>0;j--){var k=Math.floor(Math.random()*(j+1)),t=a[j];a[j]=a[k];a[k]=t}return a}
var order=Q.map(function(q){return shuf(q.a)});
function top(kind){var c={},last={};ans.forEach(function(v,n){if(Q[n].k===kind){c[v]=(c[v]||0)+1;last[v]=n}});
var best=null;Object.keys(c).forEach(function(v){if(!best||c[v]>c[best]||(c[v]===c[best]&&last[v]>last[best]))best=v});return best}
function sign(e,m){for(var j=0;j<S.length;j++)if(S[j].e===e&&S[j].m===m)return S[j]}
function url(s){return location.href.split(/[?#]/)[0]+'?apotelesma='+s.s}
function show(){if(i>=Q.length)return result();var q=Q[i];
box.innerHTML='<p class="eyebrow">Ερώτηση '+(i+1)+' από '+Q.length+'</p><div class="qz-bar"><i style="width:'+Math.round(i/Q.length*100)+'%"></i></div><h2>'+esc(q.q)+'</h2><div class="qz-opts">'+order[i].map(function(o){return '<button type="button" class="qz-opt" data-v="'+o[1]+'">'+esc(o[0])+'</button>'}).join('')+'</div>'+(i?'<p><button type="button" class="btn-ghost" id="qz-back">← Πίσω</button></p>':'');
box.querySelectorAll('.qz-opt').forEach(function(b){b.onclick=function(){ans[i]=b.getAttribute('data-v');i++;show()}});
var bk=document.getElementById('qz-back');if(bk)bk.onclick=function(){i--;ans.length=i;show()};
if(i)box.scrollIntoView({behavior:'auto',block:'nearest'})}
function result(){var e=top('e'),m=top('m'),s=sign(e,m);
box.innerHTML='<div class="stack el-'+s.e+'"><p class="eyebrow">Το αποτέλεσμά σου</p><h2><span class="g">'+s.y+'\\ufe0e</span> Στ\\u2019 αλήθεια είσαι '+esc(s.i)+'!</h2><p class="muted">Στοιχείο: '+EL[s.e]+' · Ποιότητα: '+MO[s.m]+'</p><p>'+esc(s.t)+'</p><p><strong>Τα δυνατά σου:</strong> '+s.g.map(esc).join(', ')+'.</p>'+
'<div class="chips"><button type="button" class="btn" id="qz-share">Μοιράσου το αποτέλεσμα</button><button type="button" class="btn-ghost" id="qz-again">Κάνε το ξανά</button></div><p id="qz-msg" class="muted" aria-live="polite"></p>'+
'<p class="chips"><a class="chip" href="'+R+'zodia/'+s.s+'/index.html">'+esc(s.n)+': η πρόβλεψη σήμερα</a><a class="chip" href="'+R+'ti-zodio-eimai/index.html">Ποιο είναι το ζώδιο γέννησής μου;</a><a class="chip" href="'+R+'xartis/index.html">Ο γενέθλιος χάρτης μου</a></p></div>';
document.getElementById('qz-again').onclick=function(){i=0;ans=[];order=Q.map(function(q){return shuf(q.a)});show()};
document.getElementById('qz-share').onclick=function(){var u=url(s),t='Στο κουίζ του Ζώδια Σήμερα βγήκα '+s.i+'! Εσύ ποιο ζώδιο είσαι στ\\u2019 αλήθεια;',msg=document.getElementById('qz-msg');
if(navigator.share){navigator.share({title:'Ποιο ζώδιο είσαι στ\\u2019 αλήθεια;',text:t,url:u}).catch(function(){})}
else if(navigator.clipboard){navigator.clipboard.writeText(t+' '+u).then(function(){msg.textContent='Αντιγράφηκε! Κάνε επικόλληση όπου θέλεις.'},function(){msg.textContent=u})}else{msg.textContent=u}};
box.scrollIntoView({behavior:'auto',block:'nearest'})}
var p=new URLSearchParams(location.search).get('apotelesma'),f=null;S.forEach(function(x){if(x.s===p)f=x});
if(f){var n=document.getElementById('qz-friend');n.innerHTML='Κάποιος φίλος σου βγήκε <strong>'+esc(f.i)+'</strong>. Ποιο ζώδιο είσαι εσύ στ\\u2019 αλήθεια;';n.hidden=false}
document.getElementById('qz-start').onclick=function(){show()};})();`;
  // Πίνακας: τα 12 ζώδια ως συνδυασμός στοιχείου και ποιότητας
  const mods = ['cardinal', 'fixed', 'mutable'];
  const grid = Object.keys(ELEMENTS).map((e) => `<tr><th scope="row">${ELEMENTS[e].name}</th>${mods.map((m) => { const s = SIGNS.find((x) => x.element === e && x.modality === m); return `<td>${glyph(s.symbol)} <a href="${root}zodia/${s.slug}/index.html">${s.name}</a></td>`; }).join('')}</tr>`).join('');
  const content = `
${crumbs(trail, root)}
<section class="stack"><p class="eyebrow">Κουίζ</p><h1>Ποιο ζώδιο είσαι στ’ αλήθεια;</h1>
<p class="lede">Το ζώδιο γέννησης είναι ένα πράγμα, ο χαρακτήρας σου ίσως κάτι άλλο. Απάντησε σε 10 γρήγορες ερωτήσεις και δες με ποιο από τα 12 ζώδια ταιριάζεις περισσότερο.</p>
<p id="qz-friend" class="note" hidden></p></section>
<div id="qz" class="panel stack qz" aria-live="polite">
  <p>10 ερωτήσεις · περίπου 1 λεπτό · χωρίς εγγραφή</p>
  <div><button id="qz-start" type="button" class="btn">Ξεκίνα το κουίζ</button></div>
  <noscript><p>Το κουίζ χρειάζεται JavaScript.</p></noscript>
</div>
${adSlot()}
<section class="stack-lg"><h2>Πώς βγαίνει το αποτέλεσμα</h2>
<div class="reading"><p>Κάθε ζώδιο είναι ένας μοναδικός συνδυασμός ενός από τα ${post('ta-4-stoixeia-ton-zodion', '4 στοιχεία')} (Φωτιά, Γη, Αέρας, Νερό) και μίας από τις ${post('parormitika-statera-metavlita-zodia', '3 ποιότητες')} (παρορμητικό, σταθερό, μεταβλητό). Οι έξι πρώτες ερωτήσεις δείχνουν το στοιχείο σου: αν είσαι πιο πολύ δράση, πρακτικότητα, σκέψη ή συναίσθημα. Οι τέσσερις τελευταίες δείχνουν την ποιότητα: αν ξεκινάς, αν επιμένεις ή αν προσαρμόζεσαι. Ο συνδυασμός τους δίνει το ζώδιο.</p>
<p>Το κουίζ είναι για διασκέδαση. Το πραγματικό σου ζώδιο το δείχνει η ημερομηνία γέννησης, και ολόκληρη την εικόνα ο <a href="${root}xartis/index.html">γενέθλιος χάρτης</a>: πολλοί που βγαίνουν «άλλο ζώδιο» στο κουίζ έχουν αυτό το ζώδιο ως <a href="${root}oroskopos/index.html">ωροσκόπο</a> ή ως <a href="${root}selinako-zodio/index.html">σεληνιακό ζώδιο</a>.</p></div>
<div class="table-wrap"><table><thead><tr><th>Στοιχείο</th><th>Παρορμητικό</th><th>Σταθερό</th><th>Μεταβλητό</th></tr></thead><tbody>${grid}</tbody></table></div></section>
<script>${script}</script>`;
  const title = 'Κουίζ: Ποιο ζώδιο είσαι στ’ αλήθεια; 10 ερωτήσεις';
  const description = 'Ποιο ζώδιο είσαι στ’ αλήθεια; Απάντησε σε 10 γρήγορες ερωτήσεις για τον χαρακτήρα σου και δες με ποιο από τα 12 ζώδια ταιριάζεις. Δωρεάν, χωρίς εγγραφή.';
  return { path, ...page({ path, title, description, content, jsonLd: [breadcrumbLd(trail)] }) };
}
