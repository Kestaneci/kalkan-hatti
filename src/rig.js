// Eklemli karakter çizimi: her vücut parçası tek bir InstancedMesh. Bir karakterin pozu
// (yürüme, taş atma, yere düşme...) her karede parça matrisleriyle kurulur.
import * as THREE from 'three';

const E = new THREE.Euler();
const WHITE = new THREE.Color(1, 1, 1);

export class PartSet {
  constructor(scene, geo, mat, cap, shadow = true) {
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, WHITE);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = false;
    this.mesh.count = 0;
    this.cap = cap;
    this.n = 0;
    scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  push(m, c) {
    if (this.n >= this.cap) return;
    this.mesh.setMatrixAt(this.n, m);
    this.mesh.setColorAt(this.n, c || WHITE);
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  set visible(v) { this.mesh.visible = v; }
}

// yerel dönüşüm: T(x,y,z) * Rz(rz) * Ry(ry) * Rx(rx)
const L = new THREE.Matrix4();
function local(x, y, z, rx = 0, ry = 0, rz = 0) {
  E.set(rx, ry, rz, 'ZYX');
  L.makeRotationFromEuler(E);
  L.elements[12] = x; L.elements[13] = y; L.elements[14] = z;
  return L;
}

// Poz nesnesi (her karakter için yeniden kullanılır)
export function makePose() {
  return { x: 0, y: 0, z: 0, yaw: 0, lie: 0, lean: 0, roll: 0, head: 0, legL: 0, legR: 0,
    aLp: 0, aLr: 0, aRp: 0, aRr: 0, scale: 1 };
}

export class HumanRig {
  /**
   * @param kind 'civ' | 'cop'
   * parts: geometri adları; mats: {body, basic}
   */
  constructor(scene, G, mats, kind, cap, decal) {
    this.kind = kind;
    const S = (name, c = cap, sh = true, mat = mats.body) => new PartSet(scene, G[name], mat, c, sh);
    if (kind === 'civ') {
      this.torso = S('torso'); this.head = S('head');
      this.hair = [S('hair0'), S('hair1'), S('hair2'), S('hair3')];
      this.arm = S('arm', cap * 2); this.leg = S('leg', cap * 2);
      this.props = { sign: S('sign', 120), flag: S('flag', 60), camera: S('camera', 20, false), stone: S('stone', 80, false), molotov: S('molotov', 40, false), mega: S('megaphone', 8, false) };
      // pankart yazıları: her slogan için ayrı dokulu düzlem (ön + arka)
      this.signGeo = new THREE.PlaneGeometry(0.6, 0.4);
      this.signText = [];
      for (let i = 0; i < 10; i++) this.signText.push(new PartSet(scene, this.signGeo, new THREE.MeshLambertMaterial({ transparent: false }), 60, false));
      this.shoulder = 0.25; this.hip = 0.1; this.neck = 0.57;
    } else {
      this.torso = S('p_torso'); this.head = S('head'); this.helmet = S('p_helmet');
      this.arm = S('p_arm', cap * 2); this.leg = S('p_leg', cap * 2);
      this.props = { shield: S('shield', cap), baton: S('baton', cap, false), launcher: S('launcher', 20, false), megaphone: S('megaphone', 4, false) };
      this.shieldMat = mats.shield;
      this.props.shield.mesh.material = mats.shield;
      this.shoulder = 0.28; this.hip = 0.11; this.neck = 0.6;
      if (decal) {
        this.shieldDecal = new PartSet(scene, decal.shieldGeo, decal.shieldMat, cap, false);
        // v0.5 üniforma ayrıntıları: her "görünüm" (0 = ülkenin çevik kuvveti, 1.. = özel birlikler) için sırt, göğüs, kask önü ve kask arkası yazısı
        this.looks = decal.looks.map(L => ({
          back: new PartSet(scene, decal.backGeo, L.backMat, cap, false),
          chest: new PartSet(scene, decal.chestGeo, L.chestMat, cap, false),
          hf: new PartSet(scene, decal.hfGeo, L.hfMat, cap, false),
          hb: new PartSet(scene, decal.hbGeo, L.hbMat, cap, false)
        }));
        this.back = this.looks[0].back;
        this.patch = new PartSet(scene, decal.patchGeo, decal.patchMat, cap, false);
      }
    }
    this.ring = new PartSet(scene, G.ring, mats.ring, cap, false);
    this.mR = new THREE.Matrix4(); this.mT = new THREE.Matrix4(); this.mA = new THREE.Matrix4(); this.mX = new THREE.Matrix4();
    this.mL = new THREE.Matrix4(); this.mRr = new THREE.Matrix4();
  }

  all() {
    const a = [this.torso, this.head, this.arm, this.leg, this.ring, ...Object.values(this.props)];
    if (this.hair) a.push(...this.hair);
    if (this.helmet) a.push(this.helmet);
    if (this.looks) { a.push(this.shieldDecal, this.patch); for (const L of this.looks) a.push(L.back, L.chest, L.hf, L.hb); }
    if (this.signText) a.push(...this.signText);
    return a;
  }
  begin() { for (const p of this.all()) p.begin(); }
  // pankart dokuları (harita ülkesine göre)
  setSignTextures(texs) { if (this.signText) this.signText.forEach((p, i) => { p.mesh.material.map = texs[i]; p.mesh.material.needsUpdate = true; }); }
  end() { for (const p of this.all()) p.end(); }

  /**
   * p: poz; col: {shirt, skin, pants, hair, helmet}; opt: {hair:idx, prop:'sign'|..., propMode, ring: Color|null}
   */
  draw(p, col, opt) {
    const R = this.mR, T = this.mT, A = this.mA, X = this.mX;
    // kök: konum + yön + yatma
    E.set(-p.lie * Math.PI / 2, p.yaw, p.roll, 'YXZ');
    R.makeRotationFromEuler(E);
    if (p.scale !== 1) R.scale(new THREE.Vector3(p.scale, p.scale, p.scale));
    R.elements[12] = p.x; R.elements[13] = p.y + p.lie * 0.2; R.elements[14] = p.z;
    // gövde
    T.multiplyMatrices(R, local(0, 0.95, 0, p.lean));
    const torsoCol = col.torso || col.shirt;
    this.torso.push(T, torsoCol);
    // baş
    A.multiplyMatrices(T, local(0, this.neck, 0, p.head));
    this.head.push(A, col.skin);
    if (this.kind === 'civ') this.hair[opt.hair || 0].push(A, col.hair);
    else {
      this.helmet.push(A, col.helmet);
      const Lk = this.looks && !opt.noBack && this.looks[opt.look || 0];
      if (Lk && !opt.noHelmetText) {
        X.multiplyMatrices(A, local(0, 0.335, 0.122, -0.75)); Lk.hf.push(X, null);
        X.multiplyMatrices(A, local(0, 0.27, -0.168, -0.35, Math.PI)); Lk.hb.push(X, null);
      }
    }
    // kollar (sol = +x)
    const armCol = this.kind === 'civ' ? col.shirt : col.torso;
    const mL = this.mL.multiplyMatrices(T, local(this.shoulder, 0.5, 0, p.aLp, 0, p.aLr));
    this.arm.push(mL, armCol);
    if (this.patch && !opt.noBack) { X.multiplyMatrices(mL, local(0.074, -0.12, 0, 0, Math.PI / 2)); this.patch.push(X, null); }
    const mRr = this.mRr.multiplyMatrices(T, local(-this.shoulder, 0.5, 0, p.aRp, 0, -p.aRr));
    this.arm.push(mRr, armCol);
    // bacaklar
    X.multiplyMatrices(R, local(this.hip, 0.95, 0, p.legL));
    this.leg.push(X, col.pants || col.torso);
    X.multiplyMatrices(R, local(-this.hip, 0.95, 0, p.legR));
    this.leg.push(X, col.pants || col.torso);
    // halka
    if (opt.ring) {
      X.makeRotationY(0);
      const s = opt.ringScale || 1;
      X.makeScale(s, 1, s);
      X.elements[12] = p.x; X.elements[13] = 0.03; X.elements[14] = p.z;
      this.ring.push(X, opt.ring);
    }
    // aksesuarlar
    const pr = opt.prop;
    if (this.kind === 'civ') {
      if (pr === 'sign' || pr === 'flag') {
        X.multiplyMatrices(T, local(-0.3, 0.25, 0.18, 0, pr === 'flag' ? Math.sin(opt.t * 3) * 0.3 : 0, 0));
        this.props[pr].push(X, pr === 'flag' ? col.flag : null);
        if (pr === 'sign' && this.signText && opt.sign != null) {
          const st = this.signText[opt.sign % this.signText.length];
          A.multiplyMatrices(X, local(0, 1.05, 0.016)); st.push(A, null);
          A.multiplyMatrices(X, local(0, 1.05, -0.016, 0, Math.PI, 0)); st.push(A, null);
        }
      } else if (pr === 'mega') {
        X.multiplyMatrices(T, local(-0.05, 0.62, 0.32));
        this.props.mega.push(X, null);
      } else if (pr === 'camera') {
        X.multiplyMatrices(T, local(0, 0.62, 0.28));
        this.props.camera.push(X, null);
      }
      if (opt.hand) {
        X.multiplyMatrices(mRr, local(0, -0.66, 0));
        this.props[opt.hand].push(X, null);
      }
    } else {
      if (pr === 'shield' || pr === 'shieldUp') {
        if (pr === 'shield') X.multiplyMatrices(T, local(0.06, 0.02, 0.42 + (opt.push || 0)));
        else X.multiplyMatrices(T, local(0, 1.05, 0.1, -Math.PI / 2));
        this.props.shield.push(X, null);
        if (this.shieldDecal) {
          A.multiplyMatrices(X, local(0, 0.3, 0.19));
          this.shieldDecal.push(A, null);
        }
      }
      if (opt.baton) {
        X.multiplyMatrices(mRr, local(0, -0.64, 0.02, -1.2));
        this.props.baton.push(X, null);
      }
      if (opt.launcher) {
        X.multiplyMatrices(T, local(-0.1, 0.42, 0.3));
        this.props.launcher.push(X, null);
      }
      if (opt.megaphone) {
        X.multiplyMatrices(T, local(-0.05, 0.62, 0.32));
        this.props.megaphone.push(X, null);
      }
      if (this.looks && !opt.noBack) {
        const Lk = this.looks[opt.look || 0] || this.looks[0];
        A.multiplyMatrices(T, local(0, 0.36, -0.185, 0, Math.PI, 0));
        Lk.back.push(A, null);
        if (!opt.prop || opt.prop === 'shieldUp' || opt.chest) { A.multiplyMatrices(T, local(0, 0.31, 0.19)); Lk.chest.push(A, null); }
      }
    }
  }
}

// Dört ayaklılar (at, köpek): gövde + 4 bacak
export class QuadRig {
  constructor(scene, G, mat, bodyName, legName, cap, dims) {
    this.body = new PartSet(scene, G[bodyName], mat, cap);
    this.leg = new PartSet(scene, G[legName], mat, cap * 4);
    this.d = dims; // {h: gövde yüksekliği, lx, lzF, lzB, ly}
    this.R = new THREE.Matrix4(); this.X = new THREE.Matrix4();
  }
  begin() { this.body.begin(); this.leg.begin(); }
  end() { this.body.end(); this.leg.end(); }
  draw(x, z, yaw, phase, amp, col, lie = 0) {
    const d = this.d, R = this.R, X = this.X;
    E.set(0, yaw, lie * Math.PI / 2, 'YXZ');
    R.makeRotationFromEuler(E);
    R.elements[12] = x; R.elements[13] = d.h * (1 - lie * 0.6); R.elements[14] = z;
    this.body.push(R, col);
    const legs = [[d.lx, d.lzF, 0], [-d.lx, d.lzF, Math.PI], [d.lx, -d.lzB, Math.PI], [-d.lx, -d.lzB, 0]];
    for (const [lx, lz, ph] of legs) {
      X.multiplyMatrices(R, local(lx, d.ly, lz, Math.sin(phase + ph) * amp));
      this.leg.push(X, col);
    }
  }
}
