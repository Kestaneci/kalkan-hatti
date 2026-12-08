// Ses: WebAudio ile üretilen efektler + şefin sesli komutları (assets/audio/<dil>/<anahtar>.mp3)
export class Audio {
  constructor() {
    this.ctx = null; this.vol = 0.8; this.voiceOn = true; this.lang = 'tr';
    this.buf = {}; this.loading = {}; this.voiceBusyUntil = 0; this.lastVoice = {};
    this.amb = null;
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
    // beyaz gürültü tamponu
    const n = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.startAmbience();
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }

  // ------------------------------------------------ temel yapı taşları
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  noiseHit(freq, q, peak, dec, type = 'bandpass', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    s.connect(f); f.connect(g); g.connect(this.master);
    this.env(g, t, 0.004, peak, dec);
    s.start(t, Math.random()); s.stop(t + dec + 0.05);
  }
  tone(freq, peak, dec, type = 'sine', delay = 0, slide = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dec);
    const g = c.createGain(); o.connect(g); g.connect(this.master);
    this.env(g, t, 0.005, peak, dec);
    o.start(t); o.stop(t + dec + 0.05);
  }

  sfx(k) {
    if (!this.ctx) return;
    switch (k) {
      case 'block': this.noiseHit(2600, 3, 0.5, 0.08); this.tone(900, 0.12, 0.08, 'triangle'); break;
      case 'hit': this.tone(130, 0.5, 0.18, 'sine', 0, -60); this.noiseHit(700, 1, 0.25, 0.1); break;
      case 'stone': this.noiseHit(1500, 2, 0.25, 0.07); break;
      case 'glass': for (let i = 0; i < 6; i++) this.tone(2500 + Math.random() * 3500, 0.08, 0.25 + Math.random() * 0.3, 'sine', Math.random() * 0.05); this.noiseHit(5000, 1, 0.35, 0.2, 'highpass'); break;
      case 'baton': this.tone(110, 0.45, 0.12, 'sine', 0, -40); this.noiseHit(400, 1, 0.3, 0.08); break;
      case 'swing': this.noiseHit(1200, 0.7, 0.15, 0.18, 'bandpass'); break;
      case 'bang': for (let i = 0; i < 6; i++) { this.noiseHit(320, 2, 0.6, 0.12, 'bandpass', i * 0.28); this.tone(90, 0.35, 0.12, 'sine', i * 0.28); } break;
      case 'charge': for (let i = 0; i < 8; i++) this.noiseHit(180, 1, 0.25, 0.07, 'lowpass', i * 0.11); this.oneShot('roar', 0.7, 0.45); if (Math.random() < 0.5) this.oneShot('scream', 0.35, 0.6); break;
      case 'launch': this.tone(160, 0.5, 0.15, 'sine', 0, -80); this.noiseHit(900, 1, 0.35, 0.12); this.oneShot('teargas', 0.55); break;
      case 'gasPop': this.noiseHit(600, 0.8, 0.4, 0.1); this.noiseHit(4000, 0.5, 0.12, 1.4, 'highpass', 0.05); if (Math.random() < 0.55) this.oneShot('scream', 0.35, 0.5 + Math.random() * 0.6); break;
      case 'shot': this.noiseHit(3000, 0.6, 0.6, 0.06, 'highpass'); this.tone(220, 0.3, 0.08, 'square', 0, -120); break;
      case 'cuff': this.tone(2100, 0.15, 0.07, 'square'); this.tone(3150, 0.12, 0.09, 'square', 0.08); if (Math.random() < 0.6) this.oneShot('boo', 0.4, 0.3); break;
      case 'cash': this.tone(988, 0.2, 0.12, 'triangle'); this.tone(1319, 0.2, 0.25, 'triangle', 0.09); break;
      case 'barrier': this.tone(420, 0.25, 0.4, 'triangle'); this.tone(633, 0.18, 0.35, 'triangle', 0.01); this.noiseHit(1800, 2, 0.3, 0.1); break;
      case 'drone': this.tone(190, 0.08, 1.2, 'sawtooth', 0, 40); break;
      case 'breach': this.tone(740, 0.25, 0.25, 'square'); this.tone(554, 0.25, 0.3, 'square', 0.28); break;
      case 'down': this.tone(330, 0.2, 0.3, 'triangle', 0, -150); break;
      case 'spray': this.noiseHit(3500, 0.6, 0.25, 0.5, 'highpass'); this.noiseHit(1800, 1, 0.1, 0.4); break;
      case 'click': this.tone(1400, 0.08, 0.04, 'square'); break;
      case 'whistle': this.tone(2900, 0.12, 0.18, 'sine', 0, 80); this.tone(2900, 0.12, 0.35, 'sine', 0.24, 120); break;
      case 'topple': this.noiseHit(260, 1.5, 0.8, 0.5, 'lowpass'); this.tone(80, 0.5, 0.4, 'sine', 0.05, -30); break;
      case 'beep': this.tone(1250, 0.12, 0.07, 'sine'); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 0.3, 'triangle', i * 0.12)); break;
      case 'lose': [440, 392, 330, 262].forEach((f, i) => this.tone(f, 0.18, 0.35, 'triangle', i * 0.16)); break;
    }
  }

  // ------------------------------------------------ ortam sesi (kalabalık, ateş, su, yağmur)
  startAmbience() {
    const c = this.ctx;
    const mk = (freq, q, type = 'bandpass') => {
      const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.master); s.start();
      return { g, f };
    };
    this.amb = { crowd: mk(520, 0.7), crowd2: mk(1100, 1.2), fire: mk(2500, 0.5, 'highpass'), water: mk(1600, 0.4), rain: mk(6000, 0.3, 'highpass') };
    this.chantT = 0;
    this.loadReal();
  }
  async loadSiren(country) {
    if (this.sirenFor === country || !this.real) return;
    this.sirenFor = country;
    if (this.real.siren) { this.real.siren.src.stop(); this.real.siren = null; }
    const b = await this.loadVoice('amb', 'siren_' + country); if (!b || this.sirenFor !== country) return;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0; g.src = s;
    s.connect(g); g.connect(this.master); s.start(0, Math.random() * b.duration);
    this.real.siren = g;
  }
  // gerçek kayıt katmanı (assets/audio/amb): kalabalık uğultusu, öfkeli kalabalık, ıslıklar, TOMA suyu döngüleri
  async loadReal() {
    if (this.real) return;
    this.real = {};
    for (const k of ['crowd_calm', 'crowd_angry', 'whistles', 'water_cannon']) {
      const b = await this.loadVoice('amb', k); if (!b) continue;
      const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(g); g.connect(this.master); s.start(0, Math.random() * b.duration);
      this.real[k] = g;
    }
    for (const k of ['boo', 'scream', 'teargas', 'roar']) this.loadVoice('amb', k);
  }
  // tek seferlik gerçek ses (yuhalama, çığlık, gaz atışı); her seferinde biraz farklı perde
  async oneShot(k, vol = 0.5, delay = 0) {
    if (!this.ctx) return;
    const b = await this.loadVoice('amb', k); if (!b) return false;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(this.master); s.start(this.ctx.currentTime + delay);
    return true;
  }
  ambience(dt, a) {
    if (!this.ctx || !this.amb) return;
    const A = this.amb, k = 0.08;
    const set = (n, v) => { A[n].g.gain.value += (v - A[n].g.gain.value) * k; };
    const R = this.real || {}, synth = R.crowd_calm ? 0.35 : 1;
    const setR = (n, v) => { if (R[n]) R[n].gain.value += (v - R[n].gain.value) * k * 0.5; };
    set('crowd', Math.min(0.25, a.crowd * 0.0018) * (0.6 + a.tension / 160) * synth);
    set('crowd2', Math.min(0.12, a.crowd * 0.0008) * (a.tension / 100) * synth);
    set('fire', Math.min(0.12, a.fires * 0.04));
    set('water', a.water && !R.water_cannon ? 0.22 : 0);
    // gerçek kayıtlar: sakinken uğultu, gerilim arttıkça öfkeli kalabalık ve ıslık
    const cr = Math.min(1, a.crowd / 120);
    setR('crowd_calm', 0.55 * cr * Math.max(0.25, 1 - a.tension / 120));
    setR('crowd_angry', 0.7 * cr * Math.min(1, Math.max(0, (a.tension - 15) / 70)));
    setR('whistles', a.tension > 40 ? 0.35 * cr * Math.min(1, (a.tension - 40) / 50) : 0);
    setR('water_cannon', a.water ? 0.6 : 0);
    // TOMA sireni: ülkenin gerçek polis sireni kaydı (assets/audio/amb/siren_<ülke>.mp3)
    this.loadSiren(a.country || 'tr');
    if (R.siren) R.siren.gain.value += ((a.tomaSiren ? 0.3 : 0) - R.siren.gain.value) * (a.tomaSiren ? 0.05 : 0.02);
    set('rain', a.rain ? 0.08 : 0);
    // tezahürat ritmi (tansiyon yüksekken: tak tak, tak tak tak)
    if (a.tension > 35 && a.crowd > 30) {
      this.chantT -= dt;
      if (this.chantT <= 0) {
        this.chantT = 2.6;
        [0, 0.4, 1.0, 1.2, 1.4].forEach(d => this.noiseHit(1400, 0.9, 0.06 + a.tension / 1400, 0.06, 'bandpass', d));
      }
    }
    // uzaktan siren (ülkeye göre: TR inip çıkan, FR "pin-pon", IT iki ton)
    this.sirenT = (this.sirenT ?? 12) - dt;
    if (this.sirenT <= 0) { this.sirenT = 22 + Math.random() * 30 + (a.tension < 30 ? 20 : 0); this.siren(a.country || 'tr'); }
    // gerçek tezahürat kayıtları (assets/audio/<dil>/chant_N.mp3, varsa)
    if (a.tension > 40 && a.crowd > 40) {
      this.chantRec = (this.chantRec ?? 6) - dt;
      if (this.chantRec <= 0) { this.chantRec = 14 + Math.random() * 10; this.chant(a.country || 'tr', 0.15 + a.tension / 400); }
    }
  }
  siren(country) {
    const c = this.ctx, t = c.currentTime, dur = 5 + Math.random() * 3;
    // gerçek kayıt varsa: uzaktan geçen siren (kısık, boğuk, sağa-sola)
    const rb = this.buf['amb/siren_' + country];
    if (rb) {
      const s = c.createBufferSource(); s.buffer = rb;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      const g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
      s.connect(f); f.connect(g); if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(this.master); } else g.connect(this.master);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      s.start(t, Math.random() * Math.max(0, rb.duration - dur)); s.stop(t + dur + 0.1);
      return;
    }
    const o = c.createOscillator(); o.type = 'triangle';
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    const g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    o.connect(f); f.connect(g);
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(this.master); } else g.connect(this.master);
    const F = o.frequency;
    if (country === 'fr') { for (let x = 0; x < dur; x += 1.0) { F.setValueAtTime(435, t + x); F.setValueAtTime(580, t + x + 0.5); } }
    else if (country === 'it') { for (let x = 0; x < dur; x += 1.3) { F.setValueAtTime(660, t + x); F.setValueAtTime(880, t + x + 0.65); } }
    else { F.setValueAtTime(600, t); for (let x = 0; x < dur; x += 1.6) { F.linearRampToValueAtTime(1250, t + x + 0.8); F.linearRampToValueAtTime(600, t + x + 1.6); } }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.1);
  }
  async chant(country, vol) {
    // gerçek olay bölümünde o olayın kendi tezahürat kayıtları (assets/audio/ev/<olay>/chant_N.mp3)
    const lang = this.chantDir || { gb: 'en', gr: 'el' }[country] || country;
    // eksik kayıt (müzikli olduğu için silinen) atlanır: kalanlardan biri çalınır
    const miss = (this.chantMiss ||= {})[lang] ||= new Set();
    const pool = [1, 2, 3, 4].filter(i => !miss.has(i));
    if (!pool.length) return;
    const n = pool[Math.floor(Math.random() * pool.length)];
    const b = await this.loadVoice(lang, 'chant_' + n);
    if (!b) { miss.add(n); return; }
    const s = this.ctx.createBufferSource(); s.buffer = b;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(this.master); s.start();
  }
  silence() { if (this.amb) for (const n of Object.values(this.amb)) n.g.gain.value = 0; }

  // ------------------------------------------------ sesli komutlar
  async loadVoice(lang, key) {
    const id = lang + '/' + key;
    if (this.buf[id] || this.loading[id]) return this.buf[id];
    this.loading[id] = true;
    try {
      const r = await fetch(`assets/audio/${lang}/${key}.mp3`);
      if (!r.ok) throw 0;
      const ab = await r.arrayBuffer();
      this.buf[id] = await this.ctx.decodeAudioData(ab);
    } catch (e) { this.buf[id] = null; }
    return this.buf[id];
  }
  // aynı komutun farklı söylenişleri (charge, charge_2, charge_3 …): assets/audio/voices.json kaç tane olduğunu söyler
  async variants() {
    if (!this.varP) this.varP = fetch('assets/audio/voices.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return this.varP;
  }
  async pickVariant(lang, key) {
    const n = ((await this.variants())[lang] || {})[key] || 1;
    if (n < 2) return key;
    this.lastVar = this.lastVar || {};
    let i; do i = 1 + Math.floor(Math.random() * n); while (i === this.lastVar[key]);
    this.lastVar[key] = i;
    return i === 1 ? key : `${key}_${i}`;
  }
  async preload(lang, keys) {
    if (!this.ctx) return;
    const V = (await this.variants())[lang] || {};
    for (const k of keys) for (let i = 1; i <= (V[k] || 1); i++) this.loadVoice(lang, i === 1 ? k : `${k}_${i}`);
  }
  async voice(key, prio = false) {
    if (!this.ctx || !this.voiceOn) return;
    const now = this.ctx.currentTime;
    if (!prio && now < this.voiceBusyUntil) return;
    if ((this.lastVoice[key] || 0) > now - 1.2) return;
    this.lastVoice[key] = now;
    const b = await this.loadVoice(this.lang, await this.pickVariant(this.lang, key));
    if (!b) return;
    const t = this.ctx.currentTime;
    // telsiz (c_*) ve megafon (announce) kayıtlarının kendi klik / cızırtısı var: bip yalnızca diğer satırlarda
    const baked = key.startsWith('c_') || key === 'announce', d = baked ? 0.02 : 0.09;
    if (!baked) this.sfx('beep');
    const s = this.ctx.createBufferSource(); s.buffer = b;
    const g = this.ctx.createGain(); g.gain.value = 1.3;
    s.connect(g); g.connect(this.master);
    s.start(t + d);
    this.voiceBusyUntil = t + d + b.duration;
  }
}
