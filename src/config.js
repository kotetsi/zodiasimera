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

