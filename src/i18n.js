// Arayüz metinleri (Türkçe + İngilizce). Oyun içi veri adları config.js'te {tr,en} olarak durur.
const S = {
  tr: {
    title: 'Kalkan Hattı', subtitle: 'Çevik kuvvet şefi simülasyonu',
    play: 'Oyna', continue: 'Devam et', newGame: 'Yeni kariyer', settings: 'Ayarlar', back: 'Geri',
    chooseCountry: 'Ülkeni seç', changeCountry: 'Ülke değiştir', updating: 'Yeni sürüm indiriliyor', updateFail: 'Güncelleme alınamadı', events: 'Gerçek olaylar', eventsSub: 'Saraçhane 2025 · haberlerden', eventsNote: 'Haberlerden derlenmiş gerçek olaylar. Her gece ayrı bölüm; bölümden önce o günlerin özeti, sonunda gerçekte ne olduğu gösterilir.', evGoal: 'Görevin:', evSources: 'Kaynaklar', evCrowd: 'Kalabalık', evAllies: 'Yanındaki polis', evTime: 'Süre', evCareer: 'Ekip', evReal: 'Gerçekte ne oldu', supCall: 'Destek iste', supShort: 'Destek', supNote: 'Telsizle merkezden iste: para peşin ödenir, birkaç saniyede gelir.', vanLeft: 'Gözaltı aracı ayrıldı', chooseMap: 'Harita seç', wave: 'Dalga', start: 'Başlat', locked: 'Kilitli',
    tension: 'Tansiyon', breach: 'Sızma', time: 'Süre', money: 'Bütçe', squad: 'Ekip',
    mission_hold: 'Hattı tut: kalabalık arkaya geçmesin', mission_clear: 'Meydanı boşalt: kalabalığı çizginin ötesine it',
    formations: 'Düzen', advance: 'İlerle', charge: 'Hücum', bang: 'Kalkana vur', retreat: 'Geri çekil',
    baton: 'Jop', gas: 'Gaz', water: 'TOMA', rubber: 'Plastik mermi', megaphone: 'Megafon', barrier: 'Bariyer',
    drone: 'Drone', pause: 'Taktik duraklatma', wall: 'Kalkan duvarı',
    tapTarget: 'Hedefe dokun', tapGround: 'Yere dokun', cancel: 'Vazgeç',
    onlyRed: 'Sadece turuncu ve kırmızılar gözaltına alınabilir', pressNo: 'Basın mensubu gözaltına alınamaz',
    noUnits: 'Boşta memur yok', noAmmo: 'Stok bitti, mağazadan al', cooldown: 'Hazır değil',
    arrested: 'Gözaltı', delivered: 'Ringe teslim', injured: 'yaralandı', healed: 'göreve döndü',
    breachMsg: 'Hat yarıldı!', pressHit: 'Basın mensubuna müdahale!', wrongHit: 'Barışçıl göstericiye sert müdahale',
    victory: 'Görev başarılı', defeat: 'Görev başarısız', next: 'Sonraki dalga', retry: 'Tekrar dene', shop: 'Mağaza',
    report: 'Dalga raporu', arrests: 'Gözaltı', copsHurt: 'Yaralanan memur', civHurt: 'Yaralanan gösterici',
    tensionPeak: 'En yüksek tansiyon', pressInc: 'Basın olayı', breaches: 'Sızma', earned: 'Kazanç',
    bonus: 'Bonus', penalty: 'Ceza', total: 'Toplam', news: 'Haber bülteni',
    team: 'Ekip', gear: 'Teçhizat', supply: 'Sarf', buy: 'Al', hire: 'İşe al', maxed: 'Tam', full: 'Ekip dolu',
    level: 'Sv.', owned: 'Stok', menu: 'Ana menü', resume: 'Devam', quit: 'Ana menüye dön',
    s_lang: 'Dil', s_arrest: 'Gözaltına varsayılan memur sayısı', s_voice: 'Şefin sesli komutları', s_sfx: 'Ses efektleri',
    s_quality: 'Grafik kalitesi', s_autoQ: 'Otomatik kalite', s_fps: 'FPS göster', perfLow: 'Oyun yavaş: grafik otomatik düşürüldü', gpuSoft: 'Tarayıcı ekran kartını kullanmıyor (donanım hızlandırma kapalı). Chrome → Ayarlar → Sistem → "Kullanılabilir olduğunda grafik hızlandırmayı kullan" açın ve Chrome’u yeniden başlatın.', s_gore: 'Yaralanma görseli', q_high: 'Yüksek (gölgeli)', q_low: 'Hızlı',
    g_real: 'Gerçekçi', g_soft: 'Stilize', on: 'Açık', off: 'Kapalı',
    hint_move: 'Sol: ekibi yürüt', hint_tap: 'Turuncu/kırmızıya dokun: gözaltı · basılı tut: kaç memur',
    hint_r: 'Yaralının üstündeki R\'ye dokun: arkadaşları çadıra taşır',
    pickCount: 'Kaç memur gitsin?', rank: 'Rütbe', xp: 'Tecrübe', wind: 'Rüzgâr',
    weather_day: 'Gündüz', weather_night: 'Gece', weather_rain: 'Yağmur', weather_nightrain: 'Gece, yağmur', weather_fog: 'Sis',
    stars: 'Yıldız', mapDone: 'Harita tamamlandı! Yeni harita açıldı.', loading: 'Yükleniyor',
    tut1: 'Kalabalık geliyor. Sol joystick ile hattı yerleştir.',
    tut2: 'Taş atan turuncu ve kırmızılara dokunarak gözaltına al.',
    tut3: 'Düzen butonundan kaplumbağa ile taş yağmuruna karşı korun.',
    country: 'Ülke', changeCountry: 'Ülke değiştir', careerOf: 'kariyeri',
    waterLow: 'TOMA suyu bitti', shieldWall: 'Kalkan duvarı: hat 8 sn itilemez',
    radio: 'Telsiz',
    achievements: 'Başarımlar', daily: 'Günlük görevler', claim: 'Ödülü al', endless: 'Sonsuz mod', endlessLocked: 'Sonsuz mod: haritanın 5 dalgasını bitirince açılır',
    leaderboard: 'Skor tablosu', best: 'En iyi', score: 'Skor', endRun: 'Bitir ve kaydet', noScores: 'Henüz skor yok.',
    boardNote: 'Skorlar bu cihazda saklanır (çevrim içi tablo APK sürümünde).',
    chief: 'Şef', look: 'Görünüm', skillPts: 'Yetenek puanı', skillHow: 'her 3 yıldız = 1 puan', pt: 'puan',
    look_helmet: 'Kask rengi', look_uniform: 'Üniforma', look_vehicle: 'Araç boyası', equipped: 'Kullanılıyor', equip: 'Kullan',
    s_mic: 'Sesli komut (mikrofon)', radioTasks: 'Telsiz görevleri', flank: 'Kanat ekibi',
    flankHint: 'Yere dokun: 2–4 kalkanlı oraya gidip hat kurar', flankBack: 'Kanat ekibi ana hatta döndü',
    op_target: 'TELSİZ: Aranan provokatör işaretlendi ⌖ — gözaltına al!', op_shop: 'TELSİZ: Dükkân vitrini kırılıyor! Saldırganları durdur',
    op_ambulance: 'TELSİZ: Ambulans geliyor — yaralıya ulaşması için hatta KORİDOR aç', op_ambWait: 'Ambulans hattın arkasında bekliyor: alttaki 🚑 KORİDOR AÇ düğmesine bas!', ambBtn: 'KORİDOR AÇ', ambBtnSub: 'Hat ortadan ayrılır, ambulans geçince kapanır', ambOpened: 'Koridor açılıyor — ambulans geçince hat kendiliğinden kapanacak',
    op_done: 'Görev başarılı', op_fail: 'Görev başarısız', opb_target: 'Aranan provokatörü yakala', opb_shop: 'Vitrini koru', opb_ambulance: 'Ambulansa koridor aç',
    micNo: 'Bu tarayıcı sesli komutu desteklemiyor (Chrome/Edge kullan)', micOn: 'Mikrofon açık: “hücum”, “kaplumbağa”, “gaz”, “koridor”…',
    newAch: 'Başarım'
  },
  en: {
    title: 'Shield Line', subtitle: 'Riot squad commander',
    play: 'Play', continue: 'Continue', newGame: 'New career', settings: 'Settings', back: 'Back',
    chooseCountry: 'Choose your country', changeCountry: 'Change country', updating: 'Downloading new version', updateFail: 'Update failed', events: 'Real events', eventsSub: 'Saraçhane 2025 · from the news', eventsNote: 'Real events compiled from news reports. Each night is a chapter; you get a briefing before and what really happened after.', evGoal: 'Your task:', evSources: 'Sources', evCrowd: 'Crowd', evAllies: 'Police beside you', evTime: 'Time', evCareer: 'Squad', evReal: 'What really happened', supCall: 'Request support', supShort: 'Support', supNote: 'Radio HQ: paid up front, arrives in a few seconds.', vanLeft: 'The prisoner van has left', chooseMap: 'Choose map', wave: 'Wave', start: 'Start', locked: 'Locked',
    tension: 'Tension', breach: 'Breach', time: 'Time', money: 'Budget', squad: 'Squad',
    mission_hold: 'Hold the line: nobody gets past', mission_clear: 'Clear the square: push the crowd past the line',
    formations: 'Formation', advance: 'Advance', charge: 'Charge', bang: 'Shield bang', retreat: 'Fall back',
    baton: 'Baton', gas: 'Gas', water: 'Water', rubber: 'Rubber', megaphone: 'Megaphone', barrier: 'Barrier',
    drone: 'Drone', pause: 'Tactical pause', wall: 'Shield wall',
    tapTarget: 'Tap a target', tapGround: 'Tap the ground', cancel: 'Cancel',
    onlyRed: 'Only orange and red rioters can be arrested', pressNo: 'Press cannot be arrested',
    noUnits: 'No free officers', noAmmo: 'Out of stock, buy more in the shop', cooldown: 'Not ready',
    arrested: 'Arrest', delivered: 'Delivered to van', injured: 'is down', healed: 'is back on duty',
    breachMsg: 'Line breached!', pressHit: 'Force used on press!', wrongHit: 'Force used on peaceful protester',
    victory: 'Mission complete', defeat: 'Mission failed', next: 'Next wave', retry: 'Retry', shop: 'Shop',
    report: 'Wave report', arrests: 'Arrests', copsHurt: 'Officers injured', civHurt: 'Protesters injured',
    tensionPeak: 'Peak tension', pressInc: 'Press incidents', breaches: 'Breaches', earned: 'Earned',
    bonus: 'Bonus', penalty: 'Penalty', total: 'Total', news: 'News',
    team: 'Squad', gear: 'Gear', supply: 'Supplies', buy: 'Buy', hire: 'Hire', maxed: 'Max', full: 'Squad full',
    level: 'Lv', owned: 'Stock', menu: 'Main menu', resume: 'Resume', quit: 'Quit to menu',
    s_lang: 'Language', s_arrest: 'Default officers per arrest', s_voice: 'Chief voice commands', s_sfx: 'Sound effects',
    s_quality: 'Graphics', s_autoQ: 'Auto quality', s_fps: 'Show FPS', perfLow: 'Game is slow: graphics lowered automatically', gpuSoft: 'The browser is not using your graphics card (hardware acceleration is off). Chrome → Settings → System → turn on "Use graphics acceleration when available" and restart Chrome.', s_gore: 'Injury visuals', q_high: 'High (shadows)', q_low: 'Fast',
    g_real: 'Realistic', g_soft: 'Stylised', on: 'On', off: 'Off',
    hint_move: 'Left: move the squad', hint_tap: 'Tap orange/red to arrest · hold to pick how many',
    hint_r: 'Tap the R above a wounded officer: comrades drag them to the tent',
    pickCount: 'How many officers?', rank: 'Rank', xp: 'XP', wind: 'Wind',
    weather_day: 'Day', weather_night: 'Night', weather_rain: 'Rain', weather_nightrain: 'Night, rain', weather_fog: 'Fog',
    stars: 'Stars', mapDone: 'Map complete! A new map is unlocked.', loading: 'Loading',
    tut1: 'The crowd is coming. Use the left stick to position the line.',
    tut2: 'Tap orange and red stone throwers to arrest them.',
    tut3: 'Use the Testudo formation against falling stones.',
    country: 'Country', changeCountry: 'Change country', careerOf: 'career',
    waterLow: 'Water cannon empty', shieldWall: 'Shield wall: the line cannot be pushed for 8 s',
    radio: 'Radio',
    achievements: 'Achievements', daily: 'Daily tasks', claim: 'Claim', endless: 'Endless mode', endlessLocked: 'Endless mode: unlocks after all 5 waves of this map',
    leaderboard: 'Leaderboard', best: 'Best', score: 'Score', endRun: 'End & save', noScores: 'No scores yet.',
    boardNote: 'Scores are stored on this device (online board in the app version).',
    chief: 'Chief', look: 'Look', skillPts: 'Skill points', skillHow: 'every 3 stars = 1 point', pt: 'pt',
    look_helmet: 'Helmet colour', look_uniform: 'Uniform', look_vehicle: 'Vehicle livery', equipped: 'Equipped', equip: 'Equip',
    s_mic: 'Voice commands (microphone)', radioTasks: 'Radio tasks', flank: 'Flank team',
    flankHint: 'Tap the ground: 2–4 shields go there and form a line', flankBack: 'Flank team rejoined the main line',
    op_target: 'RADIO: Wanted agitator marked ⌖ — arrest him!', op_shop: 'RADIO: A shopfront is being smashed! Stop the attackers',
    op_ambulance: 'RADIO: Ambulance inbound — open a CORRIDOR in the line', op_ambWait: 'The ambulance is waiting behind the line: press 🚑 OPEN CORRIDOR below!', ambBtn: 'OPEN CORRIDOR', ambBtnSub: 'The line splits; it closes again once the ambulance has passed', ambOpened: 'Opening a corridor — the line closes again after the ambulance',
    op_done: 'Task complete', op_fail: 'Task failed', opb_target: 'Arrest the wanted agitator', opb_shop: 'Protect the shopfront', opb_ambulance: 'Open a corridor for the ambulance',
    micNo: 'This browser has no speech recognition (use Chrome/Edge)', micOn: 'Mic on: say “charge”, “turtle”, “gas”, “corridor”…',
    newAch: 'Achievement'
  }
};

// v0.3: serbest kontrol
Object.assign(S.tr, {
  c_free: 'Serbest', c_form: 'Düzen', c_select: 'Seç', c_line: 'Hat çiz', c_route: 'Rota', c_follow: 'Takip et', c_goto: 'Şuraya geç', c_hold: 'Dur',
  c_rotL: 'Sola', c_rotR: 'Sağa', c_release: 'Düzene kat', c_ok: 'Onayla', c_close: 'Kapat', sel_n: '{n} memur seçili', toma: 'TOMA',
  t_follow: 'Takip', t_goto: 'Git', t_straight: 'Düz dur', t_side: 'Yan dur', t_auto: 'Kendi sürsün', t_water: 'Su sık', t_siren_auto: 'Siren: oto', t_siren_on: 'Siren: açık', t_siren_off: 'Siren: kapalı',
  radioDelay: 'Şef uzakta: emir telsizle gecikmeli gidiyor', camFollow: 'Kamerayı şefe döndür',
  h_goto: 'Ekibin geçeceği yere dokun', h_select: 'Parmağını sürükleyip memurları kutuya al', h_line: 'Parmağınla hattın çizgisini çiz',
  h_route: 'Rota noktalarına sırayla dokun, sonra Onayla', h_selMove: 'Gidecekleri yere dokun (farede sağ tık) · hat için Hat çiz', c_pan: 'Kaydır', h_pan: 'Tek parmakla kamerayı kaydır · kapatınca sürükleyerek seçersin', h_box: 'Sürükle: memurları kutuyla seç · iki parmak / sağ tık: kamerayı kaydır',
  h_toma: 'TOMA\'nın gideceği yere dokun', grpSaved: 'Grup {n} kaydedildi', grpEmpty: 'Grup {n} boş: önce memur seç, sonra basılı tut',
  ordered: 'Emir verildi', freeOn: 'Serbest mod: herkes olduğu yerde kalır', freeOff: 'Düzen modu: herkes hatta döndü'
});
Object.assign(S.en, {
  c_free: 'Free', c_form: 'Formation', c_select: 'Select', c_line: 'Draw line', c_route: 'Route', c_follow: 'Follow me', c_goto: 'Move there', c_hold: 'Hold',
  c_rotL: 'Left', c_rotR: 'Right', c_release: 'Rejoin', c_ok: 'Confirm', c_close: 'Close', sel_n: '{n} officers selected', toma: 'Water cannon',
  t_follow: 'Follow', t_goto: 'Go', t_straight: 'Face', t_side: 'Sideways', t_auto: 'Self-drive', t_water: 'Spray', t_siren_auto: 'Siren: auto', t_siren_on: 'Siren: on', t_siren_off: 'Siren: off',
  radioDelay: 'Chief is far: order delayed over the radio', camFollow: 'Camera back to chief',
  h_goto: 'Tap where the squad should move', h_select: 'Drag a box around officers', h_line: 'Draw the line with your finger',
  h_route: 'Tap route points in order, then Confirm', h_selMove: 'Tap where they should go (right-click on mouse) · or Draw line', c_pan: 'Pan', h_pan: 'One finger pans the camera · turn off to drag-select', h_box: 'Drag: box-select officers · two fingers / right-drag: pan camera',
  h_toma: 'Tap where the water cannon should go', grpSaved: 'Group {n} saved', grpEmpty: 'Group {n} is empty: select officers, then long-press',
  ordered: 'Order given', freeOn: 'Free mode: everyone holds where they stand', freeOff: 'Formation mode: everyone back in line'
});

// v0.3: memur yapay zekâsı
Object.assign(S.tr, {
  roe: 'Angajman', roeTitle: 'Ekip ne kadar sert davransın?', roe_def: 'Savunma', roe_bal: 'Dengeli', roe_hard: 'Sert',
  roeD_def: 'Sadece kendini korur: yalnızca saldırana vurur', roeD_bal: 'Saldıran ve taş atanlara (turuncu, kırmızı) vurur', roeD_hard: 'Sarılara da vurur: gerilim artar, yanlış müdahale riski',
  wfreeTitle: 'Serbest atış (memurlar kendileri kullanır)', wf_gas: 'Gaz serbest', wf_rubber: 'Plastik serbest', wf_water: 'TOMA serbest',
  guard: 'Bölgeyi koru', morale: 'Moral',
  call_stones: '📻 Taş geliyor! Kalkanlar yukarı!', call_molotov: '📻 Molotof! Dikkat!', call_flankL: '📻 Sol kanat zayıf!', call_flankR: '📻 Sağ kanat zayıf!',
  call_rotate: '📻 Ön sıra yoruldu: nöbet değişimi', call_tired: '📻 Hat yoruldu, destek lazım!', call_carry: '📻 Yaralı var, çadıra taşıyoruz!',
  call_autoGas: '📻 Gaz atılıyor!', call_roe_def: 'Angajman: Savunma', call_roe_bal: 'Angajman: Dengeli', call_roe_hard: 'Angajman: Sert'
});
Object.assign(S.en, {
  roe: 'Rules', roeTitle: 'How hard should the squad act?', roe_def: 'Defensive', roe_bal: 'Balanced', roe_hard: 'Hard',
  roeD_def: 'Only self-defence: strikes attackers only', roeD_bal: 'Strikes attackers and throwers (orange, red)', roeD_hard: 'Also strikes yellows: more tension, risk of wrongful force',
  wfreeTitle: 'Weapons free (officers use them on their own)', wf_gas: 'Gas free', wf_rubber: 'Rubber free', wf_water: 'Cannon free',
  guard: 'Guard area', morale: 'Morale',
  call_stones: '📻 Stones incoming! Shields up!', call_molotov: '📻 Molotov! Watch out!', call_flankL: '📻 Left flank is weak!', call_flankR: '📻 Right flank is weak!',
  call_rotate: '📻 Front rank tired: rotating', call_tired: '📻 The line is exhausted, need support!', call_carry: '📻 Officer down, carrying to the tent!',
  call_autoGas: '📻 Gas out!', call_roe_def: 'Rules: Defensive', call_roe_bal: 'Rules: Balanced', call_roe_hard: 'Rules: Hard'
});

// v0.3: kalabalık ve gerilim nedenleri
Object.assign(S.tr, {
  tr_gas: 'gaz atıldı', tr_gasCalm: 'gaz sakinlere düştü', tr_water: 'TOMA suyu', tr_waterCalm: 'su sakinleri ıslattı', tr_rubber: 'plastik mermi',
  tr_wrongful: 'masuma müdahale', tr_force: 'sarılara güç', tr_press: 'basına müdahale', tr_civHurt: 'yaralı gösterici', tr_civHurtX: 'yaralı gösterici',
  tr_throws: 'taş atılıyor', tr_molotov: 'molotof', tr_reds: 'saldırganlar coşuyor', tr_leader: 'elebaşı kışkırtıyor', tr_bang: 'kalkana vurma',
  tr_barricade: 'barikat kuruldu', tr_carFire: 'araç yakıldı', tr_sitForce: 'oturanlara güç', tr_sitPush: 'oturanların üstüne yürüme', tr_sitArrest: 'oturan gözaltı',
  tr_hardRoe: 'sert müdahale', tr_megaphone: 'megafon anonsu', tr_leaderOut: 'elebaşı gözaltında', tr_space: 'geri çekilip alan açıldı',
  tr_cooling: 'sakinleşiyor', tr_noForce: 'güç kullanılmıyor: hızla sakinleşiyor', tr_misc: 'olay',
  call_barricade: '📻 Göstericiler barikat kuruyor!', call_carFire: '📻 Araç yakıldı! TOMA ile söndürün', call_fireOut: '📻 Yangın söndürüldü',
  call_leaderOut: '📻 Elebaşı gözaltında: çevresi sakinleşiyor'
});
Object.assign(S.en, {
  tr_gas: 'gas fired', tr_gasCalm: 'gas hit peaceful people', tr_water: 'water cannon', tr_waterCalm: 'water hit peaceful people', tr_rubber: 'rubber bullets',
  tr_wrongful: 'force on innocents', tr_force: 'force on yellows', tr_press: 'press hit', tr_civHurt: 'protester injured', tr_civHurtX: 'protester injured',
  tr_throws: 'stones thrown', tr_molotov: 'molotov', tr_reds: 'agitators fired up', tr_leader: 'ringleader stirring', tr_bang: 'shield banging',
  tr_barricade: 'barricade built', tr_carFire: 'car set on fire', tr_sitForce: 'force on sit-in', tr_sitPush: 'pushing into sit-in', tr_sitArrest: 'sit-in arrest',
  tr_hardRoe: 'hard tactics', tr_megaphone: 'megaphone warning', tr_leaderOut: 'ringleader detained', tr_space: 'pulled back, gave space',
  tr_cooling: 'calming down', tr_noForce: 'no force used: calming fast', tr_misc: 'incident',
  call_barricade: '📻 Protesters are building a barricade!', call_carFire: '📻 A car is on fire! Use the water cannon', call_fireOut: '📻 Fire is out',
  call_leaderOut: '📻 Ringleader detained: the crowd around him calms'
});

Object.assign(S.tr, { pepper: 'Biber spreyi', market: 'Ekipman pazarı', marketNote: 'Yeni teçhizat dalgaları geçtikçe açılır; açılınca ilk paket hediye', wavesDone: 'Tamamlanan dalga',
  unlocked: 'Açık', unlockAt: '{n} dalga tamamlayınca açılır', newGear: 'Yeni ekipman açıldı', lockedGear: 'Bu ekipman henüz açılmadı (Ekipman pazarı)', tr_pepper: 'biber spreyi', tr_pepperCalm: 'sprey sakinlere sıkıldı' });
Object.assign(S.en, { pepper: 'Pepper spray', market: 'Equipment market', marketNote: 'New gear unlocks as you clear waves; the first pack is free', wavesDone: 'Waves cleared',
  unlocked: 'Unlocked', unlockAt: 'Unlocks after {n} waves', newGear: 'New gear unlocked', lockedGear: 'This gear is not unlocked yet (Equipment market)', tr_pepper: 'pepper spray', tr_pepperCalm: 'spray hit calm people' });

Object.assign(S.tr, { allDone: 'Tüm dalgalar tamam · sonsuz mod', playSub: 'Ülkeni seç, ilk görevine çık', tutorial: 'Eğitim', tutorialSub: 'Komutları adım adım öğren', chapters: 'Bölümler',
  dailyShort: 'Günlük görevler', hudTitle: 'Ekran düzeni', hudSub: 'Butonları taşı ve boyutla', hudHint: 'Bir grubu sürükle · seçip − / + ile boyutla · ◐ saydamlık',
  hudReset: 'Sıfırla', hudCancel: 'Vazgeç', hudSave: 'Kaydet', hudSaved: 'Ekran düzeni kaydedildi',
  hud_top: 'Üst çubuk', hud_joy: 'Joystick', hud_mini: 'Mini harita', hud_ctl: 'Komuta çubuğu', hud_squad: 'Ekip durumu', hud_tools: 'Ekipman', hud_cmds: 'Komutlar', hud_radio: 'Telsiz',
  replay: 'TEKRAR', replay30: 'Son 30 sn\'yi izle', s_vib: 'Titreşim',
  tutTitle: 'EĞİTİM', tutSkip: 'Atla', tutQuit: 'Menüye dön', tutFinish: 'Eğitimi bitir, oyna', tutEnd: 'Eğitim bitti: hattı tut!',
  tut_walk: 'Şefini yürüt: soldaki joystick (bilgisayarda W A S D). Şef ekipten ayrı yürür.',
  tut_pan: 'Çevreye bak: iki parmakla sürükle (farede sağ tıkla sürükle) ya da Kaydır düğmesini aç.',
  tut_camBack: 'Kameranı şefe geri bağla: mini haritanın yanındaki kamera düğmesi (Tab).',
  tut_box: 'Memur seç: boş yerden başlayıp parmağınla bir kutu çiz (farede sol tıkla sürükle).',
  tut_send: 'Seçtiklerini gönder: gidecekleri yere dokun (farede sağ tık).',
  tut_line: 'Hat çiz: alttaki "Hat çiz"e bas ve parmağınla hattın çizgisini çek.',
  tut_regroup: 'Herkesi düzene geri al: komuta çubuğunun ilk düğmesi "Düzen".',
  tut_toma: 'TOMA\'ya dokun, sonra gideceği yere dokun. Yan dur / Düz dur ile konumlandır.',
  tut_mega: 'Megafonla uyar (ekipman çubuğu, hoparlör). Gerilimi düşürür, sakinleri dağıtır.',
  tut_arrest: 'Kırmızı halkalı kışkırtıcı öne çıktı: ona dokun → gözaltı ekibi gider.',
  tut_gas: 'Gaz kapsülü: gaz düğmesine bas, sonra kalabalığın arkasına dokun. Sakinlere düşerse gerilim artar!',
  tut_done: 'Hazırsın! Memurların kendiliğinden jop vurur; sen konumlandır, gerilimi yönet.' });
Object.assign(S.en, { allDone: 'All waves cleared · endless mode', playSub: 'Pick a country, start your first shift', tutorial: 'Tutorial', tutorialSub: 'Learn the commands step by step', chapters: 'Chapters',
  dailyShort: 'Daily tasks', hudTitle: 'Screen layout', hudSub: 'Move and resize buttons', hudHint: 'Drag a group · select and use − / + to resize · ◐ opacity',
  hudReset: 'Reset', hudCancel: 'Cancel', hudSave: 'Save', hudSaved: 'Screen layout saved',
  hud_top: 'Top bar', hud_joy: 'Joystick', hud_mini: 'Minimap', hud_ctl: 'Command bar', hud_squad: 'Squad status', hud_tools: 'Equipment', hud_cmds: 'Commands', hud_radio: 'Radio',
  replay: 'REPLAY', replay30: 'Watch last 30 s', s_vib: 'Vibration',
  tutTitle: 'TUTORIAL', tutSkip: 'Skip', tutQuit: 'Back to menu', tutFinish: 'Finish tutorial, play', tutEnd: 'Tutorial done: hold the line!',
  tut_walk: 'Walk your chief: left joystick (WASD on PC). The chief walks apart from the squad.',
  tut_pan: 'Look around: drag with two fingers (right-drag with a mouse) or turn on Pan.',
  tut_camBack: 'Re-attach the camera to the chief: camera button next to the minimap (Tab).',
  tut_box: 'Select officers: start on empty ground and drag a box (left-drag with a mouse).',
  tut_send: 'Send them: tap where they should go (right-click with a mouse).',
  tut_line: 'Draw a line: press "Draw line" and trace the line with your finger.',
  tut_regroup: 'Bring everyone back into formation: first button of the command bar, "Formation".',
  tut_toma: 'Tap the water cannon, then tap where it should go. Use Side / Straight to park it.',
  tut_mega: 'Warn with the megaphone (equipment bar, speaker). Lowers tension, disperses calm people.',
  tut_arrest: 'An agitator with a red ring stepped forward: tap him → the arrest team goes.',
  tut_gas: 'Gas canister: press gas, then tap behind the crowd. Hitting calm people raises tension!',
  tut_done: 'You are ready! Officers swing batons on their own; you position them and manage tension.' });

let lang = 'tr';
export function setLang(l) { lang = S[l] ? l : 'tr'; document.documentElement.lang = lang; }
export function getLang() { return lang; }
export function t(k) { return (S[lang] && S[lang][k]) ?? S.tr[k] ?? k; }
export function tn(obj) { return obj ? (obj[lang] ?? obj.tr ?? '') : ''; }
// v0.5: özel birlikler, barikatlar, akın, zorluk, memur teçhizatı
Object.assign(S.tr, {
  unitCall: 'Özel birlik çağır', unitNote: 'Ülkenin gerçek destek birlikleri. Ücret bütçeden peşin düşer; birlik bir süre kalıp çekilir.',
  unitOnWay: 'yolda, {s} sn içinde bölgede', unitHere: 'bölgeye ulaştı!', unitLeft: 'Özel birlik görevini tamamlayıp çekildi', unitActive: 'Bölgede',
  unitEta: 'Varış', unitStay: 'Kalış', officers: 'memur', noMoney: 'Bütçe yetmiyor', eliteArrest: 'Özel birlik bir elebaşını gözaltına aldı',
  surgeMsg: 'Yeni grup geliyor! ({n}/{of}) Kalabalık büyüyor, daha öfkeli.', surgeTitle: 'YENİ AKIN', surgeSub: '~{n} kişi daha geliyor, hazır olun', tr_surge: 'yeni grup akını', tr_barDown: 'barikat devrildi',
  unit: 'Özel birlik', barricades: 'Polis barikatları', barNote: 'Barikatı hat önüne kur; belli sayıda kişi aynı anda yüklenirse devrilir.', toppleAt: '{n} kişi devirir',
  s_diff: 'Zorluk', diffNote: 'Zor ve Gerçekçi: daha kalabalık, daha öfkeli, daha çok hasar; ödül daha yüksek.', threat: 'Tehdit',
  offGear: 'Teçhizat ve eğitim', offPick: 'Bir memura dokun: kişisel teçhizat ve eğitim satın al', unitCost: 'Özel birlik ücreti',
  c_unitCall: '📻 Merkez, destek ekibi istiyoruz!', c_unitArrive: '📻 Destek ekibi bölgede!'
});
Object.assign(S.en, {
  unitCall: 'Call special unit', unitNote: 'The country\'s real support units. The fee is paid upfront; the unit stays a while, then withdraws.',
  unitOnWay: 'en route, on scene in {s} s', unitHere: 'is on scene!', unitLeft: 'Special unit finished and withdrew', unitActive: 'On scene',
  unitEta: 'ETA', unitStay: 'Stays', officers: 'officers', noMoney: 'Not enough budget', eliteArrest: 'Special unit detained a ringleader',
  surgeMsg: 'New group incoming! ({n}/{of}) The crowd grows angrier.', surgeTitle: 'NEW SURGE', surgeSub: '~{n} more people coming, get ready', tr_surge: 'new surge', tr_barDown: 'barricade toppled',
  unit: 'Special unit', barricades: 'Police barricades', barNote: 'Place barricades in front of the line; enough people pushing at once will topple them.', toppleAt: 'toppled by {n}',
  s_diff: 'Difficulty', diffNote: 'Hard and Realistic: bigger, angrier crowds, more damage; higher pay.', threat: 'Threat',
  offGear: 'Gear & training', offPick: 'Tap an officer to buy personal gear and training', unitCost: 'Special unit fee'
});
