// Γραμμένα κείμενα της ημέρας ανά ζώδιο (src/content/daily/<YYYY-MM-DD>.json).
// Τα γράφει η καθημερινή εργασία από τα δεδομένα του scripts/daily-brief.mjs (από 8/12/2026, αίτημα του Νίκου).
// Μορφή: { "date": "2026-12-08", "signs": { "<slug>": { "general": "παράγραφος\n\nπαράγραφος", "love": "...", "work": "..." } } }
// Αν λείπει το αρχείο ή ένα ζώδιο, οι σελίδες δείχνουν τα αυτόματα κείμενα του src/horoscope.js.
import fs from 'node:fs';

const cache = new Map();
const fields = ['general', 'love', 'work'];

function load(iso) {
  if (cache.has(iso)) return cache.get(iso);
  let data = null;
  const file = new URL(`../content/daily/${iso}.json`, import.meta.url);
  if (fs.existsSync(file)) {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data.date !== iso) throw new Error(`daily/${iso}.json: λάθος date (${data.date})`);
    for (const [slug, e] of Object.entries(data.signs || {})) {
      for (const f of fields) if (typeof e[f] !== 'string' || !e[f].trim()) throw new Error(`daily/${iso}.json: λείπει το ${f} για ${slug}`);
    }
  }
  cache.set(iso, data);
  return data;
}

// { general: [παράγραφοι], love, work } ή null
export function dailyEditorial(iso, slug) {
  const e = load(iso)?.signs?.[slug];
  if (!e) return null;
  return { general: e.general.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), love: e.love.trim(), work: e.work.trim() };
}

export const firstSentence = (t) => t.split(/(?<=[.!;])\s/)[0].trim();
