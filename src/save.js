// Yerel kayıt (telefonda/tarayıcıda). Her ülkenin ayrı kariyeri olur.
import { COUNTRIES, MAPS, SETTINGS_DEFAULT, START_SUPPLY, CHIEF } from './config.js';

const KEY = 'kalkan-hatti-v1';

export function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = {};
  s.settings = { ...SETTINGS_DEFAULT, ...(s.settings || {}) };
  s.careers = s.careers || {};
  return s;
}
export function writeSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* depolama yok: sessizce geç */ } }

let uid = 1;
export function makeOfficer(country, cls, used) {
  const C = COUNTRIES[country];
  let name;
  for (let k = 0; k < 20; k++) {
    name = C.names[(Math.random() * C.names.length) | 0] + ' ' + C.surnames[(Math.random() * C.surnames.length) | 0];
    if (!used || !used.has(name)) break;
  }
  return { id: Date.now().toString(36) + (uid++), name, cls, rank: 0, xp: 0 };
}

export function newCareer(country) {
  const C = COUNTRIES[country];
  const squad = [], used = new Set();
  for (const [cls, n] of Object.entries(C.startSquad)) for (let i = 0; i < n; i++) { const o = makeOfficer(country, cls, used); used.add(o.name); squad.push(o); }
  const supply = { ...START_SUPPLY };
  for (const [k, v] of Object.entries(C.supplyBonus || {})) supply[k] = (supply[k] || 0) + v;
  return { country, money: 250, squad, upgrades: {}, supply, progress: {}, chiefName: CHIEF[country] || 'Chief' };
}

// Haritalar: önce ülkenin kendi şehirleri, sonra yabancı görevler
export function mapOrder(country) {
  const home = MAPS.filter(m => m.origin === country), rest = MAPS.filter(m => m.origin !== country);
  return [...home, ...rest];
}
export function mapUnlocked(career, i, all = false) {
  if (all || i === 0) return true;
  const prev = mapOrder(career.country)[i - 1];
  const p = career.progress[prev.id] || [];
  return [0, 1, 2, 3, 4].every(w => (p[w] || 0) > 0);
}
export function waveUnlocked(career, mapId, w, all = false) {
  if (all || w === 0) return true;
  return ((career.progress[mapId] || [])[w - 1] || 0) > 0;
}

export const RANK_XP = [0, 4, 10, 20];
export function rankUp(o) {
  let r = 0;
  for (let i = 0; i < RANK_XP.length; i++) if ((o.xp || 0) >= RANK_XP[i]) r = i;
  const up = r > (o.rank || 0);
  o.rank = r;
  return up;
}
