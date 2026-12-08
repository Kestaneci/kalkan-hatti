// Kalkan Hattı — giriş noktası: sahne, giriş (joystick/dokunma/klavye), HUD ve oyun akışı.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COUNTRIES, CLASSES, FORMATIONS, MAPS, SHOP, CUR as CURM, SPECIAL_UNITS, POLICE_BARRIERS, OFFICER_GEAR, UNIFORM, EVENTS } from './config.js';
import { t, tn, setLang, getLang } from './i18n.js';
import { HumanRig, QuadRig } from './rig.js';
import { World } from './world.js';
import { FX } from './fx.js';
import { Sim, ST, frontSlots } from './sim.js';
import { drawCivs, drawCops } from './draw.js';
import { Audio } from './audio.js';
import { UI, ICON, formationIcon, hireCost, MAX_SQUAD, esc } from './ui.js';
import { loadSave, writeSave, newCareer, makeOfficer, mapOrder, mapUnlocked, rankUp } from './save.js';
import { cosm, cosmColor, COSMETICS, canLearn, recordWave, dailyRecord, daily, recordEndless, endlessScore } from './meta.js';
import { VoiceCommands } from './speech.js';
import { initCommand } from './command.js';
import { SLOGANS, SIGN_STYLE, EVENT_SLOGANS } from './slogans.js';
import { checkUpdate } from './updater.js';
import { VERSION, BUILD } from './version.js';
import { EQUIP, isUnlocked, grantUnlocks, nextWave as nextWaveOf } from './gear.js';
import { applyHud, openHudEditor } from './hudedit.js';
import { startTutorial } from './tutorial.js';
import { Recorder, Player } from './replay.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CUR = c => CURM[c] || '€';

const app = {
  save: loadSave(), career: null, audio: new Audio(), mode: 'loading', unlockAll: params.has('unlock'),
  armed: null, tpause: false, camDist: 1, camYaw: 0, move: { x: 0, z: 0 }, keys: {}, joy: { x: 0, y: 0 }
};
window.app = app;
setLang(app.save.settings.lang);
app.audio.voiceOn = app.save.settings.voice;
app.audio.setVolume(app.save.settings.sfx);
if (app.save.current) app.career = app.save.careers[app.save.current];

// ---------------------------------------------------------------- sahne
const canvas = $('#c');
// ekran kartı yoklaması: donanım hızlandırma kapalıysa (yazılımla çizim) kenar yumuşatmayı baştan kapat
const GPU = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl && gl.getExtension('WEBGL_lose_context')?.loseContext();
    return r;
  } catch (e) { return ''; }
})();
const SOFT_GPU = /swiftshader|llvmpipe|software|basic render/i.test(GPU);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !SOFT_GPU, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 600);
const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b5f52, 1.0);
const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);
const flashL = new THREE.PointLight(0xff2020, 0, 18, 1.6);
scene.add(flashL);

// ---------------------------------------------------------------- performans ölçer + otomatik kalite
// PF: son 1 sn'nin ortalama kare süresi, simülasyon / sahne hazırlama / çizim (CPU) ms'leri
const PF = { n: 0, sim: 0, draw: 0, ren: 0, t0: performance.now(), fps: 60, low: 0, drop: 0, scale: 1, out: null };
function pfTick(now) {
  PF.n++;
  const el = now - PF.t0;
  if (el < 1000) return;
  PF.fps = PF.n * 1000 / el;
  const k = 1 / PF.n, txt = `${PF.fps.toFixed(0)} FPS · sim ${(PF.sim * k).toFixed(1)} · sahne ${(PF.draw * k).toFixed(1)} · çizim ${(PF.ren * k).toFixed(1)} ms · ${Math.round(renderer.domElement.width)}×${Math.round(renderer.domElement.height)}${PF.scale < 1 ? ' · çöz ' + Math.round(PF.scale * 100) + '%' : ''}`;
  PF.txt = txt;
  if (app.save.settings.fps || params.has('fps')) {
    if (!PF.out) PF.out = Object.assign(document.body.appendChild(document.createElement('div')), { id: 'fpsBox' });
    PF.out.hidden = false; PF.out.textContent = txt + (GPU ? ' · ' + GPU.replace(/ANGLE \(|\)$/g, '').slice(0, 60) : '');
  } else if (PF.out) PF.out.hidden = true;
  // otomatik kalite: oyun/vitrin açıkken 3 sn üst üste 24 FPS altı → gölgeleri kapat, sonra çözünürlüğü düşür
  if ((app.sim || app.showcase) && document.visibilityState === 'visible' && app.save.settings.autoQ !== false) {
    PF.low = PF.fps < 24 ? PF.low + 1 : 0;
    if (PF.low >= 3) { PF.low = 0; degrade(); }
  }
  PF.n = 0; PF.sim = PF.draw = PF.ren = 0; PF.t0 = now;
}
function degrade() {
  if (app.save.settings.quality === 'high') { app.save.settings.quality = 'low'; applyQuality(); radio(t('perfLow')); return; }
  if (PF.scale > 0.4) { PF.scale = Math.max(0.4, PF.scale - 0.2); applyQuality(); if (PF.drop++ === 0) radio(t('perfLow')); }
}

function applyQuality() {
  const hi = app.save.settings.quality === 'high';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1) * PF.scale);
  renderer.shadowMap.enabled = hi;
  sun.castShadow = hi;
  resize();
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (app.fx) app.fx.setScale(h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)));
}
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- yükleme
const G = {};
const mats = {};
// Gömülü glTF'i (base64 tampon) bellekte .glb'ye çevirir: sayfa güvenlik kuralları
// "data:" adreslerini indirmeyi engellediği için tamponu kendimiz çözüyoruz.
function toGLB(json) {
  const uri = json.buffers[0].uri, b64 = uri.slice(uri.indexOf(',') + 1);
  const raw = atob(b64), bin = new Uint8Array(raw.length);
  for (let k = 0; k < raw.length; k++) bin[k] = raw.charCodeAt(k);
  delete json.buffers[0].uri;
  json.buffers[0].byteLength = bin.length;
  let js = new TextEncoder().encode(JSON.stringify(json));
  const jPad = (4 - js.length % 4) % 4, bPad = (4 - bin.length % 4) % 4;
  const jl = js.length + jPad, bl = bin.length + bPad;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true);
  out.set(js, 20); out.fill(0x20, 20 + js.length, 20 + jl);
  const o = 20 + jl;
  dv.setUint32(o, bl, true); dv.setUint32(o + 4, 0x004E4942, true);
  out.set(bin, o + 8);
  return out.buffer;
}

async function loadAssets() {
  const loader = new GLTFLoader();
  const files = ['people', 'vehicles', 'city'];
  for (let i = 0; i < files.length; i++) {
    $('#loadTxt').textContent = `${t('loading')} · ${files[i]}`;
    const res = await fetch(`assets/models/${files[i]}.gltf.json`);
    if (!res.ok) throw new Error(files[i] + ' HTTP ' + res.status);
    const g = await loader.parseAsync(toGLB(await res.json()), '');
    g.scene.traverse(o => { if (o.isMesh) { G[o.name] = o.geometry; } });
    $('#loadBar').style.width = ((i + 1) / files.length * 100) + '%';
  }
  mats.body = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mats.static = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mats.shield = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.78 });
  mats.ring = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
}

function textTex(text, w, h, color, bg, font) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = h * 0.72;
  g.font = `800 ${size}px ${font || 'Arial, sans-serif'}`;
  while (g.measureText(text).width > w * 0.92 && size > 8) { size -= 2; g.font = `800 ${size}px Arial, sans-serif`; }
  g.fillText(text, w / 2, h / 2 + 2);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

// pankart dokusu: çok satırlı, ortalı, kalın yazı
function signTex(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = Math.max(4, h * 0.025); g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = text.split(' ');
  let size = h * 0.42, lines;
  for (;;) {
    g.font = `900 ${size}px "Barlow Condensed", Impact, Arial, sans-serif`;
    lines = []; let cur = '';
    for (const wd of words) { const tr = cur ? cur + ' ' + wd : wd; if (g.measureText(tr).width > w * 0.88 && cur) { lines.push(cur); cur = wd; } else cur = tr; }
    lines.push(cur);
    if ((lines.length * size * 1.05 <= h * 0.84 && lines.every(l => g.measureText(l).width <= w * 0.9)) || size < 12) break;
    size -= 4;
  }
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + size * 0.04));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}
let bannerMeshes = null, barrDump = null, barrBar = null, carMesh = null;
function setSlogans(origin, evId) {
  const L = (evId && EVENT_SLOGANS[evId]) || SLOGANS[origin] || SLOGANS.tr;
  const signs = L.signs.map((txt, i) => signTex(txt, 384, 256, SIGN_STYLE[i % SIGN_STYLE.length][0], SIGN_STYLE[i % SIGN_STYLE.length][1]));
  rigs.civ.setSignTextures(signs);
  if (!bannerMeshes) {
    const geo = new THREE.PlaneGeometry(1, 1);
    bannerMeshes = L.signs.map(() => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.FrontSide }), 24); m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  }
  L.signs.forEach((txt, i) => { const m = bannerMeshes[i]; if (m.material.map) m.material.map.dispose(); m.material.map = signTex(txt, 1024, 300, SIGN_STYLE[(i + 3) % SIGN_STYLE.length][0], SIGN_STYLE[(i + 3) % SIGN_STYLE.length][1]); m.material.needsUpdate = true; });
}

// ülke bayrağı (gerçek oranlara yakın)
function drawFlag(g, country, x, y, w, h) {
  if (country === 'tr') {
    g.fillStyle = '#e30a17'; g.fillRect(x, y, w, h);
    const G = h, cx = x + G * 0.5, cy = y + h / 2;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, G * 0.25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(cx + G * 0.0625, cy, G * 0.2, 0, Math.PI * 2); g.fill();
    const sx = cx + G * 0.333, r = G * 0.125;
    g.fillStyle = '#fff'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, rr = i % 2 ? r * 0.382 : r; g.lineTo(sx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.fill();
  } else if (country === 'de' || country === 'es') {
    // yatay bantlar (İspanya: 1-2-1 oranı)
    const c = country === 'de' ? [['#000', 1], ['#dd0000', 1], ['#ffce00', 1]] : [['#aa151b', 1], ['#f1bf00', 2], ['#aa151b', 1]];
    const tot = c.reduce((a, b) => a + b[1], 0); let yy = y;
    for (const [col, k] of c) { g.fillStyle = col; g.fillRect(x, yy, w, h * k / tot + 1); yy += h * k / tot; }
  } else if (country === 'gr') {
    // 9 mavi-beyaz şerit + sol üstte beyaz haç
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff' : '#0d5eaf'; g.fillRect(x, y + i * h / 9, w, h / 9 + 1); }
    const q = h * 5 / 9; g.fillStyle = '#0d5eaf'; g.fillRect(x, y, q, q);
    g.fillStyle = '#fff'; g.fillRect(x + q * 0.4, y, q * 0.2, q); g.fillRect(x, y + q * 0.4, q, q * 0.2);
  } else if (country === 'gb') {
    // Union Jack: mavi zemin, beyaz + kırmızı çaprazlar, beyaz + kırmızı haç
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#012169'; g.fillRect(x, y, w, h);
    const line = (x0, y0, x1, y1, lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    line(x, y, x + w, y + h, h * 0.2, '#fff'); line(x + w, y, x, y + h, h * 0.2, '#fff');
    line(x, y, x + w, y + h, h * 0.067, '#c8102e'); line(x + w, y, x, y + h, h * 0.067, '#c8102e');
    g.fillStyle = '#fff'; g.fillRect(x + w / 2 - h / 6, y, h / 3, h); g.fillRect(x, y + h / 3, w, h / 3);
    g.fillStyle = '#c8102e'; g.fillRect(x + w / 2 - h / 10, y, h / 5, h); g.fillRect(x, y + h * 0.4, w, h / 5);
    g.restore();
  } else {
    const c = country === 'fr' ? ['#002395', '#fff', '#ed2939'] : ['#009246', '#fff', '#ce2b37'];
    c.forEach((col, i) => { g.fillStyle = col; g.fillRect(x + i * w / 3, y, w / 3 + 1, h); });
  }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
}
const LIVERY = {
  tr: { text: 'POLİS', band: '#1f3f8f', fg: '#fff', sub: 'ÇEVİK KUVVET', num: '155' },
  fr: { text: 'POLICE', band: '#0b2a6f', fg: '#fff', sub: 'CRS', num: '17', tri: ['#002395', '#fff', '#ed2939'] },
  it: { text: 'POLIZIA', band: '#fff', fg: '#1d3d8f', sub: 'REPARTO MOBILE', num: '113', tri: ['#009246', '#fff', '#ce2b37'] },
  de: { text: 'POLIZEI', band: '#1b4d9c', fg: '#fff', sub: 'BEREITSCHAFTSPOLIZEI', num: '110', tri: ['#e8eaee', '#1b4d9c', '#e8eaee'] },
  gb: { text: 'POLICE', band: '#0f2f8a', fg: '#fff', sub: 'METROPOLITAN POLICE', num: '999', battenburg: ['#0f2f8a', '#f6e21a'] },
  es: { text: 'POLICÍA', band: '#0b3d91', fg: '#fff', sub: 'POLICÍA NACIONAL · UIP', num: '091', tri: ['#aa151b', '#f1bf00', '#aa151b'] },
  gr: { text: 'ΑΣΤΥΝΟΜΙΑ', band: '#0d5eaf', fg: '#fff', sub: 'ΕΛΛΗΝΙΚΗ ΑΣΤΥΝΟΜΙΑ', num: '100', tri: ['#fff', '#0d5eaf', '#fff'] }
};
function liveryTex(country, w, h, small) {
  const L = LIVERY[country] || LIVERY.tr;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const by = h * (small ? 0.18 : 0.36), bh = h * (small ? 0.64 : 0.4);
  g.fillStyle = L.band; g.fillRect(0, by, w, bh);
  if (L.battenburg) { const n = 16; for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { g.fillStyle = L.battenburg[(i + r) % 2]; g.fillRect(i * w / n, by + bh + r * h * 0.06, w / n + 1, h * 0.06); } }
  else if (L.tri) L.tri.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, by + bh + i * h * 0.035, w, h * 0.035); });
  else { g.fillStyle = '#c8102e'; g.fillRect(0, by + bh, w, h * 0.04); }
  g.fillStyle = L.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${bh * 0.78}px "Barlow Condensed", Impact, Arial, sans-serif`;
  g.fillText(L.text, w * 0.56, by + bh / 2 + bh * 0.04);
  const fh = bh * 0.72; drawFlag(g, country, w * 0.05, by + (bh - fh) / 2, fh * 1.5, fh);
  if (!small) {
    g.fillStyle = 'rgba(20,28,40,.85)'; g.font = `800 ${h * 0.12}px "Barlow Condensed", Arial, sans-serif`;
    g.fillText(L.sub, w * 0.56, by - h * 0.1);
    g.font = `800 ${h * 0.1}px "Barlow Condensed", Arial, sans-serif`; g.fillText(L.num, w * 0.9, by + bh + h * 0.16);
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

let rigs = null;
function buildRigs(country) {
  if (rigs) for (const r of [rigs.civ, rigs.cop]) for (const p of r.all()) scene.remove(p.mesh);
  if (rigs) for (const p of [rigs.horse.body, rigs.horse.leg, rigs.dog.body, rigs.dog.leg]) scene.remove(p.mesh);
  const C = COUNTRIES[country], U = UNIFORM[country] || UNIFORM.tr;
  const mat = tx => new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false });
  // kask arkası işareti: birlik numarası, Met "U" kimlik numarası ya da Yunan MAT takım üçgeni
  const markTex = (kind, col, n) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    if (kind === 'tri') { g.fillStyle = col; g.beginPath(); g.moveTo(64, 4); g.lineTo(118, 60); g.lineTo(10, 60); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; g.stroke(); }
    else { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 46px "Barlow Condensed", Arial'; g.fillText(kind === 'U' ? 'U' + n : String(n), 64, 34); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  };
  const bandTex = (text, bg, fg) => textTex(text, 256, 56, fg, bg);
  const flagC = document.createElement('canvas'); flagC.width = 96; flagC.height = 64; drawFlag(flagC.getContext('2d'), country, 2, 2, 92, 60);
  const flagTx = new THREE.CanvasTexture(flagC); flagTx.colorSpace = THREE.SRGBColorSpace;
  const looks = [{ back: C.back, chest: U.chest, hf: U.helmet, mark: U.mark, markCol: U.markCol, n: 21 },
    ...(SPECIAL_UNITS[country] || []).map((d, i) => ({ back: d.back, chest: d.short, hf: d.short, mark: U.mark === 'tri' ? 'tri' : 'num', markCol: d.band || (U.mark === 'tri' ? '#d22' : '#fff'), n: 8 + i, band: d.band }))];
  const decal = {
    backGeo: new THREE.PlaneGeometry(0.46, 0.13), chestGeo: new THREE.PlaneGeometry(0.3, 0.075),
    hfGeo: new THREE.PlaneGeometry(0.17, 0.04), hbGeo: new THREE.PlaneGeometry(0.11, 0.055), patchGeo: new THREE.PlaneGeometry(0.09, 0.062),
    looks: looks.map(L => ({
      backMat: mat(textTex(L.back, 512, 128, '#f4f1e8')),
      chestMat: mat(textTex(L.chest, 512, 128, '#f4f1e8')),
      hfMat: mat(L.band ? bandTex(L.hf, L.band, '#111') : textTex(L.hf, 256, 56, '#f4f1e8')),
      hbMat: mat(markTex(L.mark, L.markCol, L.n))
    })),
    patchMat: new THREE.MeshBasicMaterial({ map: flagTx }),
    shieldGeo: new THREE.PlaneGeometry(0.5, 0.16),
    shieldMat: new THREE.MeshBasicMaterial({ map: textTex(C.shieldText, 512, 140, '#ffffff'), transparent: true, depthWrite: false, side: THREE.DoubleSide })
  };
  rigs = {
    civ: new HumanRig(scene, G, mats, 'civ', 300),
    cop: new HumanRig(scene, G, mats, 'cop', 72, decal),
    horse: new QuadRig(scene, G, mats.body, 'horse_body', 'horse_leg', 6, { h: 1.45, lx: 0.27, lzF: 0.72, lzB: 0.78, ly: -0.15 }),
    dog: new QuadRig(scene, G, mats.body, 'dog_body', 'dog_leg', 6, { h: 0.42, lx: 0.1, lzF: 0.26, lzB: 0.26, ly: -0.06 })
  };
  const sh = app.save.settings.quality === 'high';
  for (const r of [rigs.civ, rigs.cop]) for (const p of r.all()) if (p.mesh.castShadow) p.mesh.castShadow = sh;
}

// ---------------------------------------------------------------- dünya / hava
let world = null, tomaObj = null, barrierMesh = null, droneMesh = null, ambMesh, van2Mesh = null, ambLight = null;
function setWorld(map, country) {
  if (world) world.dispose();
  world = new World(scene, G, mats, map, app.save.settings.quality);
  app.world = world;
  const C = COUNTRIES[country || 'tr'];
  const vcol = (app.career && cosmColor(app.career, 'vehicle')) || C.vehicle;
  world.setVanColor(vcol);
  if (!app.fx) { app.fx = new FX(scene, G, mats); resize(); }
  app.fx.reset();
  // TOMA
  if (tomaObj) scene.remove(tomaObj.g);
  const g = new THREE.Group();
  const tm = mats.static.clone(); tm.color = new THREE.Color(vcol);
  const body = new THREE.Mesh(G.toma, tm); body.castShadow = true;
  const gun = new THREE.Mesh(G.toma_gun, tm); gun.position.set(0, 3.48, 1.1); gun.castShadow = true;
  g.add(body, gun); scene.add(g);
  // ülke yazısı + bayrak çıkartmaları (TOMA tank yanları, arka; ring aracı yanları)
  const liv = liveryTex(country, 1024, 340), livS = liveryTex(country, 1024, 200, true);
  const lm = new THREE.MeshLambertMaterial({ map: liv, transparent: true, alphaTest: 0.3 }), lmS = new THREE.MeshLambertMaterial({ map: livS, transparent: true, alphaTest: 0.3 });
  for (const sd of [-1, 1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.6), lm); d.position.set(sd * 1.262, 2.15, -1.2); d.rotation.y = sd * Math.PI / 2; g.add(d);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.82), lmS); v.position.set(sd * 1.075, 1.3, 0); v.rotation.y = sd * Math.PI / 2; world.van.add(v);
  }
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), lmS); rear.position.set(-0.45, 2.95, -3.725); rear.rotation.y = Math.PI; g.add(rear);
  tomaObj = { g, gun };
  g.visible = false;
  if (!barrierMesh) {
    barrierMesh = {};
    for (const B of POLICE_BARRIERS) { const m = new THREE.InstancedMesh(G[B.model] || G.barrier, mats.static, 32); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); barrierMesh[B.id] = m; }
    droneMesh = new THREE.Mesh(G.drone, mats.body); droneMesh.scale.setScalar(2.2); droneMesh.visible = false; scene.add(droneMesh);
    ambMesh = new THREE.Mesh(G.ambulance, mats.static); ambMesh.castShadow = true; ambMesh.visible = false; scene.add(ambMesh);
    van2Mesh = new THREE.Mesh(G.van, mats.static); van2Mesh.castShadow = true; van2Mesh.visible = false; scene.add(van2Mesh);
    ambLight = new THREE.PointLight(0x3060ff, 0, 16, 1.6); scene.add(ambLight);
    barrDump = new THREE.InstancedMesh(G.dumpster, mats.static, 40); barrDump.count = 0; barrDump.castShadow = true; barrDump.frustumCulled = false; scene.add(barrDump);
    barrBar = new THREE.InstancedMesh(G.barrier, mats.body, 60); barrBar.count = 0; barrBar.castShadow = true; barrBar.frustumCulled = false; scene.add(barrBar);
    carMesh = new THREE.InstancedMesh(G.car, mats.static, 6); carMesh.count = 0; carMesh.castShadow = true; carMesh.frustumCulled = false; scene.add(carMesh);
  }
}

function setWeather(w) {
  const night = w.includes('night'), rain = w.includes('rain'), fog = w === 'fog';
  const sky = night ? 0x0b1020 : fog ? 0x9aa1a8 : rain ? 0x7d8794 : 0xa9c4dc;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, fog ? 6 : night ? 28 : rain ? 40 : 90, fog ? 58 : night ? 140 : rain ? 170 : 280);
  hemi.color.set(night ? 0x5a6a9a : 0xdfeeff); hemi.groundColor.set(night ? 0x241e1a : 0x6b5f52);
  hemi.intensity = night ? 0.75 : rain ? 0.85 : fog ? 0.9 : 1.05;
  sun.color.set(night ? 0x9fb4ff : 0xfff1dc);
  sun.intensity = night ? 0.35 : rain ? 0.6 : fog ? 0.5 : 1.6;
  if (world) world.glow.visible = night;
  app.fx.rain.visible = rain;
  app.night = night;
}

const extraTomaObjs = [];
// ---------------------------------------------------------------- UI
app.rec = new Recorder();
const ui = new UI(app);
app.ui = ui;
app.action = (a, d) => {
  const S = app.save;
  switch (a) {
    case 'menu': showMenu(); break;
    case 'countries': ui.countries(); break;
    case 'pickCountry':
      if (!S.careers[d.id]) S.careers[d.id] = newCareer(d.id);
      S.current = d.id; app.career = S.careers[d.id]; writeSave(S);
      buildRigs(d.id); rigsCountry = d.id; startShowcase(); ui.maps(); break;
    case 'events': app.event = null; ui.events(); break;
    case 'eventBrief': ui.eventBrief(d.ev, +d.n); break;
    case 'eventStart': startEvent(d.ev, +d.n); break;
    case 'continue': { app.event = null; const nx = nextWaveOf(app.career, app.unlockAll); if (nx) startGame(nx.map.id, nx.w); else ui.maps(); break; }
    case 'tutorial': {
      if (!app.career) { const c = S.current || 'tr'; if (!S.careers[c]) S.careers[c] = newCareer(c); S.current = c; app.career = S.careers[c]; writeSave(S); }
      startGame(mapOrder(app.career.country)[0].id, 0, null, true); break;
    }
    case 'hudEdit': hudEdit(d.from); break;
    case 'maps': if (app.sim) endGame(); app.afterShop = 'maps'; ui.maps(); break;
    case 'shop': app.afterShop = 'maps'; ui.shop('market'); break;
    case 'shopNext': app.afterShop = 'report'; ui.shop('market'); break;
    case 'report': ui.report(app.lastResult, app.lastCtx); break;
    case 'shopTab': ui.shop(d.tab); break;
    case 'buy': buy(d.id); ui.shop(ui.shopTab); break;
    case 'offSel': ui.offSel = ui.offSel === d.id ? null : d.id; ui.shop('team'); break;
    case 'offBuy': {
      const o = app.career.squad.find(x => x.id === d.id), G = OFFICER_GEAR.find(x => x.id === d.g);
      if (o && G) { const g = (o.gear ||= {}), lv = g[G.id] || 0; if (lv < G.max && app.career.money >= G.cost[lv]) { app.career.money -= G.cost[lv]; g[G.id] = lv + 1; app.audio.sfx('cash'); writeSave(S); } }
      ui.shop('team'); break;
    }
    case 'start': app.event = null; startGame(d.map, +d.w); break;
    case 'retry': if (app.event) { startEvent(app.event.ev.id, app.event.ni); break; } if (app.cur.endless != null && app.run) { app.run.waves = app.cur.endless; startGame(app.cur.map.id, 0, app.cur.endless); } else startGame(app.cur.map.id, app.cur.wave); break;
    case 'next': nextWave(); break;
    case 'settings': ui.settings(d.from); break;
    case 'setting': {
      let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v)) v = +v;
      S.settings[d.k] = v; writeSave(S);
      if (d.k === 'lang') { setLang(v); i18nHud(); }
      if (d.k === 'voice') app.audio.voiceOn = v;
      if (d.k === 'sfx') app.audio.setVolume(v);
      if (d.k === 'quality') { PF.scale = 1; PF.drop = 0; applyQuality(); }
      if (d.k === 'mic' && !v) mic.stop();
      if (d.k === 'diff' && document.querySelector('.maps')) { ui.maps(); break; }
      ui.settings(ui.settingsFrom); break;
    }
    case 'pause': ui.pause(); break;
    case 'replay': startReplay(); break;
    case 'resume': ui.clear(); app.mode = 'play'; break;
    case 'achievements': ui.achievements(); break;
    case 'claimDaily': {
      const D = daily(S), task = D.list[+d.i];
      if (task && !task.claimed && task.prog >= task.goal) { task.claimed = true; app.career.money += task.reward; app.audio.sfx('cash'); writeSave(S); }
      ui.achievements(); break;
    }
    case 'learn': if (canLearn(app.career, d.id)) { (app.career.skills ||= {})[d.id] = true; app.audio.sfx('cash'); writeSave(S); } ui.shop('chief'); break;
    case 'cosmBuy': {
      const x = COSMETICS[d.slot].find(c => c.id === d.id), cs = cosm(app.career);
      if (x && app.career.money >= x.cost && !cs.owned.includes(x.id)) { app.career.money -= x.cost; cs.owned.push(x.id); cs[d.slot] = x.id; app.audio.sfx('cash'); writeSave(S); if (d.slot === 'vehicle') startShowcase(); }
      ui.shop('look'); break;
    }
    case 'cosmSet': { const cs = cosm(app.career); if (cs.owned.includes(d.id)) { cs[d.slot] = d.id; writeSave(S); if (d.slot === 'vehicle') startShowcase(); } ui.shop('look'); break; }
    case 'endless': app.run = { mapId: d.map, waves: 0, arrests: 0, tasks: 0, hurt: 0 }; startGame(d.map, 0, 0); break;
    case 'endlessNext': startGame(app.run.mapId, 0, app.run.waves); break;
    case 'endlessQuit': {
      const r = app.run; app.run = null;
      const rank = recordEndless(S, r.mapId, app.career.country, r); writeSave(S);
      if (app.sim) endGame();
      ui.board(r.mapId, rank); break;
    }
    case 'board': ui.board(d.map); break;
  }
};

function showMenu() {
  if (app.sim) endGame();
  app.mode = 'menu';
  $('#hud').hidden = true;
  const cc = (app.career && app.career.country) || app.save.current || 'tr';
  if (!app.showcase || app.showcaseCountry !== cc) startShowcase();
  ui.menu();
}

// ---------------------------------------------------------------- vitrin sahnesi: ana menünün arkasında canlı bir olay
let rigsCountry = null, showT = 0;
function copLooks(sim, car, C) {
  const uni = new THREE.Color(cosmColor(car, 'uniform') || C.uniform), hel = new THREE.Color(cosmColor(car, 'helmet') || C.helmet);
  const skins = ['#f1c9a5', '#e2b08a', '#c88f65', '#a8744e', '#f6d7bf'].map(h => new THREE.Color(h));
  for (const u of sim.cops) {
    const h = u.isChief ? new THREE.Color('#e8e4da') : u.cls === 'medic' ? new THREE.Color('#f1f1f1') : u.cls === 'gas' ? new THREE.Color('#4b5442') : hel;
    u.col = { torso: uni, pants: uni, skin: skins[(u.id * 7) % skins.length], helmet: h };
  }
  app.skins = skins;
  app.look = { colFor: u => u.col, horse: new THREE.Color('#6b4a2e'), dog: new THREE.Color('#3a2c22'), masked: !!car.upgrades.up_mask };
}
function startShowcase() {
  if (app.audio) app.audio.chantDir = null;
  if (app.sim || !G.toma) return;
  const c = (app.career && app.career.country) || app.save.current || 'tr', C = COUNTRIES[c];
  const car = newCareer(c);
  if (app.career) car.cosm = app.career.cosm;
  for (let i = 0; i < 9; i++) car.squad.push({ ...car.squad[0], id: 's' + i, cls: 'shield' });
  const map = mapOrder(c)[0];
  if (!rigs || rigsCountry !== c) { buildRigs(c); rigsCountry = c; }
  setWorld(map, c); setSlogans(map.origin); app.origin = map.origin;
  setWeather('night'); hemi.intensity = 1.05;
  const sim = new Sim({ world, fx: app.fx, map, mapIdx: 0, wave: 3, endless: null, career: car, country: C, settings: { ...app.save.settings, roe: 'def' }, move: { x: 0, z: 0 }, locked: new Set(), emit: () => {} });
  sim.start();
  copLooks(sim, car, C);
  for (let i = 0; i < 30 * 14; i++) { sim.update(1 / 30); sim.state = 'play'; app.fx.update(1 / 30, app.night, camera.position); }
  sim.burnCar();
  tomaObj.g.visible = true;
  app.showcase = sim; app.showcaseCountry = c; showT = 0;
}
function stopShowcase() { app.showcase = null; }
function showcaseCam(dt, sim) {
  showT += dt;
  const s = sim.squad, fw = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
  const cx = s.ax + fw.x * 5, cz = s.az + fw.z * 5;
  const a = s.yaw + Math.PI + Math.sin(showT * 0.06) * 0.45, r = 14 + Math.sin(showT * 0.045) * 3, h = 6.2 + Math.sin(showT * 0.08) * 1.4;
  const p = { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r };
  world.clamp(p, 1.2);
  const k = showT < 0.05 ? 1 : Math.min(1, dt * 2);
  camera.position.x += (p.x - camera.position.x) * k; camera.position.y += (h - camera.position.y) * k; camera.position.z += (p.z - camera.position.z) * k;
  camera.lookAt(cx + Math.sin(showT * 0.1) * 2, -1.2, cz);
  return { x: cx, z: cz };
}

// ---------------------------------------------------------------- tekrar (son 30 sn)
function startReplay() {
  if (!app.sim || app.rec.frames.length < 20) return;
  ui.clear(); $('#hud').hidden = true;
  app.player = new Player(app.rec.frames, app.sim);
  app.mode = 'replay';
  app.fx.reset();
  const b = document.createElement('div'); b.id = 'rpBar';
  b.innerHTML = `<b>⟲ ${t('replay')}</b><span class="tm"></span><div class="bar"><i></i></div>
    <button data-r="pause">❚❚</button><button data-r="slow">0.5×</button><button data-r="fast">2×</button><button data-r="restart">⟲</button><button class="pri" data-r="exit">${t('c_close')}</button>`;
  document.body.appendChild(b);
  b.addEventListener('click', e => {
    const r = e.target.closest('[data-r]'); if (!r) return; const P = app.player; if (!P) return;
    const k = r.dataset.r;
    if (k === 'pause') { P.paused = !P.paused; r.textContent = P.paused ? '▶' : '❚❚'; }
    else if (k === 'slow') P.speed = P.speed === 0.5 ? 1 : 0.5;
    else if (k === 'fast') P.speed = P.speed === 2 ? 1 : 2;
    else if (k === 'restart') { P.pos = 0; P.paused = false; }
    else exitReplay();
    b.querySelectorAll('[data-r=slow],[data-r=fast]').forEach(x => x.classList.toggle('on', (x.dataset.r === 'slow' && P.speed === 0.5) || (x.dataset.r === 'fast' && P.speed === 2)));
  });
  b.querySelector('.bar').addEventListener('pointerdown', e => { const r = e.currentTarget.getBoundingClientRect(); app.player.pos = (e.clientX - r.left) / r.width * (app.player.F.length - 1); });
}
function replayBar() {
  const b = $('#rpBar'), P = app.player; if (!b || !P) return;
  b.querySelector('.tm').textContent = `${P.t.toFixed(1)} / ${P.len.toFixed(0)} sn`;
  b.querySelector('.bar i').style.width = (P.pos / (P.F.length - 1) * 100) + '%';
}
function exitReplay() {
  app.player = null; $('#rpBar')?.remove();
  app.fx.reset();
  app.mode = 'report';
  ui.report(app.lastResult, app.lastCtx);
}

// ---------------------------------------------------------------- ekran düzeni editörü
function hudEdit(from) {
  const S = app.save, prevMode = app.mode;
  let temp = false;
  if (!app.sim) {
    // menüden: HUD'u örnek olarak göster
    if (!app.career) { app.career = newCareer(S.current || 'tr'); temp = true; }
    buildHud(); cmdUI.build(); $('#hud').hidden = false;
  }
  ui.clear(); app.mode = 'hudedit';
  openHudEditor({ layout: S.settings.hud, t, onDone: L => {
    if (L) { S.settings.hud = L; writeSave(S); radio(t('hudSaved'), 'good'); }
    if (temp) app.career = null;
    if (from === 'pause' && app.sim) { app.mode = 'pause'; ui.pause(); }
    else { app.mode = prevMode === 'hudedit' ? 'menu' : prevMode; if (!app.sim) { $('#hud').hidden = true; showMenu(); } }
  } });
}

function buy(id) {
  const car = app.career, C = COUNTRIES[car.country];
  if (id.startsWith('hire_')) {
    const cls = id.slice(5), cost = hireCost(car, cls);
    if (car.money < cost || car.squad.length >= MAX_SQUAD) return;
    car.money -= cost;
    car.squad.push(makeOfficer(car.country, cls, new Set(car.squad.map(o => o.name))));
  } else {
    const B = POLICE_BARRIERS.find(x => x.id === id);
    const s = B ? { cat: 'supply', cost: B.cost, qty: B.qty } : SHOP.find(x => x.id === id);
    if (s.cat === 'gear') {
      const lv = car.upgrades[id] || 0; if (lv >= s.max || car.money < s.cost[lv]) return;
      car.money -= s.cost[lv]; car.upgrades[id] = lv + 1;
    } else if (id === 'water') {
      if (car.money < s.cost * 10 || car.supply.water >= 100) return;
      car.money -= s.cost * 10; car.supply.water = Math.min(100, car.supply.water + 10);
    } else {
      if (car.money < s.cost) return;
      car.money -= s.cost; car.supply[id] = (car.supply[id] || 0) + s.qty;
    }
  }
  app.audio.sfx('cash');
  writeSave(app.save);
  void C;
}

// ---------------------------------------------------------------- HUD
const TOOLS = ['gas', 'pepper', 'water', 'rubber', 'megaphone', 'barrier', 'flank', 'drone', 'special', 'unit', 'roe', 'tpause'];
// polis barikatları: ayakta olanlar + devrilenler (devrilme anında yana yatar); itilirken titrer
const barEuler = new THREE.Euler();
function drawBarriers(V) {
  const cnt = {};
  for (const m of Object.values(barrierMesh)) m.count = 0;
  const put = (b, tilt, sh) => {
    const m = barrierMesh[b.type || 'barrier'] || barrierMesh.barrier, k = cnt[b.type] || 0; if (k >= 32) return;
    barEuler.set(tilt, b.yaw + sh, 0, 'YXZ'); tmpQ.setFromEuler(barEuler);
    tmpM.compose(tmpP.set(b.x, 0, b.z), tmpQ, tmpS); m.setMatrixAt(k, tmpM); cnt[b.type] = k + 1; m.count = k + 1;
  };
  for (const b of V.barriers) put(b, b.shake ? Math.sin(tAcc * 40 + b.x) * 0.05 * b.shake : 0, 0);
  for (const f of V.fallen || []) put(f, (f.dir || 1) * f.fall * 1.45, 0);
  for (const m of Object.values(barrierMesh)) m.instanceMatrix.needsUpdate = true;
}
const CMDS = [['formation', 'main'], ['charge', 'hot'], ['baton', ''], ['advance', ''], ['bang', ''], ['retreat', '']];
function buildHud() {
  const C = COUNTRIES[app.career.country];
  $('#tools').innerHTML = TOOLS.filter(k => isUnlocked(app.career, k, app.unlockAll || app.tutAll) && !(k === 'water' && C.noToma)).map(k => {
    if (k === 'unit') return `<button class="tb unitB" data-tool="unit" aria-label="${t('supCall')}" title="${t('supCall')} / ${t('unitCall')}">${ICON.unit}<span class="n" id="n_unit">${t('supShort')}</span></button>`;
    if (k === 'special' && C.special !== 'wall') return `<button class="tb" data-tool="rescue" aria-label="R">${ICON.rescue}<span class="n" id="n_rescue">R</span></button>`;
    return `<button class="tb" data-tool="${k}" aria-label="${t(k === 'special' ? 'wall' : k === 'tpause' ? 'pause' : k)}" title="${t(k === 'special' ? 'wall' : k === 'tpause' ? 'pause' : k)}">${ICON[k]}<span class="cd"></span>${['gas', 'pepper', 'water', 'rubber', 'barrier', 'drone'].includes(k) ? `<span class="n" id="n_${k}"></span>` : ''}</button>`;
  }).join('');
  $('#cmds').innerHTML = CMDS.map(([k, c]) => `<button class="cb ${c}" data-cmd="${k}">${ICON[k]}<span class="cd"></span><small>${t(k === 'formation' ? 'formations' : k)}</small></button>`).join('');
  $('#formPanel').innerHTML = FORMATIONS.map(f => `<button data-f="${f.id}">${formationIcon(frontSlots, f.id)}<span>${tn(f.name)}</span></button>`).join('') + '<div class="tip"></div>';
  i18nHud();
}
function i18nHud() {
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  $('#tCancel').textContent = t('cancel');
  $('#picker b').textContent = t('pickCount');
  $('#tpauseOverlay span').textContent = t('pause');
}

let radioN = 0;
function radio(text, cls = '') {
  const el = document.createElement('div'); el.textContent = text; if (cls) el.className = cls;
  const box = $('#radio'); box.prepend(el);
  while (box.children.length > 3) box.lastChild.remove();
  const id = ++radioN; void id;
  setTimeout(() => el.remove(), 4200);
}

function setArmed(k) {
  app.armed = k;
  document.querySelectorAll('.tb').forEach(b => b.classList.toggle('on', b.dataset.tool === k));
  $('#targetBar').hidden = !k;
  if (k) $('#targetBar span').textContent = k === 'flank' ? t('flankHint') : `${t(k)}: ${k === 'gas' || k === 'barrier' || k === 'water' ? t('tapGround') : t('tapTarget')}`;
  // barikat türü seçimi (elde olanlar)
  let bp = $('#barPick');
  if (!bp) { bp = document.createElement('div'); bp.id = 'barPick'; $('#targetBar').appendChild(bp); bp.addEventListener('click', e => { const b = e.target.closest('[data-bt]'); if (!b) return; e.stopPropagation(); app.barType = b.dataset.bt; setArmed('barrier'); }); }
  bp.hidden = k !== 'barrier';
  if (k === 'barrier' && app.career) {
    const sup = app.career.supply;
    if (!(sup[app.barType] > 0)) app.barType = (POLICE_BARRIERS.find(B => sup[B.id] > 0) || POLICE_BARRIERS[0]).id;
    bp.innerHTML = POLICE_BARRIERS.filter(B => sup[B.id] > 0 || B.id === 'barrier').map(B => `<button data-bt="${B.id}" class="${app.barType === B.id ? 'on' : ''}">${esc(tn(B.name))} ×${sup[B.id] || 0}</button>`).join('');
  }
  if (k !== 'water' && app.sim) app.sim.setWater(null);
}

const RES = { noUnits: 'noUnits', noAmmo: 'noAmmo', cooldown: 'cooldown', notRed: 'onlyRed', press: 'pressNo', far: 'tapGround', none: 'noUnits' };
function report(r) { if (r && r !== 'ok' && r !== true && RES[r]) radio(t(RES[r]), 'bad'); }

function tool(k) {
  const sim = app.sim; if (!sim) return;
  app.audio.unlock();
  if (!isUnlocked(app.career, k, app.unlockAll || app.tutAll)) { radio(t('lockedGear'), 'bad'); return; }
  switch (k) {
    case 'gas': case 'water': case 'rubber': case 'barrier': setArmed(app.armed === k ? null : k); break;
    case 'unit': unitPanel(); break;
    case 'flank':
      if (sim.flank) { sim.recallFlank(); setArmed(null); radio(t('flankBack'), 'good'); }
      else setArmed(app.armed === k ? null : k);
      break;
    case 'megaphone': if (!sim.megaphone()) radio(t('cooldown'), 'bad'); break;
    case 'pepper': report(sim.pepper()); break;
    case 'drone': report(sim.drone()); break;
    case 'special': if (!sim.wall()) radio(t('cooldown'), 'bad'); break;
    case 'rescue': report(sim.rescue()); break;
    case 'tpause': app.tpause = !app.tpause; $('#tpauseOverlay').hidden = !app.tpause; break;
    case 'roe': roePanel(); break;
  }
}
// angajman kuralı + serbest atış paneli
function roePanel(show) {
  const P = $('#roePanel'), sim = app.sim;
  if (show === undefined) show = P.hidden;
  P.hidden = !show; if (!show || !sim) return;
  P.innerHTML = `<b>${t('roeTitle')}</b><div class="seg3">${['def', 'bal', 'hard'].map(r => `<button data-roe="${r}" class="${sim.roe === r ? 'on' : ''}">${t('roe_' + r)}</button>`).join('')}</div>` +
    `<small>${t('roeD_' + sim.roe)}</small><b>${t('wfreeTitle')}</b><div class="seg3">${['gas', 'rubber', 'water'].filter(k => !(k === 'water' && sim.toma.off)).map(k => `<button data-wf="${k}" class="${sim.wfree[k] ? 'on' : ''}">${ICON[k]}${t('wf_' + k)}</button>`).join('')}</div>`;
}
$('#roePanel').addEventListener('click', e => {
  const sim = app.sim; if (!sim) return;
  const r = e.target.closest('[data-roe]'), w = e.target.closest('[data-wf]');
  if (r) { sim.setRoe(r.dataset.roe); app.save.settings.roe = r.dataset.roe; writeSave(app.save); }
  if (w) sim.toggleFree(w.dataset.wf);
  roePanel(true);
  document.querySelectorAll('#tools .tb').forEach(b => b.classList.toggle('free', !!sim.wfree[b.dataset.tool]));
});

// özel birlik çağırma paneli (ülkenin gerçek birlikleri; ücret kariyer parasından peşin düşer)
function unitPanel(show) {
  const P = $('#unitPanel'), sim = app.sim;
  if (show === undefined) show = P.hidden;
  P.hidden = !show; if (!show || !sim) return;
  const car = app.career, cur = CUR(car.country);
  P.innerHTML = `<b>${t('unitCall')}</b><small>${t('unitNote')}</small>` + (SPECIAL_UNITS[car.country] || []).map(d => {
    const on = sim.unitsOn[d.id], q = sim.unitQ.find(x => x.def === d);
    const n = Object.values(d.comp).reduce((a, b) => a + b, 0);
    const st = on ? `${t('unitActive')} · ${Math.max(0, Math.ceil(on[0] ? on[0].leaveAt - sim.time : 0))} sn` : q ? `${t('unitEta')} ${Math.ceil(q.t - sim.time)} sn` : '';
    const dis = !!(on || q) || car.money < d.cost;
    return `<div class="uc"><div><b>${esc(tn(d.name))}</b><small>${n} ${t('officers')} · ${t('unitEta')} ${d.eta} sn · ${t('unitStay')} ${d.stay} sn</small><small>${esc(tn(d.desc))}</small>${st ? `<em>${st}</em>` : ''}</div>
      <button data-unit="${d.id}" class="${dis ? '' : 'pri'}" ${dis ? 'disabled' : ''}>${d.cost} ${cur}</button></div>`;
  }).join('') + `<b style="margin-top:8px">${t('supCall')}</b><small>${t('supNote')}</small>` + sim.supportDefs().map(d => {
    const on = d.kind === 'unit' ? sim.unitsOn[d.id] : d.kind === 'van' ? sim.dropVan : null, q = sim.unitQ.find(x => x.def === d);
    const st = on ? (d.kind === 'van' ? `${t('unitActive')} · ${Math.max(0, Math.ceil(on.until - sim.time))} sn` : `${t('unitActive')} · ${Math.max(0, Math.ceil(on[0] ? on[0].leaveAt - sim.time : 0))} sn`) : q ? `${t('unitEta')} ${Math.ceil(q.t - sim.time)} sn` : '';
    const dis = !!(on || q) || car.money < d.cost;
    return `<div class="uc"><div><b>${d.icon} ${esc(tn(d.name))}</b><small>${esc(tn(d.desc))}</small>${st ? `<em>${st}</em>` : ''}</div>
      <button data-unit="${d.id}" class="${dis ? '' : 'pri'}" ${dis ? 'disabled' : ''}>${d.cost} ${cur}</button></div>`;
  }).join('') + `<small>${t('money')}: ${car.money} ${cur}</small>`;
}
$('#unitPanel').addEventListener('click', e => {
  const b = e.target.closest('[data-unit]'); const sim = app.sim; if (!b || !sim) return;
  const r = sim.callUnit(b.dataset.unit);
  if (r === 'noMoney') radio(t('noMoney'), 'bad'); else if (r === 'active') radio(t('unitActive'), 'bad');
  writeSave(app.save);
  unitPanel(false);
});
// akın bildirimi: ekranın ortasında büyük şerit
function showSurge(d) {
  let el = $('#surgeBan'); if (!el) { el = document.createElement('div'); el.id = 'surgeBan'; $('#hud').appendChild(el); }
  el.innerHTML = `<b>${t('surgeTitle')} ${d.n}/${d.of}</b><small>${t('surgeSub').replace('{n}', d.size)}</small>`;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

function cmd(k) {
  const sim = app.sim; if (!sim) return;
  app.audio.unlock();
  if (k === 'formation') { $('#formPanel').hidden = !$('#formPanel').hidden; markForm(); return; }
  const r = sim[k]();
  if (r === false) radio(t('cooldown'), 'bad');
}
function markForm() {
  const f = app.sim.squad.fid;
  document.querySelectorAll('#formPanel [data-f]').forEach(b => b.classList.toggle('cur', b.dataset.f === f));
  $('#formPanel .tip').textContent = tn(FORMATIONS.find(x => x.id === f).tip);
}

$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) tool(b.dataset.tool); });
$('#cmds').addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b) cmd(b.dataset.cmd); });
$('#formPanel').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b || !app.sim) return;
  app.sim.setFormation(b.dataset.f); markForm();
  setTimeout(() => { $('#formPanel').hidden = true; }, 350);
});
$('#tCancel').addEventListener('click', () => setArmed(null));
$('#bPause').addEventListener('click', () => { if (app.mode === 'play') { app.mode = 'pause'; app.sim.setWater(null); ui.pause(); } });
$('#picker').addEventListener('click', e => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  if (app.pickCiv) report(app.sim.arrest(app.pickCiv, +b.dataset.n));
  $('#picker').hidden = true; app.pickCiv = null;
});

// ---------------------------------------------------------------- joystick
{
  const J = $('#joy'), K = J.querySelector('.knob');
  let pid = null, cx = 0, cy = 0;
  const R = 55;
  const setK = (dx, dy) => { K.style.transform = `translate(${dx}px,${dy}px)`; app.joy.x = dx / R; app.joy.y = dy / R; };
  J.addEventListener('pointerdown', e => {
    app.audio.unlock();
    pid = e.pointerId; J.setPointerCapture(pid);
    const r = J.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    move(e);
  });
  const move = e => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    setK(dx, dy);
  };
  J.addEventListener('pointermove', move);
  const up = e => { if (e.pointerId !== pid) return; pid = null; setK(0, 0); };
  J.addEventListener('pointerup', up); J.addEventListener('pointercancel', up);
}

// ---------------------------------------------------------------- dokunma ile hedef seçme
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V = new THREE.Vector3();
function groundAt(x, y) {
  ndc.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(plane, p) ? { x: p.x, z: p.z } : null;
}
function toScreen(x, y, z) {
  V.set(x, y, z).project(camera);
  return { x: (V.x + 1) / 2 * window.innerWidth, y: (1 - V.y) / 2 * window.innerHeight, ok: V.z < 1 };
}
function pickCiv(sx, sy, onlyHot) {
  let best = null, bd = 56 * 56;
  for (const c of app.sim.civs) {
    if (c.st >= ST.HURT) continue;
    if (onlyHot && c.st !== ST.ORA && c.st !== ST.RED && !c.leader && !(c.sit && c.st === ST.CALM)) continue;
    const s = toScreen(c.x, 1.1, c.z); if (!s.ok) continue;
    const d = (s.x - sx) ** 2 + (s.y - sy) ** 2;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function tap(sx, sy) {
  const sim = app.sim; if (!sim) return;
  if (!$('#formPanel').hidden) { $('#formPanel').hidden = true; return; }
  if (app.armed === 'gas' || app.armed === 'barrier') {
    const g = groundAt(sx, sy); if (!g) return;
    report(app.armed === 'gas' ? sim.gasAt(g.x, g.z) : sim.barrierAt(g.x, g.z, app.barType || 'barrier'));
    if (app.armed === 'barrier') { const sup = app.career.supply; if (!(sup[app.barType] > 0)) { app.barType = null; if (POLICE_BARRIERS.some(B => sup[B.id] > 0)) setArmed('barrier'); else setArmed(null); } else setArmed('barrier'); }
    return;
  }
  if (app.armed === 'rubber') { const c = pickCiv(sx, sy, false); if (c) report(sim.rubberAt(c)); return; }
  if (app.armed === 'flank') { const g = groundAt(sx, sy); if (!g) return; const r = sim.flankAt(g.x, g.z); report(r); if (r === 'ok') setArmed(null); return; }
  if (app.armed === 'water') return;
  const hot = pickCiv(sx, sy, true);
  if (hot) { report(sim.arrest(hot, app.save.settings.arrestCount)); return; }
  const any = pickCiv(sx, sy, false);
  if (any) radio(t(any.press ? 'pressNo' : 'onlyRed'), 'bad');
}
const cmdUI = initCommand({ app, camera, canvas, groundAt, toScreen, pickCiv, legacyTap: tap, radio, report, tool });

// ---------------------------------------------------------------- sesli komut (mikrofon)
const mic = new VoiceCommands((id, txt) => {
  const sim = app.sim; if (!sim || app.mode !== 'play') return;
  radio(`🎤 “${txt}”`, 'good');
  if (id.startsWith('f:')) { sim.setFormation(id.slice(2)); return; }
  const s = sim.squad, fw = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
  switch (id) {
    case 'gas': report(sim.gasAt(s.ax + fw.x * 14, s.az + fw.z * 14)); break;
    case 'water': report(sim.setWater({ x: s.ax + fw.x * 12, z: s.az + fw.z * 12 })); setTimeout(() => app.sim && app.sim.setWater(null), 3000); break;
    case 'arrest': {
      const c = sim.civs.filter(x => (x.st === ST.ORA || x.st === ST.RED) && !x.marked).sort((a, b) => Math.hypot(a.x - s.ax, a.z - s.az) - Math.hypot(b.x - s.ax, b.z - s.az))[0];
      report(c ? sim.arrest(c, app.save.settings.arrestCount) : 'notRed'); break;
    }
    case 'recall': if (sim.recallFlank() === 'ok') radio(t('flankBack'), 'good'); break;
    case 'rescue': case 'megaphone': case 'drone': case 'special': case 'pause': tool(id === 'pause' ? 'tpause' : id); break;
    default: cmd(id);
  }
}, txt => { const e = $('#micTxt'); e.hidden = false; e.textContent = '🎤 ' + txt; clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, 2500); });
function startMic() {
  if (!mic.supported) { radio(t('micNo'), 'bad'); return false; }
  if (mic.start(getLang())) { $('#bMic').classList.add('on'); radio(t('micOn'), 'good'); return true; }
  return false;
}
$('#bMic').addEventListener('click', () => { app.audio.unlock(); if (mic.on) { mic.stop(); $('#bMic').classList.remove('on'); } else startMic(); });

// klavye (bilgisayarda test için)
const FKEY = Object.fromEntries(FORMATIONS.map(f => [f.key, f.id]));
window.addEventListener('keydown', e => {
  app.keys[e.code] = true;
  if (app.mode !== 'play' || e.repeat) return;
  app.audio.unlock();
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'a') { e.preventDefault(); cmdUI.selectAll(); return; }
  if (FKEY[e.key]) { app.sim.setFormation(FKEY[e.key]); return; }
  const map = { ' ': () => cmd('charge'), b: () => cmd('baton'), f: () => cmd('advance'), v: () => cmd('retreat'), x: () => cmd('bang'),
    g: () => tool('gas'), t: () => tool('water'), l: () => tool('rubber'), m: () => tool('megaphone'), n: () => tool('barrier'), y: () => tool('drone'),
    h: () => tool('special'), p: () => tool('tpause'), r: () => tool('rescue'), k: () => tool('flank'), q: () => app.sim.rotate(1), e: () => app.sim.rotate(-1),
    escape: () => { if (app.armed) setArmed(null); else if (app.sel.size || app.selToma || app.ctl) { cmdUI.clearSel(); app.ctl = null; cmdUI.refresh(); } else $('#bPause').click(); },
    tab: () => { app.cam.free = false; cmdUI.refresh(); } };
  if (map[k]) { e.preventDefault(); map[k](); }
});
window.addEventListener('keyup', e => { app.keys[e.code] = false; });

// ---------------------------------------------------------------- oyun akışı
function startGame(mapId, wave, endless = null, tutorial = false) {
  const car = app.career;
  stopShowcase(); app.player = null; app.tutAll = tutorial;
  const order = mapOrder(car.country);
  const mapIdx = order.findIndex(m => m.id === mapId);
  const map = order[mapIdx];
  const C = COUNTRIES[car.country];
  ui.clear();
  if (!rigs) buildRigs(car.country);
  setWorld(map, car.country);
  setSlogans(map.origin, app.event && app.event.ev.id); app.origin = map.origin;
  if (endless == null) app.run = null;
  setWeather(app.event ? app.event.night.weather : map.weather[endless != null ? endless % 5 : wave]);
  app.audio.lang = C.lang; app.audio.chantDir = app.event ? 'ev/' + app.event.ev.id : null;
  app.audio.preload(C.lang, ['line', 'double', 'wedge', 'turtle', 'advance', 'charge', 'bang', 'retreat', 'arrest', 'medic', 'gas', 'water', 'rubber', 'hold', 'breach', 'announce',
    'c_stones', 'c_molotov', 'c_flankL', 'c_flankR', 'c_tired', 'c_carry', 'c_unitCall', 'c_unitArrive', 'c_barDown', 'c_surge', 'c_ambIn', 'c_ambWait', 'c_ambGo', 'c_ambClose']);
  app.cur = { map, mapIdx, wave, endless };
  const locked = new Set(EQUIP.filter(e => !isUnlocked(car, e.id, app.unlockAll || app.tutAll)).map(e => e.id));
  const ctx = {
    world, fx: app.fx, map, mapIdx, wave, endless, career: car, country: C, settings: app.save.settings, move: app.move, locked,
    event: app.event, emit: onEvent
  };
  app.sim = new Sim(ctx);
  app.sim.start();
  // memur görünümleri (ülke üniforması + sınıf kask rengi)
  copLooks(app.sim, car, C);
  app.rec.reset();
  app.camYaw = 0; app.camDist = 1; app.tpause = false; app.camSnap = true; $('#tpauseOverlay').hidden = true;
  setArmed(null);
  buildHud();
  $('#roePanel').hidden = true;
  cmdUI.reset(); cmdUI.build();
  applyHud(app.save.settings.hud);
  $('#hud').hidden = false; $('#formPanel').hidden = true; $('#picker').hidden = true;
  $('#mText').textContent = (endless != null ? `∞ ${t('wave')} ${endless + 1} · ` : '') + t('mission_' + app.sim.mission);
  $('#opBox').hidden = true;
  $('#bMic').hidden = !app.save.settings.mic;
  if (app.save.settings.mic && !mic.on) startMic();
  $('#radio').innerHTML = '';
  tomaObj.g.visible = !C.noToma;
  $('#unitPanel').hidden = true;
  app.mode = 'play';
  if (app.tut) { app.tut.active = false; app.tut = null; } document.getElementById('tut')?.remove();
  if (tutorial) app.tut = startTutorial({ app, t, radio, onQuit: showMenu });
  app.tutorial = !tutorial && mapIdx === 0 && wave === 0 && !Object.keys(car.progress).length;
  if (app.tutorial) { setTimeout(() => radio(t('tut1')), 800); setTimeout(() => radio(t('tut2')), 9000); setTimeout(() => radio(t('tut3')), 20000); }
  radio(endless != null ? `∞ ${tn(map.name)} · ${t('wave')} ${endless + 1} · ${t('weather_' + app.sim.weather)}` : `${tn(map.name)} · ${t('wave')} ${wave + 1} · ${t('weather_' + map.weather[wave])}`, 'good');
  app.audio.voice('hold', true);
}

function endGame() {
  app.sim = null; app.mode = 'menu'; app.player = null; $('#rpBar')?.remove();
  if (app.tut) { app.tut.active = false; app.tut = null; } document.getElementById('tut')?.remove();
  $('#hud').hidden = true;
  app.audio.silence();
  if (tomaObj) tomaObj.g.visible = false;
  if (rigs) { rigs.civ.begin(); rigs.civ.end(); rigs.cop.begin(); rigs.cop.end(); rigs.horse.begin(); rigs.horse.end(); rigs.dog.begin(); rigs.dog.end(); }
  if (barrierMesh) for (const m of Object.values(barrierMesh)) m.count = 0;
  if (barrDump) { barrDump.count = 0; barrBar.count = 0; carMesh.count = 0; }
  if (bannerMeshes) for (const m of bannerMeshes) m.count = 0;
  if (droneMesh) droneMesh.visible = false;
  if (ambMesh) { ambMesh.visible = false; ambLight.intensity = 0; }
  if (app.fx) app.fx.reset();
  mic.stop(); $('#bMic').classList.remove('on'); $('#micTxt').hidden = true;
  $('#markers').innerHTML = ''; markerPool.length = 0; opPool.length = 0;
}

function nextWave() {
  const { map, mapIdx, wave } = app.cur;
  if (wave < 4) return startGame(map.id, wave + 1);
  const order = mapOrder(app.career.country);
  if (mapIdx + 1 < order.length) return startGame(order[mapIdx + 1].id, 0);
  app.action('maps');
}

let firstDown = true;
// titreşim (telefonda)
function vib(p) { if (app.save.settings.vib !== false && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* desteklenmiyor */ } }
function onEvent(type, d) {
  const A = app.audio;
  switch (type) {
    case 'voice': A.voice(d.k); break;
    case 'sfx': A.sfx(d.k); if (d.k === 'hit') vib(18); else if (d.k === 'glass') vib(30); break;
    case 'toast': {
      const msg = { chiefDown: getLang() === 'tr' ? 'Şef yaralı: komutlar gecikiyor' : 'Chief down: orders delayed', barrierDown: getLang() === 'tr' ? 'Bariyer devrildi' : 'Barrier knocked over', lastLine: getLang() === 'tr' ? 'SON HAT! Geri adım yok' : 'LAST LINE! No step back',
        rescued: getLang() === 'tr' ? 'Kalabalık gözaltındakini kaçırdı!' : 'The crowd freed the detainee!', barricadeDown: getLang() === 'tr' ? 'Barikat söküldü' : 'Barricade cleared', friendly: getLang() === 'tr' ? 'Dikkat: TOMA kendi memurlarımızı vuruyor!' : 'Careful: the water cannon is hitting our officers!' }[d.k] || t(d.k);
      radio(msg, d.k === 'shieldWall' ? 'good' : 'bad'); break;
    }
    case 'copDown': vib([70, 40, 70]); radio(`${d.u.o.name} ${t('injured')}`, 'bad'); A.sfx('down'); if (firstDown) { firstDown = false; setTimeout(() => radio(t('hint_r')), 600); } break;
    case 'healed': radio(`${d.u.o.name} ${t('healed')}`, 'good'); break;
    case 'unitCall': radio(`📻 ${tn(d.def.name)} ${t('unitOnWay').replace('{s}', d.def.eta)} (−${d.def.cost} ${CUR(app.career.country)})`, 'good'); A.sfx('cash'); break;
    case 'supportArrive': radio(`${d.def.icon} ${tn(d.def.name)} ${t('unitHere')}`, 'good'); A.sfx('whistle'); break;
    case 'supportLeave': radio(`📻 ${t('vanLeft')}`); break;
    case 'unitArrive': {
      if (d.def.kind) { radio(`${d.def.icon} ${tn(d.def.name)} ${t('unitHere')}`, 'good'); A.sfx('whistle'); break; }
      const list = SPECIAL_UNITS[app.career.country] || [], li = list.indexOf(d.def) + 1;
      const uni = new THREE.Color(d.def.uni), hel = new THREE.Color(d.def.helmet);
      for (const u of d.units) { u.lookI = li; u.col = { torso: uni, pants: uni, skin: (app.skins || [uni])[(u.id * 7) % 5] || uni, helmet: u.cls === 'gas' ? new THREE.Color('#4b5442') : hel }; }
      radio(`🚨 ${tn(d.def.name)} ${t('unitHere')}`, 'good'); A.sfx('whistle'); break;
    }
    case 'unitLeave': radio(`📻 ${t('unitLeft')}`); break;
    case 'eliteArrest': if (Math.random() < 0.4) radio(`📻 ${t('eliteArrest')}`, 'good'); break;
    case 'surge': radio(`⚠ ${t('surgeMsg').replace('{n}', d.n).replace('{of}', d.of)}`, 'bad'); vib([60, 40, 60]); showSurge(d); break;
    case 'delivered': radio(`${t('delivered')} +${d.pay} ${CUR(app.career.country)}`, 'good'); A.sfx('cash'); break;
    case 'breach': vib(160); radio(`${t('breachMsg')} (${d.n}/${app.sim.spec.breachLimit})`, 'bad'); A.sfx('breach'); A.voice('breach'); break;
    case 'pressHit': radio(t('pressHit'), 'bad'); break;
    case 'wrongHit': radio(t('wrongHit'), 'bad'); break;
    case 'op':
      if (d.phase === 'start') { radio(t('op_' + d.type), 'bad'); A.sfx('beep'); }
      else if (d.phase === 'wait') radio(t('op_ambWait'), 'bad');
      else if (d.phase === 'done') { radio(`${t('op_done')} +${d.pay} ${CUR(app.career.country)}`, 'good'); A.sfx('cash'); }
      else radio(t('op_fail'), 'bad');
      break;
    case 'end': vib(d.win ? [40, 60, 40] : 300); if (app.tut) { app.tut.active = false; document.getElementById('tut')?.remove(); } setTimeout(() => finishGame(d), 1400); A.sfx(d.win ? 'win' : 'lose'); break;
    case 'spray': { const fw = { x: Math.sin(d.yaw), z: Math.cos(d.yaw) }; for (let i = 0; i < 7; i++) app.fx.smoke.emit(d.x + fw.x * 0.6, 1.5, d.z + fw.z * 0.6, fw.x * (3 + Math.random() * 2) + (Math.random() - 0.5), 0.2, fw.z * (3 + Math.random() * 2) + (Math.random() - 0.5), 0.7, 0.15, 0.9, 1, 0.62, 0.35, 0.5, 2.5); break; }
    case 'call': radio(t('call_' + d.k), /flank|molotov|tired|stones/.test(d.k) ? 'bad' : 'good'); A.voice('c_' + d.k); break;
  }
}

// gerçek olay bölümü: olayın ülkesinin kariyeriyle oynanır
function startEvent(evId, ni) {
  const S = app.save, ev = EVENTS.find(e => e.id === evId); if (!ev) return;
  if (!S.careers[ev.country]) S.careers[ev.country] = newCareer(ev.country);
  if (S.current !== ev.country || !app.career) { S.current = ev.country; app.career = S.careers[ev.country]; buildRigs(ev.country); rigsCountry = ev.country; writeSave(S); }
  app.event = { ev, night: ev.nights[ni], ni };
  startGame(ev.map, 0);
}

function finishGame(res) {
  const car = app.career, { map, mapIdx, wave, endless } = app.cur;
  if (app.event) {
    const E = app.event, S = app.save;
    car.money += res.total;
    const pr = ((S.events ||= {})[E.ev.id] ||= []);
    if (res.win) pr[E.ni] = Math.max(pr[E.ni] || 0, res.stars);
    for (const o of car.squad) { o.xp = (o.xp || 0) + (res.win ? 1 : 0); rankUp(o); }
    writeSave(S);
    app.lastResult = res;
    app.lastCtx = { map, promos: [], mapDone: false, hasNext: false, event: E, eventNext: res.win && E.ni + 1 < E.ev.nights.length ? E.ni + 1 : null };
    app.mode = 'report'; app.sim.setWater(null); $('#hud').hidden = true; app.afterShop = 'report';
    ui.report(res, app.lastCtx);
    return;
  }
  const order = mapOrder(car.country);
  if (endless != null && app.run) {
    const r = app.run;
    res.total = Math.round(res.total * 0.5);   // sonsuz mod: kazanç yarı
    car.money += res.total;
    r.arrests += res.stats.arrests; r.tasks += res.stats.tasksDone || 0; r.hurt += res.stats.copsHurt;
    if (res.win) r.waves++;
    for (const o of car.squad) { o.xp = (o.xp || 0) + (res.win ? 1 : 0); rankUp(o); }
    const ach = recordWave(car, res, { endlessWave: r.waves });
    const unlocks = grantUnlocks(car, app.unlockAll);
    dailyRecord(app.save, res, { endless: true });
    writeSave(app.save);
    app.lastResult = res;
    app.lastCtx = { map, promos: [], mapDone: false, hasNext: false, run: r, score: endlessScore(r), ach, unlocks };
    app.mode = 'report'; app.sim.setWater(null); $('#hud').hidden = true; app.afterShop = 'report';
    ui.report(res, app.lastCtx);
    return;
  }
  const before = mapUnlocked(car, mapIdx + 1);
  car.money += res.total;
  const promos = [];
  if (res.win) {
    const p = car.progress[map.id] ||= [0, 0, 0, 0, 0];
    p[wave] = Math.max(p[wave] || 0, res.stars);
    for (const o of car.squad) { o.xp = (o.xp || 0) + 1; if (rankUp(o)) promos.push(o.name); }
  }
  const mapDone = res.win && !before && mapIdx + 1 < order.length && mapUnlocked(car, mapIdx + 1);
  const fullMap = res.win && [0, 1, 2, 3, 4].every(w => (car.progress[map.id][w] || 0) > 0) && !(app._mapsDone ||= new Set()).has(map.id) && !(car.mapsDone || []).includes(map.id);
  if (fullMap) (car.mapsDone ||= []).push(map.id);
  const ach = recordWave(car, res, { mapDone: fullMap });
  const unlocks = grantUnlocks(car, app.unlockAll);
  dailyRecord(app.save, res);
  writeSave(app.save);
  app.lastResult = res;
  app.lastCtx = { map, promos, mapDone, hasNext: wave < 4 || mapIdx + 1 < order.length, ach, unlocks };
  app.mode = 'report';
  app.sim.setWater(null);
  $('#hud').hidden = true;
  app.afterShop = 'report';
  ui.report(res, app.lastCtx);
}

// ---------------------------------------------------------------- HUD güncelleme
const markerPool = [], opPool = [];
function updateHud() {
  const sim = app.sim; if (!sim) return;
  const car = app.career;
  $('#mTension .bar i').style.width = sim.tension + '%';
  $('#mTension b').textContent = Math.round(sim.tension) + '%';
  const why = sim.tensionWhy(), wEl = $('#tWhy');
  if (why) { wEl.hidden = false; wEl.textContent = (why.v > 0 ? '▲ +' + Math.round(why.v) + ' ' : why.v <= -1.5 ? '▼ ' + Math.round(why.v) + ' ' : '▼ ') + t('tr_' + why.r); wEl.className = why.v > 0 ? 'up' : 'down'; }
  else wEl.hidden = true;
  $('#mBreach .bar i').style.width = (sim.breach / sim.spec.breachLimit * 100) + '%';
  $('#mBreach b').textContent = `${sim.breach}/${sim.spec.breachLimit}`;
  const tm = Math.max(0, sim.timer);
  $('#mTime').textContent = sim.mission === 'clear' && sim.clearLeft !== undefined ? `${sim.clearLeft} · ${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}` : `${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}`;
  $('#moneyN').textContent = `${car.money + sim.stats.money} ${CUR(car.country)}`;
  const w = app.fx.wind, wa = Math.atan2(w.x, w.z) - app.camYaw;
  $('#wind svg').style.transform = `rotate(${(-wa * 180 / Math.PI + 0).toFixed(0)}deg)`;
  const sup = car.supply;
  const setN = (k, v) => { const e = document.getElementById('n_' + k); if (e) e.textContent = v; };
  setN('gas', sup.gas); setN('water', Math.round(sup.water) + '%'); setN('rubber', sup.rubber); setN('barrier', POLICE_BARRIERS.reduce((a, B) => a + (sup[B.id] || 0), 0));
  { const on = Object.keys(sim.unitsOn || {}).length, q = (sim.unitQ || []).length; setN('unit', q ? '…' : on ? '✓' : t('supShort')); } setN('drone', sup.drone); setN('pepper', sup.pepper || 0);
  const cdk = { charge: ['charge', 9 / app.sim.ctx.country.chargeMul], bang: ['bang', 6], baton: ['baton', 3.5], advance: ['adv', 1.2], retreat: ['ret', 1.2] };
  document.querySelectorAll('#cmds .cb').forEach(b => { const c = cdk[b.dataset.cmd]; if (c) b.querySelector('.cd').style.setProperty('--p', (sim.cdLeft(c[0]) / c[1] * 100) + '%'); });
  const tcd = { megaphone: ['mega', 25], special: ['wall', 30] };
  document.querySelectorAll('#tools .tb').forEach(b => { const c = tcd[b.dataset.tool]; const cd = b.querySelector('.cd'); if (c && cd) cd.style.setProperty('--p', (sim.cdLeft(c[0]) / c[1] * 100) + '%'); });
  // ekip çubuğu
  const sb = $('#squadBar');
  const cops = sim.cops.filter(u => !u.isChief && !u.ally);
  if (sb.children.length !== cops.length) sb.innerHTML = cops.map(() => '<i></i>').join('');
  cops.forEach((u, i) => { sb.children[i].className = u.inTent ? 'tent' : u.down ? 'down' : u.task ? 'busy' : (u.fat || 0) > 65 ? 'tired' : ''; });
  $('#mMorale b').textContent = Math.round(sim.morale) + '%';
  $('#mMorale .bar i').style.width = sim.morale + '%';
  // telsiz görevi kutusu
  const op = sim.op, ob = $('#opBox');
  if (op) {
    ob.hidden = false;
    ob.querySelector('span').textContent = `${t('opb_' + op.type)} · ${Math.ceil(Math.max(0, op.t))}`;
    ob.querySelector('i').style.width = Math.max(0, op.t / op.T * 100) + '%';
    ob.classList.toggle('urgent', op.t < 12 || (op.type === 'ambulance' && sim.amb && sim.amb.asked && sim.amb.phase === 'in'));
  } else ob.hidden = true;
  // ambulans hattın arkasında beklerken tek dokunuşla koridor (geçince hat kendiliğinden kapanır)
  const ab = $('#ambBtn'), aw = op && op.type === 'ambulance' && sim.amb && sim.amb.phase === 'in' && !['corridor', 'gap'].includes(sim.squad.fid);
  if (ab.hidden === !!aw) { ab.hidden = !aw; if (aw) ab.innerHTML = `🚑 ${t('ambBtn')}<small>${t('ambBtnSub')}</small>`; }
  if (aw) ab.classList.toggle('urgent', !!sim.amb.asked);
  const fb = document.querySelector('.tb[data-tool="flank"]'); if (fb) fb.classList.toggle('on', app.armed === 'flank' || !!sim.flank);
  const opm = [];
  if (op && op.type === 'target' && op.c.st <= ST.ESC) opm.push({ x: op.c.x, y: 2.4, z: op.c.z, txt: '⌖', cls: 'op' });
  if (op && op.type === 'shop') opm.push({ x: op.x, y: 2.6, z: op.z, txt: '🏪', cls: 'op shop', hp: op.hp });
  if (sim.amb) opm.push({ x: sim.amb.x, y: 3.6, z: sim.amb.z, txt: '✚', cls: 'op' });
  if (sim.flank) opm.push({ x: sim.flank.x, y: 2.6, z: sim.flank.z, txt: 'K', cls: 'flank' });
  while (opPool.length < opm.length) { const m = document.createElement('div'); m.className = 'mk op'; m.innerHTML = '<b></b><div class="hp"><i></i></div>'; $('#markers').appendChild(m); opPool.push(m); }
  opPool.forEach((m, i) => {
    const o = opm[i]; if (!o) { m.hidden = true; return; }
    const sc = toScreen(o.x, o.y, o.z); m.hidden = !sc.ok;
    m.style.left = sc.x + 'px'; m.style.top = sc.y + 'px'; m.className = 'mk ' + o.cls;
    m.firstChild.textContent = o.txt;
    const hp = m.querySelector('.hp'); hp.style.display = o.hp != null ? '' : 'none'; if (o.hp != null) hp.firstChild.style.width = Math.max(0, o.hp) + '%';
  });
  // yaralı işaretleri (R)
  const downs = sim.cops.filter(u => u.down && !u.inTent);
  while (markerPool.length < downs.length) {
    const m = document.createElement('button'); m.className = 'mk'; m.textContent = 'R';
    m.addEventListener('pointerdown', ev => { ev.stopPropagation(); app.audio.unlock(); if (m._u) report(app.sim.rescue(m._u)); });
    $('#markers').appendChild(m); markerPool.push(m);
  }
  markerPool.forEach((m, i) => {
    const u = downs[i];
    if (!u) { m.hidden = true; m._u = null; return; }
    const s = toScreen(u.x, 1.3, u.z);
    m.hidden = !s.ok; m._u = u;
    m.style.left = s.x + 'px'; m.style.top = s.y + 'px';
    const busy = sim.cops.some(d => d.task && d.task.type === 'drag' && d.task.v === u);
    m.className = 'mk' + (u.heavy ? ' heavy' : '') + (busy ? ' busy' : '');
    m.textContent = busy ? '···' : 'R';
  });
}

// gösterici pankartları (iki kişi taşır), barikatlar, yanmış araçlar
const BURNT = new THREE.Color('#2b2724'), CARC = [new THREE.Color('#8a1c1c'), new THREE.Color('#2d4f86'), new THREE.Color('#d8d4cc')];
function drawCrowdProps(sim) {
  const cnt = bannerMeshes.map(() => 0);
  for (const c of sim.civs) {
    const b = c.bnr; if (!b || c.st > ST.YEL) continue;
    const m = b.mate, dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz);
    if (d < 0.5) continue;
    const mesh = bannerMeshes[b.i % bannerMeshes.length], k = cnt[b.i % bannerMeshes.length];
    if (k >= 22) continue;
    // yüz, taşıyıcıların baktığı yöne (kalabalığın önü)
    const yaw = Math.atan2(dz, -dx) + Math.PI / 2, f = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
    const face = (Math.sin(yaw) * f.x + Math.cos(yaw) * f.z) >= 0 ? yaw : yaw + Math.PI;
    tmpQ.setFromAxisAngle(UP, face);
    tmpM.compose(tmpP.set((c.x + m.x) / 2 + f.x * 0.25, 1.62, (c.z + m.z) / 2 + f.z * 0.25), tmpQ, tmpS.set(d - 0.2, 0.62, 1)); mesh.setMatrixAt(k, tmpM);
    tmpQ.setFromAxisAngle(UP, face + Math.PI);
    tmpM.compose(tmpP.set((c.x + m.x) / 2 + f.x * 0.24, 1.62, (c.z + m.z) / 2 + f.z * 0.24), tmpQ, tmpS); mesh.setMatrixAt(k + 1, tmpM);
    cnt[b.i % bannerMeshes.length] = k + 2;
  }
  bannerMeshes.forEach((m, i) => { m.count = cnt[i]; m.instanceMatrix.needsUpdate = true; });
  tmpS.set(1, 1, 1);
  let nd = 0, nb = 0;
  for (const b of sim.barricades) {
    const n = Math.max(2, Math.round(b.len / 1.3)), vis = Math.round(n * Math.min(1, b.prog * 1.15)), c = Math.cos(b.yaw), sn = Math.sin(b.yaw);
    for (let i = 0; i < vis; i++) {
      const lx = (i - (n - 1) / 2) * b.len / n, x = b.x + lx * c, z = b.z - lx * sn;
      if (i % 2 === 0 && nd < 40) { tmpQ.setFromAxisAngle(UP, b.yaw + Math.PI / 2 + Math.sin(i * 3.1) * 0.4); tmpM.compose(tmpP.set(x, 0, z), tmpQ, tmpS); barrDump.setMatrixAt(nd, tmpM); barrDump.setColorAt(nd, b.fire ? BURNT : WHITE); nd++; }
      else if (nb < 60) { tmpQ.setFromEuler(new THREE.Euler(Math.sin(i) * 0.5, b.yaw + Math.sin(i * 2.3) * 0.6, Math.cos(i) * 0.4)); tmpM.compose(tmpP.set(x, 0.15, z), tmpQ, tmpS); barrBar.setMatrixAt(nb, tmpM); barrBar.setColorAt(nb, WHITE); nb++; }
    }
  }
  barrDump.count = nd; barrBar.count = nb;
  barrDump.instanceMatrix.needsUpdate = true; barrBar.instanceMatrix.needsUpdate = true;
  if (barrDump.instanceColor) barrDump.instanceColor.needsUpdate = true; if (barrBar.instanceColor) barrBar.instanceColor.needsUpdate = true;
  sim.cars.forEach((car, i) => { tmpQ.setFromAxisAngle(UP, car.yaw); tmpM.compose(tmpP.set(car.x, 0, car.z), tmpQ, tmpS); carMesh.setMatrixAt(i, tmpM); carMesh.setColorAt(i, car.burnt ? BURNT : CARC[i % 3]); });
  carMesh.count = sim.cars.length; carMesh.instanceMatrix.needsUpdate = true; if (carMesh.instanceColor) carMesh.instanceColor.needsUpdate = true;
}
const WHITE = new THREE.Color(1, 1, 1);

// ---------------------------------------------------------------- döngü
const clock = new THREE.Clock();
let tAcc = 0, menuT = 0;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(1, 1, 1), tmpP = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  tAcc += dt;
  const sim = app.sim;
  if (sim && app.mode === 'play') {
    // klavye + joystick → dünya yönü (kameraya göre)
    let jx = app.joy.x, jy = app.joy.y;
    const K = app.keys;
    if (K.KeyW || K.ArrowUp) jy = -1; if (K.KeyS || K.ArrowDown) jy = 1;
    if (K.KeyA || K.ArrowLeft) jx = -1; if (K.KeyD || K.ArrowRight) jx = 1;
    const cy = app.camYaw;
    app.move.x = -Math.cos(cy) * jx + Math.sin(cy) * -jy;
    app.move.z = Math.sin(cy) * jx + Math.cos(cy) * -jy;
    const t0 = performance.now();
    if (!app.tpause) { sim.update(dt); app.fx.update(dt, app.night, camera.position); if (app.tut) app.tut.tick(dt); }
    else app.fx.update(0, app.night, camera.position);
    PF.sim += performance.now() - t0;
  } else if (app.mode === 'replay' && app.player) {
    // tekrar: kayıttaki gaz/ateşi ve su jetini yeniden üret
    const V = app.player.step(dt);
    app.fx.gas = V.gas.map(g => ({ x: g.x, z: g.z, r: g.r, rmax: g.r, age: 5, life: 99 }));
    app.fx.fires = V.fires.map(f => ({ x: f.x, z: f.z, r: f.r, life: 99, max: 99, perm: true }));
    if (V.toma.spray && V.toma.aim) { const ga = V.toma.yaw + V.toma.gun; app.fx.waterJet({ x: V.toma.x + Math.sin(ga) * 1.6 + Math.sin(V.toma.yaw) * 1.1, y: 3.98, z: V.toma.z + Math.cos(ga) * 1.6 + Math.cos(V.toma.yaw) * 1.1 }, { x: V.toma.aim.x, y: 0.6, z: V.toma.aim.z }, 4); }
    app.fx.update(app.player.paused ? 0 : dt * app.player.speed, app.night, camera.position);
    replayBar();
  } else if (app.showcase && !sim) {
    const S = app.showcase, t0 = performance.now();
    S.update(dt);
    PF.sim += performance.now() - t0; S.state = 'play'; S.breach = 0; S.timer = Math.max(S.timer, 60);
    if (S.time > 160) startShowcase();
    app.fx.update(dt, app.night, camera.position);
  } else if (app.fx && app.mode !== 'play') app.fx.update(dt, app.night, camera.position);

  // görünen sahne: oyun, tekrar ya da menü vitrini
  const V = app.mode === 'replay' && app.player ? app.player.view : sim || app.showcase;
  const tD = performance.now();
  if (V) {
    let L;
    if (V === app.showcase) L = showcaseCam(dt, V);
    else if (app.mode === 'replay') { const c = V.cam; camera.position.set(c.x, c.y, c.z); camera.lookAt(c.lx, 0, c.lz); L = { x: c.lx, z: c.lz }; }
    else L = cmdUI.updateCam(dt, sim);
    const tx = L.x, tz = L.z;
    sun.position.set(tx + 18, 40, tz - 14); sun.target.position.set(tx, 0, tz);
    drawCivs(V, rigs.civ, tAcc);
    drawCops(V, rigs.cop, rigs.horse, rigs.dog, tAcc, app.look);
    const T = V.toma;
    tomaObj.g.visible = !T.off;
    const XT = V.extraToma || [];
    while (extraTomaObjs.length < XT.length) { const g = tomaObj.g.clone(); scene.add(g); extraTomaObjs.push(g); }
    extraTomaObjs.forEach((g, i) => { const e = XT[i]; g.visible = !!e; if (e) { g.position.set(e.x, 0, e.z); g.rotation.y = e.yaw; } });
    tomaObj.g.position.set(T.x, 0, T.z); tomaObj.g.rotation.y = T.yaw; tomaObj.gun.rotation.y = T.gun;
    drawBarriers(V);
    drawCrowdProps(V);
    const am = V.amb;
    ambMesh.visible = !!am;
    if (am) {
      ambMesh.position.set(am.x, 0, am.z); ambMesh.rotation.y = am.yaw;
      const on = Math.floor(tAcc * 6) % 2 === 0;
      ambLight.position.set(am.x, 3, am.z); ambLight.color.set(on ? 0xff2020 : 0x2050ff); ambLight.intensity = app.night ? 26 : 8;
    } else ambLight.intensity = 0;
    const dv = V.dropVan; van2Mesh.visible = !!dv;
    if (dv) { van2Mesh.position.set(dv.x, 0, dv.z); van2Mesh.rotation.y = dv.yaw; }
    droneMesh.visible = V.droneT > 0;
    if (droneMesh.visible) { const s = V.squad; droneMesh.position.set(s.ax + Math.sin(s.yaw) * 14 + Math.sin(tAcc) * 2, 12, s.az + Math.cos(s.yaw) * 14); droneMesh.rotation.y = tAcc; }
    if (V === sim) {
      updateHud();
      cmdUI.drawOverlay(sim);
      if (app.mode === 'play' && !app.tpause) app.rec.tick(dt, sim, { position: camera.position, look: app.camLook || L });
      const crowd = sim.civs.filter(c => c.st <= ST.RED).length;
      app.audio.ambience(dt, { country: app.origin, crowd, tension: sim.tension, fires: app.fx.fires.length, water: sim.toma.spray, rain: app.fx.rain.visible,
        tomaSiren: sim.toma.off ? 0 : sim.toma.siren === 'on' ? 1 : sim.toma.siren === 'off' ? 0 : (Math.abs(sim.toma.v || 0) > 0.4 || sim.toma.spray ? 1 : 0) });
    } else {
      cmdUI.drawOverlay(null);
      if (V === app.showcase) { const crowd = V.civs.filter(c => c.st <= ST.RED).length; app.audio.ambience(dt, { country: app.origin, crowd: crowd * 0.6, tension: 50, fires: app.fx.fires.length, water: false, rain: false }); }
    }
  } else if (world) {
    cmdUI.drawOverlay(null);
    menuT += dt * 0.05;
    camera.position.set(Math.sin(menuT) * 18, 9, 40 + Math.cos(menuT) * 18);
    camera.lookAt(0, 4, 60);
    sun.position.set(20, 40, 40); sun.target.position.set(0, 0, 60);
  }
  // gece çakar lambası
  if (world) {
    const on = Math.floor(tAcc * 4) % 2 === 0;
    for (const f of world.flashers) f.scale.setScalar(on ? 1.15 : 1);
    flashL.position.set(world.map.van[0], 3, world.map.van[1]);
    flashL.color.set(on ? 0xff2020 : 0x2050ff);
    flashL.intensity = app.night && (app.sim || app.showcase) ? 30 : 0;
  }
  const tR = performance.now();
  PF.draw += tR - tD;
  renderer.render(scene, camera);
  const tE = performance.now();
  PF.ren += tE - tR;
  pfTick(tE);
  if (params.has('debug') && sim && Math.floor(tAcc * 2) !== app._dbgT) {
    app._dbgT = Math.floor(tAcc * 2);
    const c0 = sim.cops[0];
    const civs = sim.civs.filter(c => c.st <= 3);
    const dbg = document.getElementById('dbg') || Object.assign(document.body.appendChild(document.createElement('pre')), { id: 'dbg' });
    dbg.textContent = JSON.stringify({ pf: PF.txt, gpu: GPU, t: +sim.time.toFixed(1), yaw: +sim.squad.yaw.toFixed(2), camYaw: +app.camYaw.toFixed(2), ax: +sim.squad.ax.toFixed(1), az: +sim.squad.az.toFixed(1),
      cam: camera.position.toArray().map(v => +v.toFixed(1)), toma: [+sim.toma.x.toFixed(1), +sim.toma.z.toFixed(1)], cop0: [+c0.x.toFixed(1), +c0.z.toFixed(1), +c0.yaw.toFixed(2)],
      civN: civs.length, civZmin: civs.length ? +Math.min(...civs.map(c => c.z)).toFixed(1) : null, states: [0, 1, 2, 3].map(k => civs.filter(c => c.st === k).length),
      tension: +sim.tension.toFixed(1), breach: sim.breach, arrests: sim.stats.arrests, down: sim.cops.filter(u => u.down).length, state: sim.state, mode: app.mode, rec: app.rec.frames.length, rp: app.player ? +app.player.pos.toFixed(1) : null });
  }
}

$('#ambBtn').addEventListener('pointerdown', e => {
  e.stopPropagation(); e.preventDefault();
  if (!app.sim) return;
  const r = app.sim.openCorridor();
  if (r === 'ok') { radio(t('ambOpened'), 'good'); markForm && markForm(); }
});

// ---------------------------------------------------------------- başlat
(async () => {
  try {
    await loadAssets();
  } catch (e) {
    $('#loadTxt').textContent = 'Model dosyaları yüklenemedi: ' + e.message; return;
  }
  app.fx = new FX(scene, G, mats);
  if (SOFT_GPU) { app.save.settings.quality = 'low'; PF.scale = 0.5; }
  applyQuality();
  buildRigs(app.career ? app.career.country : 'tr');
  setWorld(MAPS[0], app.career ? app.career.country : 'tr');
  setWeather('day');
  $('#loading').remove();
  checkUpdate(t);
  if (SOFT_GPU) { const w = Object.assign(document.body.appendChild(document.createElement('div')), { id: 'gpuWarn', textContent: '⚠ ' + t('gpuSoft') }); w.onclick = () => w.remove(); setTimeout(() => w.remove(), 20000); }
  frame();
  // test/demo kısayolu: ?play=istiklal&w=0&c=tr
  if (params.get('play')) {
    const c = params.get('c') || 'tr';
    if (!app.save.careers[c] || params.has('fresh')) app.save.careers[c] = newCareer(c);
    app.save.current = c; app.career = app.save.careers[c];
    buildRigs(c);
    startGame(params.get('play'), +(params.get('w') || 0), params.has('endless') ? +params.get('endless') : null);
    if (params.has('endless')) app.run = { mapId: params.get('play'), waves: +params.get('endless'), arrests: 0, tasks: 0, hurt: 0 };
    if (params.get('op')) app.sim.forceOp = params.get('op');
    if (params.get('flank')) { const [fx, fz] = params.get('flank').split(',').map(Number); app.sim.flankAt(fx, fz); }
    if (params.has('auto')) autoPilot();
    // v0.5 test: &unit=1 (ülkenin 1. özel birliği), &bars=bar_water,bar_fence,... (hattın önüne barikat)
    if (params.get('unit')) { app.career.money += 3000; app.sim.callUnit(SPECIAL_UNITS[c][+params.get('unit') - 1].id); }
    if (params.get('bars')) {
      const s = app.sim.squad, L = params.get('bars').split(',');
      L.forEach((id, i) => { app.career.supply[id] = (app.career.supply[id] || 0) + 1; app.sim.barrierAt(s.ax + (i - (L.length - 1) / 2) * 3.8, s.az + 5, id); });
    }
    const ff = +(params.get('ff') || 0);
    if (ff) {
      const fs = params.get('fs');  // örn. fs=wedge
      if (fs) app.sim.setFormation(fs);
      for (let i = 0; i < ff * 30; i++) {
        app.sim.update(1 / 30); app.fx.update(1 / 30, app.night, camera.position);
        if (params.get('rp')) app.rec.tick(1 / 30, app.sim, { position: camera.position, look: { x: app.sim.squad.ax, z: app.sim.squad.az + 10 } });
        if (params.has('auto') && i === 150) { const c = app.sim.civs.find(x => x.st === ST.ORA || x.st === ST.RED); if (c) app.sim.arrest(c, 2); }
        if (params.get('gas') && i === 30 * +params.get('gas')) app.sim.gasAt(app.sim.squad.ax + 3, app.sim.squad.az + 14);
        if (params.get('water') && i === 30 * +params.get('water')) app.sim.setWater({ x: app.sim.squad.ax, z: app.sim.squad.az + 10 });
      }
      app.camSnap = true;
    }
    // kalabalık görsel testi: &ev=bar,car,sit
    const ev = (params.get('ev') || '').split(',');
    if (ev.includes('bar')) app.sim.startBarricade();
    if (ev.includes('car')) app.sim.burnCar();
    if (ev.includes('sit')) app.sim.makeSitIn();
    if (ev[0]) for (let i = 0; i < 30 * 25; i++) { app.sim.update(1 / 30); app.fx.update(1 / 30, app.night, camera.position); }
    // v0.3 görsel test: &line=x1,z1,x2,z2 (herkes hatta) &sel=3 (ilk 3 kalkanlı seçili) &tomaSel &free &cam=x,z,yaw
    if (params.get('line')) { const v = params.get('line').split(',').map(Number); app.sim.orderLine(app.sim.cops.filter(u => !u.isChief), [{ x: v[0], z: v[1] }, { x: (v[0] + v[2]) / 2, z: (v[1] + v[3]) / 2 + 2 }, { x: v[2], z: v[3] }]); for (let i = 0; i < 300; i++) app.sim.update(1 / 30); }
    if (params.has('free')) app.sim.setFree(true);
    if (params.get('sel')) { const n = +params.get('sel'); const l = app.sim.cops.filter(u => u.cls === 'shield').slice(0, n); for (const u of l) { u.sel = true; app.sel.add(u); } app.sim.orderMove(l, -4, app.sim.squad.az - 3); for (let i = 0; i < 30; i++) app.sim.update(1 / 30); }
    if (params.has('tomaSel')) { app.selToma = true; app.sim.toma.sel = true; app.sim.tomaOrder('goto', 4, app.sim.squad.az - 2); }
    if (params.get('cam')) { const v = params.get('cam').split(',').map(Number); Object.assign(app.cam, { free: true, x: v[0], z: v[1], yaw: v[2] || 0, dist: +(params.get('zoom') || 1) }); app.camDist = app.cam.dist; }
    if (params.get('rp')) { app.lastResult = { win: true, stars: 1, stats: {}, bonus: [], pen: [], total: 0 }; startReplay(); app.player.pos = +params.get('rp') * 20; }
    if (params.get('panel') === 'unit') unitPanel(true);
    if (params.get('arm')) setArmed(params.get('arm'));
    cmdUI.refresh();
  } else {
    showMenu();
    if (params.has('noui')) $('#screens').style.display = 'none';
    if (params.get('act')) { const c = params.get('c') || 'tr'; if (!app.save.careers[c]) app.save.careers[c] = newCareer(c); app.save.current = c; app.career = app.save.careers[c]; app.action(params.get('act'), { from: 'menu' }); }
    if (params.get('st')) for (let i = 0; i < +params.get('st') * 30; i++) { app.showcase.update(1 / 30); app.showcase.state = 'play'; app.fx.update(1 / 30, app.night, camera.position); showcaseCam(1 / 30, app.showcase); }
    // test: ?scr=achievements | shop:chief | shop:look | board:istiklal | maps  (&c=tr)
    const scr = params.get('scr');
    if (scr) {
      const c = params.get('c') || 'tr';
      if (!app.save.careers[c]) app.save.careers[c] = newCareer(c);
      app.save.current = c; app.career = app.save.careers[c];
      if (params.has('rich')) { app.career.money = 5000; app.career.progress = { istiklal: [3, 3, 2, 3, 3], sarachane: [3, 2, 0, 0, 0] }; }
      const [a, b] = scr.split(':');
      if (params.get('off')) ui.offSel = app.career.squad[+params.get('off')].id;
      if (a === 'shop') ui.shop(b || 'team'); else if (a === 'board') ui.board(b); else app.action(a, {});
    }
  }
})();

// otomatik test: birkaç komut verir (ekran görüntüsü / hata kontrolü için)
function autoPilot() {
  const sim = app.sim;
  const steps = [[1500, () => sim.setFormation('wedge')], [3000, () => sim.advance()], [5000, () => sim.setFormation('turtle')],
    [7000, () => { const c = sim.civs.find(x => x.st === ST.ORA || x.st === ST.RED); if (c) sim.arrest(c, 2); }],
    [8000, () => sim.gasAt(sim.squad.ax, sim.squad.az + 16)], [9000, () => sim.bang()], [10000, () => sim.setFormation('line')],
    [11000, () => sim.setWater({ x: sim.squad.ax, z: sim.squad.az + 12 })], [13000, () => sim.setWater(null)], [14000, () => sim.charge()]];
  for (const [ms, fn] of steps) setTimeout(() => { try { fn(); } catch (e) { document.getElementById('err').textContent += e.stack + '\n'; } }, ms);
}
