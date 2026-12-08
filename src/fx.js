// Efektler: parçacıklar (gaz, duman, ateş, su, kıvılcım), fırlatılan nesneler, kan izleri, yağmur.
import * as THREE from 'three';
import { PartSet } from './rig.js';

const VS = `attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float scale;
void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D map; varying vec4 vC;
void main(){ vec4 t = texture2D(map, gl_PointCoord); float a = vC.a * t.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }`;

function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

class Particles {
  constructor(scene, cap, additive, tex) {
    this.cap = cap;
    this.pos = new Float32Array(cap * 3); this.size = new Float32Array(cap); this.rgba = new Float32Array(cap * 4);
    this.p = [];
    for (let i = 0; i < cap; i++) this.p.push({ on: false });
    this.free = [];
    for (let i = cap - 1; i >= 0; i--) this.free.push(i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('rgba', new THREE.BufferAttribute(this.rgba, 4).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: { value: 400 } }, vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    this.pts = new THREE.Points(g, this.mat);
    this.pts.frustumCulled = false;
    this.pts.renderOrder = additive ? 3 : 2;
    scene.add(this.pts);
    this.geo = g;
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 0, grav = 0) {
    const i = this.free.pop();
    if (i === undefined) return;
    const p = this.p[i];
    Object.assign(p, { on: true, x, y, z, vx, vy, vz, life, max: life, s0, s1, r, g, b, a, drag, grav });
  }
  update(dt, wind) {
    for (let i = 0; i < this.cap; i++) {
      const p = this.p[i];
      if (!p.on) { this.size[i] = 0; continue; }
      p.life -= dt;
      if (p.life <= 0) { p.on = false; this.size[i] = 0; this.free.push(i); continue; }
      const k = 1 - p.life / p.max;
      p.vy -= p.grav * dt;
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx = p.vx * dr + (wind ? wind.x * p.drag * dt : 0); p.vz = p.vz * dr + (wind ? wind.z * p.drag * dt : 0); p.vy *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.05 && p.grav > 0) { p.y = 0.05; p.vy *= -0.2; p.vx *= 0.5; p.vz *= 0.5; }
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.size[i] = p.s0 + (p.s1 - p.s0) * k;
      const fade = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
      this.rgba[i * 4] = p.r; this.rgba[i * 4 + 1] = p.g; this.rgba[i * 4 + 2] = p.b; this.rgba[i * 4 + 3] = p.a * fade;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
    this.geo.attributes.rgba.needsUpdate = true;
  }
  clear() { for (let i = 0; i < this.cap; i++) if (this.p[i].on) { this.p[i].on = false; this.free.push(i); } }
}

export class FX {
  constructor(scene, G, mats) {
    this.scene = scene;
    const tex = softTex();
    this.smoke = new Particles(scene, 900, false, tex);
    this.fire = new Particles(scene, 500, true, tex);
    this.water = new Particles(scene, 700, false, tex);
    this.spark = new Particles(scene, 300, true, tex);
    this.proj = [];
    this.gas = [];     // {x,z,r,rmax,age,life}
    this.fires = [];   // {x,z,r,life,perm}
    this.lasers = [];
    this.wind = { x: 0, z: 0 };
    this.sets = {
      stone: new PartSet(scene, G.stone, mats.body, 80, false),
      molotov: new PartSet(scene, G.molotov, mats.body, 30, false),
      canister: new PartSet(scene, G.canister, mats.body, 20, false)
    };
    this.M = new THREE.Matrix4();
    // kan izleri
    const bg = new THREE.CircleGeometry(0.5, 10); bg.rotateX(-Math.PI / 2);
    this.blood = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0x5e0b0b, transparent: true, opacity: 0.85, depthWrite: false }), 120);
    this.blood.count = 0; this.blood.renderOrder = 1; this.bloodI = 0; this.blood.frustumCulled = false;
    scene.add(this.blood);
    // lazer çizgileri
    this.laserGeo = new THREE.BufferGeometry();
    this.laserGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 8), 3));
    this.laserLines = new THREE.LineSegments(this.laserGeo, new THREE.LineBasicMaterial({ color: 0x33ff55, transparent: true, opacity: 0.85 }));
    this.laserLines.frustumCulled = false;
    scene.add(this.laserLines);
    // yağmur
    const RN = 1400;
    this.rainN = RN;
    this.rainPos = new Float32Array(RN * 6);
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rain = new THREE.LineSegments(this.rainGeo, new THREE.LineBasicMaterial({ color: 0xaec4d8, transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false; this.rain.visible = false;
    scene.add(this.rain);
    this.rainSeed = [];
    for (let i = 0; i < RN; i++) this.rainSeed.push([Math.random() * 60 - 30, Math.random() * 18, Math.random() * 60 - 20]);
  }

  setScale(px) { for (const s of [this.smoke, this.fire, this.water, this.spark]) s.mat.uniforms.scale.value = px; }

  reset() {
    this.proj.length = 0; this.gas.length = 0; this.fires.length = 0; this.lasers.length = 0;
    for (const s of [this.smoke, this.fire, this.water, this.spark]) s.clear();
    this.blood.count = 0; this.bloodI = 0;
  }

  // ---- fırlatma: from/to {x,y,z}; onLand(x,z,p)
  throwObj(type, from, to, speed, arc, onLand, extra = {}) {
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    const T = Math.max(0.25, d / speed);
    this.proj.push({ type, fx: from.x, fy: from.y, fz: from.z, tx: to.x, ty: to.y ?? 0.2, tz: to.z, t: 0, T, arc: arc * d, onLand, spin: Math.random() * 6, ...extra });
  }

  addGas(x, z, rmax, life = 15) { this.gas.push({ x, z, r: 0.8, rmax, age: 0, life }); }
  addFire(x, z, r = 2.2, life = 7, perm = false) { this.fires.push({ x, z, r, life, max: life, perm }); }
  addBlood(x, z, s = 1) {
    const M = this.M.makeScale(s * (0.6 + Math.random() * 0.6), 1, s * (0.6 + Math.random() * 0.6));
    M.elements[12] = x + (Math.random() - 0.5) * 0.3; M.elements[13] = 0.03; M.elements[14] = z + (Math.random() - 0.5) * 0.3;
    this.blood.setMatrixAt(this.bloodI % 120, M);
    this.bloodI++;
    this.blood.count = Math.min(120, this.bloodI);
    this.blood.instanceMatrix.needsUpdate = true;
  }
  sparks(x, y, z, n = 6, col = [1, 0.85, 0.4]) {
    for (let i = 0; i < n; i++) this.spark.emit(x, y, z, (Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5, 0.35 + Math.random() * 0.3, 0.12, 0.02, ...col, 1, 1.5, 9);
  }
  steam(x, z) {
    if (Math.random() < 0.5) this.smoke.emit(x + (Math.random() - 0.5) * 1.5, 0.4, z + (Math.random() - 0.5) * 1.5, 0, 1.6, 0, 1.2, 0.6, 1.8, 0.92, 0.94, 0.96, 0.35, 1.2);
  }
  dust(x, z, n = 4) {
    for (let i = 0; i < n; i++) this.smoke.emit(x, 0.3, z, (Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2, 1.0, 0.5, 1.2, 0.6, 0.57, 0.52, 0.35, 1.5);
  }
  waterJet(from, to, n = 8) {
    const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1;
    const sp = 22;
    for (let i = 0; i < n; i++) {
      const T = d / sp;
      const vy = (to.y - from.y) / T + 4.9 * T;
      this.water.emit(from.x, from.y, from.z, dx / d * sp + (Math.random() - 0.5) * 1.5, vy + (Math.random() - 0.5), dz / d * sp + (Math.random() - 0.5) * 1.5,
        T * (0.9 + Math.random() * 0.4), 0.25, 0.9, 0.82, 0.9, 1.0, 0.75, 0.05, 9.8);
    }
  }
  laser(fx, fz, tx, ty, tz) { this.lasers.push({ a: [fx, 1.6, fz], b: [tx, ty, tz], t: 2.0 }); }

  update(dt, night, cam) {
    const W = this.wind;
    // fırlatılanlar
    for (const s of Object.values(this.sets)) s.begin();
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      p.t += dt;
      const k = Math.min(1, p.t / p.T);
      const x = p.fx + (p.tx - p.fx) * k, z = p.fz + (p.tz - p.fz) * k;
      const y = p.fy + (p.ty - p.fy) * k + Math.sin(k * Math.PI) * p.arc;
      if (p.type === 'firework') {
        this.spark.emit(x, y, z, (Math.random() - 0.5), Math.random(), (Math.random() - 0.5), 0.4, 0.25, 0.05, 1, 0.5 + Math.random() * 0.5, 0.2, 1, 1, 0);
      } else if (p.type === 'rubber') {
        this.spark.emit(x, y, z, 0, 0, 0, 0.12, 0.12, 0.05, 1, 0.95, 0.7, 0.8);
      } else if (this.sets[p.type]) {
        this.M.makeRotationX(p.t * 12 + p.spin);
        this.M.elements[12] = x; this.M.elements[13] = y; this.M.elements[14] = z;
        this.sets[p.type].push(this.M);
        if (p.type === 'molotov') this.fire.emit(x, y + 0.15, z, 0, 0.5, 0, 0.25, 0.35, 0.1, 1, 0.55, 0.15, 0.9);
        if (p.type === 'canister') this.smoke.emit(x, y, z, 0, 0.3, 0, 1.2, 0.3, 1.1, 0.92, 0.92, 0.88, 0.6, 0.5);
      }
      if (k >= 1) { this.proj.splice(i, 1); p.onLand && p.onLand(p.tx, p.tz, p); }
    }
    for (const s of Object.values(this.sets)) s.end();

    // gaz bulutları
    for (let i = this.gas.length - 1; i >= 0; i--) {
      const g = this.gas[i];
      g.age += dt;
      g.r = Math.min(g.rmax, g.r + dt * 2.2);
      g.x += W.x * dt * 0.8; g.z += W.z * dt * 0.8;
      if (g.age > g.life) { this.gas.splice(i, 1); continue; }
      const em = g.age < g.life - 3 ? 14 : 4;
      for (let k = 0; k < em * dt * 6; k++) {
        const a = Math.random() * 6.28, rr = Math.random() * g.r;
        this.smoke.emit(g.x + Math.cos(a) * rr, 0.4 + Math.random() * 1.6, g.z + Math.sin(a) * rr, (Math.random() - 0.5) * 0.6, 0.15, (Math.random() - 0.5) * 0.6,
          2.4, 1.6, 3.6, 0.9, 0.92, 0.86, 0.32, 0.6);
      }
    }
    // ateş
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      if (!f.perm) f.life -= dt;
      if (f.life <= 0) { this.fires.splice(i, 1); continue; }
      const k = f.perm ? 1 : Math.min(1, f.life / 2);
      for (let n = 0; n < 40 * dt * k * f.r; n++) {
        const a = Math.random() * 6.28, rr = Math.random() * f.r * 0.7;
        this.fire.emit(f.x + Math.cos(a) * rr, 0.2, f.z + Math.sin(a) * rr, (Math.random() - 0.5) * 0.4, 1.6 + Math.random() * 1.4, (Math.random() - 0.5) * 0.4,
          0.6 + Math.random() * 0.4, 0.9, 0.2, 1, 0.45 + Math.random() * 0.25, 0.1, 0.85);
      }
      if (Math.random() < dt * 8 * k) this.smoke.emit(f.x, 1.5, f.z, W.x * 0.3, 1.4, W.z * 0.3, 4, 1.2, 4.5, 0.12, 0.12, 0.13, 0.5, 0.25);
    }
    // lazerler
    const lp = this.laserGeo.attributes.position.array;
    lp.fill(0);
    for (let i = this.lasers.length - 1; i >= 0; i--) { this.lasers[i].t -= dt; if (this.lasers[i].t <= 0) this.lasers.splice(i, 1); }
    this.lasers.slice(0, 8).forEach((l, i) => { lp.set(l.a, i * 6); lp.set([l.b[0] + Math.sin(performance.now() / 70) * 0.05, l.b[1], l.b[2]], i * 6 + 3); });
    this.laserGeo.attributes.position.needsUpdate = true;
    this.laserLines.visible = this.lasers.length > 0;

    this.smoke.update(dt, W); this.fire.update(dt); this.water.update(dt); this.spark.update(dt);

    // yağmur kameranın etrafında
    if (this.rain.visible && cam) {
      for (let i = 0; i < this.rainN; i++) {
        const s = this.rainSeed[i];
        s[1] -= dt * 16;
        if (s[1] < 0) s[1] += 18;
        const x = cam.x + s[0], z = cam.z + s[2];
        this.rainPos.set([x, s[1], z, x + 0.05, s[1] + 0.7, z + 0.05], i * 6);
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    }
  }

  inGas(x, z) { for (const g of this.gas) if ((x - g.x) ** 2 + (z - g.z) ** 2 < g.r * g.r) return true; return false; }
  fireAt(x, z) { for (const f of this.fires) if ((x - f.x) ** 2 + (z - f.z) ** 2 < f.r * f.r) return f; return null; }
}
