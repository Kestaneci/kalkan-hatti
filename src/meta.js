// Kariyer dışı ilerleme: şef yetenek ağacı, görünüm (kozmetik), başarımlar, günlük görevler, sonsuz mod skorları.
// DOM yok: hem oyunda hem test betiklerinde kullanılır.

// ---------------------------------------------------------------- şef yetenek ağacı
// 3 dal × 3 kademe. Bir kademeyi almak için aynı daldaki önceki kademe gerekir.
export const SKILLS = [
  { id: 'cmd1', br: 0, tier: 1, cost: 1, name: { tr: 'Hızlı emir', en: 'Quick orders' }, desc: { tr: 'Tüm bekleme süreleri −%12.', en: 'All cooldowns −12%.' } },
  { id: 'cmd2', br: 0, tier: 2, cost: 2, name: { tr: 'Disiplin', en: 'Discipline' }, desc: { tr: 'Kalabalık hattı %35 daha az geri iter.', en: 'The crowd pushes the line back 35% less.' } },
  { id: 'cmd3', br: 0, tier: 3, cost: 3, name: { tr: 'Soğukkanlı şef', en: 'Cool-headed chief' }, desc: { tr: 'Şef yaralıyken komut gecikmesi 4 sn → 1,5 sn; şef %40 daha dayanıklı.', en: 'Order delay while the chief is down 4 s → 1.5 s; chief 40% tougher.' } },
  { id: 'log1', br: 1, tier: 1, cost: 1, name: { tr: 'Ek mühimmat', en: 'Extra ammo' }, desc: { tr: 'Her dalga başında +1 gaz, +2 plastik mermi.', en: '+1 gas, +2 rubber rounds each wave.' } },
  { id: 'log2', br: 1, tier: 2, cost: 2, name: { tr: 'Hızlı ring', en: 'Fast transport' }, desc: { tr: 'Gözaltı ödemesi +%20.', en: 'Arrest pay +20%.' } },
  { id: 'log3', br: 1, tier: 3, cost: 3, name: { tr: 'Saha hastanesi', en: 'Field hospital' }, desc: { tr: 'Çadırda iyileşme %60 daha hızlı.', en: 'Tent healing 60% faster.' } },
  { id: 'mor1', br: 2, tier: 1, cost: 1, name: { tr: 'Moral', en: 'Morale' }, desc: { tr: 'Memurların dayanıklılığı +%12.', en: 'Officer health +12%.' } },
  { id: 'mor2', br: 2, tier: 2, cost: 2, name: { tr: 'Diyalog', en: 'Dialogue' }, desc: { tr: 'Megafon daha ikna edici, tansiyonu daha çok düşürür.', en: 'The megaphone persuades more and cools tension further.' } },
  { id: 'mor3', br: 2, tier: 3, cost: 3, name: { tr: 'İtibar', en: 'Reputation' }, desc: { tr: 'Tansiyon artışı −%20, basın/yanlış müdahale cezası yarıya iner.', en: 'Tension gain −20%, press/wrongful penalties halved.' } }
];
export const BRANCHES = [{ tr: 'Komuta', en: 'Command' }, { tr: 'Lojistik', en: 'Logistics' }, { tr: 'Moral', en: 'Morale' }];

export function totalStars(car) { return Object.values(car.progress || {}).reduce((a, p) => a + p.reduce((x, y) => x + (y || 0), 0), 0); }
export function skillPoints(car) {
  const earned = Math.floor(totalStars(car) / 3) + (car.bonusSP || 0);
  const spent = Object.keys(car.skills || {}).reduce((a, id) => a + (SKILLS.find(s => s.id === id)?.cost || 0), 0);
  return { earned, spent, free: earned - spent };
}
export function canLearn(car, id) {
  const s = SKILLS.find(x => x.id === id); if (!s) return false;
  const sk = car.skills || {};
  if (sk[id]) return false;
  if (s.tier > 1 && !SKILLS.some(x => x.br === s.br && x.tier === s.tier - 1 && sk[x.id])) return false;
  return skillPoints(car).free >= s.cost;
}

// ---------------------------------------------------------------- görünüm
export const COSMETICS = {
  helmet: [
    { id: 'h_def', col: null, cost: 0, name: { tr: 'Standart', en: 'Standard' } },
    { id: 'h_black', col: '#1b1d22', cost: 120, name: { tr: 'Siyah', en: 'Black' } },
    { id: 'h_white', col: '#e9ecef', cost: 120, name: { tr: 'Beyaz', en: 'White' } },
    { id: 'h_navy', col: '#1f3a68', cost: 150, name: { tr: 'Lacivert', en: 'Navy' } },
    { id: 'h_olive', col: '#4d5a3a', cost: 150, name: { tr: 'Haki', en: 'Olive' } }
  ],
  uniform: [
    { id: 'u_def', col: null, cost: 0, name: { tr: 'Standart', en: 'Standard' } },
    { id: 'u_dark', col: '#1d2128', cost: 180, name: { tr: 'Gece mavisi', en: 'Midnight' } },
    { id: 'u_blue', col: '#2a3f66', cost: 180, name: { tr: 'Mavi', en: 'Blue' } },
    { id: 'u_grey', col: '#555c64', cost: 180, name: { tr: 'Gri', en: 'Grey' } }
  ],
  vehicle: [
    { id: 'v_def', col: null, cost: 0, name: { tr: 'Standart', en: 'Standard' } },
    { id: 'v_white', col: '#e3e7ea', cost: 200, name: { tr: 'Beyaz', en: 'White' } },
    { id: 'v_dark', col: '#2b2f36', cost: 200, name: { tr: 'Koyu', en: 'Dark' } }
  ]
};
export function cosm(car) {
  car.cosm ||= { owned: ['h_def', 'u_def', 'v_def'], helmet: 'h_def', uniform: 'u_def', vehicle: 'v_def' };
  return car.cosm;
}
export function cosmColor(car, slot) {
  const c = cosm(car); return COSMETICS[slot].find(x => x.id === c[slot])?.col || null;
}

// ---------------------------------------------------------------- başarımlar
// key: car.totals içindeki sayaç; goal: hedef; reward: para
export const ACH = [
  { id: 'a_first', key: 'arrests', goal: 1, reward: 50, name: { tr: 'İlk gözaltı', en: 'First arrest' } },
  { id: 'a_arr50', key: 'arrests', goal: 50, reward: 150, name: { tr: '50 gözaltı', en: '50 arrests' } },
  { id: 'a_arr200', key: 'arrests', goal: 200, reward: 400, name: { tr: '200 gözaltı', en: '200 arrests' } },
  { id: 'a_win10', key: 'wins', goal: 10, reward: 150, name: { tr: '10 dalga kazan', en: 'Win 10 waves' } },
  { id: 'a_clean', key: 'cleanWins', goal: 5, reward: 200, name: { tr: 'Sıfır yaralı (5 dalga)', en: 'No injuries (5 waves)' } },
  { id: 'a_calm', key: 'calmWins', goal: 3, reward: 200, name: { tr: 'Soğukkanlı: tansiyon %30 altında 3 zafer', en: 'Cool: 3 wins under 30% tension' } },
  { id: 'a_star3', key: 'perfect', goal: 10, reward: 250, name: { tr: '10 kez üç yıldız', en: 'Three stars ×10' } },
  { id: 'a_map', key: 'maps', goal: 1, reward: 200, name: { tr: 'İlk haritayı bitir', en: 'Finish a map' } },
  { id: 'a_map4', key: 'maps', goal: 4, reward: 500, name: { tr: '4 harita bitir', en: 'Finish 4 maps' } },
  { id: 'a_task', key: 'tasks', goal: 10, reward: 250, name: { tr: '10 telsiz görevi', en: '10 radio tasks' } },
  { id: 'a_amb', key: 'ambulances', goal: 5, reward: 200, name: { tr: 'Ambulansa 5 kez koridor', en: 'Open a corridor 5 times' } },
  { id: 'a_squad', key: 'squad', goal: 30, reward: 300, name: { tr: 'Tam kadro: 30 memur', en: 'Full roster: 30 officers' } },
  { id: 'a_rank', key: 'maxRank', goal: 3, reward: 200, name: { tr: 'Bir memur en üst rütbede', en: 'An officer at top rank' } },
  { id: 'a_endless', key: 'endlessBest', goal: 10, reward: 400, name: { tr: 'Sonsuz modda 10. dalga', en: 'Endless: reach wave 10' } },
  { id: 'a_form', key: 'formations', goal: 8, reward: 150, name: { tr: '8 farklı düzen kullan', en: 'Use 8 formations' } }
];
export function totals(car) { return (car.totals ||= {}); }
/** Dalga sonucu sayaçlara işlenir; yeni açılan başarımlar döner (para eklenir). */
export function recordWave(car, res, extra = {}) {
  const T = totals(car);
  const s = res.stats;
  T.arrests = (T.arrests || 0) + s.arrests;
  if (res.win) {
    T.wins = (T.wins || 0) + 1;
    if (s.copsHurt === 0) T.cleanWins = (T.cleanWins || 0) + 1;
    if (s.tensionPeak < 30) T.calmWins = (T.calmWins || 0) + 1;
    if (res.stars === 3) T.perfect = (T.perfect || 0) + 1;
  }
  T.tasks = (T.tasks || 0) + (s.tasksDone || 0);
  T.ambulances = (T.ambulances || 0) + (s.ambulances || 0);
  T.squad = car.squad.length;
  T.maxRank = Math.max(0, ...car.squad.map(o => o.rank || 0));
  const fs = new Set([...(T.formList || []), ...(s.formsUsed || [])]); T.formList = [...fs]; T.formations = fs.size;
  if (extra.mapDone) T.maps = (T.maps || 0) + 1;
  if (extra.endlessWave) T.endlessBest = Math.max(T.endlessBest || 0, extra.endlessWave);
  return checkAch(car);
}
export function checkAch(car) {
  const T = totals(car), got = (car.ach ||= {}), fresh = [];
  for (const a of ACH) if (!got[a.id] && (T[a.key] || 0) >= a.goal) { got[a.id] = Date.now(); car.money += a.reward; fresh.push(a); }
  return fresh;
}

// ---------------------------------------------------------------- günlük görevler
const DAILY_T = [
  { id: 'd_arr', key: 'arrests', goals: [10, 15, 20], reward: 120, name: { tr: '{n} gözaltı yap', en: 'Make {n} arrests' } },
  { id: 'd_win', key: 'wins', goals: [2, 3], reward: 120, name: { tr: '{n} dalga kazan', en: 'Win {n} waves' } },
  { id: 'd_clean', key: 'cleanWins', goals: [1], reward: 150, name: { tr: 'Bir dalgayı yaralısız kazan', en: 'Win a wave with no injuries' } },
  { id: 'd_task', key: 'tasks', goals: [2, 3], reward: 150, name: { tr: '{n} telsiz görevi tamamla', en: 'Complete {n} radio tasks' } },
  { id: 'd_star', key: 'perfect', goals: [1, 2], reward: 150, name: { tr: '{n} kez üç yıldız al', en: 'Get three stars {n}×' } },
  { id: 'd_endless', key: 'endlessWaves', goals: [4, 6], reward: 180, name: { tr: 'Sonsuz modda {n} dalga geç', en: 'Clear {n} endless waves' } }
];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function seeded(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
export function daily(save) {
  const d = today();
  if (!save.daily || save.daily.date !== d) {
    const r = seeded(d), pool = DAILY_T.slice(), list = [];
    while (list.length < 3) {
      const t = pool.splice((r() * pool.length) | 0, 1)[0];
      list.push({ id: t.id, key: t.key, goal: t.goals[(r() * t.goals.length) | 0], prog: 0, claimed: false, reward: t.reward });
    }
    save.daily = { date: d, list };
  }
  return save.daily;
}
export function dailyName(task, lang) { const t = DAILY_T.find(x => x.id === task.id); return (t.name[lang] || t.name.en).replace('{n}', task.goal); }
export function dailyRecord(save, res, extra = {}) {
  const D = daily(save), s = res.stats;
  const add = { arrests: s.arrests, wins: res.win ? 1 : 0, cleanWins: res.win && s.copsHurt === 0 ? 1 : 0, tasks: s.tasksDone || 0, perfect: res.stars === 3 ? 1 : 0, endlessWaves: extra.endless && res.win ? 1 : 0 };
  for (const t of D.list) t.prog = Math.min(t.goal, t.prog + (add[t.key] || 0));
}

// ---------------------------------------------------------------- sonsuz mod
export function endlessLevel(mapIdx, n) { return 4 + mapIdx * 2 + Math.round(n * 1.6); }
export function endlessScore(run) { return run.waves * 1000 + run.arrests * 40 + run.tasks * 150 - run.hurt * 30; }
export function recordEndless(save, mapId, country, run) {
  const L = ((save.board ||= {})[mapId] ||= []);
  const entry = { score: endlessScore(run), waves: run.waves, arrests: run.arrests, country, date: today() };
  L.push(entry); L.sort((a, b) => b.score - a.score); L.length = Math.min(L.length, 10);
  return L.indexOf(entry);
}
