# Ζώδια Σήμερα (zodiasimera.com)

Ελληνικό site με ημερήσιες αστρολογικές προβλέψεις, χτισμένο από τις πραγματικές θέσεις των πλανητών. Στατικές σελίδες, χωρίς server και χωρίς κόστος: χτίζεται κάθε βράδυ με GitHub Actions και φιλοξενείται στο GitHub Pages.

## Τι περιέχει

- `src/ephemeris.js`: θέσεις Ήλιου, Σελήνης, πλανητών και Βόρειου Δεσμού, φάσεις Σελήνης, είσοδοι σε ζώδια, ανάδρομοι, όψεις. Οι θέσεις υπολογίζονται με το [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT, VSOP87/NOVAS, ακρίβεια ±1′), που βρίσκεται στο `src/vendor/astronomy.js` για το build και στο `static/assets/astronomy.min.js` για τα εργαλεία του browser (φορτώνεται μία φορά και μένει στην cache).
- `src/content/`: όλα τα ελληνικά κείμενα (ζώδια, ημερήσια κείμενα ανά οίκο και πλανήτη, συμβατότητα).
- `src/horoscope.js`: γεννήτρια ημερήσιας πρόβλεψης ανά ζώδιο από τις θέσεις της ημέρας (ώρα Αθήνας).
- `src/site/`: πρότυπα σελίδων.
- `src/config.js`: όνομα site, domain, AdSense, Analytics, προϊόντα ανά ζώδιο. Ό,τι μένει κενό δεν εμφανίζεται.

## Σελίδες

Αρχική με τον ουρανό της ημέρας, 12 σελίδες ζωδίων (σήμερα και αύριο, χαρακτήρας), προσωπικό ωροσκόπιο, γενέθλιος χάρτης, συναστρία, θέσεις πλανητών και όψεις, εφημερίδα πλανητών 12 μηνών, ημερολόγιο Σελήνης, ανάδρομοι πλανήτες, πίνακας συμβατότητας με 78 σελίδες συνδυασμών, σελίδα «Σχετικά». Το προσωπικό ωροσκόπιο, ο χάρτης και η συναστρία υπολογίζονται στον browser του επισκέπτη.

## Αναζήτηση, cookies, απόδοση

- Αναζήτηση: σελίδα `/anazitisi/` με [Pagefind](https://pagefind.app). Το ευρετήριο φτιάχνεται στο GitHub Actions (`npx pagefind --site dist`) μετά το build· τοπικά η σελίδα δείχνει μήνυμα ότι η αναζήτηση δεν είναι διαθέσιμη.
- Cookies: [CookieConsent v3](https://github.com/orestbida/cookieconsent) (MIT) στο `static/assets/`, με Google Consent Mode v2. Η κατηγορία «Διαφήμιση» εμφανίζεται μόνο όταν συμπληρωθεί το `adsenseClient`. Για AdSense στην ΕΕ η Google ζητά πιστοποιημένο CMP, οπότε τότε χρειάζεται αντικατάσταση.
- Lighthouse: σε κάθε Pull Request το `.github/workflows/lighthouse.yml` μετρά απόδοση, προσβασιμότητα και SEO σε βασικές σελίδες (όρια στο `lighthouserc.json`, ως προειδοποιήσεις).

## Χτίσιμο

```
node src/build.js            # για σήμερα
node src/build.js 2026-12-24 # για συγκεκριμένη ημέρα
```

Το αποτέλεσμα βγαίνει στο `dist/`. Δεν χρειάζεται `npm install`.

Οι σελίδες ετών και οι μήνες της εφημερίδας διατηρούνται ως αρχείο. Το πλήθος σελίδων αυξάνεται με το ημερήσιο αρχείο. Οι κοινοί κανόνες SEO βρίσκονται στο `src/site/seo.js` και η πλοήγηση του αρχείου στο `src/site/archive.js`.

Για έλεγχο τίτλων, περιγραφών, εσωτερικών links, sitemap και διατήρησης URLs στην αλλαγή έτους:

```
npm test
```

Λεπτομέρειες αλλαγών και περιορισμών: `docs/seo-changes.md`.

## Δημοσίευση

1. Νέο repository στο GitHub, ανέβασμα των αρχείων.
2. Settings → Pages → Source: GitHub Actions.
3. Το workflow `.github/workflows/build.yml` χτίζει και δημοσιεύει σε κάθε push και κάθε βράδυ στις 00:07 ώρα Ελλάδας.
4. Όταν υπάρξει domain: Settings → Pages → Custom domain, και συμπλήρωση `siteUrl` στο `src/config.js` (ενεργοποιεί sitemap και canonical).

## Telegram και Viber

Κάθε πρωί στις 8:30 (ώρα Ελλάδας) το workflow «Telegram και Viber» (`.github/workflows/messengers.yml`) στέλνει τα ζώδια της ημέρας στα δύο κανάλια (`scripts/messengers.mjs`): τίτλο της ημέρας, ποσοστό τύχης και μία φράση ανά ζώδιο, ταρώ ημέρας και link στη σελίδα `/zodia-simera/<ημερομηνία>/`. Τα κείμενα βγαίνουν από τα ίδια δεδομένα με τη σελίδα. Δεν στέλνει δύο φορές την ίδια μέρα (`data/messengers.json`) ούτε όταν η σελίδα της ημέρας δεν υπάρχει ακόμα.

Ρύθμιση (μία φορά):
1. **Telegram**: δημόσιο κανάλι, bot από τον @BotFather ως διαχειριστής με «Δημοσίευση μηνυμάτων». Το token μπαίνει στο secret `TELEGRAM_BOT_TOKEN` και το link του καναλιού στο `src/config.js` → `social.telegram`.
2. **Viber**: κανάλι από την εφαρμογή στο κινητό. Από Πληροφορίες καναλιού → Developer tools παίρνεις το token, που μπαίνει στο secret `VIBER_CHANNEL_TOKEN`. Το link πρόσκλησης μπαίνει στο `social.viber`. Το Viber θέλει μία φορά webhook https που απαντά 200. Το script το δηλώνει μόνο του στην πρώτη ανάρτηση, στον worker του basketballstats (`/viber/hook`), ή στο `VIBER_WEBHOOK_URL` αν οριστεί ως repository variable.
3. Έλεγχος χωρίς ανάρτηση: Actions → «Telegram και Viber» → Run workflow → `check`.

Όταν υπάρχει κανάλι στο `social`, το site δείχνει αυτόματα το πλαίσιο «Τα ζώδια σου κάθε πρωί στο κινητό» και τα links στο footer και στο schema (`sameAs`).

## Πριν από το AdSense

- Πολιτική απορρήτου και σελίδα επικοινωνίας με τα στοιχεία της επιχείρησης.
- Διαχείριση συγκατάθεσης cookies (στην ΕΕ η Google απαιτεί πιστοποιημένο CMP).
- Συμπλήρωση `adsenseClient` στο `src/config.js`.

