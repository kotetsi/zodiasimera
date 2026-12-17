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
  // Εφαρμογή κινητού: OneSignal App ID (δημόσιο, όχι κλειδί). Κενό = χωρίς ειδοποιήσεις. Βλ. docs/app.md
  onesignalAppId: '91c34195-b933-4b28-a872-badc8b1e2655',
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
  merchStoreUrl: 'https://www.sellyourmerch.gr/zodiasimera',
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
  // Φούτερ, καπέλα και τσάντες tote στο sellyourmerch (εγκρίθηκαν 11/12/2026). [product_id, κωδικός φωτογραφίας mockup_<κωδικός>-1000x1000h.jpg]
  merchMore: {
    hoodie: { title: 'Φούτερ', price: '39.90', alt: 'μαύρο φούτερ', button: 'Δες το φούτερ', items: {"krios":[140663,"1796993552_1001"],"tavros":[140665,"1796993664_3601"],"didymoi":[140666,"1796993669_1292"],"karkinos":[140667,"1796993674_2634"],"leon":[140668,"1796993678_1496"],"parthenos":[140669,"1796993684_2130"],"zygos":[140670,"1796993689_5755"],"skorpios":[140671,"1796993695_7410"],"toxotis":[140672,"1796993700_8962"],"aigokeros":[140673,"1796993705_9954"],"ydrochoos":[140674,"1796993709_7557"],"ichthyes":[140675,"1796993715_9514"]} },
    cap: { title: 'Καπέλα', price: '15.00', alt: 'λευκό καπέλο', button: 'Δες το καπέλο', items: {"krios":[140662,"1796993482_8145"],"tavros":[140676,"1796993746_2829"],"didymoi":[140677,"1796993750_7442"],"karkinos":[140678,"1796993753_1569"],"leon":[140679,"1796993757_4728"],"parthenos":[140680,"1796993760_9847"],"zygos":[140681,"1796993763_4327"],"skorpios":[140682,"1796993766_5402"],"toxotis":[140683,"1796993770_5252"],"aigokeros":[140684,"1796993773_4141"],"ydrochoos":[140685,"1796993776_5586"],"ichthyes":[140686,"1796993780_5297"]} },
    bag: { title: 'Τσάντες tote', price: '12.00', alt: 'μπεζ τσάντα tote', button: 'Δες την τσάντα', items: {"krios":[140664,"1796993605_7753"],"tavros":[140687,"1796993829_1529"],"didymoi":[140688,"1796993833_5245"],"karkinos":[140689,"1796993837_6651"],"leon":[140690,"1796993841_3571"],"parthenos":[140691,"1796993845_5102"],"zygos":[140692,"1796993849_2354"],"skorpios":[140693,"1796993853_8575"],"toxotis":[140694,"1796993857_8145"],"aigokeros":[140695,"1796993860_1559"],"ydrochoos":[140696,"1796993865_6765"],"ichthyes":[140697,"1796993869_5170"]} },
  },
  merchShirtPrice: '19.90',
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

