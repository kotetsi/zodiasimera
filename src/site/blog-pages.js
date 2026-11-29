// Ενότητα blog: λίστα άρθρων (/blog/), σελίδα άρθρου (/blog/<slug>/) και RSS (rss/blog.xml).
// Τα άρθρα είναι στο src/content/blog-posts.js. Εμφανίζονται μόνο όσα έχουν date ≤ ημέρα build.
import { BLOG_POSTS } from '../content/blog-posts.js';
import { buildDate } from './seo.js';
import { page, esc, adSlot, newsletterBox, articleLd, breadcrumbLd, crumbs, ogImage, followBox } from './layout.js';
import config from '../config.js';

const MONTHS = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// Δημοσιευμένα άρθρα, νεότερα πρώτα
export function publishedPosts() {
  const seen = new Set();
  for (const p of BLOG_POSTS) {
    if (seen.has(p.slug)) throw new Error(`Διπλό slug στο blog: ${p.slug}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) throw new Error(`Μη έγκυρο slug στο blog: ${p.slug}`);
    seen.add(p.slug);
  }
  return BLOG_POSTS.filter((p) => p.date <= buildDate).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

const card = (p, root) => `<article class="panel stack blog-card">
  <p class="eyebrow"><time datetime="${p.date}">${longDate(p.date)}</time>${p.category ? ` · ${esc(p.category)}` : ''}</p>
  <h2><a href="${root}blog/${p.slug}/index.html">${esc(p.h1 || p.title)}</a></h2>
  <p>${esc(p.excerpt)}</p>
</article>`;

export function blogIndexPage(posts) {
  const path = 'blog/index.html';
  const root = '../';
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Blog', path]];
  const content = `${crumbs(trail, root)}
<section class="stack"><h1>Blog: άρθρα για ζώδια και αστρολογία</h1>
<p class="lede">Οδηγοί, εξηγήσεις και επίκαιρα άρθρα για τα 12 ζώδια, τους πλανήτες και τη Σελήνη. Νέο άρθρο κάθε μέρα.</p></section>
${posts.length ? `<section class="stack blog-list">${posts.map((p) => card(p, root)).join('')}</section>` : '<p>Τα πρώτα άρθρα έρχονται σύντομα.</p>'}
${followBox()}
${newsletterBox()}`;
  const pg = page({ path, title: 'Blog: άρθρα για ζώδια και αστρολογία', description: 'Άρθρα για τα ζώδια, τους πλανήτες και τη Σελήνη: οδηγοί, εξηγήσεις και επίκαιρα θέματα αστρολογίας στα ελληνικά. Νέο άρθρο κάθε μέρα.', content, jsonLd: breadcrumbLd(trail) });
  return { path, ...pg, ...(posts.length ? { lastmod: posts[0].date } : {}) };
}

export function blogPostPage(post, posts) {
  const path = `blog/${post.slug}/index.html`;
  const root = '../../';
  const trail = [['Ζώδια Σήμερα', 'index.html'], ['Blog', 'blog/index.html'], [post.h1 || post.title, path]];
  const related = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const faq = post.faq && post.faq.length ? `<section class="stack"><h2>Συχνές ερωτήσεις</h2>${post.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>` : '';
  // Τα links μέσα στα κείμενα γράφονται από τη ρίζα του site («/zodia/krios/») και γίνονται σχετικά εδώ
  const rel = (html) => html.replace(/href="\/(?!\/)/g, `href="${root}`);
  const content = `${crumbs(trail, root)}
<article class="stack-lg">
<header class="stack"><p class="eyebrow"><time datetime="${post.date}">${longDate(post.date)}</time>${post.category ? ` · ${esc(post.category)}` : ''}</p>
<h1>${esc(post.h1 || post.title)}</h1>
${post.intro ? `<div class="lede prose">${rel(post.intro)}</div>` : ''}</header>
${post.sections.map((x, k) => `<section class="stack prose"><h2>${esc(x.h)}</h2>${rel(x.html)}</section>${k === 1 ? adSlot() : ''}`).join('\n')}
${faq}
</article>
${related.length ? `<section class="stack"><h2>Διάβασε ακόμα</h2><ul class="plain">${related.map((p) => `<li><a href="${root}blog/${p.slug}/index.html">${esc(p.h1 || p.title)}</a></li>`).join('')}</ul><p><a href="${root}blog/index.html">Όλα τα άρθρα του blog →</a></p></section>` : ''}
${followBox()}
${newsletterBox()}`;
  const image = post.image ? `${config.siteUrl}/${post.image}` : ogImage();
  const jsonLd = [articleLd({ path, headline: post.title, description: post.description, published: post.date, modified: post.updated || post.date, image }), breadcrumbLd(trail)];
  if (post.faq && post.faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: post.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const pg = page({ path, title: post.title, description: post.description, content, jsonLd, image, ogType: 'article' });
  return { path, ...pg, lastmod: post.updated || post.date };
}

export function blogPages() {
  const posts = publishedPosts();
  return [blogIndexPage(posts), ...posts.map((p) => blogPostPage(p, posts))];
}

// Σύνδεσμοι για την αρχική: τα 3 πιο πρόσφατα
export function latestPostsHtml(root, n = 3) {
  const posts = publishedPosts().slice(0, n);
  if (!posts.length) return '';
  return `<section class="stack"><h2>Από το blog</h2><ul class="plain">${posts.map((p) => `<li><a href="${root}blog/${p.slug}/index.html">${esc(p.h1 || p.title)}</a> <span class="muted">· ${longDate(p.date)}</span></li>`).join('')}</ul><p><a href="${root}blog/index.html">Όλα τα άρθρα →</a></p></section>`;
}

const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function blogFeed() {
  const base = config.siteUrl;
  const items = publishedPosts().slice(0, 30).map((p) => {
    const url = `${base}/blog/${p.slug}/`;
    const [y, m, d] = p.date.split('-').map(Number);
    const pub = new Date(Date.UTC(y, m - 1, d, 9)).toUTCString();
    return `<item><title>${x(p.h1 || p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${pub}</pubDate><description>${x(p.excerpt)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${x(config.siteName)}: Blog</title><link>${base}/blog/</link><description>Άρθρα για ζώδια και αστρολογία</description><language>el</language>
${items.join('\n')}
</channel></rss>`;
}
