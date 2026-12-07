// Sesli komut (mikrofon): tarayıcının konuşma tanıma özelliğiyle şefin emirlerini dinler.
// Chrome/Edge'de çalışır (internet gerekir). APK sürümünde yerel konuşma eklentisine geçilecek.

const CMDS = {
  tr: [
    [/kanat.*(geri|dön|katıl)|kanadı topla/, 'recall'], [/geri çekil|geri çık|geri/, 'retreat'], [/hücum|saldır/, 'charge'], [/ilerle|ileri/, 'advance'],
    [/kalkan(lar)?a vur|kalkan vur|vurun/, 'bang'], [/jop/, 'baton'], [/megafon|anons|dağılın/, 'megaphone'],
    [/gaz/, 'gas'], [/toma|tazyik|\bsu\b/, 'water'], [/dron/, 'drone'], [/yaralı|sıhhiye|sedye|doktor/, 'rescue'],
    [/gözaltı|yakala|tutukla/, 'arrest'], [/duvar|yerinde say/, 'special'],
    [/kaplumbağa/, 'f:turtle'], [/çift sıra/, 'f:double'], [/düz hat|tek sıra|hat (ol|kur)/, 'f:line'], [/kama/, 'f:wedge'],
    [/daire|çember/, 'f:circle'], [/koridor/, 'f:corridor'], [/boşluk/, 'f:gap'], [/\bkol\b/, 'f:column'], [/kıskaç/, 'f:pincer'],
    [/kutu|kare/, 'f:box'], [/köşe/, 'f:ell'], [/kademe/, 'f:echelon'], [/dur|bekle|duraklat/, 'pause']
  ],
  en: [
    [/flank.*(back|return|join)/, 'recall'], [/fall back|retreat|back up|\bback\b/, 'retreat'], [/charge|attack/, 'charge'], [/advance|forward|push/, 'advance'],
    [/bang|shields? up/, 'bang'], [/baton/, 'baton'], [/megaphone|announce|disperse/, 'megaphone'],
    [/\bgas\b|tear/, 'gas'], [/water|cannon/, 'water'], [/drone/, 'drone'], [/medic|injured|wounded/, 'rescue'],
    [/arrest|detain|grab/, 'arrest'], [/wall|hold fast/, 'special'],
    [/turtle/, 'f:turtle'], [/double/, 'f:double'], [/\bline\b/, 'f:line'], [/wedge/, 'f:wedge'], [/circle/, 'f:circle'],
    [/corridor/, 'f:corridor'], [/\bgap\b/, 'f:gap'], [/column/, 'f:column'], [/pincer/, 'f:pincer'], [/\bbox\b/, 'f:box'],
    [/corner/, 'f:ell'], [/echelon/, 'f:echelon'], [/pause|\bwait\b/, 'pause']
  ]
};
const LANG = { tr: 'tr-TR', en: 'en-US' };

export function parseCommand(text, lang) {
  const s = text.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US');
  for (const [re, id] of CMDS[lang] || CMDS.en) if (re.test(s)) return id;
  return null;
}

export class VoiceCommands {
  constructor(onCmd, onText) {
    this.onCmd = onCmd; this.onText = onText; this.on = false; this.rec = null; this.last = {}; this.fired = new Set();
  }
  get supported() { return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  start(lang) {
    if (!this.supported) return false;
    this.lang = lang; this.on = true;
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = this.rec = new R();
    rec.lang = LANG[lang] || 'en-US'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i], txt = r[0].transcript.trim();
        this.onText && this.onText(txt);
        const key = i + ':' + this.sessionId;
        if (this.fired.has(key)) continue;
        const id = parseCommand(txt, lang);
        if (!id) continue;
        const now = performance.now();
        if (this.last[id] && now - this.last[id] < 1500) continue;
        this.last[id] = now; this.fired.add(key);
        this.onCmd(id, txt);
      }
    };
    rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; this.onText && this.onText('⛔ mikrofon izni yok / no mic permission'); } };
    rec.onend = () => { if (this.on) { this.sessionId = (this.sessionId || 0) + 1; this.fired.clear(); try { rec.start(); } catch (err) { /* yeniden başlatılamadı */ } } };
    this.sessionId = 0;
    try { rec.start(); } catch (err) { return false; }
    return true;
  }
  stop() { this.on = false; if (this.rec) try { this.rec.stop(); } catch (e) { /* zaten durmuş */ } this.rec = null; }
}
