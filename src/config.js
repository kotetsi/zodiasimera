// Ρυθμίσεις του site. Ό,τι μένει κενό απλώς δεν εμφανίζεται.
export default {
  siteName: 'Ζώδια Σήμερα',
  tagline: 'Ημερήσιες αστρολογικές προβλέψεις από τις πραγματικές θέσεις των πλανητών',
  // Πλήρες URL χωρίς / στο τέλος, π.χ. 'https://www.example.gr'. Χρειάζεται για sitemap και canonical.
  siteUrl: 'https://zodiasimera.com',
  // Google Search Console: ο κωδικός της ετικέτας HTML (μόνο το content="…"). Κενό = δεν μπαίνει.
  gscVerification: '',
  // Από ποια ημέρα κρατάμε αρχείο ημερήσιων προβλέψεων (/zodia-simera/YYYY-MM-DD/)
  archiveStart: '2026-11-01',
  // Google AdSense publisher ID, π.χ. 'ca-pub-1234567890123456'. Κενό = καμία διαφήμιση.
  adsenseClient: '',
  // Google Analytics 4 measurement ID, π.χ. 'G-XXXXXXX'. Κενό = χωρίς analytics.
  gaId: 'G-NMC44TGESS',
  // Υπεύθυνος του site (πολιτική απορρήτου, όροι, επικοινωνία)
  company: {
    name: 'SPORT FANATICS ΜΟΝΟΠΡΟΣΩΠΗ Ι.Κ.Ε.',
    address: 'Ξανθίππου 7, 155 61 Χολαργός, Αττική',
    email: 'info@zodiasimera.com',
  },
  // Προϊόντα/affiliate ανά ζώδιο: { krios: [{ title, url, note }] , ... }. Κενό = δεν εμφανίζεται ενότητα.
  products: {},
  // Σελίδα προϊόντος στο sellyourmerch.gr όπου ο πελάτης ανεβάζει το PNG του χάρτη (αφίσα/μπλουζάκι). Κενό = δεν εμφανίζεται.
  merchUrl: '',
  // Δημόσια σελίδα συλλογής και εγκεκριμένα προϊόντα στο SellYourMerch.
  merchStoreUrl: '',
  // Εγκρίθηκαν στις 11/12/2026 (μαύρα μπλουζάκια, 19,90€).
  // Φωτογραφίες προϊόντος από το sellyourmerch (1000×1000) για τη σελίδα /eshop/. Κενό = η μακέτα static/merch/<slug>.webp.
  merchImages: {
    krios: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990625_8415-1000x1000h.jpg',
    tavros: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990187_3979-1000x1000h.jpg',
    didymoi: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990222_7176-1000x1000h.jpg',
    karkinos: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990269_4781-1000x1000h.jpg',
    leon: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990289_5889-1000x1000h.jpg',
    parthenos: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990313_7536-1000x1000h.jpg',
    zygos: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990359_3345-1000x1000h.jpg',
    skorpios: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990385_1088-1000x1000h.jpg',
    toxotis: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990422_9418-1000x1000h.jpg',
    aigokeros: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990444_9327-1000x1000h.jpg',
    ydrochoos: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990482_5193-1000x1000h.jpg',
    ichthyes: 'https://www.sellyourmerch.gr/image/cache/catalog/generated/mockup_1796990503_6639-1000x1000h.jpg',
  },
  merchProducts: {
    krios: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140650',
    tavros: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140651',
    didymoi: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140652',
    karkinos: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140653',
    leon: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140654',
    parthenos: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140655',
    zygos: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140656',
    skorpios: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140657',
    toxotis: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140658',
    aigokeros: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140659',
    ydrochoos: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140660',
    ichthyes: 'https://www.sellyourmerch.gr/index.php?route=product/product&product_id=140661',
  },
  // MailerLite: το URL της φόρμας εγγραφής (π.χ. 'https://assets.mailerlite.com/jsonp/123/forms/456/subscribe'). Κενό = δεν εμφανίζεται.
  newsletterAction: '',
  // Κανάλια και σελίδες του site. Ό,τι μένει κενό δεν εμφανίζεται. Το telegram ορίζει και πού αναρτά το scripts/messengers.mjs.
  social: {
    facebook: 'https://www.facebook.com/profile.php?id=61596025154831',
    instagram: 'https://www.instagram.com/zodia_simera/',
    youtube: '',
    telegram: 'https://t.me/zodiasimera',
    viber: 'https://invite.viber.com/?g2=AQARGnRLxgFIIVeJKESKT%2FGTfFxmWbrcWkWbxPt7P6o9h8QqxgN90q2TfyGY1KQ%2F',
  },
};

