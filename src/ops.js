// Telsiz görevleri (ambulansa koridor, dükkânı koru, aranan provokatör) ve kanat ekibi (bölünmüş ekip).
// Sim.prototype'a eklenir (sim.js en altta).
import { ST, fwdOf } from './sim.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const OPEN = ['corridor', 'gap'];

export const OPS = {
  initOps() {
    const ctx = this.ctx;
    this.op = null; this.amb = null; this.flank = null;
    this.opT = rnd(22, 32);
    this.opsOff = !ctx.endless && ctx.mapIdx === 0 && ctx.wave === 0; // ilk dalga öğretici: görev yok
    this.opCount = 0; this.ambUsed = false;
    this.stats.tasksDone = 0; this.stats.tasksFailed = 0; this.stats.ambulances = 0; this.stats.shopBroken = 0;
    this.stats.formsUsed = ['line'];
  },

  // ------------------------------------------------------------ görev seçimi
  updateOps(dt) {
    if (this.forceOp && !this.op && this.time > 2) { const f = this.forceOp; this.forceOp = null; this.startOp(f); return; }
    if (this.opsOff) return;
    if (!this.op) {
      this.opT -= dt;
      const left = this.mission === 'hold' ? this.timer : this.timer;
      if (this.opT <= 0 && left > 30) {
        this.opT = rnd(38, 55);
        const types = [];
        if (this.civs.some(c => c.prov && c.st <= ST.RED && this.along(c) > 8)) types.push('target', 'target');
        if (this.shopSpot()) types.push('shop', 'shop');
        if (!this.ambUsed) types.push('ambulance', 'ambulance', 'ambulance');
        if (types.length) this.startOp(types[(Math.random() * types.length) | 0]);
      }
      return;
    }
    const op = this.op;
    op.t -= dt;
    if (op.type === 'target') {
      const c = op.c;
      if (c.st === ST.GONE && op.caught) return this.endOp(true);
      if (op.t <= 0 || (c.st === ST.GONE && !op.caught) || c.st === ST.LEAVE) return this.endOp(false);
    } else if (op.type === 'shop') {
      const att = op.att.filter(c => c.loot === op && c.st === ST.RED);
      if (op.hp <= 0) {
        this.ctx.fx.sparks(op.x, 1.4, op.z, 26, [0.85, 0.95, 1]);
        this.emit('sfx', { k: 'glass' });
        this.stats.shopBroken++;
        this.addTension(8);
        if (Math.random() < 0.5) this.ctx.fx.addFire(op.x, op.z, 1.6, 12);
        for (const c of op.att) if (c.loot === op) { c.loot = null; c.st = ST.ORA; c.windT = rnd(1, 2); c.item = 'stone'; }
        return this.endOp(false);
      }
      if (!att.length || op.t <= 0) { for (const c of op.att) c.loot = null; return this.endOp(true); }
    } else if (op.type === 'ambulance') this.updateAmb(dt);
  },

  startOp(type) {
    const s = this.squad;
    if (type === 'target') {
      const list = this.civs.filter(c => c.prov && c.st <= ST.RED && this.along(c) > 8 && this.along(c) < 40);
      if (!list.length) return;
      const c = list[(Math.random() * list.length) | 0];
      c.wanted = true; c.revealed = true;
      if (c.st < ST.ORA) { c.st = ST.ORA; c.windT = rnd(1.5, 2.5); c.item = 'stone'; }
      this.op = { type, c, t: 50, T: 50 };
    } else if (type === 'shop') {
      const sp = this.shopSpot(); if (!sp) return;
      const cand = this.civs.filter(c => !c.press && c.st <= ST.YEL && Math.hypot(c.x - sp.x, c.z - sp.z) < 30)
        .sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z)).slice(0, 3 + ((Math.random() * 3) | 0));
      if (cand.length < 2) return;
      const op = { type, x: sp.x, z: sp.z, side: sp.side, hp: 100, t: 45, T: 45, att: cand };
      for (const c of cand) { c.loot = op; c.st = ST.RED; c.mask = c.mask || Math.random() < 0.5; c.pi = c.path.length; }
      this.op = op;
    } else if (type === 'ambulance') {
      const fw = fwdOf(s.yaw), van = this.ctx.map.van;
      // yaralı gösterici hattın 16–20 m önünde yatıyor
      const d = rnd(16, 20);
      const vx = s.ax + fw.x * d, vz = s.az + fw.z * d;
      const p = { x: vx, z: vz }; this.ctx.world.clamp(p, 1.5);
      const victim = this.spawnCiv(false, false);
      victim.x = p.x; victim.z = p.z; victim.st = ST.HURT; victim.hurtT = 1e9; victim.victim = true; victim.pi = victim.path.length;
      this.amb = { x: van[0] - 2.5, z: van[1] - 6, yaw: Math.atan2(s.ax - van[0], s.az - van[1]), phase: 'in', victim, wait: 0, siren: 0 };
      this.ambUsed = true;
      this.op = { type, t: 70, T: 70 };
      this.emit('voice', { k: 'c_ambIn' });
    }
    this.opCount++;
    this.emit('op', { type, phase: 'start' });
  },

  endOp(ok) {
    if (ok) this.moraleEv('task');
    const op = this.op; if (!op) return;
    if (ok) { this.stats.tasksDone++; const pay = { target: 80, shop: 70, ambulance: 90 }[op.type]; this.stats.money += pay; this.stats.opMoney = (this.stats.opMoney || 0) + pay; this.addTension(-6); this.emit('op', { type: op.type, phase: 'done', pay }); }
    else { this.stats.tasksFailed++; this.emit('op', { type: op.type, phase: 'fail' }); }
    if (op.type === 'target' && op.c) op.c.wanted = false;
    this.op = null;
  },

  along(c) { const s = this.squad, fw = fwdOf(s.yaw); return (c.x - s.ax) * fw.x + (c.z - s.az) * fw.z; },

  shopSpot() {
    const s = this.squad, fw = fwdOf(s.yaw), W = this.ctx.world;
    for (let k = 0; k < 8; k++) {
      const side = Math.random() < 0.5 ? 1 : -1, d = rnd(10, 22);
      // hattın önünde, caddenin kenarı (bina cephesi) boyunca
      const px = s.ax + fw.x * d, pz = s.az + fw.z * d;
      const r = W.walk.find(w => px >= w.x0 && px <= w.x1 && pz >= w.z0 && pz <= w.z1);
      if (!r || r.x1 - r.x0 > 50) continue;
      const x = side > 0 ? r.x1 - 0.7 : r.x0 + 0.7;
      if (!W.inWalk(x, pz, 0.3)) continue;
      return { x, z: pz, side };
    }
    return null;
  },

  // kalabalık güncellemesinde dükkân saldırganlarının hedefi (sim.updateCivs çağırır)
  lootGoal(c, dt) {
    const op = c.loot;
    const dx = op.x - c.x, dz = op.z - c.z, d = Math.hypot(dx, dz);
    if (d < 1.6) {
      op.hp -= 1.5 * dt;
      c.animT = 0.3; c.throwT = this.time;
      if (Math.random() < 1.5 * dt) { this.ctx.fx.sparks(op.x, 1.2, op.z, 3, [0.8, 0.9, 1]); this.emit('sfx', { k: 'glass' }); }
      return { gx: c.x, gz: c.z, spd: 0 };
    }
    return { gx: op.x, gz: op.z, spd: 2.1 };
  },

  // ------------------------------------------------------------ ambulans
  updateAmb(dt) {
    const a = this.amb, s = this.squad, fw = fwdOf(s.yaw), op = this.op;
    if (!a) return;
    a.siren += dt;
    const open = OPEN.includes(this.squad.fid);
    let tx, tz, spd = 6;
    if (a.phase === 'in') {
      // hattın 5 m arkasına kadar gel, koridor açılınca geç
      tx = s.ax - fw.x * 5; tz = s.az - fw.z * 5;
      if (Math.hypot(tx - a.x, tz - a.z) < 1.2) {
        a.wait += dt;
        if (!a.asked) { a.asked = true; this.emit('op', { type: 'ambulance', phase: 'wait' }); if (!open) this.emit('voice', { k: 'c_ambWait' }); }
        if (open) { a.phase = 'through'; this.stats.ambulances++; this.emit('voice', { k: 'c_ambGo' }); }
        spd = 0;
      }
    } else if (a.phase === 'through') {
      tx = a.victim.x - fw.x * 2; tz = a.victim.z - fw.z * 2; spd = 4.5;
      if (Math.hypot(tx - a.x, tz - a.z) < 1.2) { a.phase = 'load'; a.wait = 3; }
    } else if (a.phase === 'load') {
      spd = 0; a.wait -= dt;
      if (a.wait <= 0) { a.victim.st = ST.GONE; a.phase = 'out'; }
    } else {
      // geri: hattın içinden çıkar ve rini geçip uzaklaşır
      const van = this.ctx.map.van;
      tx = van[0] - 2.5; tz = van[1] - 14; spd = 6;
      if (Math.hypot(tx - a.x, tz - a.z) < 1.5) { this.amb = null; this.closeCorridor(a); return this.endOp(true); }
    }
    // koridor emri butondan verildiyse ambulans hattı geçince hat kendiliğinden kapanır
    if (a.phase === 'out' && a.prevF && !a.closed && Math.hypot(a.x - s.ax, a.z - s.az) > 7 && ((a.x - s.ax) * fw.x + (a.z - s.az) * fw.z) < 0) this.closeCorridor(a);
    if (a.phase === 'through') {
      // ambulans geçerken önündeki göstericiler yana çekilir (sirene yol verir)
      for (const c of this.civs) {
        if (c.st >= ST.HURT || c === a.victim) continue;
        const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz);
        if (d < 6 && d > 0.01) { const sx = -fw.z, sz = fw.x, side = Math.sign(dx * sx + dz * sz) || 1; c.vx += sx * side * 3 * dt; c.vz += sz * side * 3 * dt; }
      }
    }
    if (spd > 0 && !this.toma.off) {
      // yol TOMA'nın gövdesinden geçiyorsa yanından dolaş (geniş tarafından)
      const T = this.toma, cs = Math.cos(T.yaw), sn = Math.sin(T.yaw), HW = 1.32 + 1.3, HL = 3.85 + 1.6;
      const loc = (x, z) => [(x - T.x) * cs - (z - T.z) * sn, (x - T.x) * sn + (z - T.z) * cs];
      let hitR = false;
      for (let k = 1; k <= 8 && !hitR; k++) { const [lx, lz] = loc(a.x + (tx - a.x) * k / 8, a.z + (tz - a.z) * k / 8); hitR = Math.abs(lx) < HW && Math.abs(lz) < HL; }
      if (hitR) {
        const [alx, alz] = loc(a.x, a.z), W = this.ctx.world;
        const pt = sd => { const lx = sd * (HW + 0.6), lz = clamp(alz, -HL + 0.5, HL - 0.5) * 0.3 + Math.sign(loc(tx, tz)[1] - alz) * HL * 0.7; return { x: T.x + lx * cs + lz * sn, z: T.z - lx * sn + lz * cs }; };
        const sdPref = Math.sign(alx) || 1;
        let P = pt(sdPref);
        if (!W.inWalk(P.x, P.z, 1.0)) P = pt(-sdPref);
        tx = P.x; tz = P.z;
      }
    }
    if (spd > 0) {
      const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz) || 1;
      const v = Math.min(spd, d * 2);
      a.x += dx / d * v * dt; a.z += dz / d * v * dt;
      const want = Math.atan2(dx, dz) + (a.phase === 'out' ? 0 : 0);
      let df = want - a.yaw; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
      a.yaw += clamp(df, -2 * dt, 2 * dt);
    }
    // TOMA'nın gövdesine girmesin: TOMA dikdörtgeninden (+ambulans yarı genişliği) dışarı it
    const T = this.toma;
    if (!T.off) {
      const cs = Math.cos(T.yaw), sn = Math.sin(T.yaw), HW = 1.32 + 1.15, HL = 3.85 + 1.4;
      const lx = (a.x - T.x) * cs - (a.z - T.z) * sn, lz = (a.x - T.x) * sn + (a.z - T.z) * cs;
      if (Math.abs(lx) < HW && Math.abs(lz) < HL) {
        let nlx = lx, nlz = lz;
        if (HW - Math.abs(lx) < HL - Math.abs(lz)) nlx = Math.sign(lx || 1) * HW; else nlz = Math.sign(lz || 1) * HL;
        a.x = T.x + nlx * cs + nlz * sn; a.z = T.z - nlx * sn + nlz * cs;
      }
    }
    // yoldakileri kenara iter
    for (const o of [...this.civs, ...this.cops]) {
      if (o.inTent || o.st === ST.GONE || o === a.victim) continue;
      const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz);
      if (d < 2.4 && d > 0.01) { const k = (2.4 - d) * 0.5; o.x += dx / d * k; o.z += dz / d * k; }
    }
    if (op && op.t <= 0 && a.phase === 'in') {
      // koridor açılmadı: ambulans geri döner
      this.addTension(12);
      this.amb = null; a.victim.st = ST.GONE; this.closeCorridor(a);
      this.endOp(false);
    }
  },

  // tek dokunuşla koridor: önceki düzeni hatırla, ambulans geçince geri kur
  openCorridor() {
    const a = this.amb;
    if (!a || a.phase !== 'in') return 'none';
    if (OPEN.includes(this.squad.fid)) return 'already';
    const prev = this.squad.fid;
    const r = this.setFormation('corridor');
    if (r === false) return 'busy';
    a.prevF = prev;
    return 'ok';
  },
  closeCorridor(a) {
    if (!a || !a.prevF || a.closed) return;
    a.closed = true;
    if (this.squad.fid === 'corridor') { this.setFormation(a.prevF); this.emit('voice', { k: 'c_ambClose' }); }
  },

  // ------------------------------------------------------------ kanat ekibi (bölünmüş ekip)
  flankAt(x, z) {
    const s = this.squad;
    if (Math.hypot(x - s.ax, z - s.az) > 30 || !this.ctx.world.inWalk(x, z, 0.5)) return 'far';
    let team = this.cops.filter(u => u.task && u.task.type === 'post');
    if (!team.length) {
      team = this.available(['shield', 'horse']).filter(u => u.cls === 'shield' || u.cls === 'horse')
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 4);
      const left = this.cops.filter(u => u.front && !u.down && !u.inTent && !u.task).length - team.length;
      if (team.length < 2 || left < 3) return 'noUnits';
    }
    const yaw = s.yaw;
    team.forEach((u, i) => { u.task = { type: 'post', x, z, yaw, i, n: team.length }; });
    this.flank = { x, z, yaw, n: team.length };
    this.assignSlots();
    this.emit('voice', { k: 'hold' });
    return 'ok';
  },
  recallFlank() {
    let any = false;
    for (const u of this.cops) if (u.task && u.task.type === 'post') { u.task = null; any = true; }
    this.flank = null;
    if (any) this.assignSlots();
    return any ? 'ok' : 'none';
  },
  postTarget(u) {
    const t = u.task, c = Math.cos(t.yaw), sn = Math.sin(t.yaw);
    const lx = (t.i - (t.n - 1) / 2) * 0.95;
    return { x: t.x + lx * c, z: t.z - lx * sn, yaw: t.yaw };
  }
};
