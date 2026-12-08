// v0.3 tekrar: oyun sırasında son 30 saniyeyi saniyede 20 kare kaydeder; maç sonunda aynı kamerayla oynatır.
const COP_F = ['id', 'x', 'z', 'yaw', 'walk', 'moving', 'anim', 'animT', 'down', 'up', 'cls', 'isChief', 'inTent', 'gasT', 'chargeT', 'col', 'lookI'];
const CIV_F = ['id', 'x', 'z', 'yaw', 'walk', 'moving', 'st', 'stun', 'press', 'item', 'windT', 'throwT', 'sit', 'sign', 'revealed', 'prop', 'marked', 'leader', 'laser', 'hairI', 'gasT', 'col'];
const HZ = 20, KEEP = 30 * HZ;
const pick = (o, F) => { const r = {}; for (const k of F) r[k] = o[k]; return r; };

export class Recorder {
  constructor() { this.frames = []; this.acc = 0; }
  reset() { this.frames = []; this.acc = 0; }
  tick(dt, sim, cam) {
    this.acc += dt;
    if (this.acc < 1 / HZ) return;
    this.acc = 0;
    const cops = sim.cops.map(u => {
      const r = pick(u, COP_F);
      if (u.dragBy && u.dragBy.length) r.dragBy = [1];
      if (u.task) r.task = { type: u.task.type, phase: u.task.phase, g: u.task.g ? { phase: u.task.g.phase } : null };
      return r;
    });
    const civs = [];
    for (const c of sim.civs) {
      if (c.st >= 9) continue;
      const r = pick(c, CIV_F);
      if (c.bnr) r.bnr = { i: c.bnr.i, mateId: c.bnr.mate.id };
      if (c.bnrOf) r.bnrOf = true;
      civs.push(r);
    }
    const T = sim.toma;
    this.frames.push({
      t: sim.time, cops, civs, tension: sim.tension, wallT: sim.wallT, droneT: sim.droneT,
      toma: { x: T.x, z: T.z, yaw: T.yaw, gun: T.gun, spray: T.spray, aim: T.aim ? { ...T.aim } : null, off: T.off },
      barriers: sim.barriers.map(b => ({ x: b.x, z: b.z, yaw: b.yaw, type: b.type, shake: b.shake })),
      fallen: (sim.fallen || []).map(f => ({ x: f.x, z: f.z, yaw: f.yaw, type: f.type, fall: f.fall, dir: f.dir })),
      barricades: (sim.barricades || []).map(b => ({ x: b.x, z: b.z, yaw: b.yaw, len: b.len, prog: b.prog, fire: b.fire })),
      cars: (sim.cars || []).map(c => ({ x: c.x, z: c.z, yaw: c.yaw, burnt: c.burnt })),
      gas: sim.ctx.fx.gas.map(g => ({ x: g.x, z: g.z, r: g.r })),
      fires: sim.ctx.fx.fires.map(f => ({ x: f.x, z: f.z, r: f.r })),
      cam: { x: cam.position.x, y: cam.position.y, z: cam.position.z, lx: cam.look.x, lz: cam.look.z }
    });
    if (this.frames.length > KEEP) this.frames.shift();
  }
}

// oynatıcı: draw fonksiyonlarına sim gibi görünen bir nesne verir (konumlar iki kare arasında yumuşatılır)
export class Player {
  constructor(frames, base) {
    this.F = frames; this.base = base; this.pos = 0; this.speed = 1; this.paused = false;
    this.view = { cops: [], civs: [], toma: {}, barriers: [], barricades: [], cars: [], squad: base.squad, tension: 0, wallT: 0, droneT: 0, time: 0 };
  }
  get len() { return this.F.length / HZ; }
  get t() { return this.pos / HZ; }
  step(dt) {
    if (!this.paused) this.pos = Math.min(this.F.length - 1.001, this.pos + dt * HZ * this.speed);
    const i = Math.floor(this.pos), k = this.pos - i, A = this.F[i], B = this.F[Math.min(i + 1, this.F.length - 1)];
    const lerpList = (la, lb) => {
      const m = new Map(lb.map(o => [o.id, o]));
      return la.map(a => {
        const b = m.get(a.id); if (!b) return a;
        let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        return { ...a, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + dy * k, walk: a.walk + ((b.walk || 0) - (a.walk || 0)) * k };
      });
    };
    const V = this.view;
    V.cops = lerpList(A.cops, B.cops);
    V.civs = lerpList(A.civs, B.civs);
    const byId = new Map(V.civs.map(c => [c.id, c]));
    for (const c of V.civs) if (c.bnr) { const mate = byId.get(c.bnr.mateId); c.bnr = mate ? { i: c.bnr.i, mate } : null; }
    const ta = A.toma, tb = B.toma;
    V.toma = { ...ta, x: ta.x + (tb.x - ta.x) * k, z: ta.z + (tb.z - ta.z) * k };
    V.barriers = A.barriers; V.fallen = A.fallen || []; V.barricades = A.barricades; V.cars = A.cars;
    V.tension = A.tension; V.wallT = A.wallT; V.droneT = A.droneT; V.time = A.t;
    const ca = A.cam, cb = B.cam;
    V.cam = { x: ca.x + (cb.x - ca.x) * k, y: ca.y + (cb.y - ca.y) * k, z: ca.z + (cb.z - ca.z) * k, lx: ca.lx + (cb.lx - ca.lx) * k, lz: ca.lz + (cb.lz - ca.lz) * k };
    V.gas = A.gas; V.fires = A.fires;
    return V;
  }
}
