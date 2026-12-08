// v0.3 komuta arayüzü: seçim, tek tek yerleştirme, hat çizme, rota, gruplar, TOMA emirleri,
// serbest kamera, mini harita ve sahne üstü çizimler (seçim kutusu, hat, rota, hedefler).
import { ST } from './sim.js';
import { t } from './i18n.js';
import { ICON } from './ui.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fwdOf = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const $ = s => document.querySelector(s);
const fmt = (s, n) => s.replace('{n}', n);

export function initCommand(api) {
  const { app, camera, canvas, groundAt, toScreen, pickCiv, legacyTap, radio, report } = api;
  const cam = app.cam = { free: false, x: 0, z: 0, yaw: 0, dist: 1 };
  app.sel = new Set(); app.selToma = false; app.ctl = null; app.routePts = []; app.linePts = null; app.box = null;
  app.groups = [[], [], []];

  // ------------------------------------------------------------ kontrol çubuğu
  const btn = (id, ic, lbl, cls = '') => `<button class="kb ${cls}" data-k="${id}" aria-label="${lbl}">${ICON[ic]}<small>${lbl}</small></button>`;
  function build() {
    $('#ctl').innerHTML =
      `<div class="row">${btn('mode', 'free', t('c_free'))}${btn('pan', 'pan', t('c_pan'))}${btn('line', 'line', t('c_line'))}${btn('route', 'route', t('c_route'))}` +
      `<button class="kb grp" data-g="0">1</button><button class="kb grp" data-g="1">2</button><button class="kb grp" data-g="2">3</button></div>` +
      `<div class="row">${btn('follow', 'follow', t('c_follow'))}${btn('goto', 'goto', t('c_goto'))}${btn('hold', 'hold', t('c_hold'))}${btn('rotL', 'rotL', t('c_rotL'))}${btn('rotR', 'rotR', t('c_rotR'))}${app.sim && app.sim.toma.off ? '' : btn('toma', 'toma', t('toma'))}</div>`;
    $('#bCam').innerHTML = ICON.cam; $('#bCam').title = t('camFollow');
    refresh();
  }
  function setCtl(k) {
    app.ctl = app.ctl === k ? null : k;
    if (app.ctl !== 'route') app.routePts = [];
    hint();
    refresh();
  }
  function hint(force) {
    const h = force || (app.selToma ? 'h_toma' : app.ctl === 'goto' ? 'h_goto' : app.ctl === 'pan' ? 'h_pan' : app.ctl === 'line' ? 'h_line' : app.ctl === 'route' ? 'h_route' : app.sel.size ? 'h_selMove' : null);
    const e = $('#ctlHint'); e.hidden = !h; if (h) e.textContent = t(h);
  }
  function clearSel() { for (const u of app.sel) u.sel = false; app.sel.clear(); app.selToma = false; if (app.sim) app.sim.toma.sel = false; }
  function setSel(list, add = false) {
    if (!add) clearSel();
    for (const u of list) { u.sel = true; app.sel.add(u); }
    app.selToma = false; if (app.sim) app.sim.toma.sel = false;
    refresh(); hint();
  }
  function selectToma() { clearSel(); app.selToma = true; app.sim.toma.sel = true; app.ctl = null; refresh(); hint(); }
  function refresh() {
    const sim = app.sim; if (!sim) return;
    const anyHeld = sim.cops.some(u => u.hold);
    const mb = $('#ctl [data-k="mode"]');
    if (mb) { mb.innerHTML = (anyHeld ? ICON.form : ICON.free) + `<small>${anyHeld ? t('c_form') : t('c_free')}</small>`; mb.classList.toggle('lit', anyHeld); }
    document.querySelectorAll('#ctl [data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === app.ctl || (b.dataset.k === 'toma' && app.selToma) || (b.dataset.k === 'follow' && sim.squad.order === 'follow')));
    document.querySelectorAll('#ctl .grp').forEach(b => b.classList.toggle('has', app.groups[+b.dataset.g].length > 0));
    // seçim / TOMA paneli
    const sb = $('#selBar');
    if (app.selToma) {
      const T = sim.toma;
      sb.hidden = false;
      sb.innerHTML = `<b>${t('toma')}</b>` + [['t_follow', 'follow', 'follow'], ['t_goto', 'goto', 'goto'], ['t_straight', 'straight', 'straight'], ['t_side', 'side', 'side'], ['t_auto', 'auto', 'auto'], ['t_water', 'water', 'water']]
        .map(([l, ic, k]) => `<button class="kb ${(k === T.mode || (k === 'water' && app.armed === 'water')) ? 'on' : ''}" data-t="${k}">${ICON[ic]}<small>${t(l)}</small></button>`).join('') +
        `<button class="kb ${T.siren === 'on' ? 'on' : ''}" data-t="siren"><span style="font-size:20px;line-height:1">🚨</span><small>${t('t_siren_' + (T.siren || 'auto'))}</small></button>` +
        `<button class="kb" data-t="close">${ICON.x}<small>${t('c_close')}</small></button>`;
    } else if (app.sel.size) {
      sb.hidden = false;
      sb.innerHTML = `<b>${fmt(t('sel_n'), app.sel.size)}</b>` +
        (app.ctl === 'route' && app.routePts.length ? `<button class="kb" data-s="routeOk">${ICON.check}<small>${t('c_ok')} (${app.routePts.length})</small></button>` : '') +
        `<button class="kb" data-s="guard">${ICON.guard}<small>${t('guard')}</small></button>` +
        `<button class="kb" data-s="release">${ICON.release}<small>${t('c_release')}</small></button>` +
        `<button class="kb" data-s="close">${ICON.x}<small>${t('c_close')}</small></button>`;
    } else sb.hidden = true;
    $('#bCam').hidden = !cam.free;
  }
  app.refreshCtl = refresh;

  const said = r => { if (r === 'ok' || r === true) radio(t('ordered'), 'good'); else report(r); };
  $('#ctl').addEventListener('click', e => {
    const sim = app.sim; if (!sim) return;
    app.audio.unlock();
    const g = e.target.closest('.grp');
    if (g) {
      if (g._long) { g._long = false; return; }
      const i = +g.dataset.g, ids = app.groups[i];
      if (!ids.length) { if (app.sel.size) { app.groups[i] = [...app.sel].map(u => u.id); radio(fmt(t('grpSaved'), i + 1), 'good'); } else radio(fmt(t('grpEmpty'), i + 1), 'bad'); refresh(); return; }
      setSel(sim.cops.filter(u => ids.includes(u.id) && !u.down && !u.inTent));
      return;
    }
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    switch (k) {
      case 'mode': { const on = !sim.cops.some(u => u.hold); sim.setFree(on); radio(t(on ? 'freeOn' : 'freeOff'), 'good'); setTimeout(refresh, 50); break; }
      case 'pan': case 'line': case 'route': setCtl(k); break;
      case 'goto': if (app.selToma) clearSel(); setCtl('goto'); break;
      case 'follow': said(sim.squadOrder('follow')); if (app.ctl === 'goto') setCtl('goto'); break;
      case 'hold': said(sim.squadOrder('hold')); break;
      case 'rotL': sim.rotate(1); break;
      case 'rotR': sim.rotate(-1); break;
      case 'toma': if (app.selToma) { clearSel(); refresh(); hint(); } else selectToma(); break;
    }
    setTimeout(refresh, 30);
  });
  // grup tuşuna basılı tut: seçimi kaydet
  $('#ctl').addEventListener('pointerdown', e => {
    const g = e.target.closest('.grp'); if (!g) return;
    clearTimeout(g._t);
    g._t = setTimeout(() => { if (app.sel.size) { app.groups[+g.dataset.g] = [...app.sel].map(u => u.id); g._long = true; radio(fmt(t('grpSaved'), +g.dataset.g + 1), 'good'); refresh(); } }, 550);
  });
  $('#ctl').addEventListener('pointerup', e => { const g = e.target.closest('.grp'); if (g) clearTimeout(g._t); });
  $('#selBar').addEventListener('click', e => {
    const sim = app.sim; if (!sim) return;
    const b = e.target.closest('button'); if (!b) return;
    app.audio.unlock();
    if (b.dataset.t) {
      const k = b.dataset.t;
      if (k === 'close') { clearSel(); app.ctl = null; }
      else if (k === 'water') api.tool('water');
      else if (k === 'goto') { app.ctl = 'tomaGoto'; hint(); }
      else if (k === 'siren') { sim.tomaSiren(); radio(t('t_siren_' + sim.toma.siren), 'good'); }
      else said(sim.tomaOrder(k));
    } else if (b.dataset.s === 'close') { clearSel(); app.ctl = null; app.routePts = []; }
    else if (b.dataset.s === 'guard') { said(sim.guardZone([...app.sel])); }
    else if (b.dataset.s === 'release') { sim.releaseUnits([...app.sel]); clearSel(); radio(t('freeOff'), 'good'); }
    else if (b.dataset.s === 'routeOk') { said(sim.orderRoute([...app.sel], app.routePts)); app.routePts = []; app.ctl = null; }
    refresh(); hint();
  });
  $('#bCam').addEventListener('click', () => { cam.free = false; refresh(); });

  // ------------------------------------------------------------ sahnede seçim
  function pickCop(sx, sy) {
    let best = null, bd = 30 * 30;
    for (const u of app.sim.cops) {
      if (u.isChief || u.ally || u.down || u.inTent) continue;
      const s = toScreen(u.x, 1.0, u.z); if (!s.ok) continue;
      const d = (s.x - sx) ** 2 + (s.y - sy) ** 2; if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
  function onToma(sx, sy) {
    const T = app.sim.toma, s = toScreen(T.x, 1.6, T.z);
    return !T.off && s.ok && Math.hypot(s.x - sx, s.y - sy) < 46;
  }
  function tap(sx, sy) {
    const sim = app.sim; if (!sim) return;
    if (!$('#formPanel').hidden) { $('#formPanel').hidden = true; return; }
    if (app.armed) return legacyTap(sx, sy);
    const g = groundAt(sx, sy);
    if (app.ctl === 'tomaGoto' && g) { said(sim.tomaOrder('goto', g.x, g.z)); app.ctl = null; hint(); refresh(); return; }
    // kırmızı/turuncu: gözaltı
    const hot = pickCiv(sx, sy, true);
    const u = pickCop(sx, sy);
    if (hot && !u) return legacyTap(sx, sy);
    if (hot && u && Math.hypot(toScreen(hot.x, 1, hot.z).x - sx, toScreen(hot.x, 1, hot.z).y - sy) < Math.hypot(toScreen(u.x, 1, u.z).x - sx, toScreen(u.x, 1, u.z).y - sy)) return legacyTap(sx, sy);
    if (u) {
      // çift dokunma: ekrandaki aynı sınıf memurların hepsi
      const now = performance.now();
      if (app.lastTapU === u && now - app.lastTapT < 350) { setSel(sim.cops.filter(o => o.cls === u.cls && !o.isChief && !o.ally && !o.down && !o.inTent && toScreen(o.x, 1, o.z).ok && onScreen(o))); app.lastTapU = null; return; }
      app.lastTapU = u; app.lastTapT = now;
      if (mods.ctrl || mods.shift) { if (app.sel.has(u)) { u.sel = false; app.sel.delete(u); refresh(); hint(); } else setSel([u], true); }
      else if (app.sel.has(u) && app.sel.size === 1) { clearSel(); refresh(); hint(); }
      else setSel([u], false);
      return;
    }
    if (onToma(sx, sy)) { selectToma(); return; }
    if (!g) return;
    if (app.selToma) { said(sim.tomaOrder('goto', g.x, g.z)); return; }
    if (app.sel.size) {
      if (app.ctl === 'route') { app.routePts.push(g); refresh(); return; }
      said(sim.orderMove([...app.sel], g.x, g.z));
      return;
    }
    if (app.ctl === 'goto') { said(sim.squadOrder('goto', g.x, g.z)); app.ctl = null; hint(); refresh(); return; }
    legacyTap(sx, sy);
  }

  const mods = { ctrl: false, shift: false };
  const onScreen = o => { const s = toScreen(o.x, 1, o.z); return s.ok && s.x > 0 && s.y > 0 && s.x < innerWidth && s.y < innerHeight; };
  // sağ tık: seçili birimleri / TOMA'yı oraya gönder (masaüstü strateji oyunu gibi)
  function rightTap(sx, sy) {
    const sim = app.sim, g = groundAt(sx, sy); if (!sim || !g) return;
    if (app.selToma) said(sim.tomaOrder('goto', g.x, g.z));
    else if (app.sel.size) said(sim.orderMove([...app.sel], g.x, g.z));
    else said(sim.squadOrder('goto', g.x, g.z));
  }
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  function panBy(ax, ay, bx, by) {
    toFree();
    const g0 = groundAt(ax, ay), g1 = groundAt(bx, by);
    if (!g0 || !g1) return;
    cam.x += g0.x - g1.x; cam.z += g0.z - g1.z;
    const ws = app.world ? app.world.walk : [];
    if (ws.length) { cam.x = clamp(cam.x, Math.min(...ws.map(w => w.x0)) - 15, Math.max(...ws.map(w => w.x1)) + 15); cam.z = clamp(cam.z, Math.min(...ws.map(w => w.z0)) - 15, Math.max(...ws.map(w => w.z1)) + 15); }
  }
  let mid = null;

  // ------------------------------------------------------------ dokunma hareketleri
  const ptrs = new Map();
  let pinch0 = 0, ang0 = 0, cam0 = 1, yaw0 = 0, lp = null;
  function toFree() { if (!cam.free) { cam.free = true; cam.yaw = app.camYaw; cam.dist = app.camDist; const L = app.camLook || { x: 0, z: 0 }; cam.x = L.x; cam.z = L.z; refresh(); } }
  canvas.addEventListener('pointerdown', e => {
    app.audio.unlock();
    if (app.mode !== 'play') return;
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, t: performance.now(), shift: e.shiftKey, btn: e.button });
    mods.ctrl = e.ctrlKey || e.metaKey; mods.shift = e.shiftKey; mid = null;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); ang0 = Math.atan2(b.y - a.y, b.x - a.x); cam0 = app.camDist; yaw0 = app.camYaw; clearTimeout(lp);
      app.box = null; app.linePts = null; return;
    }
    if (app.armed === 'water') { const g = groundAt(e.clientX, e.clientY); if (g) report(app.sim.setWater(g)); return; }
    clearTimeout(lp);
    lp = setTimeout(() => {
      const p = ptrs.get(e.pointerId); if (!p || p.drag || Math.hypot(p.x - p.sx, p.y - p.sy) > 12) return;
      const c = pickCiv(p.x, p.y, true); if (!c) return;
      p.long = true; app.pickCiv = c;
      const pk = $('#picker'); pk.style.left = p.x + 'px'; pk.style.top = p.y + 'px'; pk.hidden = false;
    }, 450);
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    p.px = p.x; p.py = p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
      if (pinch0) { toFree(); cam.dist = clamp(cam0 * pinch0 / d, 0.45, 2.2); app.camDist = cam.dist; cam.yaw = yaw0 - (an - ang0); }
      // iki parmakla sürükle: kamerayı kaydır
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (mid) panBy(mid.x, mid.y, m.x, m.y);
      mid = m;
      return;
    }
    if (app.armed === 'water' && app.sim) { const g = groundAt(p.x, p.y); if (g) app.sim.setWater(g); return; }
    if (!p.drag && Math.hypot(p.x - p.sx, p.y - p.sy) > 14) {
      p.drag = true; clearTimeout(lp);
      // sol tık / tek parmak: seçim kutusu (masaüstü gibi); sağ-orta tık, "Kaydır" açıkken ya da silah seçiliyken: kamera
      p.kind = (p.btn === 1 || p.btn === 2 || app.ctl === 'pan' || app.armed) ? 'pan' : app.ctl === 'line' ? 'line' : 'box';
      if (p.kind === 'line') { const g = groundAt(p.sx, p.sy); app.linePts = g ? [g] : []; }
    }
    if (!p.drag) return;
    if (p.kind === 'box') app.box = { x0: p.sx, y0: p.sy, x1: p.x, y1: p.y };
    else if (p.kind === 'line') {
      const g = groundAt(p.x, p.y); const L = app.linePts;
      if (g && (!L.length || Math.hypot(g.x - L[L.length - 1].x, g.z - L[L.length - 1].z) > 0.7)) L.push(g);
    } else panBy(p.px, p.py, p.x, p.y);
  });
  const up = e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId); clearTimeout(lp);
    if (ptrs.size === 0) pinch0 = 0;
    mid = null;
    if (app.armed === 'water' && app.sim) { app.sim.setWater(null); return; }
    if (p.long || ptrs.size) { app.box = null; app.linePts = null; return; }
    const sim = app.sim; if (!sim) return;
    if (p.drag) {
      if (p.kind === 'box' && app.box) {
        const b = app.box, x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
        const list = sim.cops.filter(u => { if (u.isChief || u.ally || u.down || u.inTent) return false; const s = toScreen(u.x, 1, u.z); return s.ok && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; });
        if (list.length) setSel(list, p.shift || mods.ctrl);
        else if (!p.shift && !mods.ctrl) { clearSel(); refresh(); hint(); }
        app.box = null;
      } else if (p.kind === 'line' && app.linePts) {
        const pts = app.linePts; app.linePts = null;
        if (pts.length >= 2) {
          const units = app.sel.size ? [...app.sel] : sim.cops.filter(u => !u.isChief && !u.ally && !u.down && !u.inTent && (!u.task || u.task.type === 'post'));
          said(sim.orderLine(units, pts));
          app.ctl = null; hint(); refresh();
        }
      }
      return;
    }
    if (performance.now() - p.t < 500 && Math.hypot(p.x - p.sx, p.y - p.sy) < 14) { if (p.btn === 2) rightTap(p.x, p.y); else tap(p.x, p.y); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { app.camDist = clamp(app.camDist * (e.deltaY > 0 ? 1.08 : 0.93), 0.45, 2.2); cam.dist = app.camDist; }, { passive: true });

  // ------------------------------------------------------------ kamera
  function updateCam(dt, sim) {
    const s = sim.squad, ch = sim.chief, d = app.camDist;
    let lx, lz, yaw;
    if (!cam.free) {
      app.camYaw += clamp(((s.yaw - app.camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -0.9 * dt, 0.9 * dt);
      yaw = app.camYaw;
      const f = fwdOf(yaw), C = ch.inTent ? { x: s.ax - f.x * 5.2, z: s.az - f.z * 5.2 } : ch;
      lx = C.x + f.x * 11.5; lz = C.z + f.z * 11.5;
    } else {
      app.camYaw = yaw = cam.yaw; lx = cam.x; lz = cam.z;
      // klavye ile kamera döndürme (Z/C) ve kaydırma (ok tuşları değil; WASD şefi yürütür)
      if (app.keys.KeyZ) cam.yaw += 1.2 * dt; if (app.keys.KeyC) cam.yaw -= 1.2 * dt;
    }
    app.camLook = { x: lx, z: lz };
    const f = fwdOf(yaw), back = 10 + 11 * d;
    const px = lx - f.x * back, pz = lz - f.z * back, py = 12 * d;
    if (app.camSnap) { camera.position.set(px, py, pz); app.camSnap = false; }
    const k = Math.min(1, dt * (cam.free ? 10 : 4));
    camera.position.x += (px - camera.position.x) * k;
    camera.position.y += (py - camera.position.y) * k;
    camera.position.z += (pz - camera.position.z) * k;
    camera.lookAt(lx, 0, lz);
    return { x: lx, z: lz };
  }

  // ------------------------------------------------------------ sahne üstü çizim + mini harita
  const ov = $('#ovl'), og = ov.getContext('2d');
  const mini = $('#mini'), mg = mini.getContext('2d');
  mini.addEventListener('pointerdown', e => {
    e.stopPropagation();
    const sim = app.sim; if (!sim) return;
    const r = mini.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
    const { R, F, sc, C } = miniFrame(sim);
    // ekran → dünya
    const a = mx / sc, b = -my / sc;
    toFree(); cam.x = C.x + R.x * a + F.x * b; cam.z = C.z + R.z * a + F.z * b;
  });
  function miniFrame(sim) {
    const yaw = app.camYaw, R = { x: -Math.cos(yaw), z: Math.sin(yaw) }, F = fwdOf(yaw);
    const C = app.camLook || { x: sim.squad.ax, z: sim.squad.az };
    return { R, F, sc: mini.width / 110, C };
  }
  function drawOverlay(sim) {
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (ov.width !== Math.round(W * dpr) || ov.height !== Math.round(H * dpr)) { ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr); }
    og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, W, H);
    if (!sim) return;
    const P = (x, z, y = 0.05) => toScreen(x, y, z);
    og.lineCap = 'round'; og.lineJoin = 'round';
    // serbest birimlerin hedefleri ve rotaları (seçililerde belirgin)
    for (const u of sim.cops) {
      if (!u.hold || u.down || u.inTent) continue;
      const far = Math.hypot(u.hold.x - u.x, u.hold.z - u.z) > 1.2;
      if (!far && !u.sel) continue;
      og.strokeStyle = u.sel ? 'rgba(95,211,255,.9)' : 'rgba(95,211,255,.35)'; og.lineWidth = 2; og.setLineDash([6, 6]);
      og.beginPath(); let a = P(u.x, u.z); og.moveTo(a.x, a.y);
      for (const q of u.route || []) { const b = P(q.x, q.z); og.lineTo(b.x, b.y); }
      const h = P(u.hold.x, u.hold.z); og.lineTo(h.x, h.y); og.stroke(); og.setLineDash([]);
      og.fillStyle = u.sel ? '#5fd3ff' : 'rgba(95,211,255,.5)'; og.beginPath(); og.arc(h.x, h.y, 4, 0, 7); og.fill();
    }
    // koruma bölgeleri
    const zones = new Set(); for (const u of sim.cops) if (u.guard && !u.down && !u.inTent) zones.add(u.guard);
    for (const g of zones) {
      og.strokeStyle = 'rgba(255,138,28,.75)'; og.lineWidth = 2; og.setLineDash([7, 6]); og.beginPath();
      for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2, q = P(g.x + Math.sin(a) * g.r, g.z + Math.cos(a) * g.r); i ? og.lineTo(q.x, q.y) : og.moveTo(q.x, q.y); }
      og.stroke(); og.setLineDash([]);
    }
    // ekip hedefi
    if (sim.squad.order === 'goto') { const g = P(sim.squad.gx, sim.squad.gz); ring(g, '#f4d03f'); }
    const T = sim.toma;
    if (T.mode === 'goto' && Math.hypot(T.gx - T.x, T.gz - T.z) > 1) { const g = P(T.gx, T.gz); ring(g, '#9fd4ff'); }
    if (T.sel) { const g = P(T.x, T.z, 0.2); og.strokeStyle = '#5fd3ff'; og.lineWidth = 3; og.beginPath(); og.ellipse(g.x, g.y, 46, 26, 0, 0, 7); og.stroke(); }
    // bekleyen rota noktaları
    if (app.routePts.length) {
      og.strokeStyle = '#f4d03f'; og.lineWidth = 2.5; og.setLineDash([8, 6]); og.beginPath();
      const c0 = [...app.sel][0]; if (c0) { const a = P(c0.x, c0.z); og.moveTo(a.x, a.y); }
      for (const q of app.routePts) { const b = P(q.x, q.z); og.lineTo(b.x, b.y); }
      og.stroke(); og.setLineDash([]);
      app.routePts.forEach((q, i) => { const b = P(q.x, q.z); og.fillStyle = '#f4d03f'; og.beginPath(); og.arc(b.x, b.y, 9, 0, 7); og.fill(); og.fillStyle = '#111'; og.font = '700 12px sans-serif'; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillText(i + 1, b.x, b.y + 1); });
    }
    // çizilen hat
    if (app.linePts && app.linePts.length > 1) {
      og.strokeStyle = '#5fd3ff'; og.lineWidth = 5; og.beginPath();
      app.linePts.forEach((q, i) => { const b = P(q.x, q.z); i ? og.lineTo(b.x, b.y) : og.moveTo(b.x, b.y); }); og.stroke();
    }
    // seçim kutusu
    if (app.box) {
      const b = app.box; og.fillStyle = 'rgba(95,211,255,.12)'; og.strokeStyle = '#5fd3ff'; og.lineWidth = 1.5; og.setLineDash([5, 4]);
      og.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); og.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); og.setLineDash([]);
    }
    // şef işareti
    const ch = sim.chief;
    if (!ch.down && !ch.inTent) {
      const a = P(ch.x, ch.z, 2.35);
      if (a.ok) { og.fillStyle = '#f4d03f'; og.strokeStyle = '#1b1b1b'; og.lineWidth = 1.5; og.beginPath(); og.moveTo(a.x - 7, a.y - 9); og.lineTo(a.x + 7, a.y - 9); og.lineTo(a.x, a.y); og.closePath(); og.fill(); og.stroke(); }
    }
    function ring(g, c) { if (!g.ok) return; og.strokeStyle = c; og.lineWidth = 2.5; og.beginPath(); og.ellipse(g.x, g.y, 16, 9, 0, 0, 7); og.stroke(); og.beginPath(); og.moveTo(g.x, g.y - 22); og.lineTo(g.x, g.y); og.stroke(); }
    drawMini(sim);
  }
  let miniN = 0;
  function drawMini(sim) {
    if ((miniN++ & 1) === 1) return;
    const Wm = mini.width, Hm = mini.height;
    const { R, F, sc, C } = miniFrame(sim);
    const M = (x, z) => { const dx = x - C.x, dz = z - C.z; return [Wm / 2 + (dx * R.x + dz * R.z) * sc, Hm / 2 - (dx * F.x + dz * F.z) * sc]; };
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.fillStyle = 'rgba(12,16,22,.92)'; mg.fillRect(0, 0, Wm, Hm);
    mg.fillStyle = '#3a414b';
    for (const w of app.world.walk) {
      const pts = [M(w.x0, w.z0), M(w.x1, w.z0), M(w.x1, w.z1), M(w.x0, w.z1)];
      mg.beginPath(); pts.forEach((p, i) => i ? mg.lineTo(p[0], p[1]) : mg.moveTo(p[0], p[1])); mg.closePath(); mg.fill();
    }
    const map = app.cur.map;
    if (sim.mission === 'hold') {
      const a = M(-80, map.defendZ), b = M(80, map.defendZ);
      mg.strokeStyle = '#e23246'; mg.lineWidth = 1.5; mg.beginPath(); mg.moveTo(a[0], a[1]); mg.lineTo(b[0], b[1]); mg.stroke();
    }
    const dot = (x, z, r, c) => { const p = M(x, z); mg.fillStyle = c; mg.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); };
    for (const c of sim.civs) {
      if (c.st >= ST.HURT && c.st !== ST.GRAB && c.st !== ST.ESC) continue;
      dot(c.x, c.z, 1, c.st === ST.RED ? '#ff3b3b' : c.st === ST.ORA ? '#ff9a2a' : c.st === ST.YEL ? '#e8d26a' : '#9aa3ae');
    }
    dot(map.van[0], map.van[1], 3, '#d9dde3'); dot(map.tent[0], map.tent[1], 3, '#eef0e8');
    if (!sim.toma.off) dot(sim.toma.x, sim.toma.z, 3.2, '#9fd4ff');
    for (const u of sim.cops) if (!u.inTent && !u.isChief) dot(u.x, u.z, 1.7, u.down ? '#ff5f6c' : u.sel ? '#5fd3ff' : u.ally ? '#8a93a8' : '#3d7bff');
    dot(sim.chief.x, sim.chief.z, 2.6, '#f4d03f');
    // kamera görüşü
    mg.strokeStyle = 'rgba(255,255,255,.35)'; mg.lineWidth = 1; mg.strokeRect(Wm / 2 - 14, Hm / 2 - 22, 28, 34);
  }

  function selectAll() { if (app.sim) setSel(app.sim.cops.filter(u => !u.isChief && !u.ally && !u.down && !u.inTent)); }
  return { build, refresh, updateCam, drawOverlay, clearSel, tap, selectAll,
    reset() { clearSel(); app.ctl = null; app.routePts = []; app.linePts = null; app.box = null; cam.free = false; app.groups = [[], [], []]; hint('h_box'); clearTimeout(app.boxHintT); app.boxHintT = setTimeout(() => hint(), 9000); } };
}
