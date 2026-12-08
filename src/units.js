// v0.5: ülkeye özgü özel birlik çağrısı, satın alınan polis barikatları (kalabalık yüklenince devrilir),
// görev içinde dalga dalga artan kalabalık (yeni grup akını).
import { CLASSES, SPECIAL_UNITS, POLICE_BARRIERS, SUPPORT } from './config.js';

const ST = { CALM: 0, YEL: 1, ORA: 2, RED: 3, FLEE: 4, LEAVE: 5, HURT: 6, GRAB: 7, ESC: 8, GONE: 9 };
const rnd = (a, b) => a + Math.random() * (b - a);
export const barDef = id => POLICE_BARRIERS.find(b => b.id === id) || POLICE_BARRIERS[0];

export const UNITS = {
  initUnits() {
    this.unitQ = []; this.unitsOn = {}; this.fallen = []; this.dropVan = null;
    this.surgeN = 0; this.heat = 1;
    const S = this.spec;
    // görev boyunca 3 akın (tutma görevlerinde): her akında daha kalabalık ve daha öfkeli grup
    this.surgeAt = this.mission === 'hold' ? [0.22, 0.5, 0.76].map(k => S.holdTime * k) : [];
  },

  unitDefs() { return SPECIAL_UNITS[this.ctx.country.id] || []; },
  supportDefs() { return SUPPORT.filter(d => !(d.toma && this.toma.off)); },
  // gözaltına alınanların götürüldüğü araç: destekle gelen gözaltı aracı varsa o, yoksa harita aracı
  dropPt() { const v = this.dropVan; return v && v.on ? [v.x, v.z + 1] : this.ctx.map.van; },

  // telsizle özel birlik / destek çağır: para peşin ödenir, eta saniye sonra arkadan gelir
  callUnit(id) {
    const def = this.unitDefs().find(d => d.id === id) || this.supportDefs().find(d => d.id === id);
    if (!def) return 'none';
    if (def.kind === 'van' && this.dropVan) return 'active';
    if (this.unitsOn[id] || this.unitQ.some(q => q.def === def)) return 'active';
    const car = this.ctx.career;
    if (car.money < def.cost) return 'noMoney';
    car.money -= def.cost;
    this.stats.unitCost = (this.stats.unitCost || 0) + def.cost;
    this.unitQ.push({ def, t: this.time + def.eta });
    this.emit('unitCall', { def });
    this.emit('voice', { k: 'c_unitCall' });
    return 'ok';
  },

  updateUnits(dt) {
    const map = this.ctx.map;
    for (let i = this.unitQ.length - 1; i >= 0; i--) {
      const q = this.unitQ[i];
      if (q.t > this.time) continue;
      this.unitQ.splice(i, 1);
      const def = q.def, list = [];
      if (def.kind && def.kind !== 'unit') { this.supportArrive(def); continue; }
      let k = 0;
      for (const [cls, n] of Object.entries(def.comp)) for (let j = 0; j < n; j++) {
        const K = CLASSES[cls], hp = K.hp * def.hp;
        const x = map.van[0] + rnd(-2.5, 2.5), z = map.van[1] - 4 - k * 0.6;
        const u = { id: this.nextId++, o: { name: `${def.short} ${++k}`, cls, rank: 2, xp: 0 }, cls, x, z, vx: 0, vz: 0, yaw: 0, hp, maxHp: hp,
          speed: K.speed * def.speed, down: false, inTent: false, task: null, sx: x, sz: z, syaw: 0, up: false, front: K.front,
          walk: Math.random() * 6, anim: 0, animT: 0, gasT: 0, laserT: 0, chargeT: 0, fat: 0, batCd: 1, raiseT: 0,
          elite: def.kind ? null : def, sup: def.kind ? def : null, pw: def.push, massM: def.push, arrM: def.arrest, dmgM: def.kind ? 1 : 0.8, blk: def.kind ? 0 : 0.12, mask: !def.kind, fatM: def.kind ? 1 : 0.6, leaveAt: this.time + def.stay };
        this.cops.push(u); list.push(u);
      }
      this.unitsOn[def.id] = list;
      this.assignSlots();
      this.emit('unitArrive', { def, units: list });
      this.emit('voice', { k: 'c_unitArrive' });
    }
    // görev süresi dolan birlik araçlarına döner
    for (const [id, list] of Object.entries(this.unitsOn)) {
      for (const u of list) {
        if (u.leaving || this.time < u.leaveAt) continue;
        if (u.task && u.task.type !== 'post') continue;
        u.leaving = true; u.task = { type: 'leave' }; u.hold = false;
      }
      const gone = list.filter(u => (u.leaving && !u.down && Math.hypot(u.x - map.van[0], u.z - (map.van[1] - 4)) < 2.2) || (u.inTent && this.time > u.leaveAt));
      if (gone.length) {
        this.cops = this.cops.filter(c => !gone.includes(c));
        this.unitsOn[id] = list.filter(u => !gone.includes(u));
        this.assignSlots();
      }
      if (!this.unitsOn[id].length) { delete this.unitsOn[id]; this.emit('unitLeave', { id }); }
    }
    // özel birlik kendiliğinden elebaşı / kışkırtıcı / taş atan gözaltına alır
    this.eliteT = (this.eliteT || 0) - dt;
    if (this.eliteT <= 0) {
      this.eliteT = 2;
      const idle = this.cops.filter(u => u.elite && !u.leaving && !u.down && !u.inTent && !u.task && (u.cls === 'arrest' || u.cls === 'shield'));
      if (idle.length >= 2) {
        const s = this.squad, fw = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
        let best = null, bd = 1e9;
        for (const c of this.civs) {
          if (c.marked || c.press || c.st >= ST.FLEE) continue;
          if (!(c.st === ST.RED || c.leader || (c.prov && c.revealed) || (c.st === ST.ORA && c.throws > 1))) continue;
          const dx = c.x - s.ax, dz = c.z - s.az, along = dx * fw.x + dz * fw.z;
          if (along < -2 || along > 16) continue;
          const d = Math.hypot(dx, dz) - (c.leader ? 6 : 0) - (c.prov ? 3 : 0);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) {
          idle.sort((a, b) => (a.cls === 'arrest' ? 0 : 1) - (b.cls === 'arrest' ? 0 : 1) || Math.hypot(a.x - best.x, a.z - best.z) - Math.hypot(b.x - best.x, b.z - best.z));
          if (this.arrest(best, 2, idle.slice(0, 2)) === 'ok') this.emit('eliteArrest', { c: best });
        }
      }
    }
  },

  // destek araçları: gözaltı aracı, arazöz, itfaiye, mühimmat
  supportArrive(def) {
    const sup = this.ctx.career.supply, s = this.squad, fw = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
    if (def.kind === 'van') {
      const p = { x: s.ax - fw.x * 10 + fw.z * 2.5, z: s.az - fw.z * 10 - fw.x * 2.5 }; this.ctx.world.clamp(p, 1.6);
      this.dropVan = { x: p.x, z: p.z, yaw: s.yaw, on: true, until: this.time + def.stay };
    } else if (def.kind === 'water') sup.water = 100;
    else if (def.kind === 'fire') {
      let n = 0;
      for (const f of this.ctx.fx.fires) if (Math.hypot(f.x - s.ax, f.z - s.az) < 40) { f.life = Math.min(f.life, 0.8); f.perm = false; f.r = Math.min(f.r, 1); n++; if (this.ctx.fx.steam) this.ctx.fx.steam(f.x, f.z); }
      for (const car of this.cars || []) if (car.fire) car.fire = null;
      for (const b of this.barricades || []) if (b.fire) b.fire = null;
      if (!this.toma.off) sup.water = Math.min(100, sup.water + 40);
      if (n) this.addTension(-3, 'fireOut');
    } else if (def.kind === 'ammo') { sup.gas = (sup.gas || 0) + 4; sup.rubber = (sup.rubber || 0) + 10; sup.barrier = (sup.barrier || 0) + 1; }
    this.emit('supportArrive', { def });
    this.emit('voice', { k: 'c_unitArrive' });
  },
  updateSupport() {
    const v = this.dropVan;
    if (v && v.on && this.time > v.until) {
      // götürülmekte olan gözaltı varsa araç bekler
      if (this.cops.some(u => u.task && u.task.g && u.task.g.phase === 'escort')) return;
      v.on = false; this.dropVan = null; this.emit('supportLeave', { id: 'van' });
    }
  },

  // ---------------------------------------------------------------- barikatlar
  barrierAt(x, z, type = 'barrier') {
    const sup = this.ctx.career.supply, B = barDef(type);
    if ((sup[B.id] || 0) <= 0) return 'noAmmo';
    if (Math.hypot(x - this.squad.ax, z - this.squad.az) > 18 || !this.ctx.world.inWalk(x, z, 0.5)) return 'far';
    sup[B.id]--;
    this.barriers.push(this.makeBarrier(x, z, this.squad.yaw, B.id));
    this.emit('sfx', { k: 'barrier' });
    return 'ok';
  },
  makeBarrier(x, z, yaw, type, hpMul = 1) {
    const B = barDef(type);
    return { x, z, yaw, type: B.id, hl: B.hl, hd: B.hd, hp: B.hp * hpMul, maxHp: B.hp * hpMul, topple: B.topple, n: 0, pushT: 0 };
  },
  // devrilme: aynı anda yüklenen kişi sayısı eşiği aşarsa 1,2 sn içinde devrilir; taş/tekme hasarı da biriktirir
  tickBarriers(dt) {
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      const need = b.topple * (this.wallT > 0 ? 1.5 : 1);
      if (b.n >= need) b.pushT += dt; else b.pushT = Math.max(0, b.pushT - dt * 0.5);
      b.shake = b.n >= need * 0.6 ? Math.min(1, b.n / need) : 0;
      if (b.pushT > 1.2 || b.hp <= 0) {
        this.barriers.splice(i, 1);
        this.fallen.push({ x: b.x, z: b.z, yaw: b.yaw, type: b.type, fall: 0, t: 14, dir: b.lastSide || 1 });
        this.emit('toast', { k: 'barrierDown' });
        this.emit('voice', { k: 'c_barDown' });
        this.emit('sfx', { k: 'topple' });
        this.addTension(2, 'barDown');
      }
    }
    for (let i = this.fallen.length - 1; i >= 0; i--) {
      const f = this.fallen[i];
      f.fall = Math.min(1, f.fall + dt * 2.2); f.t -= dt;
      if (f.t <= 0) this.fallen.splice(i, 1);
    }
  },

  // ---------------------------------------------------------------- dalga dalga akın
  updateSurge() {
    if (!this.surgeAt.length) return;
    const el = this.spec.holdTime - this.timer;
    if (this.surgeN >= this.surgeAt.length || el < this.surgeAt[this.surgeN]) return;
    this.surgeN++;
    const S = this.spec, n = Math.round((6 + Math.min(S.lvl, 30) * 0.5) * (0.6 + 0.4 * this.surgeN) * (S.surgeMul || 1));
    this.heat = 1 + 0.06 * this.surgeN * (S.surgeMul || 1);
    S.hotCap = Math.round(S.hotCap * (1 + 0.04 * (S.surgeMul || 1)));
    for (let i = 0; i < n; i++) {
      const c = this.spawnCiv();
      if (c && !c.press) { c.aggr = Math.min(1, c.aggr * this.heat); if (Math.random() < 0.15 * this.surgeN) c.st = Math.max(c.st, ST.YEL); }
    }
    this.addTension(4 + 2 * this.surgeN, 'surge');
    this.emit('surge', { n: this.surgeN, of: this.surgeAt.length, size: n });
    this.emit('voice', { k: 'c_surge' });
  }
};
