// «Σε ποιο ζώδιο είναι η Σελήνη / η Αφροδίτη / ο Άρης μου;» (στον browser).
// Χρειάζεται μόνο ημερομηνία· η ώρα χρειάζεται μόνο αν ο πλανήτης άλλαξε ζώδιο εκείνη τη μέρα.
import { SIGNS } from './content/signs.js';
import { MOON_SIGN, VENUS_SIGN, MARS_SIGN } from './content/natal-texts.js';
import { longitude, ingresses, speed } from './ephemeris.js';
import { zonedTime } from './natal.js';

const BODY = {
  moon: { texts: MOON_SIGN, the: 'η Σελήνη', The: 'Η Σελήνη', label: 'Η Σελήνη σου', topic: 'συναισθήματα' },
  venus: { texts: VENUS_SIGN, the: 'η Αφροδίτη', The: 'Η Αφροδίτη', label: 'Η Αφροδίτη σου', topic: 'έρωτας', retro: 'Όταν γεννήθηκες η Αφροδίτη ήταν ανάδρομη. Αυτό συχνά δείχνει άνθρωπο που αργεί να εκφράσει τα συναισθήματά του και ξανασκέφτεται πολύ τι θέλει από μια σχέση.' },
  mars: { texts: MARS_SIGN, the: 'ο Άρης', The: 'Ο Άρης', label: 'Ο Άρης σου', topic: 'δράση', retro: 'Όταν γεννήθηκες ο Άρης ήταν ανάδρομος. Αυτό συχνά δείχνει άνθρωπο που στρέφει την ενέργειά του προς τα μέσα: σκέφτεται πολύ πριν δράσει και δυσκολεύεται να εκφράσει ανοιχτά τον θυμό του.' },
};

export function startPlanetSignPage(root, body) {
  const B = BODY[body];
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const g = (s) => `<span class="g">${s}︎</span>`;
  const hm = (d, tz) => new Intl.DateTimeFormat('el-GR', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  const card = (k, extra = '') => {
    const s = SIGNS[k];
    return `<div class="panel stack el-${s.element}"><p class="eyebrow">${B.label}</p><h2>${g(s.symbol)} ${B.The} ${s.inSign}</h2><p>${esc(B.texts[k])}</p>${extra}
<div class="chips"><a class="chip" href="${root}xartis/index.html">Ολόκληρος ο γενέθλιος χάρτης μου</a><a class="chip" href="${root}zodia/${s.slug}/index.html">${s.name} σήμερα</a></div></div>`;
  };
  const retroNote = (date) => (B.retro && speed(body, date) < 0 ? `<p class="note">${B.retro}</p>` : '');

  $('ps-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const date = $('ps-date').value, time = $('ps-time').value, tz = $('ps-tz').value;
    const err = $('ps-error');
    if (!date) { err.textContent = 'Συμπλήρωσε την ημερομηνία γέννησης.'; err.hidden = false; return; }
    const [y, m, d] = date.split('-').map(Number);
    if (y < 1800 || y > 2050) { err.textContent = 'Ο υπολογισμός καλύπτει τα έτη 1800 έως 2050.'; err.hidden = false; return; }
    err.hidden = true;
    const hasTime = /^\d{2}:\d{2}/.test(time);
    const start = zonedTime(y, m, d, 0, 0, tz), end = new Date(start.getTime() + 86400000);
    const ing = ingresses(body, start, end);
    let html;
    if (ing.length && !hasTime) {
      // Άλλαξε ζώδιο μέσα στη μέρα: δείχνουμε και τις δύο εκδοχές
      const first = ing[0], last = ing[ing.length - 1];
      html = `<div class="note stack"><p><strong>Τη μέρα που γεννήθηκες ${B.the} άλλαξε ζώδιο.</strong> Στις ${hm(first.date, tz)} (τοπική ώρα) πέρασε από ${SIGNS[first.from].acc} ${SIGNS[first.sign].inSign}. Αν γεννήθηκες πριν από αυτή την ώρα, ${B.the} σου είναι ${SIGNS[first.from].inSign}, αλλιώς ${SIGNS[last.sign].inSign}. Βάλε την ώρα γέννησης για ακριβή απάντηση.</p></div><div class="split">${card(first.from, retroNote(start))}${card(last.sign, retroNote(end))}</div>`;
    } else {
      const [h, mi] = hasTime ? time.split(':').map(Number) : [12, 0];
      const at = zonedTime(y, m, d, h, mi, tz);
      const k = Math.floor(longitude(body, at) / 30);
      const extra = ing.length ? `<p class="muted">Εκείνη τη μέρα ${B.the} άλλαξε ζώδιο στις ${hm(ing[0].date, tz)}· με την ώρα που έβαλες είναι ${SIGNS[k].inSign}.</p>` : '';
      html = card(k, extra + retroNote(at));
    }
    $('ps-result').innerHTML = html;
    $('ps-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  });
}
