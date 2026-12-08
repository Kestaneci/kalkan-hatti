// v0.3 kalabalık: gerilim nedeni kaydı, elebaşılar, iki kişilik pankartlar, oturma eylemi,
// göstericilerin kurduğu barikat, yakılan araç, TOMA ile söndürme. Sim.prototype'a karıştırılır.
const ST = { CALM: 0, YEL: 1, ORA: 2, RED: 3, FLEE: 4, LEAVE: 5, HURT: 6, GRAB: 7, ESC: 8, GONE: 9 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const fwdOf = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const FORCE = new Set(['gas', 'gasCalm', 'water', 'waterCalm', 'rubber', 'wrongful', 'force', 'press', 'civHurt', 'sitForce', 'sitPush', 'hardRoe', 'pepper', 'pepperCalm']);

export const CROWD = {
  initCrowd() {
    this.tLog = []; this.lastForce = -99; this.leaders = 0;
    this.barricades = []; this.cars = [];
    const L = this.spec.lvl;
    this.ev3 = {
      barricade: L >= 4 ? rnd(18, 40) : null,
      car: L >= 6 && this.mission === 'hold' ? rnd(30, 60) : null,
      sit: this.mission === 'clear' && L >= 2
    };
    if (this.ev3.sit) this.makeSitIn();
  },

  // ------------------------------------------------------------ gerilim kaydı
  tensionLog(v, reason) {
    if (!reason) return;
    if (v > 0 && FORCE.has(reason)) this.lastForce = this.time;
    const last = this.tLog[this.tLog.length - 1];
    if (last && last.r === reason && this.time - last.t < 1.5) { last.v += v; last.t = this.time; }
    else this.tLog.push({ t: this.time, v, r: reason });
    if (this.tLog.length > 30) this.tLog.shift();
  },
  // son 4 sn'nin en etkili nedeni (HUD için)
  tensionWhy() {
    const now = this.time, m = {};
    for (const e of this.tLog) if (now - e.t < 4) m[e.r] = (m[e.r] || 0) + e.v;
    let best = null, bv = 0;
    for (const [r, v] of Object.entries(m)) if (Math.abs(v) > Math.abs(bv) && Math.abs(v) >= 0.8) { best = r; bv = v; }
    if (best) return { r: best, v: bv };
    if (now - this.lastEvt > 5 && this.tension > 1) return { r: now - this.lastForce > 15 ? 'noForce' : 'cooling', v: -1 };
    return null;
  },

  // ------------------------------------------------------------ doğuşta özel roller
  civRoles(c, initial) {
    if (c.press || c.prov) return;
    if (this.leaders < Math.min(4, 1 + Math.floor(this.spec.lvl / 4)) && this.spec.lvl >= 1 && Math.random() < 0.035) {
      c.leader = true; c.st = ST.YEL; c.prop = 'mega'; this.leaders++;
      return;
    }
    if (Math.random() < (initial ? 0.1 : 0.06) && c.prop !== 'flag') this.makeBanner(c);
  },
  makeBanner(c) {
    // aynı yoldan gelen bir arkadaşı yanına koy; pankartı ikisi taşır
    const m = this.spawnCiv(false, false, false, true);
    if (!m) return;
    const r = { x: Math.cos(c.yaw), z: -Math.sin(c.yaw) };
    m.x = c.x + r.x * 2.4; m.z = c.z + r.z * 2.4;
    if (!this.ctx.world.inWalk(m.x, m.z, 0.4)) { m.x = c.x - r.x * 2.4; m.z = c.z - r.z * 2.4; }
    m.path = c.path; m.pi = c.pi; m.lane = c.lane; m.home = c.home; m.st = ST.CALM; m.prop = null; m.aggr = c.aggr * 0.6; c.aggr *= 0.6;
    c.prop = null;
    c.bnr = { mate: m, i: (Math.random() * 10) | 0 }; m.bnrOf = c;
  },

  makeSitIn() {
    const s = this.squad, map = this.ctx.map, W = this.ctx.world;
    let cx = 0, cz = 0;
    for (let k = 0; k < 40; k++) { cx = rnd(-8, 8); cz = rnd(s.az + 16, Math.min(map.clearZ - 6, s.az + 32)); if (W.inWalk(cx, cz, 3)) break; }
    const calm = this.civs.filter(c => c.st === ST.CALM && !c.press && !c.prov && !c.bnr && !c.bnrOf && !c.leader).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 12);
    calm.forEach((c, i) => {
      const a = i * 2.4, r = 0.9 + (i % 4) * 0.55;
      c.x = cx + Math.sin(a) * r; c.z = cz + Math.cos(a) * r; c.sit = true; c.prop = i % 4 === 0 ? 'sign' : null;
      c.yaw = Math.PI + rnd(-0.6, 0.6); c.pi = c.path.length; c.aggr = 0.05;
    });
    this.sitIn = { x: cx, z: cz };
  },

  // ------------------------------------------------------------ her kare
  crowdTick(dt) {
    const s = this.squad, fw = fwdOf(s.yaw), now = this.time;
    // elebaşı: çevresini coşturur
    for (const L of this.civs) {
      if (!L.leader) continue;
      if (L.st > ST.YEL && L.st !== ST.FLEE) { continue; }
      if (L.st === ST.CALM) L.st = ST.YEL;
      for (const c of this.civs) {
        if (c === L || c.st !== ST.CALM || c.press || c.sit) continue;
        const d2 = (c.x - L.x) ** 2 + (c.z - L.z) ** 2;
        if (d2 < 144 && Math.random() < 0.03 * dt) c.st = ST.YEL;
      }
      if (Math.random() < 0.08 * dt) this.addTension(0.3, 'leader');
    }
    // pankart taşıyan çift: arkadaş, önderin yanında kalır
    for (const c of this.civs) {
      const b = c.bnr; if (!b) continue;
      const m = b.mate;
      const ok = c.st <= ST.YEL && m.st <= ST.YEL && c.stun <= 0 && m.stun <= 0;
      if (!ok || Math.hypot(m.x - c.x, m.z - c.z) > 4.5) { c.bnr = null; m.bnrOf = null; continue; }
      const r = { x: Math.cos(c.yaw), z: -Math.sin(c.yaw) };
      const side = ((m.x - c.x) * r.x + (m.z - c.z) * r.z) >= 0 ? 1 : -1;
      const tx = c.x + r.x * 2.4 * side, tz = c.z + r.z * 2.4 * side;
      m.x += (tx - m.x) * Math.min(1, dt * 2.5); m.z += (tz - m.z) * Math.min(1, dt * 2.5);
      m.yaw = c.yaw;
    }
    // oturma eylemi: üstlerine yürüyen polis gerilimi artırır
    if (this.sitIn) {
      let n = 0;
      for (const c of this.civs) {
        if (!c.sit) continue;
        if (c.st !== ST.CALM) { c.sit = false; continue; }
        if (this.cops.some(u => !u.down && !u.inTent && Math.abs(u.x - c.x) < 0.9 && Math.abs(u.z - c.z) < 0.9)) n++;
      }
      if (n) this.addTension(0.12 * dt * Math.min(n, 8), 'sitPush');
    }
    // barikat kurma
    if (this.ev3.barricade != null && now > this.ev3.barricade) { this.ev3.barricade = null; this.startBarricade(); }
    for (const b of this.barricades) this.tickBarricade(b, dt);
    for (let i = this.barricades.length - 1; i >= 0; i--) if (this.barricades[i].hp <= 0) { const b = this.barricades.splice(i, 1)[0]; this.emit('toast', { k: 'barricadeDown' }); this.emit('sfx', { k: 'barrier' }); for (const c of this.civs) if (c.build === b) c.build = null; }
    // araç yakma
    if (this.ev3.car != null && now > this.ev3.car) { this.ev3.car = null; this.burnCar(); }
    // polis barikattan geçemez
    for (const b of this.barricades) if (b.prog >= 0.35) for (const u of this.cops) if (!u.inTent) this.pushOut(b, u, 0.3);
    void fw;
  },

  // ------------------------------------------------------------ barikat
  startBarricade() {
    const s = this.squad, fw = fwdOf(s.yaw), W = this.ctx.world;
    const d = rnd(17, 23), x = s.ax + fw.x * d, z = s.az + fw.z * d;
    if (!W.inWalk(x, z, 1)) return;
    // cadde genişliğinin ~%60'ı
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    let w = 0; for (const dir of [1, -1]) { let k = 0; while (k < 12 && W.inWalk(x + dir * c * (k + 0.5), z - dir * sn * (k + 0.5), 0.3)) k += 0.5; w += k; }
    const len = clamp(w * 0.62, 4, 11);
    const b = { x, z, yaw: s.yaw, len, hp: 220, max: 220, prog: 0, fire: false };
    this.barricades.push(b);
    const builders = this.civs.filter(q => (q.st === ST.YEL || q.st === ST.ORA) && !q.press && !q.leader && !q.bnr && !q.bnrOf && Math.hypot(q.x - x, q.z - z) < 30)
      .sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)).slice(0, 5);
    for (const q of builders) { q.build = b; q.st = ST.YEL; q.item = null; }
    this.call('barricade', 20);
  },
  tickBarricade(b, dt) {
    if (b.prog < 1) {
      let n = 0;
      for (const c of this.civs) if (c.build === b && c.st <= ST.YEL && Math.hypot(c.x - b.x, c.z - b.z) < b.len / 2 + 2.5) n++;
      b.prog = Math.min(1, b.prog + 0.035 * dt * Math.min(n, 4));
      if (b.prog >= 1) {
        for (const c of this.civs) if (c.build === b) { c.build = null; if (c.aggr > 0.4) { c.st = ST.ORA; c.windT = rnd(1.5, 3); c.item = 'stone'; } }
        if (Math.random() < 0.5 && this.spec.molotov) { b.fire = true; const c = Math.cos(b.yaw), sn = Math.sin(b.yaw); for (const k of [-0.3, 0.3]) this.ctx.fx.addFire(b.x + k * b.len * c, b.z - k * b.len * sn, 1.4, 45); }
        this.addTension(3, 'barricade');
      }
    }
    // polis temasında söküm
    const c = Math.cos(b.yaw), sn = Math.sin(b.yaw);
    let pull = 0;
    for (const u of this.cops) {
      if (u.down || u.inTent || u.isChief || !u.front) continue;
      const lx = (u.x - b.x) * c - (u.z - b.z) * sn, lz = (u.x - b.x) * sn + (u.z - b.z) * c;
      if (Math.abs(lx) < b.len / 2 + 0.3 && Math.abs(lz) < 1.4) pull += u.chargeT > 0 ? 14 : u.cls === 'horse' ? 0 : 5;
    }
    if (b.prog >= 0.35) b.hp -= pull * dt;
  },
  // dikdörtgen engelden dışarı it (barikat: yarı genişlik len/2, kalınlık 0.7)
  pushOut(b, o, pad) {
    const c = Math.cos(b.yaw), sn = Math.sin(b.yaw), HW = b.len / 2 * Math.min(1, b.prog * 1.2) + pad, HL = 0.6 + pad;
    const lx = (o.x - b.x) * c - (o.z - b.z) * sn, lz = (o.x - b.x) * sn + (o.z - b.z) * c;
    if (Math.abs(lx) > HW || Math.abs(lz) > HL) return;
    const nlz = Math.sign(lz || -1) * HL;
    if (HW - Math.abs(lx) < HL - Math.abs(lz)) { const nlx = Math.sign(lx || 1) * HW; o.x = b.x + nlx * c + lz * sn; o.z = b.z - nlx * sn + lz * c; }
    else { o.x = b.x + lx * c + nlz * sn; o.z = b.z - lx * sn + nlz * c; }
  },
  // TOMA suyu barikata ve ateşe (updateToma'dan)
  waterOn(hitFn, dt) {
    for (const b of this.barricades) if (b.prog >= 0.35 && hitFn(b)) b.hp -= 26 * dt;
    for (const f of this.ctx.fx.fires) {
      if (!hitFn(f)) continue;
      f.r -= 0.5 * dt;
      if (!f.perm) f.life -= 2.5 * dt;
      if (f.r < 0.6) { f.life = 0; f.perm = false; }
      if (this.ctx.fx.steam) this.ctx.fx.steam(f.x, f.z);
    }
    for (const car of this.cars) if (car.fire && car.fire.life <= 0) { car.fire = null; this.call('fireOut', 10); }
  },

  // ------------------------------------------------------------ araç yakma
  burnCar() {
    const s = this.squad, fw = fwdOf(s.yaw), W = this.ctx.world;
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    for (let k = 0; k < 20; k++) {
      const d = rnd(12, 22), side = Math.random() < 0.5 ? 1 : -1;
      let lat = 0; while (lat < 14 && W.inWalk(s.ax + fw.x * d + side * c * (lat + 0.5), s.az + fw.z * d - side * sn * (lat + 0.5), 1.2)) lat += 0.5;
      if (lat < 3) continue;
      const x = s.ax + fw.x * d + side * c * (lat - 0.4), z = s.az + fw.z * d - side * sn * (lat - 0.4);
      const fire = { x, z, r: 2.6, life: 999, max: 999, perm: true };
      this.ctx.fx.fires.push(fire);
      this.cars.push({ x, z, yaw: s.yaw + Math.PI / 2 * (Math.random() < 0.5 ? 1 : 0) + rnd(-0.3, 0.3), fire, burnt: true });
      this.addTension(5, 'carFire');
      this.call('carFire', 20);
      return;
    }
  },

  // ------------------------------------------------------------ elebaşı gözaltına alındı
  leaderOut(L) {
    for (const c of this.civs) if (c.st === ST.YEL && !c.prov && Math.hypot(c.x - L.x, c.z - L.z) < 14 && Math.random() < 0.55) c.st = ST.CALM;
    this.addTension(-6, 'leaderOut');
    this.call('leaderOut', 6);
  },
  // megafon: oturanların bir kısmı kalkıp gider
  sitMegaphone() {
    for (const c of this.civs) if (c.sit && Math.random() < 0.3) { c.sit = false; c.st = 5; }
  }
};
