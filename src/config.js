// Kalkan Hattı — tüm oyun verisi ve denge değerleri burada.

export const COUNTRIES = {
  tr: {
    id: 'tr', lang: 'tr', flag: ['#e30a17', '#ffffff'],
    name: { tr: 'Türkiye', en: 'Turkey' },
    unit: { tr: 'Çevik Kuvvet', en: 'Riot Police (Çevik Kuvvet)' },
    back: 'ÇEVİK KUVVET', shieldText: 'POLİS', vanText: 'POLİS',
    uniform: 0x2a3550, helmet: 0x23468a, vehicle: 0xf1f3f6,
    startSquad: { shield: 7, arrest: 2, gas: 1, medic: 1, horse: 0, k9: 0 },
    hireMul: 0.7, chargeMul: 1.0, holdMul: 1.0, spacingMul: 1.0, waterMul: 1.5, gasMul: 1.0,
    special: 'toma',
    trait: {
      tr: 'Kalabalık ekip: 11 memurla başlar, memur almak %30 ucuz. TOMA deposu %50 büyük.',
      en: 'Big squad: starts with 11 officers, hiring is 30% cheaper. TOMA tank is 50% larger.'
    },
    ranks: ['Polis Memuru', 'Kıdemli Memur', 'Başpolis', 'Komiser Yrd.'],
    names: ['Ahmet', 'Mehmet', 'Mustafa', 'Emre', 'Burak', 'Serkan', 'Hakan', 'Murat', 'Onur', 'Kerem', 'Volkan', 'Cem',
      'Ali', 'Yusuf', 'Okan', 'Barış', 'Tolga', 'Selim', 'Eren', 'Uğur', 'Halil', 'Kaan', 'Sinan', 'Taner', 'Erdem',
      'Deniz', 'Ayşe', 'Elif', 'Zeynep', 'Merve', 'Seda', 'Gizem'],
    surnames: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Koç',
      'Kurt', 'Polat', 'Aksoy', 'Erdem', 'Güneş', 'Bulut']
  },
  fr: {
    id: 'fr', lang: 'fr', flag: ['#0055a4', '#ffffff', '#ef4135'],
    name: { tr: 'Fransa', en: 'France' },
    unit: { tr: 'CRS', en: 'CRS' },
    back: 'CRS', shieldText: 'POLICE', vanText: 'POLICE',
    uniform: 0x1d2436, helmet: 0x1b2438, vehicle: 0x2b3a5c,
    startSquad: { shield: 6, arrest: 2, gas: 2, medic: 1, horse: 0, k9: 0 },
    hireMul: 1.0, chargeMul: 1.6, holdMul: 1.0, spacingMul: 1.0, waterMul: 1.0, gasMul: 1.5,
    special: 'gas',
    trait: {
      tr: 'Atak ustası: hücum %60 daha güçlü ve daha sık. Gaz timi: gaz bulutu %50 büyük, kapsüller ucuz.',
      en: 'Assault masters: charges are 60% stronger and more frequent. Gas team: 50% bigger clouds, cheaper canisters.'
    },
    ranks: ['Gardien', 'Brigadier', 'Brigadier-chef', 'Major'],
    names: ['Julien', 'Nicolas', 'Thomas', 'Maxime', 'Kevin', 'Romain', 'Antoine', 'Hugo', 'Lucas', 'Mathieu', 'Yanis',
      'Karim', 'Pierre', 'Sébastien', 'Damien', 'Florian', 'Bastien', 'Quentin', 'Camille', 'Julie', 'Sarah', 'Laura',
      'Léa', 'Manon', 'Alexandre', 'Mehdi', 'Olivier', 'Rémi', 'Théo', 'Victor', 'Adrien', 'Loïc'],
    surnames: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon',
      'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'Roux', 'Fournier', 'Girard', 'Bonnet']
  },
  it: {
    id: 'it', lang: 'it', flag: ['#009246', '#ffffff', '#ce2b37'],
    name: { tr: 'İtalya', en: 'Italy' },
    unit: { tr: 'Reparto Mobile', en: 'Reparto Mobile' },
    back: 'POLIZIA', shieldText: 'POLIZIA', vanText: 'POLIZIA',
    uniform: 0x24365f, helmet: 0x2c58b0, vehicle: 0x3a5fae,
    startSquad: { shield: 5, arrest: 1, gas: 1, medic: 1, horse: 0, k9: 0 },
    hireMul: 1.15, chargeMul: 1.0, holdMul: 1.8, spacingMul: 1.45, waterMul: 1.0, gasMul: 1.0,
    special: 'wall',
    trait: {
      tr: 'Duvar gibi hat: az kişiyle geniş sokak tutar. Her memur daha geniş alanı kapatır, itilmeye %80 dayanıklı. Özel yetenek: Kalkan Duvarı.',
      en: 'Iron line: holds wide streets with few officers. Each officer covers more width, 80% harder to push. Special: Shield Wall.'
    },
    ranks: ['Agente', 'Assistente', 'Sovrintendente', 'Ispettore'],
    names: ['Marco', 'Luca', 'Giuseppe', 'Francesco', 'Alessandro', 'Andrea', 'Matteo', 'Davide', 'Simone', 'Stefano',
      'Lorenzo', 'Paolo', 'Giovanni', 'Antonio', 'Fabio', 'Riccardo', 'Daniele', 'Emanuele', 'Giulia', 'Chiara',
      'Francesca', 'Sara', 'Valentina', 'Roberto', 'Salvatore', 'Vincenzo', 'Pietro', 'Enrico', 'Michele', 'Nicola'],
    surnames: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco',
      'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo']
  },
  de: {
    id: 'de', lang: 'de', flag: ['#000000', '#dd0000', '#ffce00'],
    name: { tr: 'Almanya', en: 'Germany' },
    unit: { tr: 'Bereitschaftspolizei', en: 'Bereitschaftspolizei (riot police)' },
    back: 'POLIZEI', shieldText: 'POLIZEI', vanText: 'POLIZEI',
    uniform: 0x1d2a45, helmet: 0x1a2640, vehicle: 0x2b4f94,
    startSquad: { shield: 6, arrest: 3, gas: 1, medic: 1, horse: 0, k9: 0 },
    hireMul: 1.05, chargeMul: 1.1, holdMul: 1.25, spacingMul: 1.1, waterMul: 1.4, gasMul: 0.8,
    arrestMul: 1.35, wrongMul: 0.75, special: 'toma',
    trait: {
      tr: 'Kanıt ve gözaltı: gözaltı %35 hızlı, yaka kamerası sayesinde yanlış müdahale cezası %25 az. Wasserwerfer 10000 deposu %40 büyük.',
      en: 'Evidence & arrest: arrests 35% faster, body cams cut wrongful-force penalties by 25%. WaWe 10000 tank 40% larger.'
    },
    ranks: ['Polizeimeister', 'Polizeiobermeister', 'Polizeihauptmeister', 'Polizeikommissar'],
    names: ['Lukas', 'Jonas', 'Leon', 'Felix', 'Maximilian', 'Paul', 'Tim', 'Jan', 'Niklas', 'Florian', 'Tobias', 'Sebastian',
      'Daniel', 'Stefan', 'Markus', 'Dennis', 'Kevin', 'Marcel', 'Philipp', 'Moritz', 'Anna', 'Lena', 'Laura', 'Julia', 'Sarah', 'Katharina',
      'Can', 'Emre', 'Dominik', 'Patrick'],
    surnames: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Richter',
      'Klein', 'Wolf', 'Neumann', 'Schwarz', 'Braun', 'Zimmermann']
  },
  gb: {
    id: 'gb', lang: 'en', flag: ['#012169', '#ffffff', '#c8102e'],
    name: { tr: 'Birleşik Krallık', en: 'United Kingdom' },
    unit: { tr: 'Met Polis – Kamu Düzeni (Level 2)', en: 'Met Police – Public Order (Level 2)' },
    back: 'POLICE', shieldText: 'POLICE', vanText: 'POLICE',
    uniform: 0x15171c, helmet: 0x18203a, vehicle: 0xf3f3f0,
    startSquad: { shield: 6, arrest: 2, gas: 0, medic: 1, horse: 2, k9: 1 },
    hireMul: 1.1, hireCls: { horse: 0.55, k9: 0.7 }, chargeMul: 1.0, holdMul: 1.15, spacingMul: 1.0, waterMul: 1.0, gasMul: 0.8,
    noToma: true, special: 'horse',
    trait: {
      tr: 'Atlı polis ülkesi: 2 atlı + köpekli birimle başlar, atlı %45 ucuz. TOMA yok — su topu İngiltere\'de 2015\'ten beri kullanılmıyor.',
      en: 'Mounted police: starts with 2 horses and a dog unit, horses 45% cheaper. No water cannon — not used in England since 2015.'
    },
    ranks: ['Police Constable', 'Sergeant', 'Inspector', 'Chief Inspector'],
    names: ['James', 'Oliver', 'Harry', 'Jack', 'George', 'Thomas', 'Daniel', 'Samuel', 'Liam', 'Connor', 'Ryan', 'Callum',
      'Mohammed', 'Ravi', 'Kwame', 'Ben', 'Joe', 'Luke', 'Emily', 'Sophie', 'Chloe', 'Hannah', 'Grace', 'Amy', 'Priya', 'Aisha',
      'Michael', 'David', 'Matthew', 'Adam'],
    surnames: ['Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Johnson', 'Davies', 'Patel', 'Robinson', 'Wright', 'Thompson',
      'Evans', 'Walker', 'White', 'Roberts', 'Green', 'Khan']
  },
  es: {
    id: 'es', lang: 'es', flag: ['#aa151b', '#f1bf00', '#aa151b'],
    name: { tr: 'İspanya', en: 'Spain' },
    unit: { tr: 'Policía Nacional – UIP', en: 'Policía Nacional – UIP' },
    back: 'POLICÍA', shieldText: 'POLICÍA', vanText: 'POLICÍA',
    uniform: 0x1b2236, helmet: 0x141a28, vehicle: 0xf1f3f6,
    startSquad: { shield: 6, arrest: 2, gas: 2, medic: 1, horse: 0, k9: 0 },
    hireMul: 0.95, chargeMul: 1.25, holdMul: 1.0, spacingMul: 1.0, waterMul: 1.0, gasMul: 0.9,
    supplyBonus: { rubber: 10 }, rubberMul: 0.6, special: 'rubber',
    trait: {
      tr: 'Hızlı müdahale: hücum %25 güçlü. Plastik mermi (pelotas de goma) bol ve %40 ucuz; 10 fazla mermiyle başlar.',
      en: 'Rapid response: charges 25% stronger. Rubber rounds plentiful and 40% cheaper; starts with 10 extra.'
    },
    ranks: ['Policía', 'Oficial de Policía', 'Subinspector', 'Inspector'],
    names: ['Alejandro', 'Daniel', 'Pablo', 'David', 'Javier', 'Sergio', 'Carlos', 'Adrián', 'Álvaro', 'Diego', 'Raúl', 'Iván',
      'Rubén', 'Óscar', 'Marcos', 'Jorge', 'Hugo', 'Mario', 'Lucía', 'María', 'Paula', 'Laura', 'Marta', 'Elena', 'Cristina', 'Andrea',
      'Antonio', 'Manuel', 'Francisco', 'Miguel'],
    surnames: ['García', 'Fernández', 'González', 'Rodríguez', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz',
      'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero']
  },
  gr: {
    id: 'gr', lang: 'el', flag: ['#0d5eaf', '#ffffff', '#0d5eaf'],
    name: { tr: 'Yunanistan', en: 'Greece' },
    unit: { tr: 'ΜΑΤ (Μονάδες Αποκατάστασης Τάξης)', en: 'MAT riot police' },
    back: 'ΑΣΤΥΝΟΜΙΑ', shieldText: 'ΑΣΤΥΝΟΜΙΑ', vanText: 'ΕΛΛΗΝΙΚΗ ΑΣΤΥΝΟΜΙΑ',
    uniform: 0x4b5338, helmet: 0x353c2b, vehicle: 0x2c4e86,
    startSquad: { shield: 6, arrest: 1, gas: 3, medic: 1, horse: 0, k9: 0 },
    hireMul: 0.85, chargeMul: 1.0, holdMul: 1.1, spacingMul: 1.0, waterMul: 0.8, gasMul: 1.3,
    supplyBonus: { gas: 6 }, hpMul: 1.12, special: 'gas',
    trait: {
      tr: 'Taşa ve molotofa alışkın: memurlar %12 daha dayanıklı. Gaz ağırlıklı: 6 fazla kapsülle başlar, bulut %30 büyük. Memur almak %15 ucuz.',
      en: 'Hardened to stones and petrol bombs: officers 12% tougher. Gas-heavy: 6 extra canisters, 30% bigger clouds. Hiring 15% cheaper.'
    },
    ranks: ['Αστυφύλακας', 'Αρχιφύλακας', 'Ανθυπαστυνόμος', 'Υπαστυνόμος'],
    names: ['Γιώργος', 'Νίκος', 'Κώστας', 'Γιάννης', 'Δημήτρης', 'Παναγιώτης', 'Βασίλης', 'Χρήστος', 'Θανάσης', 'Μιχάλης', 'Σπύρος', 'Στέλιος',
      'Άγγελος', 'Λευτέρης', 'Πέτρος', 'Αντώνης', 'Μαρία', 'Ελένη', 'Κατερίνα', 'Σοφία', 'Δέσποινα', 'Ιωάννα', 'Αλέξανδρος', 'Ηλίας'],
    surnames: ['Παπαδόπουλος', 'Παπαδάκης', 'Γεωργίου', 'Οικονόμου', 'Νικολάου', 'Δημητρίου', 'Ιωάννου', 'Καραγιάννης', 'Βασιλείου', 'Αθανασίου',
      'Μαυρίδης', 'Αντωνίου', 'Πετρόπουλος', 'Κωνσταντίνου', 'Μακρής', 'Αλεξίου']
  }
};


// Birim sınıfları
export const CLASSES = {
  shield: { name: { tr: 'Kalkanlı', en: 'Shield' }, hp: 100, speed: 4.2, front: true, hire: 150, icon: '▮',
    desc: { tr: 'Ön hat. Taşları kalkanla karşılar, kalabalığı tutar.', en: 'Front line. Blocks stones, holds the crowd.' } },
  arrest: { name: { tr: 'Gözaltı Timi', en: 'Snatch Squad' }, hp: 80, speed: 6.2, front: false, hire: 130, icon: '✋',
    desc: { tr: 'Kalkansız ama çok hızlı. Gözaltıyı 2 kat hızlı yapar.', en: 'No shield but fast. Arrests twice as fast.' } },
  gas: { name: { tr: 'Gazcı / Fişekçi', en: 'Grenadier' }, hp: 80, speed: 4.6, front: false, hire: 190, icon: '☁',
    desc: { tr: 'Gaz kapsülü ve plastik mermi atar.', en: 'Fires gas canisters and rubber rounds.' } },
  medic: { name: { tr: 'Sıhhiyeci', en: 'Medic' }, hp: 80, speed: 5.2, front: false, hire: 160, icon: '✚',
    desc: { tr: 'Yaralıyı 2 kat hızlı taşır, çadırda iyileşmeyi hızlandırır.', en: 'Drags the wounded twice as fast, speeds up healing.' } },
  horse: { name: { tr: 'Atlı Polis', en: 'Mounted' }, hp: 160, speed: 6.5, front: true, hire: 520, icon: '♞',
    desc: { tr: 'Kalabalığı yarar ve iter. Taşa karşı kalkanı yok.', en: 'Splits and pushes the crowd. No shield.' } },
  k9: { name: { tr: 'Köpekli Birim', en: 'K9 Unit' }, hp: 90, speed: 5.0, front: false, hire: 380, icon: '🐕',
    desc: { tr: 'Köpek kaçan hedefi yakalayıp tutar, gözaltıyı hızlandırır.', en: 'The dog catches and holds a target.' } }
};

// Düzenler. front: önden gelen taşa kalkan etkisi, top: üstten gelen taşa, speed: hareket,
// push: hücum/ilerleme itişi, hold: itilmeye direnç
export const FORMATIONS = [
  { id: 'line', key: '1', name: { tr: 'Düz hat', en: 'Line' }, front: 1.0, top: 0.15, speed: 1.0, push: 1.0, hold: 1.0,
    tip: { tr: 'Dengeli. Sokağı boydan boya kapatır.', en: 'Balanced. Closes the street wall to wall.' } },
  { id: 'double', key: '2', name: { tr: 'Çift sıra', en: 'Double rank' }, front: 1.05, top: 0.35, speed: 0.9, push: 1.2, hold: 1.6,
    tip: { tr: 'Daha dar ama çok sağlam; arka sıra üstü korur.', en: 'Narrower but very solid.' } },
  { id: 'gap', key: '3', name: { tr: 'Boşluk bırak', en: 'Open gap' }, front: 1.0, top: 0.15, speed: 1.0, push: 0.9, hold: 0.8,
    tip: { tr: 'Ortada 3 m boşluk: gözaltı timi geçer ama kalabalık da sızabilir.', en: '3 m gap in the middle.' } },
  { id: 'wedge', key: '4', name: { tr: 'Kama (üçgen)', en: 'Wedge' }, front: 0.85, top: 0.15, speed: 1.05, push: 1.9, hold: 0.8,
    tip: { tr: 'Kalabalığı ikiye yarar. Hücumla çok güçlü.', en: 'Splits the crowd. Very strong with a charge.' } },
  { id: 'circle', key: '5', name: { tr: 'Daire', en: 'Circle' }, front: 0.95, top: 0.3, speed: 0.6, push: 0.6, hold: 1.3,
    tip: { tr: 'Her yönden savunma. Kuşatılınca kullan.', en: 'All-round defence when surrounded.' } },
  { id: 'turtle', key: '6', name: { tr: 'Kaplumbağa', en: 'Testudo' }, front: 1.15, top: 0.97, speed: 0.3, push: 0.7, hold: 1.5,
    tip: { tr: 'Üstten yağan taş ve molotoftan neredeyse hiç hasar almaz, ama %70 yavaş.', en: 'Almost immune to falling stones, 70% slower.' } },
  { id: 'column', key: '7', name: { tr: 'Kol', en: 'Column' }, front: 0.5, top: 0.2, speed: 1.35, push: 1.2, hold: 0.5,
    tip: { tr: 'Hızlı yer değiştirme. Savunması zayıf.', en: 'Fast movement, weak defence.' } },
  { id: 'ell', key: '8', name: { tr: 'L köşe', en: 'L corner' }, front: 0.95, top: 0.15, speed: 0.8, push: 0.9, hold: 1.0,
    tip: { tr: 'Önü ve sol yanı kapatır. Yan sokak ağızları için.', en: 'Covers front and left flank.' } },
  { id: 'corridor', key: '9', name: { tr: 'Koridor', en: 'Corridor' }, front: 0.9, top: 0.2, speed: 0.8, push: 0.6, hold: 0.9,
    tip: { tr: 'İki yana bakan iki hat; ortadan araç ya da gözaltı geçer.', en: 'Two outward lines with a lane between.' } },
  { id: 'pincer', key: '0', name: { tr: 'Kıskaç', en: 'Pincer' }, front: 0.9, top: 0.15, speed: 0.85, push: 1.1, hold: 0.9,
    tip: { tr: 'Kanatlar öne kıvrılır, kalabalığı ortaya toplar.', en: 'Wings curl forward and envelop the crowd.' } },
  { id: 'echelon', key: '-', name: { tr: 'Kademe', en: 'Echelon' }, front: 0.9, top: 0.15, speed: 0.95, push: 1.0, hold: 0.9,
    tip: { tr: 'Çapraz hat: kalabalığı bir yana, yan sokağa yönlendirir.', en: 'Diagonal line that herds the crowd sideways.' } },
  { id: 'box', key: '=', name: { tr: 'Kare', en: 'Box' }, front: 0.95, top: 0.4, speed: 0.55, push: 0.6, hold: 1.4,
    tip: { tr: 'İçi boş kare; ortadakileri (yaralı, gözaltı) korur.', en: 'Hollow square protecting the centre.' } }
];

// Haritalar. Koordinat: x sağ-sol (sol = +x), z ileri (kalabalık +z'den gelir). Birim: metre.
// walk: yürünebilir dikdörtgenler, block: engeller, spawns: kalabalığın giriş yolları.
export const MAPS = [
  {
    id: 'istiklal', city: 'İstanbul', name: { tr: 'İstiklal Caddesi', en: 'İstiklal Avenue' }, origin: 'tr',
    desc: { tr: 'Dar cadde, yan sokaklar, tarihi tramvay. Az kişiyle tutulur ama yanlardan sızarlar.', en: 'Narrow avenue with side alleys.' },
    style: 'istanbul', start: [0, 0], defendZ: -16, van: [2.5, -26], tent: [-3, -34], toma: [0, -9],
    walk: [[-6.5, 6.5, -40, 135], [6.5, 34, 46, 51], [-34, -6.5, 86, 91]],
    block: [],
    spawns: [
      { at: [-5, 5, 118, 132], path: [[0, 60]] },
      { at: [24, 32, 46.5, 50.5], path: [[3, 48.5], [0, 30]], from: 3 },
      { at: [-32, -24, 86.5, 90.5], path: [[-3, 88.5], [0, 40]], from: 4 }
    ],
    weather: ['day', 'day', 'rain', 'night', 'nightrain'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 60
  },
  {
    id: 'sarachane', city: 'İstanbul', name: { tr: 'Saraçhane – Bozdoğan Kemeri', en: 'Saraçhane – Valens Aqueduct' }, origin: 'tr',
    desc: { tr: 'Geniş bulvar ve meydan. Kalabalık kemerin altındaki dar açıklıklardan akar.', en: 'Wide boulevard; the crowd funnels through the aqueduct arches.' },
    style: 'istanbul', start: [0, 0], defendZ: -16, van: [6, -26], tent: [-8, -32], toma: [0, -9],
    walk: [[-16, 16, -40, 150], [-48, -16, 5, 36]],
    prebar: [[-14.75, 1.6], [-12.25, 1.6], [-9.75, 1.6], [9.75, 1.6], [12.25, 1.6], [14.75, 1.6]],
    aqueduct: 72,
    block: [[-16.3, -13.7, 70.2, 73.8], [-6.3, -3.7, 70.2, 73.8], [3.7, 6.3, 70.2, 73.8], [13.7, 16.3, 70.2, 73.8]],
    spawns: [
      { at: [-14, 14, 125, 145], paths: [[[-10, 82], [-10, 62], [-4, 50]], [[0, 82], [0, 62]], [[10, 82], [10, 62], [4, 50]]] },
      { at: [-46, -36, 26, 34], path: [[-22, 20], [-6, 18]], from: 3 }
    ],
    weather: ['day', 'day', 'night', 'night', 'fog'], missions: ['hold', 'hold', 'hold', 'clear', 'hold'],
    clearZ: 74
  },
  {
    id: 'taksim', city: 'İstanbul', name: { tr: 'Taksim Meydanı', en: 'Taksim Square' }, origin: 'tr',
    desc: { tr: 'Açık meydan, ortada anıt. Kalabalık iki caddeden birden gelir.', en: 'Open square; crowds from two avenues.' },
    style: 'istanbul', start: [0, -2], defendZ: -18, van: [3, -26], tent: [-4, -34], toma: [0, -11],
    walk: [[-36, 36, 0, 72], [-8, 8, -40, 0], [-7, 7, 72, 140], [36, 90, 28, 40]],
    block: [[-4.5, 4.5, 41, 49]], monument: [0, 45],
    spawns: [
      { at: [-6, 6, 120, 138], path: [[0, 80], [-8, 60]] },
      { at: [72, 88, 29, 39], path: [[40, 34], [16, 30]], from: 2 }
    ],
    weather: ['day', 'night', 'day', 'rain', 'night'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 66
  },
  {
    id: 'republique', city: 'Paris', name: { tr: 'Place de la République', en: 'Place de la République' }, origin: 'fr',
    desc: { tr: 'Geniş meydan, yanan barikatlar. Üç bulvardan akın.', en: 'Wide square with burning barricades.' },
    style: 'paris', start: [0, -2], defendZ: -18, van: [3, -26], tent: [-4, -34], toma: [0, -11],
    walk: [[-46, 46, 0, 52], [-10, 10, -40, 0], [-10, 10, 52, 140], [46, 110, 20, 32], [-110, -46, 20, 32]],
    block: [[-4.5, 4.5, 30, 38]], monument: [0, 34],
    spawns: [
      { at: [-8, 8, 120, 138], path: [[0, 60], [0, 44]] },
      { at: [92, 108, 21, 31], path: [[48, 26], [20, 22]], from: 2 },
      { at: [-108, -92, 21, 31], path: [[-48, 26], [-20, 22]], from: 4 }
    ],
    burning: [[-12, 46], [14, 47], [-30, 30], [30, 26]],
    weather: ['day', 'night', 'rain', 'night', 'fog'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 46
  },
  {
    id: 'champs', city: 'Paris', name: { tr: 'Champs-Élysées', en: 'Champs-Élysées' }, origin: 'fr',
    desc: { tr: 'Çok geniş bulvar, uçta zafer takı. Az memurla kapatmak zor.', en: 'Very wide avenue; hard to close.' },
    style: 'paris', start: [0, 0], defendZ: -16, van: [6, -26], tent: [-8, -34], toma: [0, -9],
    walk: [[-23, 23, -40, 175]], trees: 16, triumph: 205,
    prebar: [[-21.75, 1.6], [-19.25, 1.6], [-16.75, 1.6], [-14.25, 1.6], [-11.75, 1.6], [11.75, 1.6], [14.25, 1.6], [16.75, 1.6], [19.25, 1.6], [21.75, 1.6]],
    block: [],
    spawns: [{ at: [-20, 20, 150, 170], path: [[0, 80]] }],
    weather: ['day', 'day', 'night', 'rain', 'night'], missions: ['hold', 'clear', 'hold', 'clear', 'hold'],
    clearZ: 70
  },
  {
    id: 'roma', city: 'Roma', name: { tr: 'Via del Corso – Piazza Venezia', en: 'Via del Corso – Piazza Venezia' }, origin: 'it',
    desc: { tr: 'Orta genişlikte cadde, arkada meydan. Kalabalık caddeden dökülür.', en: 'Mid-width street opening onto a piazza.' },
    style: 'roma', start: [0, 42], defendZ: 24, van: [7, 12], tent: [-10, 10], toma: [0, 33],
    walk: [[-8, 8, 28, 150], [-40, 40, -24, 28]],
    block: [], fountain: [-22, 6],
    spawns: [{ at: [-6, 6, 130, 146], path: [[0, 80]] }],
    weather: ['day', 'day', 'rain', 'night', 'night'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 90
  },
  {
    id: 'berlin', city: 'Berlin', name: { tr: 'Unter den Linden – Brandenburg Kapısı', en: 'Unter den Linden – Brandenburg Gate' }, origin: 'de',
    desc: { tr: 'Ihlamur ağaçlı geniş bulvar. Kalabalık Pariser Platz\'tan ve yan caddelerden gelir.', en: 'Wide linden-lined boulevard; crowds pour in from Pariser Platz and side streets.' },
    style: 'berlin', start: [0, 0], defendZ: -16, van: [6, -26], tent: [-8, -34], toma: [0, -9],
    walk: [[-24, 24, -40, 150], [-40, 40, 150, 188], [24, 72, 62, 72], [-72, -24, 112, 122]],
    trees: 17, treesTo: 146,
    landmarks: [{ g: 'brandenburg', x: 0, z: 194, yaw: Math.PI, excl: [-42, 42, 188, 206] }],
    prebar: [[-21.75, 1.6], [-19.25, 1.6], [-16.75, 1.6], [16.75, 1.6], [19.25, 1.6], [21.75, 1.6]],
    block: [],
    spawns: [
      { at: [-30, 30, 160, 184], path: [[0, 120], [0, 70]] },
      { at: [56, 70, 63, 71], path: [[22, 67], [6, 50]], from: 2 },
      { at: [-70, -56, 113, 121], path: [[-20, 117], [-4, 80]], from: 4 }
    ],
    weather: ['day', 'night', 'rain', 'night', 'fog'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 70
  },
  {
    id: 'whitehall', city: 'London', name: { tr: 'Whitehall – Parlamento Meydanı', en: 'Whitehall – Parliament Square' }, origin: 'gb',
    desc: { tr: 'Downing Street\'e giden cadde. Ortada Cenotaph anıtı; kalabalık Parlamento Meydanı\'ndan ve yan sokaklardan gelir.', en: 'The avenue to Downing Street, with the Cenotaph in the middle; crowds come from Parliament Square.' },
    style: 'london', start: [0, 0], defendZ: -16, van: [4, -26], tent: [-5, -34], toma: [0, -9],
    walk: [[-11, 11, -40, 120], [-42, 42, 120, 168], [-52, -11, 58, 66], [11, 52, 92, 100]],
    landmarks: [
      { g: 'bigben', x: -50, z: 152, yaw: Math.PI / 2, excl: [-62, -42, 140, 166] },
      { g: 'cenotaph', x: 0, z: 34, yaw: 0, block: [-1.3, 1.3, 32.4, 35.6] }
    ],
    block: [],
    spawns: [
      { at: [-32, 32, 140, 164], path: [[0, 110], [0, 60]] },
      { at: [-50, -38, 59, 65], path: [[-8, 62], [-3, 46]], from: 2 },
      { at: [38, 50, 93, 99], path: [[8, 96], [3, 70]], from: 4 }
    ],
    weather: ['day', 'rain', 'night', 'fog', 'nightrain'], missions: ['hold', 'hold', 'hold', 'clear', 'hold'],
    clearZ: 100
  },
  {
    id: 'sol', city: 'Madrid', name: { tr: 'Puerta del Sol', en: 'Puerta del Sol' }, origin: 'es',
    desc: { tr: 'Saat kuleli Real Casa de Correos\'un önündeki meydan. Kalabalık üç caddeden birden dolar.', en: 'The square before the Real Casa de Correos clock tower; crowds flood in from three streets.' },
    style: 'madrid', start: [0, 6], defendZ: -10, van: [3, -24], tent: [-4, -32], toma: [0, -4],
    walk: [[-38, 38, 0, 56], [-8, 8, -40, 0], [-8, 8, 56, 140], [-110, -38, 26, 36], [38, 110, 30, 40]],
    landmarks: [
      { g: 'correos', x: -23, z: -1, yaw: 0, excl: [-38, -8, -20, 0] },
      { g: 'oso', x: 16, z: 30, yaw: -0.6, block: [14.8, 17.2, 28.8, 31.2] }
    ],
    block: [],
    spawns: [
      { at: [-6, 6, 120, 138], path: [[0, 64], [0, 44]] },
      { at: [-106, -92, 27, 35], path: [[-40, 31], [-16, 30]], from: 2 },
      { at: [92, 106, 31, 39], path: [[40, 35], [16, 32]], from: 3 }
    ],
    weather: ['day', 'night', 'day', 'night', 'rain'], missions: ['hold', 'hold', 'clear', 'hold', 'clear'],
    clearZ: 50
  },
  {
    id: 'syntagma', city: 'Αθήνα', name: { tr: 'Sintagma Meydanı – Parlamento', en: 'Syntagma Square – Parliament' }, origin: 'gr',
    desc: { tr: 'Parlamentonun önündeki Amalias Bulvarı. Kalabalık meydandan, Ermou ve Panepistimiou caddelerinden yüklenir.', en: 'Amalias Avenue below Parliament; crowds surge from the square, Ermou and Panepistimiou.' },
    style: 'athens', start: [0, -4], defendZ: -20, van: [8, -30], tent: [-12, -34], toma: [0, -13],
    walk: [[-46, 46, -40, -6], [-28, 28, -6, 58], [-7, 7, 58, 140], [28, 110, 30, 40], [-110, -28, 8, 18]],
    landmarks: [{ g: 'parliament', x: 0, z: -73, yaw: 0, excl: [-50, 50, -104, -40] }],
    parkTrees: [[-26, -16, 4, 54], [16, 26, 4, 54]],
    block: [],
    spawns: [
      { at: [-5, 5, 122, 138], path: [[0, 70], [0, 30]] },
      { at: [92, 106, 31, 39], path: [[30, 35], [10, 26]], from: 2 },
      { at: [-106, -92, 9, 17], path: [[-30, 13], [-10, 10]], from: 4 }
    ],
    weather: ['day', 'night', 'day', 'fog', 'night'], missions: ['hold', 'hold', 'hold', 'clear', 'hold'],
    clearZ: 52
  }
];


// Dalga zorluğu: harita sırası (0..) ve dalga (0..4) ile ölçeklenir
export function waveSpec(mapIdx, wave, lvlOverride) {
  const L = lvlOverride ?? mapIdx * 5 + wave;          // 0..29 (sonsuz modda daha da artar)
  const lvl = L <= 10 ? L : 10 + (L - 10) * 0.6;       // geç dalgalarda zorluk daha yavaş artar
  return {
    lvl: L,
    crowd: Math.min(70 + lvl * 8, 270),
    provRatio: Math.min(0.09 + lvl * 0.007, 0.27),
    aggr: Math.min(0.25 + lvl * 0.022, 0.85),
    molotov: L >= 2,
    fireworks: L >= 4,
    lasers: L >= 6,
    press: 2 + (L % 3),
    holdTime: 75 + Math.min(lvl * 4, 60),
    clearTime: 150,
    breachLimit: L >= 20 ? 15 : 12,
    hotCap: Math.round(10 + lvl * 1.1),    // aynı anda taş atan (turuncu+kırmızı) üst sınırı (provokatörler hariç)
    trickle: 1.6 + lvl * 0.12              // saniyede kalabalığa katılan kişi
  };
}

export const SHOP = [
  // Ekip
  { id: 'hire_shield', cat: 'team', cls: 'shield' }, { id: 'hire_arrest', cat: 'team', cls: 'arrest' },
  { id: 'hire_gas', cat: 'team', cls: 'gas' }, { id: 'hire_medic', cat: 'team', cls: 'medic' },
  { id: 'hire_horse', cat: 'team', cls: 'horse' }, { id: 'hire_k9', cat: 'team', cls: 'k9' },
  // Teçhizat (sınıf bazlı seviye)
  { id: 'up_shield', cat: 'gear', max: 3, cost: [200, 380, 650], name: { tr: 'Kalkan seviyesi', en: 'Shield level' },
    desc: { tr: 'Kalkanın taşı karşılama şansı +%12.', en: '+12% block chance.' } },
  { id: 'up_armor', cat: 'gear', max: 3, cost: [220, 420, 700], name: { tr: 'Zırh ve kask', en: 'Armour & helmet' },
    desc: { tr: 'Tüm memurlar %15 daha az hasar alır.', en: 'All officers take 15% less damage.' } },
  { id: 'up_baton', cat: 'gear', max: 3, cost: [150, 300, 500], name: { tr: 'Jop', en: 'Baton' },
    desc: { tr: 'Jop darbesi daha çok iter.', en: 'Baton pushes harder.' } },
  { id: 'up_mask', cat: 'gear', max: 1, cost: [260], name: { tr: 'Gaz maskesi', en: 'Gas masks' },
    desc: { tr: 'Memurlar kendi gazından etkilenmez.', en: 'Officers ignore their own gas.' } },
  { id: 'up_boots', cat: 'gear', max: 2, cost: [180, 360], name: { tr: 'Kaymaz bot', en: 'Grip boots' },
    desc: { tr: 'Yağmurda kayma yok, hareket +%8.', en: 'No slipping in rain, +8% speed.' } },
  { id: 'up_chief', cat: 'gear', max: 3, cost: [200, 400, 650], name: { tr: 'Şef eğitimi', en: 'Chief training' },
    desc: { tr: 'Komut bekleme süreleri %15 kısalır, megafon menzili artar.', en: 'Cooldowns -15%, megaphone range up.' } },
  // Sarf
  { id: 'water', cat: 'supply', cost: 3, name: { tr: 'TOMA su doldur (%10)', en: 'Refill water (10%)' } },
  { id: 'gas', cat: 'supply', cost: 45, qty: 3, name: { tr: 'Gaz kapsülü ×3', en: 'Gas canister ×3' } },
  { id: 'rubber', cat: 'supply', cost: 50, qty: 6, name: { tr: 'Plastik mermi ×6', en: 'Rubber rounds ×6' } },
  { id: 'barrier', cat: 'supply', cost: 60, qty: 2, name: { tr: 'Demir bariyer ×2', en: 'Steel barrier ×2' } },
  { id: 'pepper', cat: 'supply', cost: 40, qty: 4, name: { tr: 'Biber spreyi ×4', en: 'Pepper spray ×4' } },
  { id: 'drone', cat: 'supply', cost: 90, qty: 1, name: { tr: 'Dron bataryası ×1', en: 'Drone battery ×1' } },
  { id: 'bar_water', cat: 'supply', cost: 90, qty: 2, name: { tr: 'Su dolu bariyer ×2', en: 'Water barrier ×2' } },
  { id: 'bar_fence', cat: 'supply', cost: 140, qty: 2, name: { tr: 'Çevik kuvvet çiti ×2', en: 'Riot fence ×2' } },
  { id: 'bar_jersey', cat: 'supply', cost: 220, qty: 1, name: { tr: 'Beton blok ×1', en: 'Concrete block ×1' } }
];

export const SETTINGS_DEFAULT = {
  lang: 'tr', diff: 'normal', arrestCount: 2, voice: true, sfx: 0.8, quality: 'high', gore: 'real', autoFace: true, mic: false
};

export const START_SUPPLY = { water: 100, gas: 4, rubber: 6, barrier: 2, drone: 1 };

// ---------------------------------------------------------------- v0.5
// Para birimi ve şef unvanı
export const CUR = { tr: '₺', fr: '€', it: '€', de: '€', gb: '£', es: '€', gr: '€' };
export const CHIEF = { tr: 'Komiser', fr: 'Commandant', it: 'Commissario', de: 'Zugführer', gb: 'Inspector', es: 'Inspector', gr: 'Διμοιρίτης' };

// Ülkelerin gerçek özel / destek birimleri. Telsizle çağrılır, para ile ödenir, bir süre sonra çekilir.
// comp: gelen ekip, hp/push/speed/arrest: normal memura göre çarpan, eta: varış (sn), stay: bölgede kalma (sn).
export const SPECIAL_UNITS = {
  tr: [
    { id: 'ozel', short: 'ÖZEL TİM', back: 'ÖZEL TİM', name: { tr: 'Çevik Kuvvet Özel Timi', en: 'Riot Police Special Team (Özel Tim)' },
      comp: { shield: 4, arrest: 2 }, cost: 420, hp: 1.7, push: 1.6, speed: 1.12, arrest: 1.8, eta: 10, stay: 95, uni: 0x111317, helmet: 0x111317,
      desc: { tr: 'Çevik Kuvvet kadrosundaki özel tim: zor anlarda hattı güçlendirir, elebaşı ve kışkırtıcıları kendisi gözaltına alır.', en: 'The special team inside the riot police: reinforces the line and snatches ringleaders on its own.' } }
  ],
  fr: [
    { id: 'crs8', short: 'CRS 8', back: 'CRS 8', name: { tr: 'CRS 8 (kentsel şiddet bölüğü)', en: 'CRS 8 (urban violence unit)' },
      comp: { shield: 5, arrest: 3 }, cost: 520, hp: 1.6, push: 1.9, speed: 1.1, arrest: 1.6, eta: 14, stay: 100, uni: 0x161c2c, helmet: 0x161c2c,
      desc: { tr: '2021\'de kurulan, 15 dakikada sahaya inen 200 kişilik hızlı müdahale bölüğü. Hücumda çok güçlü.', en: 'Created 2021: 200 officers deployable within 15 minutes. Devastating charges.' } },
    { id: 'bravm', short: 'BRAV-M', back: 'POLICE', name: { tr: 'BRAV-M (motosikletli birlik)', en: 'BRAV-M (motorbike brigade)' },
      comp: { arrest: 4 }, cost: 380, hp: 1.3, push: 1.2, speed: 1.5, arrest: 2.0, eta: 6, stay: 70, uni: 0x1c1f26, helmet: 0xe8e8e8,
      desc: { tr: '2019\'da kurulan motosikletli ikililer: çok hızlı gelir, hedefli gözaltı yapar.', en: 'Motorbike pairs (2019): arrive fast, make targeted arrests.' } }
  ],
  it: [
    { id: 'cio', short: 'CIO', back: 'CARABINIERI', name: { tr: 'Carabinieri CIO (Operasyonel Müdahale Bölüğü)', en: 'Carabinieri CIO (Operational Intervention Company)' },
      comp: { shield: 5, arrest: 2 }, cost: 470, hp: 1.6, push: 1.5, speed: 1.08, arrest: 1.6, eta: 12, stay: 95, uni: 0x101218, helmet: 0x0f1c3a,
      desc: { tr: 'Carabinieri\'nin kritik kamu düzeni durumları için eğitilmiş bölükleri. Hattı duvar gibi tutar.', en: 'Carabinieri companies trained for critical public-order situations. Hold like a wall.' } }
  ],
  de: [
    { id: 'bfe', short: 'BFE', back: 'POLIZEI', name: { tr: 'BFE (Kanıt Toplama ve Gözaltı Birimi)', en: 'BFE (Evidence & Arrest Unit)' },
      comp: { arrest: 4, shield: 2 }, cost: 480, hp: 1.5, push: 1.4, speed: 1.2, arrest: 2.3, eta: 10, stay: 90, uni: 0x121a2c, helmet: 0x121a2c,
      desc: { tr: 'Beweissicherungs- und Festnahmeeinheit: kalabalığın içinden şiddet uygulayanları kanıtıyla seçip gözaltına alır.', en: 'Picks violent offenders out of the crowd, with evidence.' } }
  ],
  gb: [
    { id: 'tsg', short: 'TSG', back: 'POLICE', name: { tr: 'TSG (Territorial Support Group)', en: 'TSG (Territorial Support Group)' },
      comp: { shield: 6, arrest: 2 }, cost: 500, hp: 1.6, push: 1.6, speed: 1.1, arrest: 1.7, eta: 12, stay: 95, uni: 0x0e0f13, helmet: 0x0e0f13,
      desc: { tr: 'Londra Metropolitan Polisi\'nin uzman kamu düzeni birimi (Level 1). Ağır kalkan ve hızlı gözaltı.', en: 'The Met\'s specialist public order unit (Level 1).' } }
  ],
  es: [
    { id: 'grs', short: 'GRS', back: 'GUARDIA CIVIL', name: { tr: 'Guardia Civil GRS (Yedek ve Güvenlik Grubu)', en: 'Guardia Civil GRS (Reserve & Security Group)' },
      comp: { shield: 5, arrest: 2 }, cost: 470, hp: 1.6, push: 1.5, speed: 1.05, arrest: 1.5, eta: 15, stay: 100, uni: 0x3c4a2e, helmet: 0x2d3824,
      desc: { tr: 'Guardia Civil\'in çevik kuvveti: yeşil üniformalı, ağır zırhlı destek.', en: 'The Guardia Civil\'s riot unit: green-uniformed, heavily armoured support.' } },
    { id: 'upr', short: 'UPR', back: 'POLICÍA', name: { tr: 'UPR (Önleme ve Müdahale Birimi)', en: 'UPR (Prevention & Reaction Unit)' },
      comp: { arrest: 3, shield: 2 }, cost: 360, hp: 1.3, push: 1.3, speed: 1.3, arrest: 1.8, eta: 7, stay: 75, uni: 0x1b2236, helmet: 0x141a28, band: '#f4e01b',
      desc: { tr: 'Policía Nacional\'in hızlı müdahale birimi; kasklarında sarı fosforlu bant var.', en: 'Rapid reaction unit; fluorescent yellow band on helmets.' } }
  ],
  gr: [
    { id: 'drasi', short: 'ΔΡΑΣΗ', back: 'ΔΡΑΣΗ', name: { tr: 'DRASI (ΔΡΑΣΗ, motosikletli birlik)', en: 'DRASI (motorcycle unit)' },
      comp: { arrest: 4 }, cost: 380, hp: 1.3, push: 1.2, speed: 1.55, arrest: 2.0, eta: 6, stay: 70, uni: 0x1c2638, helmet: 0x1c2638,
      desc: { tr: '10 kişilik gruplarla çalışan motosikletli birim: çok hızlı gelir, kaçanı yakalar.', en: 'Motorcycle teams of ten: arrive fast and run down fleeing suspects.' } },
    { id: 'mat2', short: 'ΜΑΤ+', back: 'ΑΣΤΥΝΟΜΙΑ', name: { tr: 'Ek MAT takımı (yedek dimiria)', en: 'Extra MAT platoon' },
      comp: { shield: 6, gas: 1 }, cost: 400, hp: 1.4, push: 1.4, speed: 1.0, arrest: 1.2, eta: 14, stay: 100, uni: 0x434a31, helmet: 0x30362a,
      desc: { tr: 'Yedekte bekleyen bir MAT takımı: kendi gaz atıcısıyla gelir.', en: 'A reserve MAT platoon with its own grenadier.' } }
  ]
};

// Satın alınan polis barikatları. hl: yarı uzunluk (m), hp: dayanıklılık, topple: devirmek için aynı anda yüklenmesi gereken kişi.
export const POLICE_BARRIERS = [
  { id: 'barrier', model: 'barrier', hl: 1.25, hd: 0.4, hp: 100, topple: 6, at: 0, cost: 60, qty: 2,
    name: { tr: 'Demir kordon bariyeri', en: 'Steel crowd barrier' }, desc: { tr: 'Hafif, hızlı kurulur. 6 kişi yüklenirse devrilir.', en: 'Light and quick. Topples when 6 people push.' } },
  { id: 'bar_water', model: 'bar_water', hl: 1.0, hd: 0.35, hp: 220, topple: 11, at: 2, cost: 90, qty: 2,
    name: { tr: 'Su dolu plastik bariyer', en: 'Water-filled barrier' }, desc: { tr: 'Kırmızı-beyaz, 1 ton su. 11 kişi yüklenirse devrilir.', en: 'Red & white, a tonne of water. Topples at 11 pushers.' } },
  { id: 'bar_fence', model: 'bar_fence', hl: 1.75, hd: 0.45, hp: 260, topple: 15, at: 4, cost: 140, qty: 2,
    name: { tr: 'Çevik kuvvet çiti (2 m)', en: 'Anti-riot fence (2 m)' }, desc: { tr: 'Uzun, yüksek tel çit; tırmanılmaz. 15 kişi yüklenirse devrilir.', en: 'Long, tall mesh fence. Topples at 15 pushers.' } },
  { id: 'bar_jersey', model: 'bar_jersey', hl: 1.5, hd: 0.45, hp: 900, topple: 28, at: 8, cost: 220, qty: 1,
    name: { tr: 'Beton New Jersey blok', en: 'Concrete jersey barrier' }, desc: { tr: '2,5 ton beton. Ancak 28 kişilik büyük bir kalabalık devirebilir.', en: '2.5 tonnes of concrete. Only a crowd of 28 can topple it.' } }
];

// Memur başına teçhizat ve eğitim (o.gear[id] = seviye)
export const OFFICER_GEAR = [
  { id: 'helmet', max: 2, cost: [110, 230], name: { tr: 'Balistik kask', en: 'Ballistic helmet' }, desc: { tr: 'Her seviye %10 daha az hasar.', en: '10% less damage per level.' } },
  { id: 'vest', max: 3, cost: [130, 250, 400], name: { tr: 'Ağır koruma takımı', en: 'Heavy protective suit' }, desc: { tr: 'Her seviye +%15 can.', en: '+15% health per level.' } },
  { id: 'shield', max: 2, cost: [100, 210], cls: ['shield'], name: { tr: 'Polikarbonat kalkan', en: 'Polycarbonate shield' }, desc: { tr: 'Taşı karşılama +%10 / seviye.', en: '+10% block per level.' } },
  { id: 'mask', max: 1, cost: [90], name: { tr: 'Kişisel gaz maskesi', en: 'Personal gas mask' }, desc: { tr: 'Gazdan etkilenmez.', en: 'Immune to gas.' } },
  { id: 'gloves', max: 2, cost: [70, 150], name: { tr: 'Darbe eldiveni + jop eğitimi', en: 'Impact gloves + baton drill' }, desc: { tr: 'Jop itişi +%15 / seviye.', en: '+15% baton push per level.' } },
  { id: 'fit', max: 3, cost: [90, 180, 300], name: { tr: 'Kondisyon eğitimi', en: 'Fitness training' }, desc: { tr: '+%5 hız, %20 geç yorulma / seviye.', en: '+5% speed, 20% slower fatigue per level.' } },
  { id: 'snatch', max: 2, cost: [110, 230], name: { tr: 'Gözaltı eğitimi', en: 'Arrest training' }, desc: { tr: 'Gözaltı %25 hızlı / seviye.', en: '25% faster arrests per level.' } }
];

// Zorluk: kalabalık, öfke, hasar, aşılma sınırı ve ödeme çarpanları
export const DIFFS = {
  easy: { crowd: 0.75, aggr: 0.75, prov: 0.8, hot: 0.7, trickle: 0.8, dmg: 0.7, breach: 4, pay: 0.8, surge: 0.7, name: { tr: 'Kolay', en: 'Easy' } },
  normal: { crowd: 1, aggr: 1, prov: 1, hot: 1, trickle: 1, dmg: 1, breach: 0, pay: 1, surge: 1, name: { tr: 'Normal', en: 'Normal' } },
  hard: { crowd: 1.2, aggr: 1.2, prov: 1.2, hot: 1.3, trickle: 1.2, dmg: 1.25, breach: -2, pay: 1.25, surge: 1.3, name: { tr: 'Zor', en: 'Hard' } },
  real: { crowd: 1.4, aggr: 1.35, prov: 1.35, hot: 1.5, trickle: 1.35, dmg: 1.5, breach: -4, pay: 1.6, surge: 1.6, name: { tr: 'Gerçekçi', en: 'Realistic' } }
};
export function applyDiff(spec, key) {
  const D = DIFFS[key] || DIFFS.normal;
  spec.crowd = Math.round(spec.crowd * D.crowd); spec.aggr = Math.min(0.95, spec.aggr * D.aggr);
  spec.provRatio = Math.min(0.35, spec.provRatio * D.prov); spec.hotCap = Math.round(spec.hotCap * D.hot);
  spec.trickle *= D.trickle; spec.breachLimit = Math.max(5, spec.breachLimit + D.breach);
  spec.dmg = D.dmg; spec.pay = D.pay; spec.surgeMul = D.surge; spec.diff = key in DIFFS ? key : 'normal';
  return spec;
}

// Polis üniformalarının ülkeye özgü ayrıntıları: göğüs yazısı, kask yazısı, kask arkası işareti, kol arması
export const UNIFORM = {
  tr: { chest: 'POLİS', helmet: 'POLİS', mark: 'num', markCol: '#ffffff', stripe: null },
  fr: { chest: 'POLICE', helmet: 'CRS', mark: 'num', markCol: '#ffffff', stripe: '#ffffff' },
  it: { chest: 'POLIZIA', helmet: 'POLIZIA', mark: 'num', markCol: '#ffffff', stripe: '#c8102e' },
  de: { chest: 'POLIZEI', helmet: 'POLIZEI', mark: 'num', markCol: '#ffffff', stripe: null },
  gb: { chest: 'POLICE', helmet: 'POLICE', mark: 'U', markCol: '#ffffff', stripe: '#d8f03a' },
  es: { chest: 'POLICÍA', helmet: 'POLICÍA', mark: 'num', markCol: '#ffffff', stripe: null },
  gr: { chest: 'ΑΣΤΥΝΟΜΙΑ', helmet: 'ΜΑΤ', mark: 'tri', markCol: '#e8c21c', stripe: null }
};

// ---------------------------------------------------------------- v0.6: telsizle destek isteme (parayla, her ülkede)
// kind: unit = ek memur gelir · van = gözaltı aracı hattın arkasına park eder · water = arazöz TOMA'yı doldurur
//       fire = itfaiye ateşleri söndürür · ammo = mühimmat ikmali
export const SUPPORT = [
  { id: 'reinf', kind: 'unit', icon: '👮', cost: 220, eta: 14, stay: 120, comp: { shield: 4, arrest: 2 }, hp: 1, push: 1, speed: 1, arrest: 1,
    name: { tr: 'Ek kuvvet', en: 'Reinforcements' }, short: 'EK',
    desc: { tr: 'Komşu bölgeden 6 kişilik çevik kuvvet takımı (4 kalkanlı, 2 gözaltı). 2 dk kalır.', en: 'A 6-officer riot team from the next district (4 shields, 2 snatch). Stays 2 min.' } },
  { id: 'van', kind: 'van', icon: '🚐', cost: 140, eta: 10, stay: 150,
    name: { tr: 'Gözaltı aracı', en: 'Prisoner van' },
    desc: { tr: 'Hattın 10 m arkasına park eder; gözaltına alınanlar oraya götürülür, ekip daha az yürür. 2,5 dk.', en: 'Parks 10 m behind the line; detainees are taken there so teams walk less. 2.5 min.' } },
  { id: 'water', kind: 'water', icon: '💧', cost: 110, eta: 16, toma: true,
    name: { tr: 'Su ikmali (arazöz)', en: 'Water resupply (tanker)' },
    desc: { tr: 'Arazöz gelir, TOMA deposunu tamamen doldurur.', en: 'A tanker arrives and fills the water cannon to 100%.' } },
  { id: 'fire', kind: 'fire', icon: '🚒', cost: 150, eta: 14,
    name: { tr: 'İtfaiye', en: 'Fire brigade' },
    desc: { tr: 'Yanan araç ve barikat ateşlerini söndürür, TOMA\'ya da 40 su verir.', en: 'Puts out burning cars and barricades, also gives the water cannon 40 water.' } },
  { id: 'ammo', kind: 'ammo', icon: '📦', cost: 100, eta: 12,
    name: { tr: 'Mühimmat ikmali', en: 'Ammo resupply' },
    desc: { tr: '+4 gaz kapsülü, +10 plastik mermi, +1 metal bariyer.', en: '+4 gas canisters, +10 rubber rounds, +1 metal barrier.' } }
];

// ---------------------------------------------------------------- v0.6: gerçek olaylar
// Haberlerden derlenen gerçek olay bölümleri. Her gece ayrı bölüm; spec: dalga ayarlarını ezer,
// allies: oyuncunun komutunda olmayan, kendi noktasını tutan diğer polis hatları (x, z, yaw, n kişi),
// extraToma: hareketsiz duran diğer TOMA'lar (görsel + kalabalığa engel), side: yan caddeden gelen grup.
export const EVENTS = [
  {
    id: 'sarachane2025', country: 'tr', map: 'sarachane', year: 2025,
    title: { tr: 'Saraçhane · 19–23 Mart 2025', en: 'Saraçhane · 19–23 March 2025' },
    sub: { tr: 'İBB Başkanı gözaltına alındıktan sonraki Saraçhane eylemleri', en: 'The Saraçhane protests after the Istanbul mayor’s detention' },
    brief: {
      tr: [
        '19 Mart 2025 sabahı İstanbul Büyükşehir Belediye Başkanı Ekrem İmamoğlu, yolsuzluk ve terör soruşturmaları kapsamında 100’ü aşkın kişiyle birlikte gözaltına alındı. Bir gün önce İstanbul Üniversitesi diplomasını iptal etmişti.',
        'İstanbul Valiliği kentte dört gün boyunca toplantı ve gösteri yürüyüşlerini yasakladı; İBB binasına çıkan yollar barikatlar, çevik kuvvet ekipleri ve TOMA’larla kapatıldı.',
        'CHP’nin çağrısıyla on binlerce kişi Saraçhane’deki İBB binasının önünde toplandı. Genel Başkan Özgür Özel her akşam kalabalığa seslendi; üniversite öğrencileri Beyazıt’tan Saraçhane’ye yürümeye çalıştı.',
        'Sen Atatürk Bulvarı’nda, Bozdoğan Kemeri önündeki barikat hattının komutanısın. Yanında başka çevik kuvvet hatları ve TOMA’lar da var. Kalabalığın kemerin altından geçip Vezneciler–Beyazıt yönüne yürümesine izin verme; gazetecilere ve barışçıl göstericilere zarar verirsen puan kaybedersin.'
      ],
      en: [
        'On the morning of 19 March 2025, Istanbul mayor Ekrem İmamoğlu was detained with more than 100 others in corruption and terrorism investigations. A day earlier Istanbul University had annulled his diploma.',
        'The Istanbul Governor’s Office banned rallies and marches in the city for four days; roads to City Hall were closed with barricades, riot units and water cannon trucks.',
        'Answering the CHP’s call, tens of thousands gathered outside City Hall in Saraçhane. Party leader Özgür Özel addressed the crowd every evening; university students tried to march from Beyazıt to Saraçhane.',
        'You command the barricade line on Atatürk Boulevard in front of the Valens Aqueduct. Other riot lines and water cannons stand beside you. Do not let the crowd pass under the arches towards Vezneciler–Beyazıt; harming journalists or peaceful protesters costs you points.'
      ]
    },
    sources: [
      ['Medyascope – Saraçhane’de 4. gün', 'https://medyascope.tv/2025/03/23/protestocular-ile-polis-arasinda-catisma-cikti-sarachaneden-video/'],
      ['Bianet – Fifth day of protests', 'https://bianet.org/haber/police-launch-harshest-crackdown-yet-as-imamoglu-protests-enter-fifth-day-305795'],
      ['NTV – Kızılay ve Saraçhane’de gerginlik', 'https://www.ntv.com.tr/turkiye/galeri-imamoglu-protestolari-suruyor-ankara-kizilayda-gerginlik,mCFVgOqk7UuxnzirWsDkXg'],
      ['Amnesty International – Türkiye report (June 2025)', 'https://www.amnesty.org/en/wp-content/uploads/2025/06/EUR4494712025ENGLISH.pdf'],
      ['Wikipedia – 2025 Turkish protests', 'https://www.wikiwand.com/en/articles/2025_Turkish_protests']
    ],
    nights: [
      { id: 'n1', date: { tr: '19 Mart, gece', en: '19 March, night' }, weather: 'night', mission: 'hold', lvl: 12,
        name: { tr: 'İlk akşam', en: 'The first evening' },
        goal: { tr: 'Kalabalık İBB önünde hızla büyüyor. Barikat hattını 3 dakika tut.', en: 'The crowd outside City Hall grows fast. Hold the barricade line for 3 minutes.' },
        spec: { crowd: 300, aggr: 0.42, provRatio: 0.1, press: 6, holdTime: 180, trickle: 4.2, hotCap: 22, breachLimit: 14 },
        allies: [[-12.5, -2.5, 0, 6], [12.5, -2.5, 0, 6], [0, -20, 0, 8]], extraToma: [[-10.5, -12, 0], [10.5, -12, 0]],
        real: { tr: 'Gerçekte: Yasağa rağmen on binlerce kişi toplandı; CHP o akşam katılımın çok yüksek olduğunu açıkladı. İlk gecelerde mitingler kayda değer müdahale olmadan sona erdi, gerginlik dağılma sonrasında yaşandı.', en: 'In reality: despite the ban, tens of thousands gathered. In the first nights the rallies largely ended without major intervention; tension came after the crowd dispersed.' } },
      { id: 'n2', date: { tr: '21 Mart, gece', en: '21 March, night' }, weather: 'night', mission: 'hold', lvl: 16,
        name: { tr: 'Öğrenciler Beyazıt’tan geliyor', en: 'Students from Beyazıt' },
        goal: { tr: 'Ana kalabalık önde; üniversite öğrencileri yan caddeden geliyor. İki yönü de tut.', en: 'The main crowd is in front; students arrive from the side street. Hold both.' },
        spec: { crowd: 340, aggr: 0.52, provRatio: 0.13, press: 7, holdTime: 200, trickle: 4.8, hotCap: 26, breachLimit: 14 }, side: true,
        allies: [[-12.5, -2.5, 0, 6], [12.5, -2.5, 0, 6], [-20, 14, -1.57, 6]], extraToma: [[-10.5, -12, 0], [10.5, -12, 0]],
        real: { tr: 'Gerçekte: Beyazıt’ta İstanbul Üniversitesi önünden Saraçhane’ye yürümek isteyen öğrencilerin önü kesildi; çok sayıda öğrenci gözaltına alındı. Kızılay ve başka kentlerde de eylemler yapıldı.', en: 'In reality: students trying to march from Istanbul University in Beyazıt to Saraçhane were blocked and many were detained. Protests also took place in Ankara and other cities.' } },
      { id: 'n3', date: { tr: '23 Mart, gece', en: '23 March, night' }, weather: 'night', mission: 'hold', lvl: 22,
        name: { tr: 'Barikat gecesi', en: 'The barricade night' },
        goal: { tr: 'Miting bitti; bir grup polis barikatını aşmaya çalışıyor. TOMA ve biber gazı serbest. 4 dakika dayan.', en: 'The rally is over; a group tries to break through the police barricade. Water cannon and pepper gas cleared. Hold for 4 minutes.' },
        spec: { crowd: 380, aggr: 0.68, provRatio: 0.2, press: 8, holdTime: 240, trickle: 5.0, hotCap: 30, breachLimit: 14, molotov: true, fireworks: true, lasers: true }, side: true,
        allies: [[-12.5, -2.5, 0, 6], [12.5, -2.5, 0, 6], [0, -20, 0, 8], [-20, 14, -1.57, 6]], extraToma: [[-10.5, -12, 0], [10.5, -12, 0]],
        real: { tr: 'Gerçekte: Görüşmelerin ardından kalabalık polis barikatını aşmaya çalıştı; polis TOMA ve biber gazı kullandı, kalabalığı Vezneciler’e kadar izledi. Plastik mermi kullanıldığı ve 50’yi aşkın gözaltı olduğu bildirildi. İçişleri Bakanlığı 19–23 Mart arasında ülke genelinde 1.418 kişinin gözaltına alındığını, çok sayıda polisin yaralandığını açıkladı; Uluslararası Af Örgütü ise aşırı güç kullanıldığı iddialarını raporladı.', en: 'In reality: after negotiations the crowd tried to break the police barricade; police used water cannon and pepper gas and chased people to Vezneciler. Plastic bullets and more than 50 detentions were reported. The Interior Ministry said 1,418 people were detained nationwide on 19–23 March and many officers were injured; Amnesty International documented allegations of excessive force.' } }
    ]
  }
];
