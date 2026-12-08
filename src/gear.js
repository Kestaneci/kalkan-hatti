import { mapOrder, mapUnlocked, waveUnlocked } from './save.js';
// v0.3 ekipman pazarı: yeni teçhizat kampanya ilerledikçe (tamamlanan dalga sayısı) açılır.
// Açılınca ilk paket hediye edilir; sonrası mağazadan alınır.
export const EQUIP = [
  { id: 'megaphone', at: 0 }, { id: 'water', at: 0 }, { id: 'barrier', at: 0 }, { id: 'special', at: 0 }, { id: 'rescue', at: 0 }, { id: 'roe', at: 0 }, { id: 'tpause', at: 0 },
  { id: 'gas', at: 1, gift: { gas: 3 },
    name: { tr: 'Biber gazı kapsülü (atar)', en: 'Tear gas launcher' }, desc: { tr: 'Gazcı memur kapsülü kalabalığa atar. Sakinlere düşerse gerilim çok artar.', en: 'Gas officer lobs canisters. Hitting calm people spikes tension.' } },
  { id: 'pepper', at: 3, gift: { pepper: 4 },
    name: { tr: 'Biber spreyi (yakın)', en: 'Pepper spray (close)' }, desc: { tr: 'Ön sıra 3 m içindeki saldırganlara sıkar: kısa süre kör eder, kaçırır. Az gerilim.', en: 'Front row sprays attackers within 3 m: blinds briefly, they flee. Low tension.' } },
  { id: 'rubber', at: 5, gift: { rubber: 6 },
    name: { tr: 'Plastik mermi', en: 'Rubber bullets' }, desc: { tr: 'Taş/molotof atanı uzaktan durdurur. Gerilimi artırır, yaralayabilir.', en: 'Stops throwers at range. Raises tension, can injure.' } },
  { id: 'drone', at: 7, gift: { drone: 1 },
    name: { tr: 'Gözlem dronu', en: 'Surveillance drone' }, desc: { tr: 'Provokatörleri ve elebaşıları işaretler.', en: 'Marks agitators and ringleaders.' } },
  { id: 'flank', at: 9,
    name: { tr: 'Kanat ekibi', en: 'Flank team' }, desc: { tr: 'Ekibin bir kısmını yan sokaktan kalabalığın yanına gönder.', en: 'Send part of the squad round a side street.' } }
];
export const wavesDone = car => Object.values(car.progress || {}).reduce((a, p) => a + p.filter(x => x > 0).length, 0);
export function isUnlocked(car, id, all) {
  const e = EQUIP.find(x => x.id === id);
  return !e || !!all || wavesDone(car) >= e.at;
}
// yeni açılanları hediyeleriyle ver; açılan listeyi döndür
export function grantUnlocks(car, all) {
  car.gearSeen ||= [];
  const out = [];
  for (const e of EQUIP) {
    if (e.at === 0 || car.gearSeen.includes(e.id) || !isUnlocked(car, e.id, all)) continue;
    car.gearSeen.push(e.id);
    for (const [k, v] of Object.entries(e.gift || {})) car.supply[k] = (car.supply[k] || 0) + v;
    out.push(e);
  }
  return out;
}

// kariyerde oynanacak sıradaki dalga (Devam et)
export function nextWave(car, all) {
  const order = mapOrder(car.country);
  for (let i = 0; i < order.length; i++) {
    const m = order[i]; if (!mapUnlocked(car, i, all)) break;
    const pr = car.progress[m.id] || [];
    for (let w = 0; w < 5; w++) if (!(pr[w] > 0) && waveUnlocked(car, m.id, w, all)) return { map: m, w };
  }
  return null;
}
