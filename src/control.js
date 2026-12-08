// v0.3 serbest kontrol: ekip emirleri (takip et / şuraya geç / dur), serbest mod, tek tek yerleştirme,
// hat çizme, rota, TOMA sürüşü ve serbest konumdaki kalkanlıların "duvarı". Sim.prototype'a karıştırılır.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fwdOf = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const ok = u => u && !u.down && !u.inTent && !u.isChief && !u.ally;

export const CONTROL = {
  // ---------------------------------------------------------------- ekip (düzen) emirleri
  squadOrder(kind, x, z) {
    const s = this.squad;
    return this.command(() => {
      if (kind === 'follow') { s.order = 'follow'; s.ft = 1.5; this.emit('voice', { k: 'advance' }); }
      else if (kind === 'hold') { s.order = 'hold'; this.emit('voice', { k: 'hold' }); }
      else if (kind === 'goto') {
        const p = { x, z }; this.ctx.world.clamp(p, 0.6);
        s.order = 'goto'; s.gx = p.x; s.gz = p.z; this.emit('voice', { k: 'advance' });
      }
      return true;
    }, kind === 'goto' ? { x, z } : null);
  },

  // serbest mod: herkes olduğu yerde kalır (yuvası sabitlenir); düzen modu: herkes yeniden hatta
  setFree(on) {
    const s = this.squad;
    return this.command(() => {
      s.free = !!on;
      if (on) {
        for (const u of this.cops) if (ok(u) && !u.hold) { this.slotWorld(u); u.hold = { x: u.sx, z: u.sz, yaw: u.syaw }; }
      } else {
        // düzen çapası, öndeki birimlerin ortasına taşınır; herkes düzene döner
        let cx = 0, cz = 0, n = 0;
        for (const u of this.cops) if (ok(u) && u.front) { cx += u.x; cz += u.z; n++; }
        if (n) { const fw = fwdOf(s.yaw); s.ax = cx / n + fw.x * 0.5; s.az = cz / n + fw.z * 0.5; const p = { x: s.ax, z: s.az }; this.ctx.world.clamp(p, 0.5); s.ax = p.x; s.az = p.z; }
        for (const u of this.cops) { u.hold = null; u.route = null; u.guard = null; }
        s.order = 'hold';
        this.assignSlots();
      }
      this.emit('voice', { k: on ? 'gap' : 'line' });
      return true;
    });
  },

  // seçili birimleri bir noktaya yerleştir: kalkanlılar öne bir sıra, diğerleri 1,6 m arkaya
  layout(units, x, z, yaw) {
    const front = units.filter(u => u.front), back = units.filter(u => !u.front);
    const c = Math.cos(yaw), sn = Math.sin(yaw), sp = Math.max(0.9, this.spacing || 0.9);
    const out = new Map();
    const row = (list, lz, gap) => list.forEach((u, i) => {
      const lx = (i - (list.length - 1) / 2) * gap;
      out.set(u, { x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, yaw });
    });
    row(front, 0, sp); row(back, front.length ? -1.6 : 0, 1.0);
    return out;
  },
  // bir noktanın çevresindeki kalabalığa dönük yön (yoksa ekip yönü)
  crowdYaw(x, z) {
    let cx = 0, cz = 0, w = 0;
    for (const c of this.civs) {
      if (c.st > 3) continue;
      const d2 = (c.x - x) ** 2 + (c.z - z) ** 2; if (d2 > 35 * 35) continue;
      const ww = (c.st >= 2 ? 3 : 1) / (6 + d2); cx += c.x * ww; cz += c.z * ww; w += ww;
    }
    if (w > 0 && Math.hypot(cx / w - x, cz / w - z) > 2) return Math.atan2(cx / w - x, cz / w - z);
    return this.squad.yaw;
  },
  orderMove(units, x, z, yaw, route) {
    units = units.filter(ok); if (!units.length) return 'noUnits';
    if (!this.ctx.world.inWalk(x, z, 0.3)) return 'far';
    const y = yaw != null ? yaw : this.crowdYaw(x, z);
    return this.command(() => {
      const L = this.layout(units, x, z, y);
      for (const u of units) {
        const p = L.get(u); this.ctx.world.clamp(p, 0.3); u.hold = p; if (u.task && u.task.type === 'post') u.task = null;
        u.route = route ? route.map((q, i) => ({ x: q.x + Math.sin(u.id * 2.3 + i) * 0.6, z: q.z + Math.cos(u.id * 1.7 + i) * 0.6 })) : null;
      }
      this.assignSlots();
      this.emit('voice', { k: 'advance' });
      return 'ok';
    }, { x, z });
  },
  // parmakla çizilen hat: kalkanlılar çizgi boyunca eşit aralıkla, diğerleri arkasında
  orderLine(units, pts) {
    units = units.filter(ok); if (!units.length || pts.length < 2) return 'noUnits';
    // çizgi uzunluğu ve parça parça konum
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); seg.push(d); L += d; }
    if (L < 1) return this.orderMove(units, pts[0].x, pts[0].z);
    const at = s => {
      let i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
      const a = pts[i], b = pts[i + 1], k = seg[i] ? clamp(s / seg[i], 0, 1) : 0;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dx: (b.x - a.x) / (seg[i] || 1), dz: (b.z - a.z) / (seg[i] || 1) };
    };
    // yön: çizginin normali, kalabalığa bakan taraf
    const mid = at(L / 2), cy = this.crowdYaw(mid.x, mid.z), cf = fwdOf(cy);
    const front = units.filter(u => u.front), back = units.filter(u => !u.front);
    const place = (list, off) => {
      const n = list.length; const res = [];
      for (let i = 0; i < n; i++) {
        const p = at(n === 1 ? L / 2 : L * i / (n - 1));
        let nx = p.dz, nz = -p.dx; if (nx * cf.x + nz * cf.z < 0) { nx = -nx; nz = -nz; }
        const q = { x: p.x + nx * off, z: p.z + nz * off, yaw: Math.atan2(nx, nz) };
        this.ctx.world.clamp(q, 0.3); res.push(q);
      }
      // en yakın birime en yakın nokta (çapraz yürüyüşü azaltır)
      const free = list.slice();
      for (const q of res) { let bi = 0, bd = 1e9; free.forEach((u, i) => { const d = (u.x - q.x) ** 2 + (u.z - q.z) ** 2; if (d < bd) { bd = d; bi = i; } }); const u = free.splice(bi, 1)[0]; if (u) { u.hold = q; u.route = null; if (u.task && u.task.type === 'post') u.task = null; } }
    };
    return this.command(() => {
      place(front.length ? front : back, 0);
      if (front.length && back.length) place(back, -1.6);
      this.assignSlots();
      this.emit('voice', { k: 'line' });
      return 'ok';
    }, mid);
  },
  // rota: ara noktalardan geçip son noktaya yerleşir
  orderRoute(units, pts) {
    units = units.filter(ok); if (!units.length || !pts.length) return 'noUnits';
    const last = pts[pts.length - 1];
    return this.orderMove(units, last.x, last.z, null, pts.slice(0, -1));
  },
  releaseUnits(units) {
    for (const u of units) { u.hold = null; u.route = null; u.guard = null; }
    this.assignSlots();
  },
  // serbest konum hedefi (slotWorld içinden)
  holdTarget(u) {
    if (u.route && u.route.length) {
      const p = u.route[0];
      if (Math.hypot(p.x - u.x, p.z - u.z) < 0.8) u.route.shift();
      if (u.route.length) { u.sx = u.route[0].x; u.sz = u.route[0].z; u.syaw = Math.atan2(u.sx - u.x, u.sz - u.z); u.up = false; return; }
    }
    if (u.intercept) {
      const c = u.intercept, dx = c.x - u.x, dz = c.z - u.z, d = Math.hypot(dx, dz) || 1;
      u.sx = c.x - dx / d * 0.9; u.sz = c.z - dz / d * 0.9; u.syaw = Math.atan2(dx, dz); u.up = false; return;
    }
    const h = u.hold, fw = fwdOf(h.yaw);
    const k = u.chargeT > 0 ? 3.2 : 0;
    u.sx = h.x + fw.x * k; u.sz = h.z + fw.z * k; u.syaw = h.yaw; u.up = false;
  },

  // ---------------------------------------------------------------- serbest kalkanlıların duvarı
  // Yan yana duran (aralık < 1,9 m) serbest kalkanlıların arasından ön taraftan arkaya geçilemez.
  segWall() {
    const held = this.cops.filter(u => ok(u) && u.front && u.hold && !u.task && !(u.route && u.route.length));
    if (held.length < 2) return;
    const segs = [];
    for (let i = 0; i < held.length; i++) for (let j = i + 1; j < held.length; j++) {
      const a = held[i], b = held[j], d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 0.3 || d > 1.9) continue;
      if (Math.abs(angDiff(a.hold.yaw, b.hold.yaw)) > 0.9) continue;
      const fa = fwdOf(a.hold.yaw), fb = fwdOf(b.hold.yaw);
      let nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d;
      if (nx * (fa.x + fb.x) + nz * (fa.z + fb.z) < 0) { nx = -nx; nz = -nz; }
      segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, nx, nz, d });
    }
    if (!segs.length) return;
    for (const c of this.civs) {
      if (c.st > 3 || c.press || c.ox === undefined) continue;
      for (const sg of segs) {
        const s0 = (c.ox - sg.ax) * sg.nx + (c.oz - sg.az) * sg.nz, s1 = (c.x - sg.ax) * sg.nx + (c.z - sg.az) * sg.nz;
        if (!(s0 >= -0.05 && s1 < 0.25)) continue;
        // geçiş noktası segmentin içinde mi?
        const tx = (sg.bx - sg.ax) / sg.d, tz = (sg.bz - sg.az) / sg.d;
        const along = (c.x - sg.ax) * tx + (c.z - sg.az) * tz;
        if (along < -0.25 || along > sg.d + 0.25) continue;
        if (s1 > -1.5) { c.x += sg.nx * (0.3 - s1); c.z += sg.nz * (0.3 - s1); c.vx *= 0.3; c.vz *= 0.3; }
      }
    }
  },

  // ---------------------------------------------------------------- TOMA
  tomaOrder(kind, x, z) {
    const t = this.toma, s = this.squad;
    if (t.off) return 'none';
    return this.command(() => {
      if (kind === 'follow') { t.mode = 'follow'; t.face = null; }
      else if (kind === 'auto') { t.mode = 'auto'; t.face = null; }
      else if (kind === 'goto') { const p = { x, z }; this.ctx.world.clamp(p, 1.4); t.mode = 'goto'; t.gx = p.x; t.gz = p.z; t.face = null; }
      else if (kind === 'side') { if (t.mode !== 'goto') { t.mode = 'goto'; t.gx = t.x; t.gz = t.z; } t.face = s.yaw + Math.PI / 2; }
      else if (kind === 'straight') { if (t.mode !== 'goto') { t.mode = 'goto'; t.gx = t.x; t.gz = t.z; } t.face = this.crowdYaw(t.x, t.z); }
      this.emit('sfx', { k: 'beep' });
      return 'ok';
    }, kind === 'goto' ? { x, z } : null);
  },
  // TOMA sireni: oto (giderken / su sıkarken çalar) → hep açık → kapalı
  tomaSiren() { const t = this.toma; t.siren = { auto: 'on', on: 'off', off: 'auto' }[t.siren || 'auto']; this.emit('sfx', { k: 'beep' }); return 'ok'; },
  // TOMA'yı hedefe sürer (araç gibi: önce döner, sonra ilerler; yakın ve arkadaysa geri geri)
  driveToma(dt) {
    const t = this.toma, s = this.squad, fw = fwdOf(s.yaw);
    let gx, gz, face;
    if (t.mode === 'goto') { gx = t.gx; gz = t.gz; face = t.face; }
    else if (t.mode === 'auto') {
      // en sıcak kümenin 13 m gerisinde, hattın arkasında durur
      let cx = 0, cz = 0, n = 0;
      for (const c of this.civs) if ((c.st === 2 || c.st === 3) && Math.hypot(c.x - s.ax, c.z - s.az) < 32) { cx += c.x; cz += c.z; n++; }
      if (n) {
        cx /= n; cz /= n;
        const dx = cx - s.ax, dz = cz - s.az, d = Math.hypot(dx, dz) || 1;
        gx = cx - dx / d * 14; gz = cz - dz / d * 14;
        const along = (gx - s.ax) * fw.x + (gz - s.az) * fw.z;
        if (along > -3) { gx -= fw.x * (along + 3); gz -= fw.z * (along + 3); }
        face = Math.atan2(cx - gx, cz - gz);
      } else { gx = s.ax - fw.x * 8.5; gz = s.az - fw.z * 8.5; face = s.yaw; }
    } else { gx = s.ax - fw.x * 8.5; gz = s.az - fw.z * 8.5; face = s.yaw; }
    // ambulans görevi: TOMA ambulansın yolundan çekilir (hattın 14 m arkasında, 3,3 m yana)
    // ambulans görevi: TOMA ambulansın yolundaysa bir kez kenara çekilir ve ambulans gidene kadar orada bekler
    if (this.amb) {
      if (!t.yieldG) {
        const a = this.amb, ax = s.ax - fw.x * 5, az = s.az - fw.z * 5;
        // ambulans hattı: araçtan hattın arkasına; TOMA bu hatta 2,6 m'den yakınsa yol vermeli
        const vx = ax - a.x, vz = az - a.z, L = Math.hypot(vx, vz) || 1, ux = vx / L, uz = vz / L;
        const pr = clamp((t.x - a.x) * ux + (t.z - a.z) * uz, 0, L), off = (t.x - a.x - ux * pr) * -uz + (t.z - a.z - uz * pr) * ux;
        if (Math.abs(off) > 3.2 || pr >= L) t.yieldG = { x: t.x, z: t.z, stay: true };
        else {
          const sx = -uz, sz = ux, W = this.ctx.world;
          const side = Math.sign(off) || (W.inWalk(t.x + sx * 4.8, t.z + sz * 4.8, 0.2) ? 1 : -1);
          const ok = sd => W.inWalk(t.x - ux * 5 + sx * sd * 4.8, t.z - uz * 5 + sz * sd * 4.8, 0.2);
          const sd = ok(side) ? side : -side, k = 3.4 - off * sd;
          t.yieldG = { x: t.x - ux * 5 + sx * sd * k, z: t.z - uz * 5 + sz * sd * k };
        }
        t.parked = !!t.yieldG.stay;
      }
      gx = t.yieldG.x; gz = t.yieldG.z; face = null;
    } else if (t.yieldG) t.yieldG = null;
    const p = { x: gx, z: gz }; this.ctx.world.clamp(p, 1.8); gx = p.x; gz = p.z;
    const prev = { x: t.x, z: t.z, yaw: t.yaw };
    // köşe arkasındaki hedefe kavşaklardan dolaşarak git
    const wp = this.tomaWaypoint(t, gx, gz), last = wp.x === gx && wp.z === gz;
    const dx = wp.x - t.x, dz = wp.z - t.z, d = last ? Math.hypot(dx, dz) : Math.max(Math.hypot(dx, dz), 3);
    t.v = t.v || 0;
    let want = 0;
    // varış eşiği (histerezis): hedefe vardıysa ancak hedef 3,5 m'den fazla kayınca yeniden kalkar.
    // önceki hâli: hedefin 1-2 m yakınında sürekli yön düzeltip yerinde dönüyordu
    const goalD = Math.hypot(gx - t.x, gz - t.z);
    if (t.parked && goalD > (t.mode === 'goto' ? 1.5 : 3.5)) t.parked = false;
    if (!t.parked && last && goalD < (t.mode === 'goto' ? 0.8 : 1.6)) t.parked = true;
    if (!t.parked && d > 0.6) {
      const head = Math.atan2(dx, dz);
      let diff = angDiff(t.yaw, head);
      // hedef arkadaysa geri vites (dar sokakta dönemez; geri çıkar)
      const narrow = !this.ctx.world.inWalk(t.x, t.z, 3.6);
      const rev = Math.abs(diff) > 2.0 && (last ? d < 12 : narrow) || (t.revT > this.time);
      if (rev && !(t.revT > this.time) && narrow) t.revT = this.time + 2.5;
      if (rev) diff = angDiff(t.yaw, head + Math.PI);
      // dar sokakta geri giderken direksiyon düz: önce sokaktan çık, sonra dön
      // araç yerinde dönemez: direksiyon ancak tekerlek dönerken etkili (hız 0 → dönüş 0)
      const turn = rev && narrow ? 0 : clamp(diff, -0.7 * dt, 0.7 * dt) * clamp(Math.abs(t.v) / 1.2, 0, 1);
      t.yaw += turn;
      const align = Math.cos(diff);
      // yön çok farklıysa yavaş ilerleyerek döner (yerinde değil); yakın ve arkadaysa geri vites
      want = (rev ? -1 : 1) * Math.max(Math.min(last ? 4.2 : 3, d * 1.2) * Math.max(0, align), Math.min(1.4, d * 0.6));
      // sıkıştı (önü duvar): 1,6 sn geri manevra, bu sırada direksiyon hedefe döner (üç noktalı dönüş)
      if (t.stuckT > 0.7 && !(t.backT > this.time)) { t.backT = this.time + 1.6; t.stuckT = 0; }
      if (t.backT > this.time) want = -1.8;
    } else if (face != null && t.mode === 'goto' && t.face != null) {
      // yalnızca "yan dur / düz dur" emrinde: ileri-geri manevrayla yavaşça hizalanır
      const fd = angDiff(t.yaw, face);
      if (Math.abs(fd) > 0.08) {
        t.manT = (t.manT || 0) + dt;
        const dir = Math.floor(t.manT / 1.6) % 2 ? -1 : 1;  // manevra: 1,6 sn ileri, 1,6 sn geri
        want = dir * 0.9;
        t.yaw += clamp(fd * dir, -0.5 * dt, 0.5 * dt) * clamp(Math.abs(t.v) / 0.7, 0, 1) * dir;
      } else t.manT = 0;
    }
    t.v += clamp(want - t.v, -3 * dt, 2.2 * dt);
    t.stuckT = Math.max(0, (t.stuckT || 0) + (d > 2 && Math.abs(t.v) < 0.3 && want >= 0 ? dt : -dt * 2));
    t.x += Math.sin(t.yaw) * t.v * dt; t.z += Math.cos(t.yaw) * t.v * dt;
    this.tomaFit(t, prev);
    // gövde: göstericiler ve memurlar içinden geçemez (yan duran TOMA barikattır)
    const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), HW = 1.32, HL = 3.85;  // gerçek TOMA: 7.45 x 2.5 m (+ ön bıçak)
    const push = o => {
      const lx = (o.x - t.x) * cs - (o.z - t.z) * sn, lz = (o.x - t.x) * sn + (o.z - t.z) * cs;
      if (Math.abs(lx) > HW || Math.abs(lz) > HL) return;
      const ex = HW - Math.abs(lx), ez = HL - Math.abs(lz);
      let nlx = lx, nlz = lz;
      if (ex < ez) nlx = Math.sign(lx || 1) * (HW + 0.02); else nlz = Math.sign(lz || 1) * (HL + 0.02);
      o.x = t.x + nlx * cs + nlz * sn; o.z = t.z - nlx * sn + nlz * cs;
      if (Math.abs(t.v) > 1 && o.st !== undefined) { o.stun = Math.max(o.stun || 0, 0.5); }
    };
    for (const c of this.civs) if (c.st < 9 && c.st !== 6) push(c);
    for (const u of this.cops) if (!u.inTent) push(u);
  },
  // gerçek olay bölümlerinde park hâlindeki diğer TOMA'lar: içinden geçilemez
  extraTomaCollide() {
    for (const T of this.extraToma || []) {
      const cs = Math.cos(T.yaw), sn = Math.sin(T.yaw), HW = 1.32, HL = 3.85;
      const push = o => {
        const lx = (o.x - T.x) * cs - (o.z - T.z) * sn, lz = (o.x - T.x) * sn + (o.z - T.z) * cs;
        if (Math.abs(lx) > HW || Math.abs(lz) > HL) return;
        let nlx = lx, nlz = lz;
        if (HW - Math.abs(lx) < HL - Math.abs(lz)) nlx = Math.sign(lx || 1) * (HW + 0.02); else nlz = Math.sign(lz || 1) * (HL + 0.02);
        o.x = T.x + nlx * cs + nlz * sn; o.z = T.z - nlx * sn + nlz * cs;
      };
      for (const c of this.civs) if (c.st < 9) push(c);
      for (const u of this.cops) if (!u.inTent) push(u);
    }
  },

  // yürünebilir dikdörtgenler arası yol: düz görüş yoksa kavşak merkezlerinden geç
  tomaClear(ax, az, bx, bz) {
    const W = this.ctx.world, d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.2);
    for (let i = 1; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (!W.inWalk(x, z, 1.2)) return false;
      if (W.blocks.some(b => x > b.x0 - 1.3 && x < b.x1 + 1.3 && z > b.z0 - 1.3 && z < b.z1 + 1.3)) return false;
    }
    return true;
  },
  tomaWaypoint(t, gx, gz) {
    if (this.tomaClear(t.x, t.z, gx, gz)) { t.path = null; return { x: gx, z: gz }; }
    if (!t.path || Math.hypot(t.pathG.x - gx, t.pathG.z - gz) > 1.5 || this.time > t.pathT) {
      t.path = this.tomaRoute(t.x, t.z, gx, gz); t.pathG = { x: gx, z: gz }; t.pathT = this.time + 3;
    }
    const P = t.path;
    while (P.length > 1 && Math.hypot(P[0].x - t.x, P[0].z - t.z) < 3) P.shift();
    // ileri noktayı görüyorsan atla
    while (P.length > 1 && this.tomaClear(t.x, t.z, P[1].x, P[1].z)) P.shift();
    return P[0] || { x: gx, z: gz };
  },
  tomaRoute(ax, az, gx, gz) {
    const R = this.ctx.world.walkC;
    const inR = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
    const near = (x, z) => { let bi = 0, bd = 1e9; R.forEach((r, i) => { const cx = clamp(x, r.x0, r.x1), cz = clamp(z, r.z0, r.z1), d = (cx - x) ** 2 + (cz - z) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
    const a = R.findIndex(r => inR(r, ax, az)), b = R.findIndex(r => inR(r, gx, gz));
    const ia = a < 0 ? near(ax, az) : a, ib = b < 0 ? near(gx, gz) : b;
    if (ia === ib) return [{ x: gx, z: gz }];
    // kavşak: iki dikdörtgenin örtüşme merkezi
    const J = (i, j) => { const p = R[i], q = R[j], x0 = Math.max(p.x0, q.x0), x1 = Math.min(p.x1, q.x1), z0 = Math.max(p.z0, q.z0), z1 = Math.min(p.z1, q.z1); return x0 <= x1 && z0 <= z1 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2 } : null; };
    const dist = R.map(() => 1e9), prev = R.map(() => -1), pos = R.map(() => null), done = R.map(() => false);
    dist[ia] = 0; pos[ia] = { x: ax, z: az };
    for (;;) {
      let u = -1; for (let i = 0; i < R.length; i++) if (!done[i] && dist[i] < 1e9 && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === ib) break;
      done[u] = true;
      for (let v = 0; v < R.length; v++) {
        if (v === u || done[v]) continue;
        const j = J(u, v); if (!j) continue;
        const nd = dist[u] + Math.hypot(j.x - pos[u].x, j.z - pos[u].z);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pos[v] = j; }
      }
    }
    if (dist[ib] >= 1e9) return [{ x: gx, z: gz }];
    const out = [{ x: gx, z: gz }];
    for (let v = ib; prev[v] >= 0; v = prev[v]) out.unshift(pos[v]);
    return out;
  },

  // TOMA gövdesi (dikdörtgen) binalara/engellere girmesin: kenar noktalarını dışarı it, dönüş sıkışırsa geri al
  tomaFit(t, prev) {
    const W = this.ctx.world, HW = 1.25, HL = 3.8;
    const pts = [];
    for (const lz of [-HL, -HL / 3, HL / 3, HL]) for (const lx of [-HW, HW]) pts.push([lx, lz]);
    pts.push([0, HL], [0, -HL]);
    const worst = () => {
      const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw);
      let bx = 0, bz = 0, bm = 0;
      for (const [lx, lz] of pts) {
        const x = t.x + lx * cs + lz * sn, z = t.z - lx * sn + lz * cs;
        const q = { x, z }; W.clamp(q, 0.05);
        const m = (q.x - x) ** 2 + (q.z - z) ** 2;
        if (m > bm) { bm = m; bx = q.x - x; bz = q.z - z; }
      }
      return { bx, bz, bm };
    };
    let hit = false;
    for (let k = 0; k < 5; k++) {
      const w = worst();
      if (w.bm < 1e-5) break;
      t.x += w.bx; t.z += w.bz; hit = true;
    }
    if (hit) {
      t.v *= 0.6;
      const bad = worst().bm;
      if (bad > 0.02) {
        // dönüş sığmadı: eski hâli daha iyiyse ona dön
        const cur = { x: t.x, z: t.z, yaw: t.yaw };
        Object.assign(t, prev);
        if (worst().bm > bad) Object.assign(t, cur);
        t.v = 0;
      }
    }
  },

  // emirlerin telsiz gecikmesi: şef ekipten (ya da emir yerinden) 25 m'den uzaksa 1 sn
  radioDelay(pos) {
    const ch = this.chief, s = this.squad;
    const d = Math.min(Math.hypot(ch.x - s.ax, ch.z - s.az), pos ? Math.hypot(ch.x - pos.x, ch.z - pos.z) : 1e9);
    return d > 25 ? 1.0 : 0;
  }
};
