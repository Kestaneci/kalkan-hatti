// v0.3 memurların kendi kararı: kendiliğinden jop (sırayla, farklı anlarda), bölge koruma, angajman kuralı
// (Savunma / Dengeli / Sert), gaz-plastik-su "serbest" modları, taş gelince kalkan kaldırma, yaralıyı
// kendiliğinden taşıma, yorgunluk ve nöbet değişimi, moral, telsiz anonsları. Sim.prototype'a karıştırılır.
const ST = { CALM: 0, YEL: 1, ORA: 2, RED: 3, FLEE: 4, LEAVE: 5, HURT: 6, GRAB: 7, ESC: 8, GONE: 9 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const fwdOf = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });

export const AI = {
  initAI() {
    this.roe = this.ctx.settings.roe || 'bal';
    this.wfree = { gas: false, rubber: false, water: false };
    this.morale = 70 + (this.sk('mor2') ? 5 : 0);
    this.aiT = 0; this.callCd = {}; this.autoT = { gas: 0, rubber: 0, water: 0, waterOff: 0 }; this.throwLog = [];
    for (const u of this.cops) { u.fat = 0; u.batCd = rnd(0.3, 2); u.raiseT = 0; }
  },
  setRoe(r) { this.roe = r; this.emit('call', { k: 'roe_' + r }); },
  toggleFree(k) { if (this.ctx.locked && this.ctx.locked.has(k)) return false; this.wfree[k] = !this.wfree[k]; if (k === 'water' && !this.wfree.water && this.toma.auto) { this.toma.spray = false; this.toma.auto = false; } return this.wfree[k]; },

  // angajman kuralına göre bu gösterici jopla durdurulabilir mi?
  hostile(c) {
    if (c.press || c.st >= ST.FLEE) return false;
    const recent = c.atkT && this.time - c.atkT < 4;
    if (this.roe === 'def') return recent || c.rush;
    if (this.roe === 'bal') return recent || c.rush || c.st === ST.ORA || c.st === ST.RED;
    return c.st >= ST.YEL || recent;
  },
  // biber spreyi: ön sıradaki memurlar 3 m içindeki saldırganlara sıkar (kör eder, kaçırır)
  pepper() {
    const sup = this.ctx.career.supply;
    if ((sup.pepper || 0) <= 0) return 'noAmmo';
    if ((this.cd.pepper || 0) > this.time) return 'cooldown';
    let hit = 0, calm = 0;
    for (const u of this.cops) {
      if (u.down || u.inTent || u.isChief || u.task || !(u.cls === 'shield' || u.cls === 'arrest')) continue;
      const fw = fwdOf(u.yaw);
      let any = false;
      for (const c of this.civs) {
        if (c.st >= ST.HURT || c.press) continue;
        const dx = c.x - u.x, dz = c.z - u.z, d = Math.hypot(dx, dz);
        if (d > 3 || d < 0.01 || (dx * fw.x + dz * fw.z) / d < 0.55) continue;
        c.stun = Math.max(c.stun || 0, 2.2); c.gasT = 4; any = true; hit++;
        if (c.st <= ST.YEL) calm++;
        if (c.st <= ST.RED && !c.sit) c.st = ST.FLEE;
      }
      if (any) { u.anim = 'strike'; u.animT = 0.5; this.emit('spray', { x: u.x, z: u.z, yaw: u.yaw }); }
    }
    if (!hit) return 'none';
    this.cool('pepper', 5);
    sup.pepper--;
    this.addTension(1 + hit * 0.25 + calm * 0.9, calm * 2 >= hit ? 'pepperCalm' : 'pepper');
    this.emit('sfx', { k: 'spray' });
    return 'ok';
  },
  call(k, cd = 8, data) {
    if ((this.callCd[k] || 0) > this.time) return;
    this.callCd[k] = this.time + cd;
    this.emit('call', { k, ...data });
  },
  guardZone(units) {
    units = units.filter(u => !u.down && !u.inTent && !u.isChief);
    if (!units.length) return 'noUnits';
    let cx = 0, cz = 0;
    for (const u of units) { const h = u.hold || u; cx += h.x; cz += h.z; }
    cx /= units.length; cz /= units.length;
    let r = 0; for (const u of units) { const h = u.hold || u; r = Math.max(r, Math.hypot(h.x - cx, h.z - cz)); }
    r = clamp(r + 4, 5, 12);
    return this.command(() => {
      for (const u of units) { if (!u.hold) { this.slotWorld(u); u.hold = { x: u.sx, z: u.sz, yaw: u.syaw }; } u.guard = { x: cx, z: cz, r }; }
      this.assignSlots();
      this.emit('voice', { k: 'hold' });
      return 'ok';
    }, { x: cx, z: cz });
  },

  updateAI(dt) {
    const up = this.ctx.career.upgrades, s = this.squad;
    // ---- kendiliğinden jop + bölge koruma + kalkan kaldırma + yorgunluk
    const civs = this.civs;
    for (const u of this.cops) {
      if (u.down || u.inTent) { u.intercept = null; continue; }
      if (u.raiseT > 0) { u.raiseT -= dt; if (u.cls === 'shield' && !u.task) u.up = true; }
      if (u.isChief) continue;
      // yorgunluk
      let contact = 0;
      if (u.front && !u.task) {
        const fw = fwdOf(u.yaw);
        for (const c of civs) {
          if (c.st > ST.RED) continue;
          const dx = c.x - u.x, dz = c.z - u.z;
          if (dx * dx + dz * dz < 1.7 && dx * fw.x + dz * fw.z > 0) contact++;
        }
      }
      if (u.chargeT > 0) u.fat += 5 * dt * (u.fatM || 1);
      else if (contact) u.fat += (0.5 + Math.min(contact, 4) * 0.45) * dt * (u.fatM || 1);
      else u.fat -= (u.front ? 1.6 : 3) * dt;
      u.fat = clamp(u.fat, 0, 100);
      // bölge koruma: bölgeye giren saldırgana yürü
      if (u.guard && u.hold && !u.task) {
        const g = u.guard;
        let tgt = u.intercept;
        if (tgt && (!this.hostile(tgt) || Math.hypot(tgt.x - g.x, tgt.z - g.z) > g.r + 1.5)) tgt = null;
        if (!tgt) {
          let bd = 1e9;
          for (const c of civs) {
            if (!this.hostile(c)) continue;
            if (Math.hypot(c.x - g.x, c.z - g.z) > g.r) continue;
            const d = Math.hypot(c.x - u.x, c.z - u.z);
            if (d < bd && !this.cops.some(o => o !== u && o.intercept === c)) { bd = d; tgt = c; }
          }
        }
        u.intercept = tgt || null;
      } else u.intercept = null;
      // jop
      if (u.task || !(u.cls === 'shield' || u.cls === 'arrest' || u.cls === 'horse')) continue;
      u.batCd -= dt;
      if (u.batCd > 0) continue;
      const fw = fwdOf(u.yaw), reach = u.cls === 'horse' ? 2.0 : 1.5;
      let tgt = null, bd = reach * reach;
      for (const c of civs) {
        if (c.st >= ST.HURT) continue;
        const dx = c.x - u.x, dz = c.z - u.z, d2 = dx * dx + dz * dz;
        if (d2 > bd || d2 < 1e-4) continue;
        if ((dx * fw.x + dz * fw.z) / Math.sqrt(d2) < 0.35) continue;
        if (!this.hostile(c)) continue;
        bd = d2; tgt = c;
      }
      if (!tgt) { u.batCd = rnd(0.15, 0.4); continue; }
      const d = Math.sqrt(bd) || 1;
      u.anim = 'strike'; u.animT = 0.35;
      const p = 2.8 * (1 + 0.25 * (up.up_baton || 0)) * (u.pw || 1);
      this.forceOn(tgt, 'baton', 12, p, (tgt.x - u.x) / d, (tgt.z - u.z) / d, 0.45);
      if (this.roe === 'hard' && tgt.st === ST.YEL) this.addTension(0.4, 'hardRoe');
      u.fat = Math.min(100, u.fat + 1.5);
      u.batCd = rnd(1.1, 2.3) * (1 + u.fat / 120) * (this.morale < 30 ? 1.25 : 1);
      if ((this.sfxT || 0) < this.time) { this.sfxT = this.time + 0.12; this.emit('sfx', { k: 'baton' }); }
    }

    // ---- yarım saniyede bir: serbest atış, yaralı taşıma, moral, anonslar
    this.aiT -= dt;
    if (this.aiT > 0) return;
    this.aiT = 0.5;
    const sup = this.ctx.career.supply, A = this.autoT, now = this.time;
    const hot = civs.filter(c => (c.st === ST.ORA || c.st === ST.RED) && !c.press);
    const copNear = (x, z, r) => this.cops.some(u => !u.down && !u.inTent && Math.hypot(u.x - x, u.z - z) < r);
    const cluster = (cx, cz, maxR) => {
      // (cx,cz)'den maxR içindeki en kalabalık sıcak küme
      let best = null, bn = 0;
      for (const c of hot) {
        if (Math.hypot(c.x - cx, c.z - cz) > maxR) continue;
        let n = 0, sx = 0, sz = 0;
        for (const o of hot) if (Math.hypot(o.x - c.x, o.z - c.z) < 6) { n++; sx += o.x; sz += o.z; }
        if (n > bn) { bn = n; best = { x: sx / n, z: sz / n, n }; }
      }
      return best;
    };
    if (this.wfree.gas && sup.gas > 0 && now > A.gas) {
      const k = cluster(s.ax, s.az, 30);
      if (k && k.n >= 4 && Math.hypot(k.x - s.ax, k.z - s.az) > 8 && !copNear(k.x, k.z, 5)) {
        const r = this.gasAt(k.x, k.z);
        if (r === 'ok' || r === undefined) { A.gas = now + 9; this.call('autoGas', 6); }
      }
    }
    if (this.wfree.rubber && sup.rubber > 0 && now > A.rubber) {
      const tg = hot.filter(c => c.item && Math.hypot(c.x - s.ax, c.z - s.az) < 25).sort((a, b) => (b.prov - a.prov) || (Math.hypot(a.x - s.ax, a.z - s.az) - Math.hypot(b.x - s.ax, b.z - s.az)))[0];
      if (tg && this.rubberAt(tg) === 'ok') A.rubber = now + 3.5;
    }
    const T = this.toma;
    if (this.wfree.water && sup.water > 5 && !T.off) {
      if (T.auto && now > A.waterOff) { T.spray = false; T.auto = false; A.water = now + 3; }
      if (!T.spray && now > A.water) {
        const k = cluster(T.x, T.z, 25);
        if (k && k.n >= 3 && !copNear(k.x, k.z, 3.5)) { T.aim = { x: k.x, z: k.z }; T.spray = true; T.auto = true; A.waterOff = now + 2.2; if (now > (A.wv || 0)) { A.wv = now + 12; this.emit('voice', { k: 'water' }); } }
      }
    }
    // yaralıyı kendiliğinden taşı
    for (const v of this.cops) {
      if (!v.down || v.inTent || (v.dragBy && v.dragBy.length) || v.isChief && false) continue;
      v.downT = (v.downT || 0) + 0.5;
      if (v.downT > 2.5 && !this.cops.some(d => d.task && d.task.type === 'drag' && d.task.v === v)) { if (this.rescue(v) === 'ok') this.call('carry', 6); }
    }
    for (const v of this.cops) if (!v.down) v.downT = 0;
    // moral
    if (this.tension > 70) this.morale -= 0.15;
    if (now % 10 < 0.5) this.morale += 0.5;
    this.morale = clamp(this.morale, 0, 100);
    this.rotateLine();
    // yorgunluk anonsu
    const fr = this.cops.filter(u => u.front && !u.down && !u.inTent && !u.task);
    if (fr.length) { const av = fr.reduce((a, u) => a + u.fat, 0) / fr.length; if (av > 65) this.call('tired', 25); }
    // taş yağmuru
    this.throwLog = this.throwLog.filter(t0 => now - t0 < 2.5);
    if (this.throwLog.length >= 5) this.call('stones', 10);
  },

  // moral olayları
  moraleEv(k) {
    const d = { arrest: 3, down: -7, healed: 2, breach: -4, task: 4 }[k] || 0;
    this.morale = clamp(this.morale + d, 0, 100);
  },
  // yorgunluk ve moral etkileri
  copMassMul(u) { return (1 - (u.fat || 0) / 250) * (0.78 + this.morale / 450); },
  // nöbet değişimi: ön sıra yuvalarına dinç memurları tercih et (assignSlots'tan)
  fatCost() { return 0; },
  // nöbet değişimi: en yorgun ön sıra kalkanlısı ile en dinç arka sıra kalkanlısı yer değiştirir (tek çift, 6 sn'de bir)
  rotateLine() {
    if (this.time < (this.rotT || 0)) return;
    const sh = this.cops.filter(u => u.cls === 'shield' && !u.down && !u.inTent && !u.task && !u.hold && u.slotRef);
    if (sh.length < 3) return;
    const fz = Math.max(...sh.map(u => u.slotRef.z));
    const frontRow = sh.filter(u => u.slotRef.z >= fz - 0.3), backRow = sh.filter(u => u.slotRef.z < fz - 0.3);
    if (!backRow.length) return;
    const tired = frontRow.sort((a, b) => b.fat - a.fat)[0], fresh = backRow.sort((a, b) => a.fat - b.fat)[0];
    if (!tired || tired.fat < 70 || fresh.fat > 35) return;
    if (Math.hypot(tired.x - fresh.x, tired.z - fresh.z) > 3.5) return;
    const t0 = tired.slotRef; tired.slotRef = fresh.slotRef; fresh.slotRef = t0;
    this.rotT = this.time + 6;
    this.call('rotate', 12);
  }
};
