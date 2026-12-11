import config from '../config.js';
import { SIGNS } from '../content/signs.js';
import { breadcrumbLd, crumbs, esc, page } from './layout.js';

export const SLOGANS = {
  krios: 'Πρώτα πάω. Μετά ρωτάω.',
  tavros: 'Έχω σχέδιο: δεν κουνιέμαι.',
  didymoi: 'Έχω κι άλλη εκδοχή.',
  karkinos: 'Νιώθω και για τους δυο μας.',
  leon: 'Το φως με βρίσκει μόνο του.',
  parthenos: 'Το έχω ήδη στη λίστα.',
  zygos: 'Μια απόφαση. Δώσ’ μου λίγο.',
  skorpios: 'Το πρόσεξα. Δεν το είπα.',
  toxotis: 'Πάμε κι όπου μας βγάλει.',
  aigokeros: 'Το έβαλα στο πρόγραμμα.',
  ydrochoos: 'Έχω μια περίεργη ιδέα.',
  ichthyes: 'Εδώ είμαι. Κάπου αλλού.',
};

function storefrontUrl(value) {
  if (!value) return '';
  const url = new URL(value);
  const hosts = ['sellyourmerch.gr', 'www.sellyourmerch.gr'];
  if (url.protocol !== 'https:' || !hosts.includes(url.hostname) || url.username || url.password || url.port) {
    throw new Error('Expected a public HTTPS SellYourMerch URL');
  }
  return url.href;
}

export function merchPage() {
  const path = 'eshop/index.html';
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['E-shop', path]];
  const collection = storefrontUrl(config.merchStoreUrl);
  const products = SIGNS.map((sign) => ({
    ...sign,
    url: storefrontUrl(config.merchProducts[sign.slug]),
  }));
  const available = collection || products.some(({ url }) => url);
  const card = ({ name, slug }, img, alt, url, button, w, h) => `
    <article class="panel merch-card">
      <img src="${esc(img)}" alt="${esc(alt)} για το ζώδιο ${esc(name)}" width="${w}" height="${h}" loading="lazy" decoding="async">
      <div class="merch-card-copy">
        <h3>${esc(name)}</h3>
        <p>${esc(SLOGANS[slug])}</p>
        ${url ? `<a class="chip" href="${esc(url)}" rel="sponsored">${esc(button)} ${esc(name)}</a>` : ''}
      </div>
    </article>`;
  const shirts = products.map((p) => config.merchImages?.[p.slug]
    ? card(p, storefrontUrl(config.merchImages[p.slug]), 'Μαύρο μπλουζάκι', p.url, 'Δες το μπλουζάκι', 1000, 1000)
    : card(p, `../merch/${p.slug}.webp`, 'Μαύρο μπλουζάκι', p.url, 'Δες το μπλουζάκι', 660, 720)).join('');
  const product = (id) => storefrontUrl(`https://www.sellyourmerch.gr/index.php?route=product/product&product_id=${id}`);
  const photo = (k) => storefrontUrl(`https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_${k}-1000x1000h.jpg`);
  const more = Object.entries(config.merchMore || {}).map(([key, c]) => `
    <section class="stack" id="${key}" aria-label="${esc(c.title)} ανά ζώδιο">
      <h2>${esc(c.title)}</h2>
      <div class="merch-grid">${SIGNS.filter((s) => c.items[s.slug]).map((s) => card(s, photo(c.items[s.slug][1]), c.alt[0].toUpperCase() + c.alt.slice(1), product(c.items[s.slug][0]), c.button, 1000, 1000)).join('')}</div>
    </section>`).join('');
  const kinds = [['Μπλουζάκια', 'mplouzakia'], ...Object.entries(config.merchMore || {}).map(([k, c]) => [c.title, k])];
  const content = `
    ${crumbs(trail, '../')}
    <section class="night merch-hero stack">
      <h1>Μπλουζάκια, φούτερ, καπέλα και τσάντες για τα 12 ζώδια</h1>
      <p class="lede">Φόρα το ζώδιό σου. Δώδεκα σύμβολα και δώδεκα ελληνικές ατάκες.</p>
      <p>${available ? 'Η αγορά γίνεται στο SellYourMerch.' : 'Προεπισκόπηση συλλογής. Οι αγορές θα ανοίξουν όταν τα προϊόντα δημοσιευτούν στο SellYourMerch.'}</p>
      <div class="chips">${kinds.map(([t, id]) => `<a class="chip" href="#${id}">${esc(t)}</a>`).join('')}</div>
      ${collection ? `<p><a class="btn" href="${esc(collection)}" rel="sponsored">Συλλογή στο SellYourMerch</a></p>` : ''}
    </section>
    <section class="stack" id="mplouzakia" aria-label="Μπλουζάκια ανά ζώδιο">
      <h2>Μπλουζάκια</h2>
      <div class="merch-grid">${shirts}</div>
    </section>${more}`;
  return { path, ...page({
    path,
    title: 'Μπλουζάκια ζωδίων, φούτερ, καπέλα και τσάντες tote',
    image: `${config.siteUrl}/og/eshop.jpg`,
    description: 'Μπλουζάκια, φούτερ, καπέλα και τσάντες tote για τα 12 ζώδια, με το σύμβολο και μια ελληνική ατάκα για κάθε ζώδιο. Από το Ζώδια Σήμερα.',
    content,
    jsonLd: breadcrumbLd(trail),
  }) };
}
