// Oyun simülasyonu: kalabalık, polis ekibi, düzenler, komutlar, dalga hedefleri.
import * as THREE from 'three';
import { FORMATIONS, CLASSES, waveSpec, applyDiff } from './config.js';
import { UNITS } from './units.js';
import { OPS } from './ops.js';
import { CONTROL } from './control.js';
import { AI } from './ai.js';
import { CROWD } from './crowd.js';
import { endlessLevel } from './meta.js';

export const ST = { CALM: 0, YEL: 1, ORA: 2, RED: 3, FLEE: 4, LEAVE: 5, HURT: 6, GRAB: 7, ESC: 8, GONE: 9 };
const col = h => new THREE.Color(h);
const SKIN = ['#f1c9a5', '#e2b08a', '#c88f65', '#a8744e', '#7d5236', '#f6d7bf', '#d9a27a'].map(col);
const SHIRT = ['#c0392b', '#2e86c1', '#27ae60', '#f1c40f', '#8e44ad', '#ecf0f1', '#34495e', '#e67e22', '#16a085', '#7f8c8d',
  '#d35400', '#2c3e50', '#f5b7b1', '#a3e4d7', '#5d6d7e', '#922b21', '#1f618d', '#b9770e', '#ffffff', '#6c3483'].map(col);
const PANTS = ['#2c3e66', '#3b4a6b', '#1c1c1f', '#4a4a4a', '#6b5b45', '#3d5a80', '#5b4636', '#22303f'].map(col);
const HAIR = ['#1a1410', '#2b1d14', '#4a3222', '#6b4a2b', '#b08850', '#d8c39a', '#8a8a8a', '#3a2a20'].map(col);
const PROV_SHIRT = ['#151517', '#232326', '#2d2d31', '#1b2230'].map(col);
const PRESS = col('#d8f03a');
const FLAGS = ['#d62828', '#f77f00', '#2a9d8f', '#e9c46a', '#3a86ff', '#ffffff', '#8338ec'].map(col);
const pick = a => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function fwdOf(yaw) { return { x: Math.sin(yaw), z: Math.cos(yaw) }; }
function toWorld(ax, az, yaw, lx, lz) { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: ax + lx * c + lz * s, z: az - lx * s + lz * c }; }
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

// ------------------------------------------------------------- düzen yuvaları
export function frontSlots(fid, n, sp) {
  const s = [];
  if (n <= 0) return s;
  switch (fid) {
    case 'double': {
      const r1 = Math.ceil(n / 2), r2 = n - r1;
      for (let i = 0; i < r1; i++) s.push({ x: (i - (r1 - 1) / 2) * sp, z: 0, f: 0 });
      for (let i = 0; i < r2; i++) s.push({ x: (i - (r2 - 1) / 2) * sp, z: -0.85, f: 0, up: true });
      break;
    }
    case 'gap': {
      const h = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const k = i < h ? i : i - h, sg = i < h ? 1 : -1; s.push({ x: sg * (1.6 + k * sp + sp / 2), z: 0, f: 0 }); }
      break;
    }
    case 'wedge':
      for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2), sg = i % 2 ? 1 : -1; s.push({ x: sg * k * sp * 0.8, z: 0.6 - k * 0.75, f: sg * k * 0.08 }); }
      break;
    case 'circle': {
      const R = Math.max(1.8, n * sp / (2 * Math.PI));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; s.push({ x: Math.sin(a) * R, z: Math.cos(a) * R - R, f: a }); }
      break;
    }
    case 'turtle': {
      const cols = Math.max(2, Math.ceil(Math.sqrt(n * 1.6)));
      for (let i = 0; i < n; i++) { const c = i % cols, r = (i / cols) | 0; s.push({ x: (c - (Math.min(cols, n) - 1) / 2) * 0.72, z: -r * 0.72, f: 0, up: r > 0 }); }
      break;
    }
    case 'column':
      for (let i = 0; i < n; i++) s.push({ x: i % 2 ? 0.5 : -0.5, z: 0.8 - ((i / 2) | 0) * 0.95, f: 0 });
      break;
    case 'ell': {
      const m = Math.ceil(n * 0.6);
      for (let i = 0; i < m; i++) s.push({ x: (i - (m - 1) / 2) * sp, z: 0, f: 0 });
      for (let k = 1; k <= n - m; k++) s.push({ x: (m - 1) / 2 * sp + 0.35, z: -k * sp, f: Math.PI / 2 });
      break;
    }
    case 'corridor': {
      const h = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const k = i < h ? i : i - h, sg = i < h ? 1 : -1, cnt = i < h ? h : n - h; s.push({ x: sg * 2.2, z: (k - (cnt - 1) / 2) * sp - 1, f: sg * Math.PI / 2 }); }
      break;
    }
    case 'pincer': {
      const c = Math.max(2, Math.round(n / 3)), w = n - c;
      for (let i = 0; i < c; i++) s.push({ x: (i - (c - 1) / 2) * sp, z: 0, f: 0 });
      for (let i = 0; i < w; i++) { const k = ((i / 2) | 0) + 1, sg = i % 2 ? 1 : -1; s.push({ x: sg * ((c - 1) / 2 * sp + k * sp * 0.72), z: k * sp * 0.68, f: -sg * 0.75 }); }
      break;
    }
    case 'echelon':
      for (let i = 0; i < n; i++) s.push({ x: (i - (n - 1) / 2) * sp, z: (i - (n - 1) / 2) * 0.55, f: 0.25 });
      break;
    case 'box': {
      const side = Math.max(2.2, (n * sp) / 4);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 4, e = Math.floor(t), u = t - e;
        let x, z, f;
        if (e === 0) { x = -side / 2 + u * side; z = 0; f = 0; }
        else if (e === 1) { x = side / 2; z = -u * side; f = Math.PI / 2 * -1; }
        else if (e === 2) { x = side / 2 - u * side; z = -side; f = Math.PI; }
        else { x = -side / 2; z = -side + u * side; f = Math.PI / 2; }
        s.push({ x, z, f });
      }
      break;
    }
    default: // line
      for (let i = 0; i < n; i++) s.push({ x: (i - (n - 1) / 2) * sp, z: 0, f: 0 });
  }
  return s;
}
function backSlots(fid, n, front) {
  const s = [];
  if (fid === 'circle' || fid === 'box') {
    const cz = fid === 'circle' ? -Math.max(1.8, front.length * 0.75 / (2 * Math.PI)) : -Math.max(2.2, front.length * 0.75 / 4) / 2;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.35 + 0.35 * Math.sqrt(i); s.push({ x: Math.sin(a) * r, z: cz + Math.cos(a) * r, f: 0 }); }
    return s;
  }
  if (fid === 'corridor') { for (let i = 0; i < n; i++) s.push({ x: 0, z: -1 - (i - (n - 1) / 2) * 1.0, f: 0 }); return s; }
  const minZ = front.length ? Math.min(...front.map(p => p.z)) : 0;
  const perRow = 5;
  for (let i = 0; i < n; i++) { const r = (i / perRow) | 0, c = i % perRow, cnt = Math.min(perRow, n - r * perRow); s.push({ x: (c - (cnt - 1) / 2) * 1.2, z: minZ - 1.7 - r * 1.1, f: 0 }); }
  return s;
}

// ------------------------------------------------------------- Sim
export class Sim {
  constructor(ctx) {
    this.ctx = ctx; // {world, fx, map, mapIdx, wave, career, country, settings, emit(type,data), voice(key)}
    this.cops = []; this.civs = []; this.barriers = []; this.arrests = [];
    this.time = 0; this.tension = 15; this.lastEvt = 0; this.pending = [];
    this.cd = {}; this.nextId = 1; this.chargeId = 0;
    this.toma = null; this.droneT = 0; this.wallT = 0; this.manualYawT = 0; this.leaders = 0; this.tLog = []; this.lastForce = -99;
  }

  // ---------------------------------------------------- kurulum
  start() {
    const { map, mapIdx, wave, career, country } = this.ctx;
    const E = this.ctx.endless;
    const N = this.ctx.event ? this.ctx.event.night : null;  // gerçek olay bölümü
    this.spec = N ? waveSpec(mapIdx, 0, N.lvl) : E != null ? waveSpec(mapIdx, 0, endlessLevel(mapIdx, E)) : waveSpec(mapIdx, wave);
    if (N) Object.assign(this.spec, N.spec);
    if (E != null) this.spec.holdTime = 60 + Math.min(E * 3, 30);
    applyDiff(this.spec, this.ctx.settings.diff);
    this.mission = N ? N.mission : E != null ? 'hold' : map.missions[wave];
    this.weather = N ? N.weather : E != null ? map.weather[E % 5] : map.weather[wave];
    this.skills = career.skills || {};
    this.state = 'play';
    this.timer = this.mission === 'hold' ? this.spec.holdTime : this.spec.clearTime;
    this.stats = { arrests: 0, copsHurt: 0, civHurt: 0, press: 0, breaches: 0, wrongful: 0, money: 0, tensionPeak: 0, tensionSum: 0, samples: 0, friendly: 0 };
    this.breach = 0;
    this.initOps();
    if (this.sk('log1')) { career.supply.gas += 1; career.supply.rubber += 2; }
    const yaw0 = 0;
    this.squad = { ax: map.start[0], az: map.start[1], yaw: yaw0, tyaw: yaw0, fid: 'line', advT: 0, advD: 0, order: 'hold', ft: 0, free: false };  // başta düzeninde bekler; takip ancak emirle
    for (const b of map.prebar || []) { const B = this.makeBarrier(b[0], b[1], 0, 'barrier', 1.6); B.fixed = true; this.barriers.push(B); }
    // memurlar
    const up = career.upgrades;
    for (const o of career.squad) {
      const cls = CLASSES[o.cls];
      const rankMul = 1 + 0.08 * (o.rank || 0);
      const g = o.gear || {};
      const maxHp = cls.hp * rankMul * (this.sk('mor1') ? 1.12 : 1) * (1 + 0.15 * (g.vest || 0)) * (country.hpMul || 1);
      const p = toWorld(map.start[0], map.start[1], yaw0, rnd(-3, 3), rnd(-6, -1));
      this.cops.push({ id: this.nextId++, o, cls: o.cls, x: p.x, z: p.z, vx: 0, vz: 0, yaw: yaw0, hp: maxHp, maxHp,
        speed: cls.speed * (1 + 0.03 * (o.rank || 0)) * (1 + 0.08 * (up.up_boots || 0)) * (1 + 0.05 * (g.fit || 0)), down: false,
        dmgM: 1 - 0.1 * (g.helmet || 0), blk: 0.1 * (g.shield || 0), mask: !!g.mask, pw: 1 + 0.15 * (g.gloves || 0), arrM: 1 + 0.25 * (g.snatch || 0), fatM: 1 - 0.2 * (g.fit || 0), inTent: false, task: null,
        sx: p.x, sz: p.z, syaw: 0, up: false, front: cls.front, walk: Math.random() * 6, anim: 0, animT: 0, gasT: 0, laserT: 0, chargeT: 0 });
    }
    // şef
    const cp = toWorld(map.start[0], map.start[1], yaw0, 0, -5);
    this.chief = { id: this.nextId++, o: { name: career.chiefName || 'Şef', cls: 'chief', rank: 3 }, cls: 'chief', isChief: true, x: cp.x, z: cp.z, vx: 0, vz: 0,
      yaw: 0, hp: 150, maxHp: 150, speed: 4.5, down: false, inTent: false, task: null, walk: 0, anim: 0, animT: 0, gasT: 0, laserT: 0, chargeT: 0, front: false };
    this.cops.push(this.chief);
    // gerçek olay: yanımızdaki diğer çevik kuvvet hatları (komutumuzda değil, kendi noktalarını tutarlar)
    for (const [ax, az, ayaw, n] of (N && N.allies) || []) {
      const list = [];
      for (let i = 0; i < n; i++) {
        const cls = i < Math.ceil(n * 0.67) ? 'shield' : 'arrest', K = CLASSES[cls];
        list.push({ id: this.nextId++, o: { name: `${i + 1}. Grup`, cls, rank: 1 }, cls, ally: true, x: ax + rnd(-1, 1), z: az + rnd(-1, 1), vx: 0, vz: 0, yaw: ayaw, hp: K.hp, maxHp: K.hp,
          speed: K.speed, down: false, inTent: false, task: null, sx: ax, sz: az, syaw: ayaw, up: false, front: K.front, walk: Math.random() * 6, anim: 0, animT: 0, gasT: 0, laserT: 0, chargeT: 0,
          dmgM: 1, blk: 0, mask: true, pw: 1, arrM: 1, fatM: 1 });
      }
      const L = this.layout(list, ax, az, ayaw);
      for (const u of list) { const p = L.get(u); u.hold = p; u.x = p.x; u.z = p.z; this.cops.push(u); }
    }
    this.extraToma = ((N && N.extraToma) || []).map(([x, z, yaw]) => ({ x, z, yaw }));
    // TOMA / su aracı
    // TOMA emir verilmedikçe yerinde bekler (önceden ekibi kendiliğinden takip ediyordu)
    this.toma = { x: map.toma[0], z: map.toma[1], yaw: 0, gun: 0, aim: null, spray: false, mode: 'goto', gx: map.toma[0], gz: map.toma[1], face: null, v: 0, parked: true };
    if (country.noToma) { this.toma.off = true; this.toma.z = -9999; }
    // rüzgâr
    const wa = Math.random() * Math.PI * 2, ws = rnd(0.3, 1.6);
    this.ctx.fx.wind.x = Math.sin(wa) * ws; this.ctx.fx.wind.z = Math.cos(wa) * ws;
    // kalabalık
    this.spawned = 0;
    this.spawnAcc = 0;
    this.activeSpawns = N ? map.spawns.filter((s, i) => i === 0 || N.side) : map.spawns.filter(s => (s.from || 0) <= wave);
    const initial = this.mission === 'clear' ? Math.min(Math.round(this.spec.crowd * 0.85), 150) : Math.round(this.spec.crowd * 0.4);
    if (this.mission === 'clear') this.timer = this.spec.clearTime + Math.max(0, initial - 90) * 0.8;
    for (let i = 0; i < initial; i++) this.spawnCiv(this.mission === 'clear', false, true);
    if (this.mission === 'clear') this.clearInitial = initial;
    for (let i = 0; i < this.spec.press; i++) this.spawnCiv(this.mission === 'clear', true);
    // haritada yanan barikatlar
    for (const [x, z] of this.ctx.world.burning || []) this.ctx.fx.addFire(x, z, 2.0, 999, true);
    this.initCrowd();
    this.initAI();
    this.initUnits();
    this.assignSlots(true);
  }

  spawnCiv(inSquare = false, press = false, initial = false, noRole = false) {
    const map = this.ctx.map, spec = this.spec;
    const sp = this.activeSpawns[(Math.random() * this.activeSpawns.length) | 0];
    let x = rnd(sp.at[0], sp.at[1]), z = rnd(sp.at[2], sp.at[3]);
    let path = sp.paths ? pick(sp.paths) : (sp.path || []);
    let pi = 0;
    if (initial && !inSquare && sp === this.activeSpawns[0]) {
      // ilk kalabalık yola dağılmış halde başlar (öncüleri hatta ~20 m)
      for (let k = 0; k < 20; k++) {
        const zz = rnd(map.start[1] + 20, sp.at[3]), xx = rnd(-14, 14);
        if (this.ctx.world.inWalk(xx, zz, 0.6)) { x = xx; z = zz; break; }
      }
      while (pi < path.length && path[pi][1] > z) pi++;
    }
    if (inSquare) {
      // meydanı boşalt: kalabalık en baştan meydanda, polisin önünde
      const s = this.squad;
      const main = this.ctx.world.walk.find(w => s.ax >= w.x0 && s.ax <= w.x1 && s.az >= w.z0 && s.az <= w.z1) || { x0: -30, x1: 30 };
      for (let k = 0; k < 30; k++) {
        x = rnd(Math.max(-30, main.x0 + 1), Math.min(30, main.x1 - 1)); z = rnd(s.az + 7, map.clearZ - 1);
        if (this.ctx.world.inWalk(x, z, 0.5)) break;
      }
      pi = path.length;
    }
    const prov = !press && Math.random() < spec.provRatio;
    const c = {
      id: this.nextId++, x, z, vx: 0, vz: 0, yaw: Math.PI, st: ST.CALM, path, pi, home: [x, z],
      aggr: clamp(spec.aggr * rnd(0.3, 1.5), 0.05, 1), prov, press, mask: prov && Math.random() < 0.5,
      laser: prov && spec.lasers && Math.random() < 0.25,
      hp: 60, stun: 0, wet: 0, gasT: 0, windT: 0, cool: rnd(1, 3), throws: 0, item: null,
      walk: Math.random() * 6, idle: Math.random() * 6, rush: false, lane: rnd(-1, 1), knockId: 0, held: 0, revealed: false,
      col: {
        skin: pick(SKIN), shirt: press ? PRESS : prov ? pick(PROV_SHIRT) : pick(SHIRT), pants: prov ? pick(PANTS.slice(2, 4)) : pick(PANTS),
        hair: pick(HAIR), flag: pick(FLAGS), torso: null
      },
      hairI: prov ? 3 : (Math.random() < 0.25 ? 2 : Math.random() < 0.35 ? 1 : 0),
      prop: press ? 'camera' : prov ? null : (Math.random() < 0.22 ? 'sign' : Math.random() < 0.08 ? 'flag' : null),
      sign: (Math.random() * 10) | 0
    };
    c.col.torso = c.col.shirt.clone();
    c.baseShirt = c.col.shirt.clone();
    if (prov) { c.st = ST.YEL; c.plan = rnd(5, 18); }
    this.civs.push(c);
    this.spawned++;
    if (!noRole && this.spec) this.civRoles(c, initial);
    return c;
  }

  corridorWidth() {
    // çapanın sağına ve soluna yürünebilir alan bitene kadar bak
    const s = this.squad, c = Math.cos(s.yaw), sn = Math.sin(s.yaw), W = this.ctx.world;
    let w = 0;
    for (const dir of [1, -1]) {
      let d = 0;
      while (d < 30 && W.inWalk(s.ax + dir * c * (d + 0.5), s.az - dir * sn * (d + 0.5), 0.2) && !this.barriers.some(b => Math.abs(b.x - (s.ax + dir * c * (d + 0.5))) < 1.3 && Math.abs(b.z - (s.az - dir * sn * (d + 0.5))) < 2.5)) d += 0.5;
      w += d;
    }
    return Math.max(4, w);
  }
  laneWidth(x, z) {
    // bulunduğu yürünebilir alanın yarı genişliği (dar sokakta dar, meydanda geniş)
    for (const w of this.ctx.world.walk) if (x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1) return Math.min(w.x1 - w.x0, w.z1 - w.z0) / 2 - 1.2;
    return 4;
  }

  // ---------------------------------------------------- yardımcılar
  get fdef() { return FORMATIONS.find(f => f.id === this.squad.fid); }
  activeCops() { return this.cops.filter(c => !c.down && !c.inTent); }
  available(prefer, keepLine = false) {
    let list = this.cops.filter(c => !c.down && !c.inTent && !c.task && !c.isChief);
    if (keepLine) {
      // hattı boşaltma: önde en az %80 (ve 4) kalkanlı kalsın
      const frontAll = this.cops.filter(c => c.front && !c.isChief && !c.down && !c.inTent).length;
      const spare = list.filter(c => c.front).length - Math.max(4, Math.ceil(frontAll * 0.8));
      let n = 0;
      list = list.filter(c => !c.front || n++ < spare);
    }
    const order = prefer || ['arrest', 'k9', 'gas', 'medic', 'shield', 'horse'];
    return list.sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls));
  }
  sk(id) { return !!(this.skills && this.skills[id]); }
  addTension(v, reason) {
    if (v > 0 && this.sk('mor3')) v *= 0.8;
    this.tension = clamp(this.tension + v, 0, 100);
    if (v > 0) this.lastEvt = this.time;
    this.tensionLog(v, reason);
  }
  emit(t, d) { this.ctx.emit(t, d); }
  cool(key, sec) {
    const lvl = this.ctx.career.upgrades.up_chief || 0;
    if ((this.cd[key] || 0) > this.time) return false;
    this.cd[key] = this.time + sec * (1 - 0.15 * lvl) * (this.sk('cmd1') ? 0.88 : 1);
    return true;
  }
  cdLeft(key) { return Math.max(0, (this.cd[key] || 0) - this.time); }

  // komutlar şef yaralıysa gecikir
  command(fn, pos) {
    if (this.chief.down || this.chief.inTent) { this.pending.push({ t: this.time + (this.sk('cmd3') ? 1.5 : 4), fn }); this.emit('toast', { k: 'chiefDown' }); return true; }
    const rd = this.radioDelay(pos);
    if (rd > 0) { this.pending.push({ t: this.time + rd, fn }); this.emit('toast', { k: 'radioDelay' }); return true; }
    return fn();
  }

  assignSlots(snap = false) {
    const s = this.squad, f = this.fdef, ctry = this.ctx.country;
    const units = this.cops.filter(c => !c.isChief && !c.down && !c.inTent && !c.hold);
    const front = units.filter(c => c.front), back = units.filter(c => !c.front);
    let sp = 0.78 * ctry.spacingMul;
    if (['line', 'gap', 'echelon', 'double'].includes(f.id) && front.length) {
      const rows = f.id === 'double' ? Math.ceil(front.length / 2) : front.length;
      const wdt = this.corridorWidth() - (f.id === 'gap' ? 3.2 : 0.6);
      sp = clamp(wdt / rows, sp, Math.min(1.45 * ctry.spacingMul, 1.6));
    }
    this.spacing = sp;
    let fs = frontSlots(f.id, front.length, sp);
    if (front.length === 0) fs = [];
    const bs = backSlots(f.id, back.length, fs);
    const assign = (us, slots) => {
      const free = us.slice();
      const frontZ = slots.length ? Math.max(...slots.map(q => q.z)) : 0;
      for (const sl of slots) {
        const w = toWorld(s.ax, s.az, s.yaw, sl.x, sl.z);
        let bi = 0, bd = 1e9;
        free.forEach((u, i) => { const d = (u.slotRef ? (u.slotRef.x - sl.x) ** 2 + (u.slotRef.z - sl.z) ** 2 : 0) + (u.x - w.x) ** 2 * 0.2 + (u.z - w.z) ** 2 * 0.2 + this.fatCost(u, sl, frontZ); if (d < bd) { bd = d; bi = i; } });
        const u = free.splice(bi, 1)[0];
        if (!u) break;
        u.slotRef = sl;
      }
    };
    assign(front, fs); assign(back, bs);
    if (snap) for (const u of units) { this.slotWorld(u); u.x = u.sx; u.z = u.sz; u.yaw = u.syaw; }
  }
  slotWorld(u) {
    const s = this.squad;
    if (u.isChief) {
      const fz = this.fdef.id === 'circle' || this.fdef.id === 'box' ? -1.5 : -5.2;
      const w = toWorld(s.ax, s.az, s.yaw, 0, fz);
      u.sx = w.x; u.sz = w.z; u.syaw = s.yaw; u.up = false; return;
    }
    if (u.hold) return this.holdTarget(u);
    const sl = u.slotRef || { x: 0, z: -3, f: 0 };
    let lz = sl.z;
    if (u.chargeT > 0) lz += 3.2;
    const w = toWorld(s.ax, s.az, s.yaw, sl.x, lz);
    u.sx = w.x; u.sz = w.z; u.syaw = s.yaw + sl.f; u.up = !!sl.up && this.fdef.id === 'turtle';
    if (this.fdef.id === 'double') u.up = !!sl.up;
  }

  // ---------------------------------------------------- ana döngü
  update(dt) {
    if (this.state !== 'play') return;
    this.time += dt;
    const ctx = this.ctx, fx = ctx.fx, world = ctx.world, spec = this.spec;
    // bekleyen (şef yaralıyken verilen) komutlar
    for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].t <= this.time && !this.chief.down) { const p = this.pending.splice(i, 1)[0]; p.fn(); }

    // kalabalık akışı
    if (this.mission === 'hold' && this.spawned < spec.crowd + spec.press) {
      this.spawnAcc += dt * spec.trickle;
      while (this.spawnAcc >= 1) { this.spawnAcc -= 1; this.spawnCiv(); }
    }
    this.updateSquad(dt);
    this.updateCops(dt);
    this.updateAI(dt);
    for (const c of this.civs) { c.ox = c.x; c.oz = c.z; }
    this.updateCivs(dt);
    this.crowdTick(dt);
    this.updateArrests(dt);
    this.updateOps(dt);
    this.updateUnits(dt); this.updateSupport();
    if (this.mission === 'hold') this.updateSurge();
    this.separate();
    this.lineWall();
    this.segWall();
    for (const c of this.cops) if (!c.inTent) world.clamp(c, c.cls === 'horse' ? 0.6 : 0.3);
    for (const b of this.barriers) b.n = 0;
    for (const c of this.civs) if (c.st !== ST.GONE) { world.clamp(c, 0.26); this.barrierCollide(c); }
    this.tickBarriers(dt);
    this.updateToma(dt);
    if (this.extraToma && this.extraToma.length) this.extraTomaCollide();
    this.checkBreach();

    // tansiyon
    const reds = this.civs.reduce((n, c) => n + (c.st === ST.RED ? 1 : 0), 0);
    // sakinleşme: 5 sn olay yoksa yavaş, 15 sn hiç güç kullanılmadıysa daha hızlı düşer
    const calmRate = this.time - this.lastEvt > 5 ? (this.time - this.lastForce > 15 ? 0.55 : 0.25) : 0;
    this.tension = clamp(this.tension + reds * 0.03 * dt - calmRate * dt, 0, 100);
    if (reds) this.tensionLog(reds * 0.03 * dt, 'reds');
    this.stats.tensionPeak = Math.max(this.stats.tensionPeak, this.tension);
    this.stats.tensionSum += this.tension * dt; this.stats.samples += dt;

    this.slotT = (this.slotT || 0) - dt;
    if (this.slotT <= 0) { this.slotT = 1.5; this.assignSlots(); }
    if (this.droneT > 0) this.droneT -= dt;
    if (this.wallT > 0) this.wallT -= dt;
    if (this.manualYawT > 0) this.manualYawT -= dt;

    // görev durumu
    this.timer -= dt;
    const total = this.cops.filter(c => !c.isChief && !c.elite).length;
    const out = this.cops.filter(c => !c.isChief && !c.elite && (c.down || c.inTent)).length;
    if (this.breach >= spec.breachLimit) return this.finish(false, 'breach');
    if (out >= Math.ceil(total / 2)) return this.finish(false, 'casualties');
    if (this.mission === 'hold' && this.timer <= 0) return this.finish(true);
    if (this.mission === 'clear') {
      const left = this.civs.filter(c => c.st <= ST.LEAVE && !c.press && c.z < ctx.map.clearZ).length;
      this.clearLeft = left;
      if (left <= Math.max(3, this.clearInitial * 0.12)) return this.finish(true);
      if (this.timer <= 0) return this.finish(false, 'time');
    }
  }

  updateSquad(dt) {
    const s = this.squad, f = this.fdef, ctx = this.ctx;
    const mvIn = ctx.move || { x: 0, z: 0 };
    let mx = mvIn.x, mz = mvIn.z;
    const m = Math.hypot(mx, mz);
    const units = this.cops.filter(c => !c.isChief && !c.down && !c.inTent && !c.task && !c.hold);
    // birimler yuvalarından çok uzaktaysa çapa yavaşlar
    let lag = 0;
    for (const u of units) lag += Math.hypot(u.x - u.sx, u.z - u.sz);
    lag = units.length ? lag / units.length : 0;
    const spd = 3.1 * f.speed * (lag > 2.2 ? 0.25 : 1) * (this.weather.includes('rain') && !(ctx.career.upgrades.up_boots) ? 0.85 : 1);
    // düzen çapası emirle hareket eder: şefi takip et / şuraya geç / dur. (Eski sürüm: joystick çapayı yürütürdü.)
    void mx; void mz; void m;
    const ch = this.chief;
    let gx = null, gz = null;
    if (s.order === 'follow' && !ch.down && !ch.inTent) {
      if ((ch.moving || 0) > 0.4) s.ft = 1.2;
      if (s.ft > 0) { s.ft -= dt; const f0 = fwdOf(s.yaw); gx = ch.x + f0.x * 5.2; gz = ch.z + f0.z * 5.2; }
    } else if (s.order === 'goto') {
      gx = s.gx; gz = s.gz;
      if (Math.hypot(gx - s.ax, gz - s.az) < 0.4) { s.order = 'hold'; gx = null; }
    }
    if (gx !== null) {
      const dx = gx - s.ax, dz = gz - s.az, d = Math.hypot(dx, dz);
      if (d > 0.25) { const k = Math.min(d, spd * dt); s.ax += dx / d * k; s.az += dz / d * k; }
    }
    if (s.advT > 0) {
      const k = Math.min(dt, s.advT); s.advT -= dt;
      const fw = fwdOf(s.yaw);
      s.ax += fw.x * s.advD * k; s.az += fw.z * s.advD * k;
    }
    // kalabalık önden itiyorsa hat geri kayar
    const fw = fwdOf(s.yaw);
    let push = 0, nf = 0;
    for (const u of units) if (u.front) { push += (u.sx - u.x) * fw.x + (u.sz - u.z) * fw.z; nf++; }
    // son hat: savunma çizgisine yaklaştıkça ekip yerinde çakılır (geri itilmez)
    const dig = this.mission === 'hold' ? clamp((s.az - (ctx.map.defendZ + 6)) / 10, 0, 1) : 1;
    if (nf) { push /= nf; if (push > 0.45 && this.wallT <= 0) { const k = (push - 0.45) * 1.2 * dt * dig * (this.sk('cmd2') ? 0.65 : 1); s.ax -= fw.x * k; s.az -= fw.z * k; } }
    if (this.mission === 'hold' && dig < 0.05 && !this.lastLineSaid) { this.lastLineSaid = true; this.emit('toast', { k: 'lastLine' }); }
    if (dig > 0.5) this.lastLineSaid = false;
    const pc = { x: s.ax, z: s.az }; ctx.world.clamp(pc, 0.5); s.ax = pc.x; s.az = pc.z;
    // otomatik yön: yakındaki kalabalığın ağırlık merkezine dön
    if (ctx.settings.autoFace && this.manualYawT <= 0) {
      let cx = 0, cz = 0, w = 0;
      for (const c of this.civs) {
        if (c.st > ST.RED) continue;
        const d2 = (c.x - s.ax) ** 2 + (c.z - s.az) ** 2;
        if (d2 > 30 * 30) continue;
        const ww = 1 / (4 + d2);
        cx += c.x * ww; cz += c.z * ww; w += ww;
      }
      if (w > 0) {
        // caddede hat, cadde eksenine dik kalır: otomatik dönüş eksenden en fazla ±0,25 rad sapar (elle döndürme serbest)
        const axis = ctx.map.faceYaw || 0;
        const raw = Math.atan2(cx / w - s.ax, cz / w - s.az);
        const ty = this.mission === 'hold' ? axis + clamp(angDiff(axis, raw), -0.25, 0.25) : raw;
        if (Math.hypot(cx / w - s.ax, cz / w - s.az) > 2) s.tyaw = ty;
      }
    }
    s.yaw += clamp(angDiff(s.yaw, s.tyaw), -0.9 * dt, 0.9 * dt);
  }

  rotate(dir) { this.squad.tyaw += dir * 0.4; this.manualYawT = 6; }

  updateCops(dt) {
    const fx = this.ctx.fx, s = this.squad, up = this.ctx.career.upgrades;
    for (const u of this.cops) {
      if (u.inTent) {
        u.healT -= dt * (this.cops.some(m => m.cls === 'medic' && !m.down && !m.inTent && Math.hypot(m.x - this.ctx.map.tent[0], m.z - this.ctx.map.tent[1]) < 6) ? 1.8 : 1) * (this.sk('log3') ? 1.6 : 1);
        if (u.healT <= 0 && !u.heavy) {
          u.inTent = false; u.down = false; u.hp = u.maxHp * 0.8; u.task = null;
          u.x = this.ctx.map.tent[0] + 1; u.z = this.ctx.map.tent[1] + 3;
          this.emit('healed', { u }); this.moraleEv('healed'); this.assignSlots();
        }
        continue;
      }
      if (u.animT > 0) u.animT -= dt;
      if (u.chargeT > 0) u.chargeT -= dt;
      if (u.laserT > 0) u.laserT -= dt;
      if (u.down) {
        if (u.dragBy && u.dragBy.length) {
          const d = u.dragBy[0];
          const dx = d.x - u.x, dz = d.z - u.z, dd = Math.hypot(dx, dz) || 1;
          if (dd > 1.0) { u.x += dx / dd * (dd - 1.0); u.z += dz / dd * (dd - 1.0); }
          u.yaw = Math.atan2(dx, dz) + Math.PI;
        }
        continue;
      }
      // gaz ve ateş
      const masked = up.up_mask > 0 || u.mask;
      if (fx.inGas(u.x, u.z) && !masked) { u.gasT = 1.5; this.hurtCop(u, 2.2 * dt, 'gas'); }
      if (u.gasT > 0) u.gasT -= dt;
      const fire = fx.fireAt(u.x, u.z);
      if (fire) this.hurtCop(u, 7 * dt, 'fire');
      if (u.down) continue;

      let tx = u.sx, tz = u.sz, sp = u.speed, face = u.syaw;
      if (u.isChief) {
        const mv = this.ctx.move || { x: 0, z: 0 }, m = Math.min(1, Math.hypot(mv.x, mv.z));
        if (m > 0.08) { u.sx = u.x + mv.x / Math.max(m, 1e-3) * 2; u.sz = u.z + mv.z / Math.max(m, 1e-3) * 2; u.syaw = Math.atan2(mv.x, mv.z); sp = 4.2 * m; }
        else {
          u.sx = u.x; u.sz = u.z; u.syaw = s.yaw;
          // hareketsiz şef, geri itilen hattın içinde kalmasın
          const f0 = fwdOf(s.yaw), al = (u.x - s.ax) * f0.x + (u.z - s.az) * f0.z, lat = Math.abs((u.x - s.ax) * f0.z - (u.z - s.az) * f0.x);
          if (al > -3.6 && al < 0.5 && lat < 8 && !this.squad.free) { u.sx = u.x - f0.x * 1.5; u.sz = u.z - f0.z * 1.5; }
        }
      } else this.slotWorld(u);
      tx = u.sx; tz = u.sz; face = u.syaw;
      // yuvası alevin içindeyse ateşin dışına (kenarına) çekilir
      const sf = fx.fireAt(tx, tz) || fire;
      if (sf && !u.task) {
        const dx = tx - sf.x, dz = tz - sf.z, d = Math.hypot(dx, dz) || 1, r = sf.r + 0.5;
        const bx = -Math.sin(s.yaw), bz = -Math.cos(s.yaw);  // tercihen geriye
        tx = sf.x + (dx / d * 0.5 + bx * 0.5) / Math.hypot(dx / d * 0.5 + bx * 0.5, dz / d * 0.5 + bz * 0.5) * r;
        tz = sf.z + (dz / d * 0.5 + bz * 0.5) / Math.hypot(dx / d * 0.5 + bx * 0.5, dz / d * 0.5 + bz * 0.5) * r;
      }
      const t = u.task;
      if (t) {
        if (t.type === 'arrest') {
          const c = t.g.civ;
          if (t.g.phase === 'go') { tx = c.x; tz = c.z; sp = u.speed * 1.1; }
          else if (t.g.phase === 'grab') { tx = c.x + Math.sin(u.id) * 0.7; tz = c.z + Math.cos(u.id) * 0.7; sp = 2; }
          else if (t.g.phase === 'escort') { const V = this.dropPt(); tx = V[0] + Math.sin(u.id) * 0.8; tz = V[1] - 3.2 + Math.cos(u.id) * 0.5; sp = 2.6; }
          face = Math.atan2(tx - u.x, tz - u.z);
        } else if (t.type === 'drag') {
          const v = t.v;
          if (t.phase === 'go') { tx = v.x; tz = v.z; sp = u.speed * 1.15; if (Math.hypot(v.x - u.x, v.z - u.z) < 1.1) { t.phase = 'drag'; (v.dragBy ||= []).push(u); } }
          else {
            const tent = this.ctx.map.tent;
            tx = tent[0] + (v.dragBy[0] === u ? 0 : 0.8); tz = tent[1] - 3.2;
            sp = (v.dragBy.some(d => d.cls === 'medic') ? 2.9 : 1.6) * (v.dragBy.length > 1 ? 1.2 : 1);
            if (v.dragBy[0] === u && Math.hypot(tx - u.x, tz - u.z) < 1.2) {
              v.inTent = true; v.dragBy = null; v.healT = v.heavy ? 1e9 : 20;
              for (const d of this.cops) if (d.task && d.task.type === 'drag' && d.task.v === v) d.task = null;
              this.emit('inTent', { u: v });
            }
          }
          face = Math.atan2(tx - u.x, tz - u.z);
          if (t.phase === 'drag') face += Math.PI; // geri geri sürükler
        } else if (t.type === 'leave') {
          tx = this.ctx.map.van[0]; tz = this.ctx.map.van[1] - 4; sp = u.speed; face = Math.atan2(tx - u.x, tz - u.z);
        } else if (t.type === 'post') {
          const p = this.postTarget(u); tx = p.x; tz = p.z; face = p.yaw; sp = u.speed;
        } else if (t.type === 'aim') {
          tx = u.x; tz = u.z; face = Math.atan2(t.x - u.x, t.z - u.z);
          t.t -= dt;
          if (t.t <= 0) { u.task = null; t.fire(u); }
        }
      }
      const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
      let slow = (u.gasT > 0 ? 0.6 : 1) * (u.laserT > 0 ? 0.7 : 1) * (1 - (u.fat || 0) / 250);
      if (u.chargeT > 0) slow *= 1.7;
      const v = Math.min(sp * slow, d * 4);
      const nvx = d > 0.02 ? dx / d * v : 0, nvz = d > 0.02 ? dz / d * v : 0;
      const acc = this.weather.includes('rain') && !up.up_boots ? 5 : 12;
      u.vx += clamp(nvx - u.vx, -acc * dt, acc * dt); u.vz += clamp(nvz - u.vz, -acc * dt, acc * dt);
      u.x += u.vx * dt; u.z += u.vz * dt;
      const mv = Math.hypot(u.vx, u.vz);
      u.walk += mv * dt * 3.2;
      u.moving = mv;
      const walkFace = d > 0.4 && !(t && t.type === 'drag') && mv > 1.5 && (!u.front || (u.hold && d > 2.5) || u.isChief);
      u.yaw += clamp(angDiff(u.yaw, walkFace ? Math.atan2(u.vx, u.vz) : face), -6 * dt, 6 * dt);
      // hücum temas vuruşu
      if (u.chargeT > 0 && u.front) this.meleeHits(u, 1.2, 'charge');
    }
  }

  hurtCop(u, dmg, why) {
    if (u.down || u.inTent) return;
    const armor = this.ctx.career.upgrades.up_armor || 0;
    u.hp -= dmg * (1 - 0.15 * armor) * (u.dmgM || 1) * (this.spec.dmg || 1) * (u.isChief ? (this.sk('cmd3') ? 0.36 : 0.6) : 1);
    if (u.hp <= 0) {
      u.down = true; u.heavy = u.hp < -30 && !u.isChief; u.task = null; u.dragBy = null; u.chargeT = 0;
      for (const g of this.arrests) if (g.cops.includes(u)) g.cops = g.cops.filter(c => c !== u);
      if (!u.ally) this.stats.copsHurt++;
      this.emit('copDown', { u, why });
      this.moraleEv('down');
      if (this.ctx.settings.gore === 'real') this.ctx.fx.addBlood(u.x, u.z, 1.1);
      this.assignSlots();
    }
  }

  // ---------------------------------------------------- kalabalık
  updateCivs(dt) {
    const s = this.squad, fx = this.ctx.fx, map = this.ctx.map, spec = this.spec;
    const fw = fwdOf(s.yaw);
    const frontCops = this.cops.filter(c => !c.down && !c.inTent && !c.isChief);
    const objX = s.ax - fw.x * 25, objZ = s.az - fw.z * 25;
    const tens = this.tension;
    let hot = 0; for (const c of this.civs) if (c.st === ST.ORA || c.st === ST.RED) hot++;
    for (const c of this.civs) {
      if (c.st === ST.GONE) continue;
      c.idle += dt;
      if (c.stun > 0) c.stun -= dt;
      if (c.wet > 0) c.wet -= dt;
      if (c.gasT > 0) c.gasT -= dt;
      if (c.st === ST.HURT) { c.hurtT -= dt; c.vx *= 0.8; c.vz *= 0.8; if (c.hurtT <= 0) c.st = ST.GONE; continue; }
      if (c.st === ST.GRAB || c.st === ST.ESC) continue; // gözaltı grubu yönetir
      if (c.held > 0) { c.held -= dt; c.vx = c.vz = 0; }
      if (c.sit && c.st === ST.CALM) { c.vx *= 0.5; c.vz *= 0.5; c.moving = 0; continue; }

      // en yakın polis
      let nd = 1e9, nc = null;
      for (const u of frontCops) { const d = (u.x - c.x) ** 2 + (u.z - c.z) ** 2; if (d < nd) { nd = d; nc = u; } }
      nd = Math.sqrt(nd);
      const along = (c.x - s.ax) * fw.x + (c.z - s.az) * fw.z; // hattın önündeki mesafe

      // gaz / su / ateş tepkisi
      if (fx.inGas(c.x, c.z) && !c.mask) {
        c.gasT = 2.5;
        if (c.st <= ST.YEL && !c.press && Math.random() < 0.9 * dt) c.st = ST.FLEE;
        else if ((c.st === ST.ORA || c.st === ST.RED) && Math.random() < 0.45 * dt) c.st = ST.FLEE;
      }
      if (fx.fireAt(c.x, c.z) && !c.press) { c.hp -= 6 * dt; if (c.hp <= 0) this.civHurt(c, false); }

      // durum geçişleri
      if (c.prov && c.st === ST.YEL && nd < 45 && c.plan > 0) c.plan -= dt;
      if (!c.press && c.st <= ST.YEL) {
        const near = nd < 8 ? 2.5 : 1;
        if (c.st === ST.CALM && Math.random() < 0.02 * c.aggr * (0.5 + tens / 30) * near * dt) c.st = ST.YEL;
        else if (c.st === ST.YEL) {
          if (!c.prov && Math.random() < 0.015 * (1 - tens / 100) * dt) c.st = ST.CALM;
          else if (nd < 24 && !c.leader && !c.build && ((c.prov && c.plan <= 0) || ((c.prov || (c.aggr > 0.45 && hot < spec.hotCap)) && Math.random() < 0.05 * c.aggr * (0.4 + tens / 40) * dt * (c.prov ? 3 : 1)))) {
            c.plan = rnd(8, 20); hot++;
            c.st = ST.ORA; c.windT = rnd(1.3, 2.3);
            const r = Math.random();
            c.item = c.laser ? null : (spec.molotov && r < 0.11 ? 'molotov' : spec.fireworks && r < 0.22 ? 'firework' : 'stone');
            c.rush = !c.laser && c.prov && Math.random() < 0.25;
          }
        }
      }
      if (c.st === ST.FLEE && c.gasT <= 0 && c.wet <= 0 && Math.random() < 0.25 * dt) c.st = c.prov ? ST.YEL : (Math.random() < 0.4 ? ST.LEAVE : ST.CALM);
      if (this.mission === 'clear' && c.z > map.clearZ + 3 && c.st <= ST.YEL && Math.random() < 0.3 * dt) c.st = ST.LEAVE;

      // hedef seçimi
      let gx = c.x, gz = c.z, spd = 1.1;
      if (c.pi < c.path.length) {
        const p = c.path[c.pi];
        gx = p[0]; gz = p[1]; spd = 1.9;
        if (Math.hypot(p[0] - c.x, p[1] - c.z) < 3) c.pi++;
      } else if (c.loot && c.st === ST.RED) {
        const g = this.lootGoal(c, dt); gx = g.gx; gz = g.gz; spd = g.spd;
      } else if (c.st === ST.FLEE || c.st === ST.LEAVE) {
        gx = c.x + (c.x - s.ax); gz = c.z + (c.z - s.az);
        if (c.path.length) { gx = c.home[0]; gz = c.home[1]; }
        spd = c.st === ST.FLEE ? 3.4 : 1.4;
        if (Math.hypot(c.x - c.home[0], c.z - c.home[1]) < 4 || Math.hypot(c.x - s.ax, c.z - s.az) > 75) c.st = ST.GONE;
      } else if (c.press) {
        gx = s.ax + fw.x * 6 + Math.sin(c.id + this.time * 0.1) * 6; gz = s.az + fw.z * 6 + Math.cos(c.id * 1.7) * 2;
        spd = 1.2;
      } else if (c.build && c.st <= ST.YEL) {
        const b = c.build, k = Math.sin(c.id * 1.7) * 0.45;
        gx = b.x + Math.cos(b.yaw) * b.len * k + Math.sin(b.yaw) * 1.2; gz = b.z - Math.sin(b.yaw) * b.len * k + Math.cos(b.yaw) * 1.2; spd = 2.0;
      } else if (c.st === ST.CALM && !c.prov && nc && (nd < 2.8 || (this.mission === 'clear' && along > -4 && along < 9))) {
        gx = c.x + fw.x * 4 + (c.x - nc.x) * 0.3; gz = c.z + fw.z * 4 + (c.z - nc.z) * 0.3; spd = 1.4;
        if (Math.random() < (this.mission === 'clear' ? (along < 1 ? 0.6 : 0.15) : 0.03) * dt) c.st = ST.LEAVE;
      } else if (c.st === ST.CALM) {
        if (this.mission === 'clear') { gx = c.x + Math.sin(c.idle * 0.3 + c.id) * 0.5; gz = c.z; spd = 0.4; }
        else if (along > 3.2 + (c.id % 5)) { gx = objX; gz = objZ; spd = 1.5; }
        else { gx = c.x + Math.sin(c.idle * 0.4 + c.id) * 0.6; gz = c.z + Math.cos(c.idle * 0.3 + c.id) * 0.6; spd = 0.3; }
      } else if (c.st === ST.YEL) {
        if (this.mission === 'clear') {
          if (nc && nd < 16) { gx = nc.x; gz = nc.z; } spd = 1.3;
          // kalkanlar üstüne yürüyünce sarılar da yavaş yavaş dağılır
          if (!c.prov && nd < 2.6 && Math.random() < (0.07 + (s.advT > 0 ? 0.25 : 0)) * dt) c.st = ST.LEAVE;
        }
        else if (c.aggr > 0.78 || c.prov) { gx = objX; gz = objZ; spd = 1.5; }
        else if (nc) { gx = nc.x; gz = nc.z; spd = 1.3; }
      } else if (c.st === ST.ORA || c.st === ST.RED) {
        if (c.rush && nc) { gx = nc.x; gz = nc.z; spd = 2.8; }
        else if (nc) {
          const want = c.laser ? 13 : 10;
          if (nd < want - 3) { gx = c.x + (c.x - nc.x); gz = c.z + (c.z - nc.z); spd = 2.2; }
          else if (nd > want + 4) { gx = nc.x; gz = nc.z; spd = 1.8; }
          else { gx = c.x; gz = c.z; spd = 0; }
        }
        if (c.st === ST.ORA) {
          c.windT -= dt;
          spd *= 0.3;
          if (c.windT <= 0 && nc) { this.civAttack(c, nc, nd); c.st = ST.RED; c.cool = rnd(2.5, 4.5); }
        } else {
          c.cool -= dt;
          if (c.cool <= 0 && nc && nd < 22) {
            if (c.throws >= 2 && Math.random() < 0.3 && tens < 60 && !c.prov) { c.st = ST.YEL; c.item = null; }
            else { c.st = ST.ORA; c.windT = rnd(0.9, 1.6); const r = Math.random(); c.item = c.laser ? null : (spec.molotov && r < 0.11 ? 'molotov' : spec.fireworks && r < 0.22 ? 'firework' : 'stone'); }
          }
          // koşucu provokatör: kalkana vurur
          if (c.rush && nc && nd < 1.0 && c.cool < 2) { this.copHitMelee(nc, c); c.cool = 3; c.rush = Math.random() < 0.5; }
        }
      }
      if (c.lane && (c.st <= ST.YEL || c.pi < c.path.length) && !c.press) {
        // kalabalık caddeye yayılsın: hedefe dik yönde kişisel şerit
        const ddx = gx - c.x, ddz = gz - c.z, dl = Math.hypot(ddx, ddz);
        if (dl > 4) {
          const w = this.laneWidth(c.x, c.z);
          gx += -ddz / dl * c.lane * w; gz += ddx / dl * c.lane * w;
        }
      }
      if (c.stun > 0 || c.held > 0) spd = 0;
      if (c.gasT > 0 && c.st !== ST.FLEE) spd *= 0.5;
      if (c.wet > 0) spd *= 0.7;
      const dx = gx - c.x, dz = gz - c.z, d = Math.hypot(dx, dz);
      const tvx = d > 0.05 ? dx / d * Math.min(spd, d * 2) : 0, tvz = d > 0.05 ? dz / d * Math.min(spd, d * 2) : 0;
      const acc = c.stun > 0 ? 3 : 6;
      c.vx += clamp(tvx - c.vx, -acc * dt, acc * dt); c.vz += clamp(tvz - c.vz, -acc * dt, acc * dt);
      c.x += c.vx * dt; c.z += c.vz * dt;
      const mv = Math.hypot(c.vx, c.vz);
      c.walk += mv * dt * 3.4; c.moving = mv;
      let face = mv > 0.3 ? Math.atan2(c.vx, c.vz) : (nc ? Math.atan2(nc.x - c.x, nc.z - c.z) : c.yaw);
      if ((c.st === ST.ORA || c.st === ST.RED) && nc && spd === 0) face = Math.atan2(nc.x - c.x, nc.z - c.z);
      if (c.st === ST.FLEE && mv > 0.3) face = Math.atan2(c.vx, c.vz);
      c.yaw += clamp(angDiff(c.yaw, face), -5 * dt, 5 * dt);
      // kırmızılaşma rengi
      const k = c.st === ST.RED ? 0.7 : c.st === ST.ORA ? 0.35 : 0;
      c.col.torso.copy(c.baseShirt).lerp(RED_C, k);
      c.col.shirt = c.col.torso;
    }
    // ölü kayıtları ara sıra temizle
    if (this.civs.length > 400) this.civs = this.civs.filter(c => c.st !== ST.GONE);
  }

  civAttack(c, target, dist) {
    const fx = this.ctx.fx;
    c.throws++;
    c.animT = 0.4; c.throwT = this.time;
    if (c.laser) {
      fx.laser(c.x, c.z, target.x, 1.7, target.z);
      target.laserT = 2.5;
      this.addTension(0.5, 'throws');
      return;
    }
    if (c.rush) return;
    const item = c.item || 'stone';
    if (target.cls === 'shield' && !target.task) target.raiseT = 1.2;
    for (const o of this.cops) if (o !== target && o.cls === 'shield' && !o.task && !o.down && Math.hypot(o.x - target.x, o.z - target.z) < 1.8 && Math.random() < 0.6) o.raiseT = 1.0;
    this.throwLog.push(this.time);
    if (item === 'molotov') this.call('molotov', 8);
    const err = 1.2 + dist * 0.06;
    const to = { x: target.x + target.vx * 0.6 + rnd(-err, err), y: 1.0, z: target.z + target.vz * 0.6 + rnd(-err, err) };
    const from = { x: c.x, y: 1.9, z: c.z };
    this.addTension(item === 'molotov' ? 2 : 0.6, item === 'molotov' ? 'molotov' : 'throws');
    this.emit('throw', { item, c });
    if (item === 'firework') {
      fx.throwObj('firework', from, { ...to, y: 1.4 }, 22, 0.05, (x, z) => this.impact('firework', x, z, from));
    } else {
      fx.throwObj(item, from, to, 13, 0.28, (x, z) => this.impact(item, x, z, from));
    }
    c.item = null;
  }

  impact(item, x, z, from) {
    const fx = this.ctx.fx, up = this.ctx.career.upgrades, f = this.fdef;
    let best = null, bd = 0.9;
    for (const u of this.cops) {
      if (u.down || u.inTent) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bd) { bd = d; best = u; }
    }
    if (item === 'molotov') this.emit('sfx', { k: 'glass', x, z });
    if (item === 'molotov' && !best) fx.addFire(x, z, 2.2, 6.5);
    if (!best) { if (item === 'stone') this.emit('sfx', { k: 'stone', x, z }); if (item === 'firework') fx.sparks(x, 0.5, z, 14, [1, 0.6, 0.3]); return; }
    // kalkan engeli
    const incoming = Math.atan2(from.x - best.x, from.z - best.z);
    const facing = Math.abs(angDiff(best.yaw, incoming)) < 1.0;
    const posted = best.task && best.task.type === 'post';
    const hasShield = best.cls === 'shield' && (!best.task || posted);
    let block = 0;
    const lvl = up.up_shield || 0;
    if (hasShield && facing && !best.up) block = (0.6 + 0.12 * lvl + (best.blk || 0)) * f.front;
    else if (hasShield && best.up) block = f.top;
    else if (f.id === 'turtle' && !best.task) block = 0.85;
    else {
      // önündeki kalkanlı komşular üstü kısmen korur
      const fw = fwdOf(this.squad.yaw);
      const cover = this.cops.some(o => o !== best && o.cls === 'shield' && !o.down && !o.task && Math.hypot(o.x - best.x, o.z - best.z) < 1.6 && ((o.x - best.x) * fw.x + (o.z - best.z) * fw.z) > 0.3);
      block = cover ? f.top + 0.25 : f.top * 0.5;
    }
    if (hasShield && best.raiseT > 0) block = Math.max(block, 0.68 + 0.05 * lvl);
    if (this.wallT > 0) block += 0.2;
    if (best.laserT > 0) block *= 0.5;
    block *= 1 - (best.fat || 0) / 300;
    const blocked = Math.random() < block;
    if (item === 'molotov') {
      if (blocked) {
        // kalkana çarpan şişe kalkanın önünde yanar (küçük, kısa)
        const dx = from.x - best.x, dz = from.z - best.z, d = Math.hypot(dx, dz) || 1;
        fx.addFire(best.x + dx / d * 1.6, best.z + dz / d * 1.6, 1.5, 4.5);
      } else fx.addFire(x, z, 2.0, 5.5);
    }
    if (blocked) {
      fx.sparks(best.x + Math.sin(best.yaw) * 0.5, 1.3, best.z + Math.cos(best.yaw) * 0.5, 5);
      this.emit('sfx', { k: 'block', x, z });
      return;
    }
    const dmg = item === 'stone' ? rnd(10, 16) : item === 'firework' ? 8 : 12;
    this.hurtCop(best, dmg, item);
    best.animT = 0.3; best.anim = 'hit';
    fx.sparks(best.x, 1.6, best.z, 3, [0.8, 0.8, 0.8]);
    this.emit('sfx', { k: 'hit', x, z });
  }

  copHitMelee(u, c) {
    c.atkT = this.time;
    if (u.cls === 'shield' && Math.random() < (0.65 + (u.blk || 0)) * this.fdef.front) { this.emit('sfx', { k: 'block' }); return; }
    this.hurtCop(u, 7, 'melee');
  }

  civHurt(c, byPolice) {
    if (c.st === ST.HURT || c.st === ST.GONE) return;
    c.st = ST.HURT; c.hurtT = 22; c.stun = 0;
    this.stats.civHurt++;
    this.addTension(byPolice ? 3 : 1, byPolice ? 'civHurt' : 'civHurtX');
    if (this.ctx.settings.gore === 'real') this.ctx.fx.addBlood(c.x, c.z, 1);
    for (const g of this.arrests) if (g.civ === c) g.phase = 'abort';
  }

  // polis gücü bir göstericiye uygulanınca: tansiyon + basın/yanlış müdahale cezaları
  forceOn(c, kind, dmg, knock, dirx, dirz, stun) {
    if (c.st === ST.GONE || c.st === ST.HURT || c.st === ST.GRAB || c.st === ST.ESC) return;
    const fx = this.ctx.fx;
    c.vx += dirx * knock; c.vz += dirz * knock;
    c.stun = Math.max(c.stun, stun || 0);
    c.hp -= dmg;
    if (c.press) {
      this.stats.press++; this.addTension(kind === 'rubber' ? 25 : 10, 'press');
      this.emit('pressHit', { c });
    } else if (c.st === ST.CALM) {
      this.stats.wrongful++;
      this.addTension(kind === 'rubber' ? 14 : kind === 'charge' ? 1.2 : 2.5, 'wrongful');
      if (c.sit) this.addTension(6, 'sitForce');
      if (Math.random() < 0.15) this.emit('wrongHit', { c });
    } else if (c.st === ST.YEL) this.addTension(kind === 'rubber' ? 8 : 0.6, 'force');
    if (dmg > 0 && this.ctx.settings.gore === 'real' && Math.random() < 0.35) fx.addBlood(c.x, c.z, 0.5);
    if (c.hp <= 0) this.civHurt(c, true);
    else if (c.st <= ST.YEL && !c.press && Math.random() < 0.5) c.st = ST.FLEE;
  }

  meleeHits(u, reach, kind) {
    const fw = fwdOf(u.yaw), f = this.fdef;
    const up = this.ctx.career.upgrades;
    for (const c of this.civs) {
      if (c.st >= ST.HURT) continue;
      const dx = c.x - u.x, dz = c.z - u.z, d = Math.hypot(dx, dz);
      if (d > reach || d < 0.01) continue;
      if ((dx * fw.x + dz * fw.z) / d < 0.3) continue;
      if (kind === 'charge') {
        if (c.knockId === this.chargeId) continue;
        c.knockId = this.chargeId;
        const p = 3.6 * f.push * this.ctx.country.chargeMul * (u.cls === 'horse' ? 1.8 : 1) * (u.pw || 1);
        this.forceOn(c, 'charge', 10, p, dx / d, dz / d, Math.random() < 0.5 ? 1.2 : 0.4);
        this.ctx.fx.dust(c.x, c.z, 2);
      } else {
        const p = 3.2 * (1 + 0.25 * (up.up_baton || 0)) * (u.pw || 1);
        this.forceOn(c, 'baton', 18, p, dx / d, dz / d, 0.6);
        return true;
      }
    }
    return false;
  }

  separate() {
    // ızgara tabanlı itişme (polis ağır, gösterici hafif)
    const cell = 1.6, grid = new Map();
    const all = [];
    const f = this.fdef, ctry = this.ctx.country;
    const copMass = 5 * f.hold * ctry.holdMul * (this.wallT > 0 ? 40 : 1);
    for (const u of this.cops) if (!u.inTent) { u._r = u.cls === 'horse' ? 0.65 : u.cls === 'k9' ? 0.25 : 0.34; u._m = u.down ? 2 : u.task && u.task.type !== 'post' ? 3 : (u.cls === 'horse' ? copMass * 2.5 : copMass) * this.copMassMul(u) * (u.massM || 1); u._c = 1; all.push(u); }
    for (const c of this.civs) if (c.st !== ST.GONE) { c._r = 0.27; c._m = c.st === ST.GRAB || c.st === ST.ESC ? 50 : c.st === ST.YEL ? 1.3 : 1; c._c = 0; all.push(c); }
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      const k = ((a.x / cell) | 0) * 7919 + ((a.z / cell) | 0);
      let arr = grid.get(k); if (!arr) grid.set(k, arr = []); arr.push(i);
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < all.length; i++) {
        const a = all[i];
        const cx = (a.x / cell) | 0, cz = (a.z / cell) | 0;
        for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
          const arr = grid.get((cx + ox) * 7919 + (cz + oz));
          if (!arr) continue;
          for (const j of arr) {
            if (j <= i) continue;
            const b = all[j];
            if (a._c && b._c && (a.down || b.down)) continue;
            if ((a.st === ST.HURT) || (b.st === ST.HURT)) continue;
            const dx = b.x - a.x, dz = b.z - a.z;
            let rr = a._r + b._r;
            if (a._c !== b._c) { const cop = a._c ? a : b; if (cop.cls === 'shield' && !cop.down && (!cop.task || cop.task.type === 'post')) rr += 0.2 * this.spacing / 0.78; }
            const d2 = dx * dx + dz * dz;
            if (d2 >= rr * rr || d2 < 1e-6) continue;
            const d = Math.sqrt(d2), ov = rr - d;
            const soft = a._c === b._c ? 0.5 : 1;
            const wa = b._m / (a._m + b._m), wb = a._m / (a._m + b._m);
            a.x -= dx / d * ov * wa * soft; a.z -= dz / d * ov * wa * soft;
            b.x += dx / d * ov * wb * soft; b.z += dz / d * ov * wb * soft;
          }
        }
      }
    }
  }

  // Kapalı kalkan hattının içinden yürünemez: ancak gerçek boşluklardan (≥1.9 m) ya da uçlardan geçilir.
  lineWall() {
    const s = this.squad, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const loc = o => { const dx = o.x - s.ax, dz = o.z - s.az; return { x: dx * cs - dz * sn, z: dx * sn + dz * cs }; };
    // hattın gerçek şekli: öndeki kalkanlıların (görevsiz) yerel konumları, yana göre sıralı
    const pts = [];
    for (const u of this.cops) {
      if (!u.front || u.down || u.inTent || u.task || u.isChief || u.hold) continue;
      const l = loc(u); if (l.z > -4.5 && l.z < 2) pts.push(l);
    }
    if (pts.length < 2) { for (const c of this.civs) c.plz = undefined; return; }
    pts.sort((a, b) => a.x - b.x);
    const x0 = pts[0].x, xN = pts[pts.length - 1].x;
    const lineZ = x => {
      if (x <= x0) return pts[0].z; if (x >= xN) return pts[pts.length - 1].z;
      let i = 1; while (pts[i].x < x) i++;
      const a = pts[i - 1], b = pts[i], k = (x - a.x) / Math.max(1e-3, b.x - a.x);
      return Math.max(a.z, b.z) - 0 * k; // iki sıra varsa öndekini esas al
    };
    // hattın uçlarıyla duvar/bariyer arasındaki boşluk (dar ise orası da kapalı sayılır)
    const W = this.ctx.world;
    const free = (p, dir) => {
      let d = 0;
      while (d < 3) {
        const lx = p.x + dir * (d + 0.3), wx = s.ax + lx * cs + p.z * sn, wz = s.az - lx * sn + p.z * cs;
        if (!W.inWalk(wx, wz, 0.2) || this.barriers.some(b => Math.abs(b.x - wx) < 1.3 && Math.abs(b.z - wz) < 0.8)) break;
        d += 0.3;
      }
      return d;
    };
    const endL = x0 - (free(pts[0], -1) < 1.3 ? 3.5 : 0.5), endR = xN + (free(pts[pts.length - 1], 1) < 1.3 ? 3.5 : 0.5);
    for (const c of this.civs) {
      if (c.st > ST.RED || c.press) { c.plz = undefined; continue; }
      const l = loc(c), lz0 = lineZ(l.x), rel = l.z - lz0;
      if (c.plz !== undefined && c.plz >= -0.1 && rel < -0.1 && rel > -1.8 && l.x > endL && l.x < endR) {
        let lo = l.x < x0 ? endL - 10 : -1e9, hi = l.x > xN ? endR + 10 : 1e9;
        for (const p of pts) { if (p.x <= l.x) lo = p.x; else { hi = p.x; break; } }
        const blocked = l.x < x0 || l.x > xN || (hi - lo < 1.9) || l.x - lo < 0.55 || hi - l.x < 0.55;
        if (blocked) {
          const z = lz0 + 0.3;
          c.x = s.ax + l.x * cs + z * sn; c.z = s.az - l.x * sn + z * cs;
          c.vx *= 0.3; c.vz *= 0.3;
          c.plz = 0.3; continue;
        }
      }
      c.plz = rel;
    }
  }

  barrierCollide(c) {
    for (const b of this.barriers) {
      const cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
      const lx = (c.x - b.x) * cs - (c.z - b.z) * sn, lz = (c.x - b.x) * sn + (c.z - b.z) * cs;
      const hl = b.hl || 1.25, hd = b.hd || 0.4;
      if (Math.abs(lx) < hl && Math.abs(lz) < hd + 0.12) {
        // yüklenen (sarı/turuncu/kırmızı) göstericiler sayılır: eşiği aşarsa barikat devrilir
        if (c.st >= ST.YEL && c.st <= ST.RED && !c.press) { b.n++; b.lastSide = lz >= 0 ? -1 : 1; }
        if (Math.abs(lz) < hd) {
          const pz = lz >= 0 ? hd : -hd;
          c.x = b.x + lx * cs + pz * sn; c.z = b.z - lx * sn + pz * cs;
        }
        if (c.st === ST.ORA || c.st === ST.RED) b.hp -= (c.st === ST.RED ? 9 : 3) * (1 / 60);
      }
    }
  }

  checkBreach() {
    const map = this.ctx.map;
    if (this.mission === 'clear') return;
    for (const c of this.civs) {
      if (c.st > ST.RED || c.press) continue;
      if (c.z < map.defendZ) {
        c.st = ST.GONE;
        this.breach++; this.stats.breaches++;
        this.emit('breach', { n: this.breach });
        this.moraleEv('breach');
        { const s = this.squad, lx = (c.x - s.ax) * Math.cos(s.yaw) - (c.z - s.az) * Math.sin(s.yaw); this.call(lx > 0 ? 'flankL' : 'flankR', 10); }
      }
    }
  }

  // ---------------------------------------------------- gözaltı
  arrest(c, n, pool) {
    if (!c || c.st === ST.GONE) return 'none';
    if (c.press) return 'press';
    if (c.st !== ST.ORA && c.st !== ST.RED && !c.leader && !(c.sit && c.st === ST.CALM) && !(pool && c.prov && c.revealed)) return 'notRed';
    if (c.sit) this.addTension(1.5, 'sitArrest');
    if (this.arrests.some(g => g.civ === c && g.phase !== 'abort')) return 'already';
    const av = pool ? pool.slice() : this.available(null, true);
    if (!av.length) return 'noUnits';
    // en yakınları seç (gözaltı timi önce)
    av.sort((a, b) => {
      const pa = a.cls === 'arrest' || a.cls === 'k9' ? 0 : a.cls === 'shield' || a.cls === 'horse' ? 2 : 1;
      const pb = b.cls === 'arrest' || b.cls === 'k9' ? 0 : b.cls === 'shield' || b.cls === 'horse' ? 2 : 1;
      if (pa !== pb) return pa - pb;
      return Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z);
    });
    const team = av.slice(0, n);
    const g = { civ: c, cops: team, phase: 'go', t: 0, n };
    for (const u of team) u.task = { type: 'arrest', g };
    this.arrests.push(g);
    c.marked = true;
    this.assignSlots();
    this.emit('voice', { k: 'arrest' });
    return 'ok';
  }

  updateArrests(dt) {
    const map = this.ctx.map;
    for (let i = this.arrests.length - 1; i >= 0; i--) {
      const g = this.arrests[i], c = g.civ;
      g.cops = g.cops.filter(u => !u.down && u.task && u.task.g === g);
      if (!g.cops.length || c.st === ST.GONE || c.st === ST.HURT) g.phase = g.phase === 'escort' && c.st === ST.ESC ? 'abort' : 'abort';
      if (g.phase === 'abort') {
        for (const u of g.cops) if (u.task && u.task.g === g) u.task = null;
        if (c.st === ST.GRAB || c.st === ST.ESC) c.st = ST.FLEE;
        c.marked = false;
        this.arrests.splice(i, 1); this.assignSlots();
        continue;
      }
      if (g.phase === 'go') {
        // hedef kaçmaya çalışır
        const lead = g.cops.reduce((m, u) => Math.min(m, Math.hypot(u.x - c.x, u.z - c.z)), 1e9);
        if (lead < 5 && c.stun <= 0 && c.held <= 0 && c.st !== ST.GRAB && (g.run = (g.run || 0) + dt) < 3.5) {
          const u0 = g.cops[0];
          const dx = c.x - u0.x, dz = c.z - u0.z, d = Math.hypot(dx, dz) || 1;
          const sp = 2.7 * (c.wet > 0 ? 0.6 : 1) * (c.gasT > 0 ? 0.6 : 1);
          c.vx = dx / d * sp; c.vz = dz / d * sp;
        }
        const dog = g.cops.find(u => u.cls === 'k9');
        if (dog && Math.hypot(dog.x - c.x, dog.z - c.z) < 1.0) c.held = 1.0;
        const close = g.cops.filter(u => Math.hypot(u.x - c.x, u.z - c.z) < 1.35);
        if (close.length >= Math.max(1, Math.ceil(g.n / 2)) || (dog && close.length >= 1 && c.held > 0)) {
          g.phase = 'grab'; c.st = ST.GRAB; c.vx = c.vz = 0;
          const power = g.cops.reduce((s, u) => s + (u.cls === 'arrest' ? 2 : u.cls === 'k9' ? 1.5 : 1) * (u.arrM || 1), 0) * (this.ctx.country.arrestMul || 1);
          g.t = 2.6 * (c.prov ? 1.4 : 1) / power;
        }
        // uzun kovalamaca ya da çok uzağa kaçtıysa bırak
        g.chase = (g.chase || 0) + dt;
        if (g.chase > 16 || lead > 45) g.phase = 'abort';
      } else if (g.phase === 'grab') {
        g.t -= dt;
        // kurtarma girişimi
        let rescuers = 0;
        for (const o of this.civs) if ((o.st === ST.YEL || o.st === ST.RED) && Math.abs(o.x - c.x) < 2.5 && Math.abs(o.z - c.z) < 2.5) rescuers++;
        if (rescuers > g.cops.length * 2.2 && Math.random() < 0.35 * dt) {
          this.emit('toast', { k: 'rescued' });
          for (const u of g.cops) this.hurtCop(u, 8, 'melee');
          g.phase = 'abort'; continue;
        }
        if (g.t <= 0) { g.phase = 'escort'; c.st = ST.ESC; this.emit('sfx', { k: 'cuff' }); }
      } else if (g.phase === 'escort') {
        const L = g.cops[0];
        const dx = L.x - c.x, dz = L.z - c.z, d = Math.hypot(dx, dz);
        if (d > 0.8) { c.x += dx / d * (d - 0.8); c.z += dz / d * (d - 0.8); }
        c.yaw = Math.atan2(dx, dz); c.walk += dt * 6; c.moving = 2;
        const V = this.dropPt();
        if (Math.hypot(c.x - V[0], c.z - (V[1] - 3)) < 2.4) {
          const rank = g.cops.reduce((s, u) => s + (u.o.rank || 0), 0) / g.cops.length;
          const pay = Math.round((c.prov ? 50 : c.throws > 1 ? 40 : 30) * (1 + 0.1 * rank) * (this.sk('log2') ? 1.2 : 1));
          if (c.wanted && this.op && this.op.c === c) this.op.caught = true;
          this.stats.arrests++; this.stats.money += pay;
          for (const u of g.cops) { u.o.xp = (u.o.xp || 0) + 1; u.task = null; }
          c.st = ST.GONE;
          this.emit('delivered', { pay, c });
          if (c.leader) this.leaderOut(c);
          this.moraleEv('arrest');
          this.arrests.splice(i, 1); this.assignSlots();
        }
      }
    }
  }

  // ---------------------------------------------------- yaralı taşıma (R)
  rescue(v) {
    if (!v) v = this.cops.filter(u => u.down && !u.inTent && !(u.dragBy && u.dragBy.length) && !this.cops.some(d => d.task && d.task.v === u))
      .sort((a, b) => Math.hypot(a.x - this.squad.ax, a.z - this.squad.az) - Math.hypot(b.x - this.squad.ax, b.z - this.squad.az))[0];
    if (!v || !v.down || v.inTent) return 'none';
    if (this.cops.some(d => d.task && d.task.type === 'drag' && d.task.v === v)) return 'already';
    const av = this.available(['medic', 'arrest', 'gas', 'k9', 'shield', 'horse'], true).filter(u => u.cls !== 'k9' && u.cls !== 'horse');
    if (!av.length) return 'noUnits';
    const medics = av.filter(u => u.cls === 'medic').sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z));
    const others = av.filter(u => u.cls !== 'medic').sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z));
    const team = [...medics, ...others].slice(0, 2);
    for (const u of team) u.task = { type: 'drag', v, phase: 'go' };
    this.assignSlots();
    this.emit('voice', { k: 'medic' });
    return 'ok';
  }

  // ---------------------------------------------------- komutlar
  setFormation(id) {
    return this.command(() => {
      if (this.squad.fid === id) return true;
      this.squad.fid = id; this.assignSlots();
      if (!this.stats.formsUsed.includes(id)) this.stats.formsUsed.push(id);
      this.emit('voice', { k: id });
      return true;
    });
  }
  advance() { return this.command(() => { if (!this.cool('adv', 1.2)) return false; this.squad.advT = 1; this.squad.advD = 3; this.emit('voice', { k: 'advance' }); return true; }); }
  retreat() { return this.command(() => { if (!this.cool('ret', 1.2)) return false; this.squad.advT = 1; this.squad.advD = -4; this.addTension(-2.5, 'space'); this.emit('voice', { k: 'retreat' }); return true; }); }
  charge() {
    return this.command(() => {
      if (!this.cool('charge', 9 / this.ctx.country.chargeMul)) return false;
      this.chargeId++;
      for (const u of this.cops) if (u.front && !u.down && !u.inTent && !u.task) u.chargeT = 0.9;
      this.squad.advT = 0.9; this.squad.advD = 2.2;
      this.emit('voice', { k: 'charge' });
      this.emit('sfx', { k: 'charge' });
      return true;
    });
  }
  baton() {
    if (!this.cool('baton', 3.5)) return false;
    let any = false;
    for (const u of this.cops) {
      if (u.down || u.inTent || u.task || u.isChief || u.cls === 'k9') continue;
      u.anim = 'strike'; u.animT = 0.35;
      if (this.meleeHits(u, 1.45, 'baton')) any = true;
    }
    this.emit('sfx', { k: any ? 'baton' : 'swing' });
    return true;
  }
  bang() {
    return this.command(() => {
      if (!this.cool('bang', 6)) return false;
      const s = this.squad, fw = fwdOf(s.yaw);
      for (const u of this.cops) if (u.cls === 'shield' && !u.down && !u.task) { u.anim = 'bang'; u.animT = 1.6; }
      for (const c of this.civs) {
        if (c.st > ST.RED || c.press) continue;
        const dx = c.x - s.ax, dz = c.z - s.az, along = dx * fw.x + dz * fw.z;
        if (along < 0 || along > 13 || Math.hypot(dx, dz) > 16) continue;
        c.vx += fw.x * 1.8; c.vz += fw.z * 1.8;
        if (c.st === ST.YEL && Math.random() < 0.35) c.st = ST.CALM;
        else if (c.st === ST.ORA && Math.random() < 0.15) { c.st = ST.YEL; c.item = null; }
      }
      this.addTension(1, 'bang');
      this.emit('voice', { k: 'bang' }); this.emit('sfx', { k: 'bang' });
      return true;
    });
  }
  megaphone() {
    return this.command(() => {
      if (!this.cool('mega', 25)) return false;
      const s = this.chief, lvl = this.ctx.career.upgrades.up_chief || 0, R = 30 + lvl * 6;
      this.chief.anim = 'mega'; this.chief.animT = 4;
      const dia = this.sk('mor2');
      this.tension = clamp(this.tension - (dia ? 18 : 12), 0, 100);
      this.tensionLog(-(dia ? 18 : 12), 'megaphone');
      this.sitMegaphone();
      for (const c of this.civs) {
        if (c.press || c.loot || c.sit || c.leader || Math.hypot(c.x - s.x, c.z - s.z) > R) continue;
        if (c.st === ST.CALM && Math.random() < (dia ? 0.55 : 0.4)) c.st = ST.LEAVE;
        else if (c.st === ST.YEL && Math.random() < (dia ? 0.32 : 0.2)) c.st = ST.CALM;
      }
      this.emit('voice', { k: 'announce' });
      return true;
    });
  }
  wall() {
    if (this.ctx.country.special !== 'wall') return false;
    return this.command(() => { if (!this.cool('wall', 30)) return false; this.wallT = 8; this.emit('voice', { k: 'hold' }); this.emit('toast', { k: 'shieldWall' }); return true; });
  }
  gasAt(x, z) {
    const sup = this.ctx.career.supply;
    if (sup.gas <= 0) return 'noAmmo';
    const g = this.available(['gas']).find(u => u.cls === 'gas');
    if (!g) return 'noUnits';
    if (!this.cool('gas', 2)) return 'cooldown';
    sup.gas--;
    const d = Math.hypot(x - g.x, z - g.z), mx = 32;
    if (d > mx) { x = g.x + (x - g.x) / d * mx; z = g.z + (z - g.z) / d * mx; }
    g.task = { type: 'aim', x, z, t: 0.5, fire: (u) => {
      this.ctx.fx.throwObj('canister', { x: u.x, y: 1.8, z: u.z }, { x, y: 0.1, z }, 20, 0.22, (lx, lz) => {
        this.ctx.fx.addGas(lx, lz, 5 * this.ctx.country.gasMul);
        let calm = 0, n = 0;
        for (const c of this.civs) if (c.st <= ST.RED && Math.hypot(c.x - lx, c.z - lz) < 6) { n++; if (c.st <= ST.YEL) calm++; }
        // her kutu gerilimi artırır; sakinlere/sarılara düşerse çok daha fazla
        this.addTension(3 + Math.min(9, calm * 1.1 + (n - calm) * 0.25), n && calm / n >= 0.5 ? 'gasCalm' : 'gas');
        this.emit('sfx', { k: 'gasPop', x: lx, z: lz });
      });
      this.emit('sfx', { k: 'launch' });
    } };
    g.anim = 'throw'; g.animT = 0.8;
    this.emit('voice', { k: 'gas' });
    return 'ok';
  }
  rubberAt(c) {
    const sup = this.ctx.career.supply;
    if (sup.rubber <= 0) return 'noAmmo';
    if (!c || c.st >= ST.HURT) return 'none';
    const g = this.available(['gas']).find(u => u.cls === 'gas');
    if (!g) return 'noUnits';
    if (!this.cool('rubber', 1.2)) return 'cooldown';
    sup.rubber--;
    g.task = { type: 'aim', x: c.x, z: c.z, t: 0.45, fire: (u) => {
      const from = { x: u.x + Math.sin(u.yaw) * 0.5, y: 1.4, z: u.z + Math.cos(u.yaw) * 0.5 };
      this.ctx.fx.throwObj('rubber', from, { x: c.x, y: 1.2, z: c.z }, 70, 0, () => {
        if (Math.random() < 0.85 && c.st < ST.HURT) {
          const d = Math.hypot(c.x - u.x, c.z - u.z) || 1;
          this.forceOn(c, 'rubber', 40, 2.5, (c.x - u.x) / d, (c.z - u.z) / d, 3.5);
          this.addTension(c.st === ST.RED || c.st === ST.ORA ? 4 : 1.5, 'rubber');
        }
      });
      this.emit('sfx', { k: 'shot' });
    } };
    g.anim = 'aim'; g.animT = 0.6;
    this.emit('voice', { k: 'rubber' });
    return 'ok';
  }
  drone() {
    const sup = this.ctx.career.supply;
    if (sup.drone <= 0) return 'noAmmo';
    if (this.droneT > 0) return 'cooldown';
    sup.drone--; this.droneT = 25;
    for (const c of this.civs) if (c.prov) c.revealed = true;
    this.emit('sfx', { k: 'drone' });
    return 'ok';
  }
  setWater(aim) {
    const t = this.toma;
    if (t.off) return 'none';
    if (!aim) { t.spray = false; return 'ok'; }
    if (this.ctx.career.supply.water <= 0) { t.spray = false; return 'noAmmo'; }
    if (!t.spray) this.emit('voice', { k: 'water' });
    t.aim = aim; t.spray = true;
    return 'ok';
  }

  updateToma(dt) {
    const t = this.toma, s = this.squad, fx = this.ctx.fx, sup = this.ctx.career.supply;
    void s;
    if (t.off) return;
    this.driveToma(dt);
    if (t.spray && t.aim) {
      const gy = Math.atan2(t.aim.x - t.x, t.aim.z - t.z);
      t.gun += clamp(angDiff(t.gun, gy - t.yaw), -2.5 * dt, 2.5 * dt);
      sup.water = Math.max(0, sup.water - 7 / this.ctx.country.waterMul * dt);
      if (sup.water <= 0) { t.spray = false; this.emit('toast', { k: 'waterLow' }); return; }
      const ga = t.yaw + t.gun;
      const nz = { x: t.x + Math.sin(ga) * 1.6 + Math.sin(t.yaw) * 1.1, y: 3.98, z: t.z + Math.cos(ga) * 1.6 + Math.cos(t.yaw) * 1.1 };
      let ax = t.aim.x, az = t.aim.z;
      const L = Math.hypot(ax - nz.x, az - nz.z), R = 26;
      // namlu yönüne göre gerçek hedef
      const range = Math.min(L, R);
      ax = nz.x + Math.sin(ga) * range; az = nz.z + Math.cos(ga) * range;
      fx.waterJet(nz, { x: ax, y: 0.6, z: az }, 9);
      const ux = (ax - nz.x) / (range || 1), uz = (az - nz.z) / (range || 1);
      const hit = (o) => {
        const px = o.x - nz.x, pz = o.z - nz.z, proj = px * ux + pz * uz;
        // tepe namlusundan kavisle gider: yalnızca düştüğü son ~7 m ıslatır (hattın üstünden aşar)
        if (proj < Math.max(3, range - 7) || proj > range + 1.5) return false;
        const ox = px - ux * proj, oz = pz - uz * proj;
        return ox * ox + oz * oz < (0.8 + proj * 0.05) ** 2;
      };
      let calm = 0;
      for (const c of this.civs) {
        if (c.st >= ST.HURT || !hit(c)) continue;
        c.vx += ux * 14 * dt; c.vz += uz * 14 * dt; c.wet = 4;
        if (Math.random() < 1.1 * dt) c.stun = 1.6;
        if (c.press && Math.random() < dt) { this.stats.press++; this.addTension(6, 'press'); this.emit('pressHit', {}); }
        if (c.st <= ST.YEL) { calm++; if (Math.random() < 0.6 * dt) c.st = ST.FLEE; }
        else if (Math.random() < 0.35 * dt) c.st = ST.FLEE;
      }
      this.addTension(0.7 * dt, 'water');
      if (calm) this.addTension(0.45 * dt * Math.min(calm, 10), 'waterCalm');
      this.waterOn(hit, dt);
      for (const u of this.cops) {
        if (u.down || u.inTent || !hit(u)) continue;
        this.hurtCop(u, 10 * dt, 'water');
        u.vx += ux * 5 * dt; u.vz += uz * 5 * dt;
        if (!this.friendlyWarned) { this.friendlyWarned = true; this.stats.friendly++; this.emit('toast', { k: 'friendly' }); }
      }
      for (const f of fx.fires) {
        if (hit(f)) { f.life = Math.min(f.life, 1.5); f.perm = false; }
      }
    }
  }

  // ---------------------------------------------------- bitiş
  finish(win, reason) {
    this.state = win ? 'win' : 'lose';
    this.toma.spray = false;
    const s = this.stats, w = this.ctx.wave;
    const avgT = s.samples ? s.tensionSum / s.samples : 0;
    const bonus = [], pen = [];
    if (win) {
      bonus.push(['base', Math.round((60 + 12 * Math.min(this.spec.lvl, 34)) * (this.spec.pay || 1))]);
      if (s.copsHurt === 0) bonus.push(['noInjury', 60]);
      if (avgT < 40) bonus.push(['calm', 50]);
      if (s.press === 0) bonus.push(['noPress', 40]);
    }
    if (s.breaches) pen.push(['breaches', s.breaches * 10]);
    const rep = this.sk('mor3') ? 0.5 : 1;
    if (s.wrongful) pen.push(['wrongful', Math.round(Math.min(150, s.wrongful * 6) * rep * (this.ctx.country.wrongMul || 1))]);
    if (s.press) pen.push(['press', Math.round(s.press * 20 * rep)]);
    if (s.shopBroken) pen.push(['shop', s.shopBroken * 40]);
    if (s.tasksFailed) pen.push(['task', s.tasksFailed * 20]);
    const total = s.money + bonus.reduce((a, b) => a + b[1], 0) - pen.reduce((a, b) => a + b[1], 0);
    let stars = 0;
    if (win) { stars = 1; if (s.copsHurt <= 2) stars++; if (avgT < 45 && s.press === 0) stars++; }
    this.result = { win, reason, stats: s, avgT, bonus, pen, total: Math.max(win ? total : Math.min(total, s.money), 0), stars };
    this.emit('end', this.result);
  }
}
const RED_C = new THREE.Color('#ff1f1f');
Object.assign(Sim.prototype, OPS, CONTROL, AI, CROWD, UNITS);
