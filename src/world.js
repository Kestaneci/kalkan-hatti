// Harita kurucu: zemin, binalar, simge yapılar + çarpışma (yürünebilir dikdörtgenler, engeller)
import * as THREE from 'three';

const PALETTE = {
  istanbul: ['#d9cbb5', '#c9b8a0', '#e3d9ca', '#b9c6c9', '#d8bba4', '#b5c0a6', '#ece6da', '#c7a98c', '#a7b3bd'],
  paris: ['#eadfc8', '#e4d6bc', '#ddd0b8', '#f0e8d6', '#e8dcc0'],
  roma: ['#d9a066', '#c97b4a', '#e0b27a', '#cf8f5e', '#e6c79c', '#d4a373', '#b86b45'],
  berlin: ['#d8d4cc', '#c9c4ba', '#e6e1d6', '#b8b4ad', '#cfc6b4', '#a9a49b'],
  london: ['#d9cdb0', '#c4b494', '#9c4f3a', '#e2d8c0', '#b8a888', '#8e4636'],
  madrid: ['#e8d9bf', '#d9b48f', '#c98a63', '#f0e4cc', '#e2c69c', '#cf9f78'],
  athens: ['#ece7dc', '#e2d6c0', '#f2efe8', '#d9cdb5', '#cfc3a8', '#e8dcc6']
};
const TYPES = {
  istanbul: [['bld_c', 6], ['bld_a', 8], ['bld_c', 6], ['bld_b', 8]],
  paris: [['bld_a', 8], ['bld_a', 8], ['bld_a', 8], ['bld_c', 6]],
  roma: [['bld_c', 6], ['bld_a', 8], ['bld_c', 6]],
  berlin: [['bld_a', 8], ['bld_b', 8], ['bld_a', 8]],
  london: [['bld_a', 8], ['bld_c', 6], ['bld_a', 8], ['bld_b', 8]],
  madrid: [['bld_a', 8], ['bld_c', 6], ['bld_a', 8]],
  athens: [['bld_b', 8], ['bld_c', 6], ['bld_b', 8], ['bld_a', 8]]
};

function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

let TEX = null;
function textures() {
  if (TEX) return TEX;
  const noise = (g, w, h, base, amt, n) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = Math.random() * amt;
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${v})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  };
  TEX = {
    asphalt: canvasTex(256, 256, (g, w, h) => {
      noise(g, w, h, '#3b3f45', 0.12, 6000);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); }
    }),
    paving: canvasTex(256, 256, (g, w, h) => {
      noise(g, w, h, '#8d8880', 0.08, 3000);
      g.strokeStyle = 'rgba(40,35,30,0.35)'; g.lineWidth = 2;
      for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 32; x <= w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
    }),
    stone: canvasTex(256, 256, (g, w, h) => {   // Arnavut kaldırımı / sampietrini
      g.fillStyle = '#5d5953'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) {
        const v = 95 + Math.random() * 40 | 0;
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(x + 1, y + 1, 14, 14);
      }
    }),
    sidewalk: canvasTex(128, 128, (g, w, h) => {
      noise(g, w, h, '#a6a29a', 0.06, 1200);
      g.strokeStyle = 'rgba(60,55,50,0.4)'; g.lineWidth = 2;
      for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    }),
    glow: canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,220,150,0.55)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    })
  };
  return TEX;
}

/** Çarpışma için yürüme alanları: birbirine değen dikdörtgenler arasında
 *  yarıçap payı yüzünden "görünmez duvar" oluşmasın diye dar olanı komşusuna 2 m uzatır. */
export function walkColliders(walk) {
  const R = walk.map(w => ({ ...w }));
  const E = 2, eps = 0.01;
  for (const a of R) for (const b of walk) {
    if (a.x0 === b.x0 && a.x1 === b.x1 && a.z0 === b.z0 && a.z1 === b.z1) continue;
    const inX = a.x0 >= b.x0 - eps && a.x1 <= b.x1 + eps, inZ = a.z0 >= b.z0 - eps && a.z1 <= b.z1 + eps;
    if (inX && Math.abs(a.z0 - b.z1) < eps) a.z0 -= E;
    if (inX && Math.abs(a.z1 - b.z0) < eps) a.z1 += E;
    if (inZ && Math.abs(a.x0 - b.x1) < eps) a.x0 -= E;
    if (inZ && Math.abs(a.x1 - b.x0) < eps) a.x1 += E;
  }
  return R;
}

export class World {
  constructor(scene, G, mats, map, quality) {
    this.scene = scene; this.map = map; this.G = G; this.mats = mats;
    this.group = new THREE.Group(); scene.add(this.group);
    this.walk = map.walk.map(r => ({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] }));
    this.walkC = walkColliders(this.walk);
    this.blocks = (map.block || []).map(r => ({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] }));
    this.lamps = [];
    this.flashers = [];
    this.rand = rng(map.id.length * 977 + map.id.charCodeAt(0));
    this.shadow = quality === 'high';
    this.build();
  }

  mesh(geo, mat, x, y, z, yaw = 0, scale = 1, color) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(scale);
    m.castShadow = this.shadow; m.receiveShadow = this.shadow;
    if (color) { m.material = mat.clone(); m.material.color = new THREE.Color(color); }
    this.group.add(m);
    return m;
  }

  build() {
    const T = textures(), map = this.map, G = this.G, R = this.rand;
    const style = map.style;
    const groundTex = style === 'roma' ? T.stone : T.paving;
    // geniş zemin
    const gt = groundTex.clone(); gt.needsUpdate = true; gt.repeat.set(80, 80);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), new THREE.MeshLambertMaterial({ map: gt }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, 60);
    ground.receiveShadow = this.shadow;
    this.group.add(ground);

    // yürünebilir alanlar: sokak = asfalt + kaldırım, meydan = taş döşeme
    this.walk.forEach((r, i) => {
      const w = r.x1 - r.x0, d = r.z1 - r.z0;
      const street = Math.max(w, d) / Math.min(w, d) > 2.2;
      const along = d >= w ? 'z' : 'x';
      const y = 0.002 * (i + 1);
      if (street && style !== 'roma') {
        const side = Math.min(w, d) > 12 ? 2.6 : 1.7;
        const roadW = (along === 'z' ? w : d) - side * 2;
        const tex = T.asphalt.clone(); tex.needsUpdate = true;
        const lx = along === 'z' ? roadW : w, lz = along === 'z' ? d : roadW;
        tex.repeat.set(lx / 6, lz / 6);
        const road = new THREE.Mesh(new THREE.PlaneGeometry(lx, lz), new THREE.MeshLambertMaterial({ map: tex }));
        road.rotation.x = -Math.PI / 2; road.position.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
        road.receiveShadow = this.shadow; this.group.add(road);
        for (const s of [-1, 1]) {
          const st = T.sidewalk.clone(); st.needsUpdate = true;
          const sw = along === 'z' ? side : w, sd = along === 'z' ? d : side;
          st.repeat.set(sw / 2, sd / 2);
          const sm = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.1, sd), new THREE.MeshLambertMaterial({ map: st }));
          if (along === 'z') sm.position.set(s < 0 ? r.x0 + side / 2 : r.x1 - side / 2, 0.05 + y, (r.z0 + r.z1) / 2);
          else sm.position.set((r.x0 + r.x1) / 2, 0.05 + y, s < 0 ? r.z0 + side / 2 : r.z1 - side / 2);
          sm.receiveShadow = this.shadow; this.group.add(sm);
          // lambalar
          const len = along === 'z' ? d : w;
          for (let k = 8; k < len - 4; k += 17) {
            const lx2 = along === 'z' ? (s < 0 ? r.x0 + 0.5 : r.x1 - 0.5) : r.x0 + k;
            const lz2 = along === 'z' ? r.z0 + k : (s < 0 ? r.z0 + 0.5 : r.z1 - 0.5);
            const yaw = along === 'z' ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) : (s < 0 ? 0 : Math.PI);
            this.mesh(G.lamp, this.mats.body, lx2, 0, lz2, yaw + Math.PI);
            this.lamps.push([lx2 + Math.sin(yaw) * 1.1, lz2 + Math.cos(yaw) * 1.1]);
          }
        }
        if (Math.min(w, d) >= 14) { // orta şerit çizgisi
          const lineMat = new THREE.MeshBasicMaterial({ color: 0xe8e4d8 });
          const len = along === 'z' ? d : w;
          for (let k = 2; k < len; k += 9) {
            const g = new THREE.Mesh(new THREE.PlaneGeometry(along === 'z' ? 0.18 : 4, along === 'z' ? 4 : 0.18), lineMat);
            g.rotation.x = -Math.PI / 2;
            g.position.set(along === 'z' ? (r.x0 + r.x1) / 2 : r.x0 + k, y + 0.003, along === 'z' ? r.z0 + k : (r.z0 + r.z1) / 2);
            this.group.add(g);
          }
        }
      } else {
        const tex = (style === 'roma' ? T.stone : T.paving).clone(); tex.needsUpdate = true;
        tex.repeat.set(w / 4, d / 4);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: tex }));
        pl.rotation.x = -Math.PI / 2; pl.position.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
        pl.receiveShadow = this.shadow; this.group.add(pl);
        // meydan kenarına lambalar
        for (let k = 6; k < w - 3; k += 16) for (const zz of [r.z0 + 1, r.z1 - 1]) { this.mesh(G.lamp, this.mats.body, r.x0 + k, 0, zz, zz > r.z0 + 2 ? 0 : Math.PI); this.lamps.push([r.x0 + k, zz]); }
      }
    });

    // binalar: yürünebilir alanların uzun kenarlarına dizilir
    const placed = [];
    const types = TYPES[style] || TYPES.istanbul, pal = PALETTE[style] || PALETTE.istanbul;
    const inst = {};
    const overlaps = (a, b, tol = 0.05) => a.x0 < b.x1 - tol && a.x1 > b.x0 + tol && a.z0 < b.z1 - tol && a.z1 > b.z0 + tol;
    const excl = [];
    if (map.aqueduct) excl.push({ x0: -200, x1: 200, z0: map.aqueduct - 6, z1: map.aqueduct + 6 });
    for (const L of map.landmarks || []) if (L.excl) excl.push({ x0: L.excl[0], x1: L.excl[1], z0: L.excl[2], z1: L.excl[3] });
    const tryPlace = (type, wdt, ox, oz, yaw, fp) => {
      if (this.walk.some(r => overlaps(fp, r)) || placed.some(p => overlaps(fp, p, 0.3)) || excl.some(e => overlaps(fp, e))) return false;
      placed.push(fp);
      (inst[type] ||= []).push([ox, oz, yaw, pal[(R() * pal.length) | 0], 0.95 + R() * 0.12]);
      return true;
    };
    for (const r of this.walk) {
      const edges = [
        { len: r.z1 - r.z0, fn: (s, w) => [r.x1, r.z0 + s + w / 2, -Math.PI / 2, { x0: r.x1, x1: r.x1 + 10, z0: r.z0 + s, z1: r.z0 + s + w }] },
        { len: r.z1 - r.z0, fn: (s, w) => [r.x0, r.z0 + s + w / 2, Math.PI / 2, { x0: r.x0 - 10, x1: r.x0, z0: r.z0 + s, z1: r.z0 + s + w }] },
        { len: r.x1 - r.x0, fn: (s, w) => [r.x0 + s + w / 2, r.z1, Math.PI, { x0: r.x0 + s, x1: r.x0 + s + w, z0: r.z1, z1: r.z1 + 10 }] },
        { len: r.x1 - r.x0, fn: (s, w) => [r.x0 + s + w / 2, r.z0, 0, { x0: r.x0 + s, x1: r.x0 + s + w, z0: r.z0 - 10, z1: r.z0 }] }
      ];
      for (const e of edges) {
        if (e.len < 18) continue;
        let s = 0;
        while (s < e.len - 2) {
          const [type, w] = types[(R() * types.length) | 0];
          const ww = Math.min(w, e.len - s);
          if (ww < 5.5) break;
          const [ox, oz, yaw, fp] = e.fn(s, w);
          tryPlace(type, w, ox, oz, yaw, fp);
          s += w;
        }
      }
    }
    for (const [type, list] of Object.entries(inst)) {
      const m = new THREE.InstancedMesh(G[type], this.mats.static, list.length);
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
      list.forEach(([x, z, yaw, col, h], i) => {
        Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        M.compose(V.set(x, 0, z), Q, S.set(1, h, 1));
        m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(col));
      });
      m.castShadow = this.shadow; m.receiveShadow = this.shadow;
      this.group.add(m);
    }

    // simge yapılar
    if (map.aqueduct) for (let x = -95; x <= 95; x += 10) this.mesh(G.aqueduct, this.mats.static, x, 0, map.aqueduct);
    if (map.triumph) this.mesh(G.triumph, this.mats.static, 0, 0, map.triumph, Math.PI);
    if (map.monument) this.mesh(G.monument, this.mats.static, map.monument[0], 0, map.monument[1]);
    if (map.fountain) { this.mesh(G.fountain, this.mats.static, map.fountain[0], 0, map.fountain[1]); this.blocks.push({ x0: map.fountain[0] - 3, x1: map.fountain[0] + 3, z0: map.fountain[1] - 3, z1: map.fountain[1] + 3 }); }
    for (const L of map.landmarks || []) {
      if (G[L.g]) this.mesh(G[L.g], this.mats.static, L.x, 0, L.z, L.yaw || 0);
      if (L.block) this.blocks.push({ x0: L.block[0], x1: L.block[1], z0: L.block[2], z1: L.block[3] });
    }
    for (const [x0, x1, z0, z1] of map.parkTrees || []) for (let z = z0; z < z1; z += 7) for (let x = x0 + 2; x < x1; x += 6) {
      const tx = x + (R() - 0.5) * 2, tz = z + (R() - 0.5) * 3;
      this.mesh(G.tree, this.mats.static, tx, 0, tz, R() * 6, 1 + R() * 0.35);
      this.blocks.push({ x0: tx - 0.35, x1: tx + 0.35, z0: tz - 0.35, z1: tz + 0.35 });
    }
    if (map.trees) for (let z = -30; z < (map.treesTo || 175); z += 10) for (const s of [-1, 1]) {
      this.mesh(G.tree, this.mats.static, s * map.trees, 0, z, R() * 6, 1.1 + R() * 0.3);
      this.blocks.push({ x0: s * map.trees - 0.35, x1: s * map.trees + 0.35, z0: z - 0.35, z1: z + 0.35 });
    }
    if (map.id === 'istiklal') {
      const rail = new THREE.MeshLambertMaterial({ color: 0x9a9da3 });
      for (const x of [-0.72, 0.72]) {
        const g = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 175), rail);
        g.position.set(x, 0.02, 47); this.group.add(g);
      }
      this.mesh(this.G.tram, this.mats.static, 0, 0, 104, Math.PI);
      this.blocks.push({ x0: -1.25, x1: 1.25, z0: 99.4, z1: 108.6 });
    }
    if (map.id === 'roma') {
      for (const [x, z] of [[-30, 20], [30, 20], [-30, -14], [30, -14]]) { this.mesh(G.tree, this.mats.static, x, 0, z, R() * 6, 1.3); this.blocks.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 }); }
    }
    if (map.id === 'sarachane') {
      // park: ağaçlar ve banklar
      for (let i = 0; i < 14; i++) {
        const x = -46 + R() * 28, z = -4 + R() * 38;
        if (Math.abs(x + 30) < 6 && Math.abs(z - 16) < 6) continue;
        this.mesh(G.tree, this.mats.static, x, 0, z, R() * 6, 1 + R() * 0.4);
        this.blocks.push({ x0: x - 0.35, x1: x + 0.35, z0: z - 0.35, z1: z + 0.35 });
      }
    }
    if (map.monument) this.blocks.push({ x0: map.monument[0] - 4.6, x1: map.monument[0] + 4.6, z0: map.monument[1] - 4.6, z1: map.monument[1] + 4.6 });
    // yanan barikatlar
    this.burning = [];
    for (const [x, z] of map.burning || []) {
      this.mesh(G.dumpster, this.mats.static, x, 0, z, R() * 3);
      this.blocks.push({ x0: x - 1.1, x1: x + 1.1, z0: z - 1.1, z1: z + 1.1 });
      this.burning.push([x, z]);
    }
    // sokak kenarına birkaç çöp konteyneri
    for (const r of this.walk) {
      if ((r.z1 - r.z0) < 60 || (r.x1 - r.x0) > 40) continue;
      for (let z = r.z0 + 30; z < r.z1 - 20; z += 38) {
        const x = R() < 0.5 ? r.x0 + 1.0 : r.x1 - 1.0;
        if (this.blocks.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
        this.mesh(G.dumpster, this.mats.static, x, 0, z, Math.PI / 2);
        this.blocks.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 1.0, z1: z + 1.0 });
        (this.dumpsters ||= []).push([x, z]);
      }
    }

    // polis arka bölgesi: ring aracı ve sahra çadırı
    const vanM = this.mesh(G.van, this.mats.static, map.van[0], 0, map.van[1], 0);
    vanM.userData.tint = true;
    this.van = vanM;
    const lb = this.mesh(G.lightbar, this.mats.static, map.van[0], 2.55, map.van[1] - 1.6, 0);
    this.flashers.push(lb);
    this.tent = this.mesh(G.tent, this.mats.static, map.tent[0], 0, map.tent[1], 0);
    this.blocks.push({ x0: map.tent[0] - 2.3, x1: map.tent[0] + 2.3, z0: map.tent[1] - 2.0, z1: map.tent[1] + 2.6 });
    this.blocks.push({ x0: map.van[0] - 1.1, x1: map.van[0] + 1.1, z0: map.van[1] - 2.8, z1: map.van[1] + 2.8 });

    // gece ışık havuzları (sadece gece görünür)
    this.glow = new THREE.Group();
    const gm = new THREE.MeshBasicMaterial({ map: T.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const gg = new THREE.PlaneGeometry(9, 9);
    for (const [x, z] of this.lamps) {
      const m = new THREE.Mesh(gg, gm); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); this.glow.add(m);
    }
    this.glow.visible = false;
    this.group.add(this.glow);
  }

  setVanColor(hex) {
    this.van.material = this.mats.static.clone();
    this.van.material.color = new THREE.Color(hex);
  }

  // ------------------------------------------------ çarpışma
  inWalk(x, z, r = 0) { return this.walkC.some(w => x >= w.x0 + r && x <= w.x1 - r && z >= w.z0 + r && z <= w.z1 - r); }

  /** Ajanı yürünebilir alana ve engellerin dışına iter. a: {x,z} */
  clamp(a, r) {
    if (!this.inWalk(a.x, a.z, r)) {
      let best = 1e9, bx = a.x, bz = a.z;
      for (const w of this.walkC) {
        const cx = Math.min(Math.max(a.x, w.x0 + r), w.x1 - r), cz = Math.min(Math.max(a.z, w.z0 + r), w.z1 - r);
        const d = (cx - a.x) ** 2 + (cz - a.z) ** 2;
        if (d < best) { best = d; bx = cx; bz = cz; }
      }
      a.x = bx; a.z = bz;
    }
    for (const b of this.blocks) {
      if (a.x > b.x0 - r && a.x < b.x1 + r && a.z > b.z0 - r && a.z < b.z1 + r) {
        const dl = a.x - (b.x0 - r), dr = (b.x1 + r) - a.x, dn = a.z - (b.z0 - r), df = (b.z1 + r) - a.z;
        const m = Math.min(dl, dr, dn, df);
        if (m === dl) a.x = b.x0 - r; else if (m === dr) a.x = b.x1 + r; else if (m === dn) a.z = b.z0 - r; else a.z = b.z1 + r;
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(o => { if (o.isMesh && o.geometry && !Object.values(this.G).includes(o.geometry)) o.geometry.dispose(); });
  }
}
