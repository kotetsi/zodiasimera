// Καθημερινή ανάρτηση των ζωδίων στο κανάλι Telegram και στο κανάλι Viber του Ζώδια Σήμερα.
// Τρέχει από το workflow .github/workflows/messengers.yml (08:30 ώρα Ελλάδας). Χωρίς token ένα δίκτυο απλώς παραλείπεται.
//
//   node scripts/messengers.mjs post    ανάρτηση της σημερινής ημέρας (μία φορά ανά δίκτυο, βλ. data/messengers.json)
//   node scripts/messengers.mjs dry     τυπώνει τα κείμενα χωρίς να στείλει τίποτα
//   node scripts/messengers.mjs check   έλεγχος σύνδεσης: όνομα καναλιού, συνδρομητές, δικαιώματα του bot
//   node scripts/messengers.mjs announce  έκτακτη ανακοίνωση από το data/announcement.json ({id, telegram, viber, url, image})·
//                                         στέλνεται μία φορά ανά id και δίκτυο (data/messengers.json, κλειδιά announce_<δίκτυο>)
//
// Ρυθμίσεις:
//   TELEGRAM_TOKEN         token του bot από τον @BotFather (secret TELEGRAM_BOT_TOKEN)· το bot πρέπει να είναι διαχειριστής του καναλιού
//   VIBER_CHANNEL_TOKEN    Viber → κανάλι → Πληροφορίες → Developer tools (μόνο ο superadmin το βλέπει)
//   VIBER_WEBHOOK_URL      προαιρετικό· το Viber θέλει μία φορά δηλωμένο webhook https που απαντά 200 πριν δεχτεί αναρτήσεις.
//                          Προεπιλογή ο worker του basketballstats (/viber/hook), κοινός για τα δύο κανάλια.
//   MESSENGERS_DATE        προαιρετικό, YYYY-MM-DD (για δοκιμές)· MESSENGERS_FORCE=1 ξαναστέλνει ακόμα κι αν έχει σταλεί σήμερα
// Το κανάλι Telegram βγαίνει από το config.social.telegram (https://t.me/<όνομα> → @<όνομα>).
// Κανένα μήνυμα σφάλματος δεν περιέχει token.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../src/config.js';
import { SIGNS } from '../src/content/signs.js';
import { skyForDay, horoscopeFor, todayInAthens, fmtIsoLong } from '../src/horoscope.js';
import { dayHook } from '../src/site/daily-pages.js';
import { luckFor } from '../src/site/luck.js';
import { cardOfDay } from '../src/site/tarot-pages.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATE = path.join(ROOT, 'data', 'messengers.json');
const E = process.env, clean = (v) => String(v || '').trim();
const MODE = process.argv[2] || 'dry';
const TG_TOKEN = clean(E.TELEGRAM_TOKEN).replace(/\s+/g, '');
const VB_TOKEN = clean(E.VIBER_CHANNEL_TOKEN).replace(/\s+/g, '');
const VB_HOOK = clean(E.VIBER_WEBHOOK_URL) || 'https://bs-account.ntsiblakos.workers.dev/viber/hook';
const tgChat = (() => { const m = /t\.me\/([A-Za-z0-9_]{5,})/.exec(config.social?.telegram || ''); return m ? '@' + m[1] : clean(E.TELEGRAM_CHAT); })();

const iso = clean(E.MESSENGERS_DATE) || todayInAthens();
const dayUrl = `${config.siteUrl}/zodia-simera/${iso}/`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const firstSentence = (p) => { const s = p.split(/(?<=[.!;])\s/)[0].trim(); return /[.!;]$/.test(s) ? s : s + '.'; };

// ---------- κείμενα (από τα ίδια δεδομένα με τη σελίδα της ημέρας) ----------
export function buildTexts(day = iso) {
  const sky = skyForDay(day);
  const hook = dayHook(sky);
  const rows = SIGNS.map((s, i) => { const h = horoscopeFor(i, sky); return { s, h, luck: luckFor(i, day, h.ratings) }; });
  const best = [...rows].sort((a, b) => b.luck.percent - a.luck.percent)[0];
  const card = cardOfDay(day);
  const date = fmtIsoLong(day).replace(/\s\d{4}$/, '');           // «Κυριακή 29 Νοεμβρίου»
  const url = `${config.siteUrl}/zodia-simera/${day}/`;
  const telegram = [
    `☀️ <b>Ζώδια σήμερα, ${esc(date)}</b>`,
    `🌙 ${esc(hook)}`,
    '',
    ...rows.map(({ s, h, luck }) => `${s.symbol} <b>${esc(s.name)}</b> · τύχη ${luck.percent}%\n${esc(firstSentence(h.paras[0]))}`),
    '',
    `⭐ Το πιο τυχερό ζώδιο: <b>${esc(best.s.name)}</b> (${best.luck.percent}%)`,
    `🃏 Ταρώ ημέρας: <a href="${config.siteUrl}/taro/">${esc(card.name)}</a>`,
    '',
    `👉 Όλες οι προβλέψεις, με τυχερό αριθμό και χρώμα: <a href="${url}">zodiasimera.com</a>`,
  ].join('\n');
  // Viber: έως 768 χαρακτήρες μαζί με εικόνα, άρα συμπαγής μορφή
  const dots = (n) => '●'.repeat(n) + '○'.repeat(5 - n);
  const viber = [
    `☀️ Ζώδια σήμερα, ${date}`,
    `🌙 ${hook}`,
    '',
    ...rows.map(({ s, luck }) => `${s.symbol} ${s.name} ${luck.percent}%`),
    '',
    `⭐ Πιο τυχερό: ${best.s.name} · ❤️ ${dots(best.h.ratings.love)}`,
    `🃏 Ταρώ ημέρας: ${card.name}`,
    `👉 Η πρόβλεψη για το ζώδιό σου: ${url}`,
  ].join('\n');
  return { telegram, viber, url, image: `${config.siteUrl}/og/zodia-simera.png`, hook };
}

// ---------- αποστολή ----------
async function jpost(url, body, headers = {}) {
  let r; try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); }
  catch (e) { throw new Error(`${new URL(url).hostname}: ${e.message}`); }
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 200) }; }
  return { http: r.status, ...j };
}
const tg = (method, body) => jpost(`https://api.telegram.org/bot${TG_TOKEN}/${method}`, body);
const vb = (method, body = {}) => jpost(`https://chatapi.viber.com/pa/${method}`, body, { 'X-Viber-Auth-Token': VB_TOKEN });

async function sendTelegram(t) {
  const r = await tg('sendMessage', { chat_id: tgChat, text: t.telegram, parse_mode: 'HTML', link_preview_options: { url: t.url, prefer_large_media: true, show_above_text: true } });
  if (!r.ok) throw new Error(`telegram: ${r.description || r.http}`);
  return `μήνυμα ${r.result.message_id}`;
}

async function viberFrom() {
  const info = await vb('get_account_info');
  if (info.status !== 0) throw new Error(`viber: ${info.status_message || info.http}`);
  return { info, from: (info.members || []).find((m) => m.role === 'superadmin')?.id || info.members?.[0]?.id };
}
async function sendViber(t) {
  const { from } = await viberFrom();
  const send = () => vb('post', { from, type: 'picture', text: t.viber.slice(0, 768), media: t.image });
  let r = await send();
  if (r.status === 10 || r.status_message === 'webhookNotSet') {                  // μία φορά ανά κανάλι
    const w = await vb('set_webhook', { url: VB_HOOK, event_types: ['failed'], send_name: false, send_photo: false });
    if (w.status !== 0) throw new Error(`viber set_webhook (${VB_HOOK}): ${w.status_message || w.http}`);
    r = await send();
  }
  if (r.status !== 0) throw new Error(`viber: ${r.status_message || r.http}`);
  return `μήνυμα ${r.message_token}`;
}

async function check() {
  if (TG_TOKEN && tgChat) {
    const me = await tg('getMe', {}), chat = await tg('getChat', { chat_id: tgChat }), n = await tg('getChatMemberCount', { chat_id: tgChat });
    if (!me.ok) console.log(`Telegram: το token δεν δουλεύει (${me.description})`);
    else if (!chat.ok) console.log(`Telegram: δεν βρέθηκε το κανάλι ${tgChat} (${chat.description})`);
    else {
      const adm = await tg('getChatMember', { chat_id: tgChat, user_id: me.result.id });
      const can = adm.ok && (adm.result.status === 'creator' || adm.result.can_post_messages);
      console.log(`Telegram: «${chat.result.title}» ${tgChat}, ${n.result ?? '?'} συνδρομητές, bot @${me.result.username} ${can ? 'μπορεί να αναρτά ✓' : 'ΔΕΝ είναι διαχειριστής με «Δημοσίευση μηνυμάτων»'}`);
    }
  } else console.log(`Telegram: ${TG_TOKEN ? 'λείπει το κανάλι στο config.social.telegram' : 'δεν έχει οριστεί το secret TELEGRAM_BOT_TOKEN'}`);
  if (VB_TOKEN) {
    try { const { info } = await viberFrom(); console.log(`Viber: «${info.name}», ${info.subscribers_count ?? 0} συνδρομητές, webhook: ${info.webhook || '— (θα δηλωθεί στην πρώτη ανάρτηση)'}`); }
    catch (e) { console.log(String(e.message)); }
  } else console.log('Viber: δεν έχει οριστεί το secret VIBER_CHANNEL_TOKEN');
}

export async function main() {
  if (MODE === 'check') return check();
  if (MODE === 'announce') return announce();
  const t = buildTexts(iso);
  if (MODE === 'dry') {
    console.log(`--- Telegram (${t.telegram.length} χαρ.)\n${t.telegram}\n\n--- Viber (${t.viber.length}/768 χαρ., εικόνα ${t.image})\n${t.viber}`);
    return;
  }
  // Ποτέ link σε σελίδα που δεν υπάρχει ακόμα (το site χτίζεται 00:07)
  const live = await fetch(t.url, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  if (!live) throw new Error(`Η σελίδα ${t.url} δεν απαντά ακόμα· δεν στάλθηκε τίποτα.`);
  const state = JSON.parse(await fs.readFile(STATE, 'utf8').catch(() => '{}'));
  const force = E.MESSENGERS_FORCE === '1';
  const nets = [['telegram', TG_TOKEN && tgChat, sendTelegram], ['viber', VB_TOKEN, sendViber]];
  let failed = 0;
  for (const [net, on, send] of nets) {
    if (!on) { console.log(`${net}: χωρίς ρυθμίσεις, παράλειψη`); continue; }
    if (state[net] === iso && !force) { console.log(`${net}: έχει ήδη σταλεί για ${iso}`); continue; }
    try { console.log(`${net}: ✓ ${await send(t)}`); state[net] = iso; }
    catch (e) { failed++; console.log(`${net}: ✗ ${e.message}`); }
  }
  await fs.mkdir(path.dirname(STATE), { recursive: true });
  await fs.writeFile(STATE, JSON.stringify(state, null, 2) + '\n');
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) await main();

// Έκτακτη ανακοίνωση (π.χ. νέα προϊόντα στο /eshop/). Ίδιοι κανόνες: link μόνο σε σελίδα που απαντά, μία φορά ανά id.
async function announce() {
  const a = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'announcement.json'), 'utf8'));
  const live = await fetch(a.url, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  if (!live) throw new Error(`Η σελίδα ${a.url} δεν απαντά· δεν στάλθηκε τίποτα.`);
  const state = JSON.parse(await fs.readFile(STATE, 'utf8').catch(() => '{}'));
  const t = { telegram: a.telegram, viber: a.viber, url: a.url, image: a.image };
  let failed = 0;
  for (const [net, on, send] of [['telegram', TG_TOKEN && tgChat, sendTelegram], ['viber', VB_TOKEN, sendViber]]) {
    const key = `announce_${net}`;
    if (!on) { console.log(`${net}: χωρίς ρυθμίσεις, παράλειψη`); continue; }
    if (state[key] === a.id) { console.log(`${net}: η ανακοίνωση ${a.id} έχει ήδη σταλεί`); continue; }
    try { console.log(`${net}: ✓ ${await send(t)}`); state[key] = a.id; }
    catch (e) { failed++; console.log(`${net}: ✗ ${e.message}`); }
  }
  await fs.writeFile(STATE, JSON.stringify(state, null, 2) + '\n');
  if (failed) process.exitCode = 1;
}
