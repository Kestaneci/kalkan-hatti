// Gösterici pankartları ve tezahüratlar (v0.5): her ülkede gerçek eylemlerde kullanılmış, siyasi yelpazenin farklı
// kesimlerinden (işçi, emekli, öğrenci, çiftçi, çevre, kadın, savaş karşıtı, milliyetçi/muhafazakâr, hükümet karşıtı)
// sloganlar. Normal haritalarda parti/politikacı adı yok (istisna: kullanıcının istediği milliyetçi slogan). "Gerçek olaylar"
// bölümlerinde o olayda haberlere geçmiş gerçek sloganlar kullanılır (EVENT_SLOGANS). Haritanın ülkesine göre (map.origin) seçilir.
// İlk 4 tezahürat, assets/audio/<dil>/chant_1..4.mp3 kalabalık kayıtlarıyla aynıdır.
export const SLOGANS = {
  tr: {
    signs: ['HAK HUKUK ADALET', 'HÜKÜMET İSTİFA', 'EMEKLİ AÇ', 'ASGARİ ÜCRET İNSANCA YAŞAM', 'PARASIZ EĞİTİM',
      'ŞEHİTLER ÖLMEZ VATAN BÖLÜNMEZ', 'KADIN CİNAYETLERİ POLİTİKTİR', 'SAVAŞA HAYIR', 'APO PİÇ PİÇ KALACAK', 'DOĞAYA DOKUNMA'],
    chants: ['Hak, hukuk, adalet!', 'Hükümet istifa!', 'Şehitler ölmez, vatan bölünmez!', 'Direne direne kazanacağız!',
      'Emekliye insanca yaşam!', 'Susma, sustukça sıra sana gelecek!', 'Apo piç, piç kalacak!', 'Ne mutlu Türküm diyene!']
  },
  fr: {
    signs: ['ON LÂCHE RIEN', 'RETRAITE À 60 ANS', 'GOUVERNEMENT DÉMISSION', 'PAS DE PAYSANS PAS DE PAYS', 'FIN DU MONDE FIN DU MOIS MÊME COMBAT',
      'POUVOIR D\'ACHAT', 'UN PAPA UNE MAMAN', 'RÉFÉRENDUM D\'INITIATIVE CITOYENNE', 'NOUS TOUTES', 'NON À LA GUERRE'],
    chants: ['On lâche rien, on lâche rien !', 'On est là, on est là !', 'Tous ensemble, grève générale !', 'Pas de paysans, pas de pays !',
      'Gouvernement démission !']
  },
  it: {
    signs: ['ORA E SEMPRE RESISTENZA', 'SCIOPERO GENERALE', 'SALARIO MINIMO SUBITO', 'SENZA AGRICOLTORI NIENTE CIBO', 'LIBERTÀ',
      'SCUOLA PUBBLICA', 'NO TAV', 'FERMIAMO LA GUERRA', 'PRIMA LA FAMIGLIA', 'NON UNA DI MENO'],
    chants: ['Il popolo unito non sarà mai vinto!', 'Ora e sempre Resistenza!', 'Sciopero generale!', 'Libertà! Libertà!']
  },
  de: {
    signs: ['WIR SIND DAS VOLK', 'OHNE BAUERN KEINE ZUKUNFT', 'NIE WIEDER IST JETZT', 'MIETEN RUNTER', 'KLIMASCHUTZ JETZT',
      'FRIEDEN SCHAFFEN OHNE WAFFEN', 'SPRITPREISE RUNTER', 'REGIERUNG RAUS', 'MEHR LOHN', 'GRUNDRECHTE FÜR ALLE'],
    chants: ['Wir sind das Volk!', 'Ohne Bauern keine Zukunft!', 'Nie wieder ist jetzt!', 'Wir sind hier, wir sind laut!']
  },
  gb: {
    signs: ['WHOSE STREETS? OUR STREETS!', 'NO FARMERS NO FOOD', 'HANDS OFF OUR NHS', 'ENOUGH IS ENOUGH', 'GENERAL ELECTION NOW',
      'STOP THE WAR', 'TAKE BACK CONTROL', 'FREE SPEECH', 'CLIMATE JUSTICE NOW', 'CUT RENTS NOT JOBS'],
    chants: ['Whose streets? Our streets!', 'No farmers, no food!', 'Hands off our NHS!', 'Enough is enough!']
  },
  es: {
    signs: ['NO NOS REPRESENTAN', 'VIVIENDA DIGNA', 'PENSIONES DIGNAS', 'SANIDAD PÚBLICA', 'NI UNA MENOS',
      'ESPAÑA UNIDA', 'VOTAREM', 'SIN CAMPO NO HAY VIDA', 'GOBIERNO DIMISIÓN', 'NO A LA GUERRA'],
    chants: ['¡El pueblo unido jamás será vencido!', '¡Que no, que no nos representan!', '¡Vivienda digna ya!', '¡Pensiones dignas!']
  },
  gr: {
    signs: ['ΨΩΜΙ ΠΑΙΔΕΙΑ ΕΛΕΥΘΕΡΙΑ', 'ΔΕΝ ΕΧΩ ΟΞΥΓΟΝΟ', 'Η ΜΑΚΕΔΟΝΙΑ ΕΙΝΑΙ ΕΛΛΗΝΙΚΗ', 'ΟΧΙ ΣΤΗ ΛΙΤΟΤΗΤΑ', 'ΣΥΝΤΑΞΕΙΣ ΤΩΡΑ',
      'ΟΙ ΑΓΡΟΤΕΣ ΔΕΝ ΠΕΘΑΙΝΟΥΝ', 'ΔΗΜΟΣΙΑ ΠΑΙΔΕΙΑ', 'ΚΑΤΩ Η ΚΥΒΕΡΝΗΣΗ', 'ΟΧΙ ΣΤΟΝ ΠΟΛΕΜΟ', 'ΔΙΚΑΙΟΣΥΝΗ'],
    chants: ['Ψωμί, παιδεία, ελευθερία!', 'Δεν έχω οξυγόνο!', 'Η Μακεδονία είναι ελληνική!', 'Όχι στη λιτότητα!']
  }
};
export const NSIGN = 10;
// pankart renkleri (zemin, yazı): sendika kırmızısı, siyah-sarı, beyaz, mavi, yeşil (çevre/çiftçi), mor (kadın)
export const SIGN_STYLE = [['#f6f3ea', '#c8102e'], ['#c8102e', '#ffffff'], ['#1d1d1f', '#f4d03f'], ['#f6f3ea', '#111111'], ['#f4d03f', '#111111'],
  ['#2a5db0', '#ffffff'], ['#2f7d32', '#ffffff'], ['#6a1b9a', '#ffffff'], ['#ffffff', '#1d3d8f'], ['#e65100', '#ffffff']];

// gerçek olay bölümleri: o günlerin haberlerinde geçen sloganlar (kaynaklar config.js EVENTS içinde)
export const EVENT_SLOGANS = {
  sarachane2025: {
    signs: ['HAK HUKUK ADALET', 'HÜKÜMET İSTİFA', 'DİPLOMASIZ TAYYİP', 'KAYYUMLAR GİDECEK BİZ KALACAĞIZ', 'KURTULUŞ YOK TEK BAŞINA',
      'BU DAHA BAŞLANGIÇ', 'MUSTAFA KEMAL’İN ASKERLERİYİZ', 'KURTULUŞ SOKAKTA', 'SUSMA SUSTUKÇA SIRA SANA GELECEK', 'GÜN GELECEK DEVRAN DÖNECEK'],
    chants: ['Hak, hukuk, adalet!', 'Hükümet istifa!', 'Kurtuluş yok tek başına, ya hep beraber ya hiçbirimiz!', 'Mustafa Kemal’in askerleriyiz!',
      'Bu daha başlangıç, mücadeleye devam!', 'Kayyumlar gidecek, biz kalacağız!']
  }
};
