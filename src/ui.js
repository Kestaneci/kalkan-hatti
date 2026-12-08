// Menü ekranları: ana menü, ülke, harita/dalga seçimi, mağaza, rapor, ayarlar, duraklatma.
import { COUNTRIES, CLASSES, SHOP, FORMATIONS, CUR, SPECIAL_UNITS, POLICE_BARRIERS, OFFICER_GEAR, DIFFS, EVENTS, waveSpec, applyDiff } from './config.js';
import { t, tn, getLang } from './i18n.js';
import { VERSION, BUILD } from './version.js';
import { mapOrder, mapUnlocked, waveUnlocked } from './save.js';
import { EQUIP, isUnlocked, wavesDone, nextWave } from './gear.js';
import { SKILLS, BRANCHES, skillPoints, canLearn, COSMETICS, cosm, ACH, totals, daily, dailyName, totalStars } from './meta.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flag = c => `<div class="flag">${c.flag.map(f => `<i style="background:${f}"></i>`).join('')}</div>`;
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
export const MAX_SQUAD = 30;

export const ICON = {
  formation: '<svg viewBox="0 0 24 24" fill="#dfe8ff"><circle cx="4" cy="8" r="2.4"/><circle cx="10" cy="8" r="2.4"/><circle cx="16" cy="8" r="2.4"/><circle cx="22" cy="8" r="2.4" opacity=".0"/><circle cx="7" cy="16" r="2.4"/><circle cx="13" cy="16" r="2.4"/><circle cx="19" cy="16" r="2.4"/></svg>',
  charge: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18l8-8 8 8M4 11l8-8 8 8"/></svg>',
  baton: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M5 19L19 5"/><path d="M9 19l-4-4" stroke-width="2"/></svg>',
  advance: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M5 11l7-7 7 7"/></svg>',
  bang: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M2 8l3 1M2 16l3-1M22 8l-3 1M22 16l-3-1" stroke-linecap="round"/></svg>',
  retreat: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M5 13l7 7 7-7"/></svg>',
  gas: '<svg viewBox="0 0 24 24" fill="#d9dfd0"><circle cx="8" cy="14" r="5"/><circle cx="15" cy="11" r="6"/><circle cx="17" cy="17" r="4"/></svg>',
  water: '<svg viewBox="0 0 24 24" fill="#7cc4ff"><path d="M12 2C8 8 6 11 6 15a6 6 0 0012 0c0-4-2-7-6-13z"/></svg>',
  rubber: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="#ff8a1c" stroke="none"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/></svg>',
  megaphone: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 10v4h3l9 5V5L6 10z"/><path d="M18 8a5 5 0 010 8" stroke="#fff" stroke-width="2" fill="none"/></svg>',
  barrier: '<svg viewBox="0 0 24 24" fill="none" stroke="#cfd5dc" stroke-width="2"><path d="M3 7h18M3 15h18M5 7v12M19 7v12M9 7v8M13 7v8M17 7v8"/></svg>',
  drone: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="5" cy="5" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M7 7l3 3M17 7l-3 3M7 17l3-3M17 17l-3-3"/><rect x="9" y="9" width="6" height="6" fill="#fff"/></svg>',
  special: '<svg viewBox="0 0 24 24" fill="#7aa5ff"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/></svg>',
  tpause: '<svg viewBox="0 0 24 24" fill="#f4d03f"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>',
  flank: '<svg viewBox="0 0 24 24" fill="#7aa5ff"><rect x="2" y="13" width="4" height="8" rx="1"/><rect x="7" y="13" width="4" height="8" rx="1"/><rect x="15" y="5" width="3" height="6" rx="1"/><rect x="19" y="5" width="3" height="6" rx="1"/><path d="M11 12l4-3" stroke="#fff" stroke-width="2"/></svg>',
  unit: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M5 20v-6a7 7 0 0 1 14 0v6z" fill="rgba(200,16,46,.55)"/><path d="M3 20h18M12 3v2M4.5 6l1.5 1.5M19.5 6L18 7.5"/><path d="M9 14a3 3 0 0 1 3-3" stroke-linecap="round"/></svg>',
  rescue: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/></svg>',
  free: '<svg viewBox="0 0 24 24" fill="#7aa5ff"><circle cx="5" cy="7" r="2.6"/><circle cx="17" cy="5" r="2.6"/><circle cx="11" cy="13" r="2.6"/><circle cx="4" cy="19" r="2.6"/><circle cx="19" cy="17" r="2.6"/></svg>',
  form: '<svg viewBox="0 0 24 24" fill="#7aa5ff"><rect x="2" y="9" width="4" height="7" rx="1"/><rect x="7.3" y="9" width="4" height="7" rx="1"/><rect x="12.6" y="9" width="4" height="7" rx="1"/><rect x="18" y="9" width="4" height="7" rx="1"/></svg>',
  select: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 2"><rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="1.8" fill="#5fd3ff" stroke="none"/><circle cx="15" cy="12" r="1.8" fill="#5fd3ff" stroke="none"/></svg>',
  line: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M3 17c4-7 9 3 18-8"/><circle cx="3" cy="17" r="1.6" fill="#fff"/></svg>',
  route: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"><path d="M4 20L10 10L15 15L20 4"/><circle cx="4" cy="20" r="2" fill="#fff" stroke="none"/><circle cx="20" cy="4" r="2" fill="#f4d03f" stroke="none"/></svg>',
  follow: '<svg viewBox="0 0 24 24" fill="none" stroke="#f4d03f" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="18" r="3" fill="#f4d03f" stroke="none"/><path d="M12 13V3M7 7l5-5 5 5"/></svg>',
  goto: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>',
  hold: '<svg viewBox="0 0 24 24" fill="#fff"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
  rotL: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M5 12a7 7 0 107-7H8"/><path d="M10 2L7 5l3 3"/></svg>',
  rotR: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M19 12a7 7 0 11-7-7h4"/><path d="M14 2l3 3-3 3"/></svg>',
  pan: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/></svg>',
  pepper: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="4" y="9" width="7" height="13" rx="2" fill="#e8743b" stroke="none"/><rect x="5.5" y="5" width="4" height="4" fill="#fff" stroke="none"/><path d="M11 7h2"/><path d="M15 4l5-2M15 7h6M15 10l5 2" stroke="#ffb27a"/></svg>',
  playBig: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M7 4l13 8-13 8z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 5c3-1.5 6-1.5 9 0v15c-3-1.5-6-1.5-9 0zM21 5c-3-1.5-6-1.5-9 0v15c3-1.5 6-1.5 9 0z"/></svg>',
  mapIc: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 4h3l2 11h11l2-8H7"/><circle cx="10" cy="19" r="1.6" fill="#fff"/><circle cx="17" cy="19" r="1.6" fill="#fff"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffd36b" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 21h8M9 18h6"/></svg>',
  layout: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="5.5" y="14" width="4" height="4" rx="2" fill="#5fd3ff" stroke="none"/><rect x="14" y="13" width="5" height="5" rx="1" fill="#fff" stroke="none"/><path d="M6 7h12" stroke-dasharray="2 2"/></svg>',
  cog: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="#fff"><rect x="2" y="7" width="14" height="11" rx="2"/><path d="M16 11l6-3v9l-6-3z"/></svg>',
  toma: '<svg viewBox="0 0 24 24" fill="#dfe8ff"><rect x="2" y="9" width="17" height="8" rx="2"/><rect x="14" y="5" width="5" height="5" rx="1"/><circle cx="6" cy="18" r="2" fill="#333"/><circle cx="15" cy="18" r="2" fill="#333"/><path d="M19 7h3" stroke="#7cc4ff" stroke-width="2"/></svg>',
  side: '<svg viewBox="0 0 24 24" fill="#dfe8ff"><rect x="3" y="9" width="18" height="6" rx="2"/></svg>',
  straight: '<svg viewBox="0 0 24 24" fill="#dfe8ff"><rect x="9" y="3" width="6" height="18" rx="2"/></svg>',
  auto: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="#7cff8a" stroke-width="3" stroke-linecap="round"><path d="M4 12l5 5L20 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  roe: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M8 12h8M12 8v8" stroke="#f4d03f"/></svg>',
  guard: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff8a1c" stroke-width="2.2" stroke-dasharray="4 3"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5" fill="#ff8a1c" stroke="none"/></svg>',
  release: '<svg viewBox="0 0 24 24" fill="none" stroke="#7aa5ff" stroke-width="2.4" stroke-linecap="round"><path d="M4 16h16"/><path d="M12 4v8M8 8l4 4 4-4"/></svg>'
};

// düzen ikonu: yuva noktaları
export function formationIcon(slotsFn, id) {
  const pts = slotsFn(id, 9, 1);
  const xs = pts.map(p => p.x), zs = pts.map(p => p.z);
  const minx = Math.min(...xs), maxx = Math.max(...xs), minz = Math.min(...zs), maxz = Math.max(...zs);
  const w = Math.max(1, maxx - minx), h = Math.max(1, maxz - minz), sc = Math.min(44 / w, 22 / h);
  return `<svg viewBox="0 0 52 30">${pts.map(p => `<rect x="${(26 - (p.x - (minx + maxx) / 2) * sc - 2.5).toFixed(1)}" y="${(15 - (p.z - (minz + maxz) / 2) * sc - 2.5).toFixed(1)}" width="5" height="5" rx="1" fill="${p.up ? '#7aa5ff' : '#dfe8ff'}"/>`).join('')}</svg>`;
}

export function hireCost(career, cls) {
  const C = COUNTRIES[career.country];
  return Math.round(CLASSES[cls].hire * C.hireMul * ((C.hireCls && C.hireCls[cls]) || 1) * (1 + career.squad.length * 0.045));
}

export class UI {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('screens');
    this.root.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      this.app.audio.sfx('click');
      this.app.action(b.dataset.a, b.dataset);
    });
  }
  set(html, cls = '') {
    if (html && this.app.career && this.app.career.country !== 'tr') html = html.replaceAll('₺', CUR[this.app.career.country] || '€');
    this.root.innerHTML = html ? `<div class="scr ${cls}">${html}</div>` : ''; }
  clear() { this.root.innerHTML = ''; }

  menu() {
    const app = this.app, s = app.save, cur = s.current && s.careers[s.current];
    const C = cur ? COUNTRIES[cur.country] : null;
    const nx = cur ? nextWave(cur, app.unlockAll) : null;
    const stars = cur ? Object.values(cur.progress).reduce((a, p) => a + p.reduce((x, y) => x + (y || 0), 0), 0) : 0;
    const card = (a, ic, title, sub, cls = '', extra = '') => `<button class="mcd ${cls}" data-a="${a}" ${extra}><span class="ic">${ic}</span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    this.set(`
      <div class="mmTop">
        <div><h1>${t('title')}</h1><div class="sub">${t('subtitle')}</div></div>
        <span class="sp"></span>
        ${cur ? `<button class="mmCountry" data-a="countries">${flag(C)}<span><b>${esc(tn(C.unit))}</b><small>${cur.money} ₺ · ${stars} ★</small></span></button>` : ''}
      </div>
      <div class="mmCards">
        ${cur ? card(nx ? 'continue' : 'maps', ICON.playBig, t('continue'), nx ? `${esc(nx.map.city)} · ${esc(tn(nx.map.name))} · ${t('wave')} ${nx.w + 1}` : t('allDone'), 'big pri')
              : card('countries', ICON.playBig, t('play'), t('playSub'), 'big pri')}
        ${card('events', '📰', t('events'), t('eventsSub'), 'ev')}
        ${card('tutorial', ICON.book, t('tutorial'), t('tutorialSub'))}
        ${cur ? card('countries', ICON.globe, t('changeCountry'), Object.keys(COUNTRIES).map(k => k.toUpperCase()).join(' · ')) : ''}
        ${cur ? card('maps', ICON.mapIc, t('chapters'), `${stars} ★ · ∞ ${t('endless')}`) : card('countries', ICON.globe, t('chooseCountry'), Object.keys(COUNTRIES).map(k => k.toUpperCase()).join(' · '))}
        ${cur ? card('shop', ICON.cart, t('market'), `${cur.money} ₺`) : ''}
        ${cur ? card('achievements', ICON.trophy, t('achievements'), t('dailyShort')) : ''}
        ${card('hudEdit', ICON.layout, t('hudTitle'), t('hudSub'))}
        ${card('settings', ICON.cog, t('settings'), '', '', 'data-from="menu"')}
      </div>
      <p class="mmFoot">v${VERSION} (${BUILD}) · ${getLang() === 'tr' ? 'Mekânlar gerçek; "Gerçek olaylar" dışındaki olaylar kurgusaldır.' : 'Real places; events are fictional except in "Real events".'}</p>`, 'menu3d');
  }

  // gerçek olaylar: liste
  events() {
    const S = this.app.save, L = getLang();
    this.set(`
      <div class="hdr"><button class="ib" data-a="menu">‹</button><h2 style="margin:0">📰 ${t('events')}</h2></div>
      <p style="color:var(--mut);margin:4px 0 12px">${t('eventsNote')}</p>
      <div class="maps">${EVENTS.map(ev => {
        const pr = (S.events || {})[ev.id] || [];
        return `<div class="map evc">
          <div><h3>${esc(tn(ev.title))}</h3><p style="margin:2px 0 0">${esc(tn(ev.sub))}</p></div>
          <div class="stars">${pr.reduce((a, b) => a + (b || 0), 0)}/${ev.nights.length * 3} ★</div>
          <div class="waves">${ev.nights.map((n, i) => {
            const ok = i === 0 || (pr[i - 1] || 0) > 0 || this.app.unlockAll;
            return `<button class="wv" data-a="eventBrief" data-ev="${ev.id}" data-n="${i}" ${ok ? '' : 'disabled'}><b>${esc(tn(n.date))}</b><span>${esc(tn(n.name))}</span><span class="st">${stars(pr[i] || 0)}</span></button>`;
          }).join('')}</div></div>`;
      }).join('')}</div>`, 'dim');
  }

  // bölüm öncesi brifing: haberlerden derlenen olay özeti + görev + kaynaklar
  eventBrief(evId, ni) {
    const ev = EVENTS.find(e => e.id === evId), n = ev.nights[ni], L = getLang();
    const C = COUNTRIES[ev.country];
    this.set(`
      <div class="hdr"><button class="ib" data-a="events">‹</button><h2 style="margin:0">${esc(tn(ev.title))}</h2></div>
      <div class="brief">
        <div class="bTxt">
          <div class="bDate">${esc(tn(n.date))} · ${esc(tn(n.name))}</div>
          ${(ev.brief[L] || ev.brief.tr).map(p => `<p>${esc(p)}</p>`).join('')}
          <div class="bGoal"><b>${t('evGoal')}</b> ${esc(tn(n.goal))}</div>
          <small class="bSrc">${t('evSources')}: ${ev.sources.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(k)}</a>`).join(' · ')}</small>
        </div>
        <div class="bSide">
          <div class="stat"><span>${t('evCrowd')}</span><b>~${n.spec.crowd}</b></div>
          <div class="stat"><span>${t('evAllies')}</span><b>${(n.allies || []).reduce((a, x) => a + x[3], 0)} + ${(n.extraToma || []).length} TOMA</b></div>
          <div class="stat"><span>${t('evTime')}</span><b>${Math.round(n.spec.holdTime / 60 * 10) / 10} dk</b></div>
          <div class="stat"><span>${t('evCareer')}</span><b>${esc(tn(C.unit))}</b></div>
          <button class="btn pri big" data-a="eventStart" data-ev="${ev.id}" data-n="${ni}">${t('start')}</button>
        </div>
      </div>`, 'dim');
  }

  countries() {
    const s = this.app.save;
    this.set(`
      <div class="hdr"><button class="ib" data-a="menu">‹</button><h2 style="margin:0">${t('chooseCountry')}</h2></div>
      <div class="cards">${Object.values(COUNTRIES).map(C => {
        const car = s.careers[C.id];
        const done = car ? Object.values(car.progress).reduce((a, p) => a + p.filter(x => x > 0).length, 0) : 0;
        return `<button class="card ${s.current === C.id ? 'sel' : ''}" data-a="pickCountry" data-id="${C.id}">
          ${flag(C)}<div class="unit">${esc(tn(C.unit))}</div><div style="color:var(--mut)">${esc(tn(C.name))} · ${esc(C.back)}</div>
          <p style="margin:0">${esc(tn(C.trait))}</p>
          <small style="color:#ff8a9a">🚨 ${(SPECIAL_UNITS[C.id] || []).map(d => esc(d.short)).join(' · ')}</small>
          ${car ? `<small style="color:#ffd36b">${car.money} ₺ · ${done} ${t('wave').toLowerCase()}</small>` : ''}
        </button>`;
      }).join('')}</div>`, 'dim');
  }

  maps() {
    const app = this.app, car = app.career, C = COUNTRIES[car.country];
    const order = mapOrder(car.country), all = app.unlockAll;
    this.set(`
      <div class="hdr"><button class="ib" data-a="menu">‹</button>${flag(C)}<h2 style="margin:0">${esc(tn(C.unit))}</h2><button class="btn ghost" data-a="countries">🌍 ${t('changeCountry')}</button><span class="sp"></span>
        <span class="price">${car.money} ₺</span><button class="btn" data-a="shop">${t('shop')}</button></div>
      <div class="diffBar"><b>${t('s_diff')}:</b>${this.diffSeg()}<small style="color:var(--mut)">${t('diffNote')}</small></div>
      <div class="maps">${order.map((m, i) => {
        const un = mapUnlocked(car, i, all), pr = car.progress[m.id] || [];
        return `<div class="map ${un ? '' : 'locked'}">
          <div><h3>${esc(m.city)} · ${esc(tn(m.name))}</h3><p style="margin:2px 0 0">${esc(tn(m.desc))}</p></div>
          <div class="stars">${pr.reduce((a, b) => a + (b || 0), 0)}/15 ★</div>
          <div class="waves">${[0, 1, 2, 3, 4].map(w => {
            const ok = un && waveUnlocked(car, m.id, w, all);
            return `<button class="wv" data-a="start" data-map="${m.id}" data-w="${w}" ${ok ? '' : 'disabled'}>
              <b>${t('wave')} ${w + 1}</b><span>${t('weather_' + m.weather[w])} · ${m.missions[w] === 'hold' ? '🛡' : '⇧'}</span><span class="st">${stars(pr[w] || 0)}</span>${this.threat(i, w)}</button>`;
          }).join('')}</div>
          ${un && (all || [0, 1, 2, 3, 4].every(w => (pr[w] || 0) > 0)) ? `<div class="endless"><button class="btn" data-a="endless" data-map="${m.id}">∞ ${t('endless')}</button>
            <button class="btn" data-a="board" data-map="${m.id}">${t('leaderboard')}</button>
            <small style="color:var(--mut)">${(app.save.board?.[m.id]?.[0]) ? `${t('best')}: ${app.save.board[m.id][0].score} · ${app.save.board[m.id][0].waves} ${t('wave').toLowerCase()}` : ''}</small></div>` : `<small style="color:var(--mut)">∞ ${t('endlessLocked')}</small>`}</div>`;
      }).join('')}</div>`, 'dim');
  }

  diffSeg() {
    const st = this.app.save.settings;
    return `<div class="seg">${Object.entries(DIFFS).map(([k, D]) => `<button class="${(st.diff || 'normal') === k ? 'cur' : ''}" data-a="setting" data-k="diff" data-v="${k}">${esc(tn(D.name))}</button>`).join('')}</div>`;
  }
  // dalganın tehdit çubuğu: kalabalık × öfke (seçili zorlukla)
  threat(mapIdx, w) {
    const sp = applyDiff(waveSpec(mapIdx, w), this.app.save.settings.diff);
    const v = Math.min(1, (sp.crowd / 270) * 0.55 + sp.aggr * 0.45);
    return `<span class="thr" title="${t('threat')}" style="width:${Math.round(18 + v * 82)}%"></span>`;
  }

  shop(tab = 'team') {
    const app = this.app, car = app.career, C = COUNTRIES[car.country], L = getLang();
    let body = '';
    if (tab === 'team') {
      const full = car.squad.length >= MAX_SQUAD;
      body = `<div class="list">${Object.keys(CLASSES).map(cls => {
        const cost = hireCost(car, cls), K = CLASSES[cls];
        const n = car.squad.filter(o => o.cls === cls).length;
        return `<div class="item"><div><b>${esc(tn(K.name))}</b> <small style="display:inline">× ${n}</small><small>${esc(tn(K.desc))}</small></div>
          <button class="btn ${car.money >= cost && !full ? 'pri' : ''}" data-a="buy" data-id="hire_${cls}" ${car.money >= cost && !full ? '' : 'disabled'}>${full ? t('full') : `${t('hire')} · ${cost} ₺`}</button></div>`;
      }).join('')}</div>
      <h3 style="margin-top:14px">${t('squad')} (${car.squad.length}/${MAX_SQUAD})</h3>
      <p style="color:var(--mut);margin:0 0 6px">${t('offPick')}</p>
      ${this.offDetail(car, C)}
      <div class="offs">${car.squad.map(o => { const g = o.gear || {}, n = Object.values(g).reduce((a, b) => a + b, 0);
        return `<button class="${this.offSel === o.id ? 'cur' : ''}" data-a="offSel" data-id="${o.id}"><b>${esc(o.name)}</b><small>${esc(tn(CLASSES[o.cls].name))} · ${esc(C.ranks[o.rank || 0])} · ${t('xp')} ${o.xp || 0}</small>${n ? `<i>⚙ ${n}</i>` : ''}</button>`; }).join('')}</div>`;
    } else if (tab === 'gear') {
      body = `<div class="list">${SHOP.filter(s => s.cat === 'gear').map(s => {
        const lv = car.upgrades[s.id] || 0, max = lv >= s.max, cost = s.cost[lv];
        return `<div class="item"><div><b>${esc(tn(s.name))}</b> <small style="display:inline">${t('level')} ${lv}/${s.max}</small><small>${esc(tn(s.desc))}</small></div>
          <button class="btn ${!max && car.money >= cost ? 'pri' : ''}" data-a="buy" data-id="${s.id}" ${!max && car.money >= cost ? '' : 'disabled'}>${max ? t('maxed') : `${t('buy')} · ${cost} ₺`}</button></div>`;
      }).join('')}</div>`;
    } else if (tab === 'chief') {
      const sp = skillPoints(car), sk = car.skills || {};
      body = `<p style="margin:0 0 8px">${t('skillPts')}: <b style="color:#ffd36b">${sp.free}</b> · ${t('skillHow')} (${totalStars(car)} ★)</p>
        <div class="tree">${BRANCHES.map((b, bi) => `<div class="br"><h4>${esc(tn(b))}</h4>${SKILLS.filter(x => x.br === bi).map(x => {
          const have = !!sk[x.id], can = canLearn(car, x.id);
          return `<button class="sk ${have ? 'have' : can ? 'can' : ''}" data-a="learn" data-id="${x.id}" ${have || !can ? 'disabled' : ''}>
            <b>${esc(tn(x.name))} <small style="display:inline">${have ? '✓' : x.cost + ' ' + t('pt')}</small></b><small>${esc(tn(x.desc))}</small></button>`;
        }).join('')}</div>`).join('')}</div>`;
    } else if (tab === 'look') {
      const cs = cosm(car);
      body = Object.entries(COSMETICS).map(([slot, list]) => `<h3 style="margin:10px 0 6px">${t('look_' + slot)}</h3><div class="list">${list.map(x => {
        const own = cs.owned.includes(x.id), cur = cs[slot] === x.id;
        return `<div class="item"><div><span class="swatch" style="background:${x.col || (slot === 'helmet' ? C.helmet : slot === 'uniform' ? C.uniform : C.vehicle)}"></span><b>${esc(tn(x.name))}</b></div>
          ${cur ? `<button class="btn" disabled>${t('equipped')}</button>` : own ? `<button class="btn pri" data-a="cosmSet" data-slot="${slot}" data-id="${x.id}">${t('equip')}</button>`
          : `<button class="btn ${car.money >= x.cost ? 'pri' : ''}" data-a="cosmBuy" data-slot="${slot}" data-id="${x.id}" ${car.money >= x.cost ? '' : 'disabled'}>${t('buy')} · ${x.cost} ₺</button>`}</div>`;
      }).join('')}</div>`).join('');
    } else if (tab === 'market') {
      // ekipman pazarı: dalga ilerledikçe açılan teçhizat + sarf malzemesi
      const done = wavesDone(car);
      body = `<p style="margin:0 0 10px">${t('marketNote')} · ${t('wavesDone')}: <b style="color:#ffd36b">${done}</b></p><div class="mkt">${EQUIP.filter(e => e.name).map(e => {
        const un = isUnlocked(car, e.id, app.unlockAll), sup = SHOP.find(s => s.cat === 'supply' && s.id === e.id);
        const have = car.supply[e.id];
        const dis = !un || !sup || car.money < sup.cost;
        return `<div class="mc ${un ? '' : 'lock'}"><div class="mi">${ICON[e.id] || ''}</div><div class="mt"><b>${esc(tn(e.name))}</b><small>${esc(tn(e.desc))}</small>
          ${un ? (have != null ? `<small class="own">${t('owned')}: ${have}</small>` : `<small class="own">✓ ${t('unlocked')}</small>`) : `<small class="lk">🔒 ${t('unlockAt').replace('{n}', e.at)} (${done}/${e.at})</small><div class="pb"><i style="width:${Math.min(100, done / e.at * 100)}%"></i></div>`}</div>
          ${sup ? `<button class="btn ${dis ? '' : 'pri'}" data-a="buy" data-id="${e.id}" ${dis ? 'disabled' : ''}>${un ? `${tn(sup.name)} · ${sup.cost} ₺` : '🔒'}</button>` : ''}</div>`;
      }).join('')}</div>
      <h3 style="margin:14px 0 6px">${t('supply')}</h3>
      <h3 style="margin:14px 0 6px">${t('barricades')}</h3><p style="margin:0 0 6px;color:var(--mut)">${t('barNote')}</p>
      <div class="list">${POLICE_BARRIERS.map(B => {
        const un = app.unlockAll || done >= B.at, have = car.supply[B.id] || 0, dis = !un || car.money < B.cost;
        return `<div class="item"><div><b>${esc(tn(B.name))}</b> <small style="display:inline">· ${t('toppleAt').replace('{n}', B.topple)}</small><small>${esc(tn(B.desc))} · ${t('owned')}: ${have}</small>
          ${un ? '' : `<small class="lk">🔒 ${t('unlockAt').replace('{n}', B.at)} (${done}/${B.at})</small>`}</div>
          <button class="btn ${dis ? '' : 'pri'}" data-a="buy" data-id="${B.id}" ${dis ? 'disabled' : ''}>${un ? `×${B.qty} · ${B.cost} ₺` : '🔒'}</button></div>`;
      }).join('')}</div>
      <div class="list">${SHOP.filter(s => s.cat === 'supply' && s.id === 'water' && !C.noToma).map(s => {
        const have = car.supply[s.id] ?? 0, cost = s.id === 'water' ? s.cost * 10 : s.cost;
        const dis = car.money < cost || (s.id === 'water' && have >= 100);
        return `<div class="item"><div><b>${esc(tn(s.name))}</b><small>${t('owned')}: ${s.id === 'water' ? Math.round(have) + '%' : have}</small></div>
          <button class="btn ${dis ? '' : 'pri'}" data-a="buy" data-id="${s.id}" ${dis ? 'disabled' : ''}>${t('buy')} · ${cost} ₺</button></div>`;
      }).join('')}</div>`;
    } else {
      body = `<div class="list">${SHOP.filter(s => s.cat === 'supply').map(s => {
        const have = car.supply[s.id] ?? 0;
        const cost = s.id === 'water' ? s.cost * 10 : s.cost;
        const dis = car.money < cost || (s.id === 'water' && have >= 100);
        return `<div class="item"><div><b>${esc(tn(s.name))}</b><small>${t('owned')}: ${s.id === 'water' ? Math.round(have) + '%' : have}</small></div>
          <button class="btn ${dis ? '' : 'pri'}" data-a="buy" data-id="${s.id}" ${dis ? 'disabled' : ''}>${t('buy')} · ${cost} ₺</button></div>`;
      }).join('')}</div>`;
    }
    this.set(`
      <div class="hdr"><button class="ib" data-a="${app.afterShop || 'maps'}">‹</button><h2 style="margin:0">${t('shop')}</h2><span class="sp"></span><span class="price">${car.money} ₺</span>
        ${app.afterShop === 'next' ? `<button class="btn pri" data-a="next">${t('next')}</button>` : ''}</div>
      <div class="tabs">${['market', 'team', 'gear', 'chief', 'look'].map(k => `<button class="${tab === k ? 'cur' : ''}" data-a="shopTab" data-tab="${k}">${t(k)}</button>`).join('')}</div>
      ${body}`, 'dim');
    this.shopTab = tab;
    void L;
  }

  offDetail(car, C) {
    const o = car.squad.find(x => x.id === this.offSel); if (!o) return '';
    const g = o.gear || {};
    return `<div class="offDet"><b>${esc(o.name)}</b> · ${esc(tn(CLASSES[o.cls].name))} · ${esc(C.ranks[o.rank || 0])} — ${t('offGear')}
      <div class="gl">${OFFICER_GEAR.filter(x => !x.cls || x.cls.includes(o.cls)).map(x => {
        const lv = g[x.id] || 0, max = lv >= x.max, cost = x.cost[lv];
        return `<div class="gi"><div><b>${esc(tn(x.name))}</b> <span class="pips">${'●'.repeat(lv)}${'○'.repeat(x.max - lv)}</span><small>${esc(tn(x.desc))}</small></div>
          <button class="btn ${!max && car.money >= cost ? 'pri' : ''}" data-a="offBuy" data-id="${o.id}" data-g="${x.id}" ${!max && car.money >= cost ? '' : 'disabled'}>${max ? t('maxed') : cost + ' ₺'}</button></div>`;
      }).join('')}</div></div>`;
  }

  report(res, ctx) {
    const s = res.stats, L = getLang();
    const city = ctx.map.city;
    const news = headline(res, city, L);
    const row = (k, v) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`;
    const reasons = { breach: L === 'tr' ? 'Kalabalık hattı aştı.' : 'The crowd broke through.', casualties: L === 'tr' ? 'Ekibin yarısı yaralandı.' : 'Half the squad is down.', time: L === 'tr' ? 'Süre doldu.' : 'Time ran out.' };
    const bl = { base: L === 'tr' ? 'Görev ödülü' : 'Mission pay', noInjury: L === 'tr' ? 'Yaralısız' : 'No injuries', calm: L === 'tr' ? 'Düşük tansiyon' : 'Low tension', noPress: L === 'tr' ? 'Basına müdahale yok' : 'Press untouched',
      breaches: t('breaches'), wrongful: L === 'tr' ? 'Barışçıla müdahale' : 'Force on peaceful', press: t('pressInc'),
      shop: L === 'tr' ? 'Kırılan vitrin' : 'Smashed shopfront', task: L === 'tr' ? 'Başarısız telsiz görevi' : 'Failed radio task' };
    this.set(`
      <div class="hdr"><div class="big ${res.win ? 'win' : 'lose'}">${res.win ? t('victory') : t('defeat')}</div><span class="sp"></span><span class="stars" style="font-size:30px">${stars(res.stars)}</span></div>
      ${res.win ? '' : `<p>${reasons[res.reason] || ''}</p>`}
      <div class="rep">
        <div>
          ${row(t('arrests'), s.arrests)}${row(t('copsHurt'), s.copsHurt)}${row(t('civHurt'), s.civHurt)}
          ${row(t('tensionPeak'), Math.round(s.tensionPeak) + '%')}${row(t('pressInc'), s.press)}${row(t('breaches'), s.breaches)}
          ${s.tasksDone || s.tasksFailed ? row(t('radioTasks'), `${s.tasksDone || 0} ✓ · ${s.tasksFailed || 0} ✗`) : ''}
          ${row(t('earned'), s.money + ' ₺')}
          ${s.unitCost ? row(t('unitCost'), '−' + s.unitCost + ' ₺') : ''}
          ${res.bonus.map(([k, v]) => row(t('bonus') + ': ' + (bl[k] || k), '+' + v + ' ₺')).join('')}
          ${res.pen.map(([k, v]) => row(t('penalty') + ': ' + (bl[k] || k), '−' + v + ' ₺')).join('')}
          ${row(t('total'), res.total + ' ₺')}
          ${ctx.promos.length ? `<p style="color:var(--green)">${ctx.promos.map(esc).join(', ')} ↑ ${t('rank')}</p>` : ''}
          ${ctx.mapDone ? `<p style="color:#ffd36b">${t('mapDone')}</p>` : ''}
          ${ctx.unlocks && ctx.unlocks.length ? `<p class="unl">🔓 ${t('newGear')}: ${ctx.unlocks.map(e => esc(tn(e.name))).join(', ')}</p>` : ''}
          ${ctx.ach && ctx.ach.length ? `<p style="color:#7cff8a">🏅 ${ctx.ach.map(a => esc(tn(a.name)) + ' +' + a.reward + ' ₺').join(' · ')}</p>` : ''}
          ${ctx.run ? `<p style="color:#ffd36b">∞ ${t('endless')}: ${ctx.run.waves} ${t('wave').toLowerCase()} · ${t('score')} ${ctx.score}</p>` : ''}
        </div>
        ${ctx.event ? `<div class="news real"><small>${esc(tn(ctx.event.night.date))} · ${t('evReal')}</small><p>${esc(tn(ctx.event.night.real))}</p></div>`
          : `<div class="news"><small>${t('news')} · ${esc(city)}</small><h3>${esc(news[0])}</h3><p>${esc(news[1])}</p></div>`}
      </div>
      ${ctx.run ? `<div class="row" style="margin-top:14px">
        ${res.win ? `<button class="btn pri" data-a="endlessNext">${t('next')} · ${t('wave')} ${ctx.run.waves + 1}</button><button class="btn" data-a="shopNext">${t('shop')}</button>` : ''}
        ${this.app.rec && this.app.rec.frames.length > 20 ? `<button class="btn" data-a="replay">⟲ ${t('replay30')}</button>` : ''}
        <button class="btn ${res.win ? '' : 'pri'}" data-a="endlessQuit">${res.win ? t('endRun') : t('leaderboard')}</button>
      </div>` : ctx.event ? `<div class="row" style="margin-top:14px">
        ${ctx.eventNext != null ? `<button class="btn pri" data-a="eventBrief" data-ev="${ctx.event.ev.id}" data-n="${ctx.eventNext}">${t('next')} · ${esc(tn(ctx.event.ev.nights[ctx.eventNext].date))}</button>` : ''}
        <button class="btn ${res.win ? '' : 'pri'}" data-a="retry">${t('retry')}</button>
        ${this.app.rec && this.app.rec.frames.length > 20 ? `<button class="btn" data-a="replay">⟲ ${t('replay30')}</button>` : ''}
        <button class="btn" data-a="events">${t('events')}</button>
      </div>` : `<div class="row" style="margin-top:14px">
        ${res.win && ctx.hasNext ? `<button class="btn pri" data-a="next">${t('next')}</button>` : ''}
        <button class="btn ${res.win ? '' : 'pri'}" data-a="retry">${t('retry')}</button>
        ${this.app.rec && this.app.rec.frames.length > 20 ? `<button class="btn" data-a="replay">⟲ ${t('replay30')}</button>` : ''}
        <button class="btn" data-a="shopNext">${t('shop')}</button>
        <button class="btn" data-a="maps">${t('chooseMap')}</button>
      </div>`}`, 'dim');
  }

  achievements() {
    const app = this.app, car = app.career, T = totals(car), got = car.ach || {}, L = getLang();
    const D = daily(app.save);
    this.set(`
      <div class="hdr"><button class="ib" data-a="menu">‹</button><h2 style="margin:0">${t('achievements')}</h2><span class="sp"></span><span class="price">${car.money} ₺</span></div>
      <h3 style="margin:4px 0 6px">${t('daily')} <small style="color:var(--mut)">${D.date}</small></h3>
      <div class="list">${D.list.map((d, i) => `<div class="item"><div><b>${esc(dailyName(d, L))}</b><small>${d.prog}/${d.goal} · +${d.reward} ₺</small></div>
        ${d.claimed ? `<button class="btn" disabled>✓</button>` : `<button class="btn ${d.prog >= d.goal ? 'pri' : ''}" data-a="claimDaily" data-i="${i}" ${d.prog >= d.goal ? '' : 'disabled'}>${t('claim')}</button>`}</div>`).join('')}</div>
      <h3 style="margin:14px 0 6px">${t('achievements')} (${Object.keys(got).length}/${ACH.length})</h3>
      <div class="ach">${ACH.map(a => { const v = Math.min(a.goal, T[a.key] || 0); return `<div class="${got[a.id] ? 'got' : ''}"><b>${got[a.id] ? '🏅 ' : ''}${esc(tn(a.name))}</b>
        <small style="display:block;color:var(--mut)">${v}/${a.goal} · +${a.reward} ₺</small><div class="pb"><i style="width:${v / a.goal * 100}%"></i></div></div>`; }).join('')}</div>`, 'dim');
  }

  board(mapId, hi = -1) {
    const app = this.app, L = (app.save.board || {})[mapId] || [];
    const m = mapOrder(app.career.country).find(x => x.id === mapId);
    this.set(`
      <div class="hdr"><button class="ib" data-a="maps">‹</button><h2 style="margin:0">${t('leaderboard')} · ${esc(tn(m.name))}</h2><span class="sp"></span>
        <button class="btn pri" data-a="endless" data-map="${mapId}">∞ ${t('endless')}</button></div>
      ${L.length ? `<table class="board"><tr><th>#</th><th>${t('score')}</th><th>${t('wave')}</th><th>${t('arrests')}</th><th>${t('country')}</th><th></th></tr>
        ${L.map((e, i) => `<tr style="${i === hi ? 'color:#ffd36b;font-weight:700' : ''}"><td>${i + 1}</td><td>${e.score}</td><td>${e.waves}</td><td>${e.arrests}</td><td>${esc(COUNTRIES[e.country]?.back || e.country)}</td><td>${esc(e.date)}</td></tr>`).join('')}</table>`
        : `<p>${t('noScores')}</p>`}
      <p style="color:var(--mut);font-size:13px">${t('boardNote')}</p>`, 'dim');
  }

  settings(from) {
    const st = this.app.save.settings;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(st[key] ?? (key === 'autoQ' ? true : key === 'fps' ? false : undefined)) === String(v) ? 'cur' : ''}" data-a="setting" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
    this.set(`
      <div class="hdr"><button class="ib" data-a="${from === 'pause' ? 'pause' : 'menu'}">‹</button><h2 style="margin:0">${t('settings')}</h2></div>
      <div class="set"><span>${t('s_diff')}</span>${this.diffSeg()}</div>
      <div class="set"><span>${t('s_lang')}</span>${seg('lang', [['tr', 'Türkçe'], ['en', 'English']])}</div>
      <div class="set"><span>${t('s_arrest')}</span>${seg('arrestCount', [[1, '1'], [2, '2'], [4, '4']])}</div>
      <div class="set"><span>${t('s_voice')}</span>${seg('voice', [[true, t('on')], [false, t('off')]])}</div>
      <div class="set"><span>${t('s_sfx')}</span>${seg('sfx', [[0, '0'], [0.4, '40'], [0.8, '80'], [1, '100']])}</div>
      <div class="set"><span>${t('s_quality')}</span>${seg('quality', [['high', t('q_high')], ['low', t('q_low')]])}</div>
      <div class="set"><span>${t('s_autoQ')}</span>${seg('autoQ', [[true, t('on')], [false, t('off')]])}</div>
      <div class="set"><span>${t('s_fps')}</span>${seg('fps', [[true, t('on')], [false, t('off')]])}</div>
      <div class="set"><span>${t('s_gore')}</span>${seg('gore', [['real', t('g_real')], ['soft', t('g_soft')]])}</div>
      <div class="set"><span>${t('s_mic')}</span>${seg('mic', [[true, t('on')], [false, t('off')]])}</div>
      <div class="set"><span>${t('s_vib')}</span>${seg('vib', [[true, t('on')], [false, t('off')]])}</div>
      <div class="set"><span>${t('hudTitle')}</span><button class="btn" data-a="hudEdit" data-from="${from === 'pause' ? 'pause' : 'menu'}">${t('hudSub')}</button></div>`, 'dim');
    this.settingsFrom = from;
  }

  pause() {
    this.set(`<h2>${t('pause').split(' ')[0] === 'Taktik' ? 'Duraklatıldı' : 'Paused'}</h2>
      <div class="col">
        <button class="btn pri" data-a="resume">${t('resume')}</button>
        <button class="btn" data-a="retry">${t('retry')}</button>
        <button class="btn" data-a="settings" data-from="pause">${t('settings')}</button>
        <button class="btn" data-a="hudEdit" data-from="pause">${t('hudTitle')}</button>
        <button class="btn red" data-a="maps">${t('quit')}</button>
      </div>
      <p style="margin-top:18px">${t('hint_move')}<br>${t('hint_tap')}<br>${t('hint_r')}<br>${t('flank')}: ${t('flankHint')}</p>`, 'dim');
  }
}

function headline(res, city, L) {
  const s = res.stats;
  const tr = L === 'tr';
  if (!res.win && res.reason === 'breach') return tr ? [`${city}'da polis hattı aşıldı`, 'Göstericiler kordonu geçti; emniyet ek ekip istedi.'] : [`Police line breached in ${city}`, 'Protesters pushed past the cordon; reinforcements requested.'];
  if (!res.win && res.reason === 'casualties') return tr ? [`${city}'da çok sayıda polis yaralandı`, 'Taş ve molotof saldırısı sonrası ekip geri çekildi.'] : [`Many officers injured in ${city}`, 'The squad withdrew after stones and petrol bombs.'];
  if (!res.win) return tr ? [`${city}'da meydan boşaltılamadı`, 'Kalabalık gece boyunca bölgede kaldı.'] : [`${city} square not cleared`, 'The crowd held the area through the night.'];
  if (s.press > 0) return tr ? ['Gazetecilere müdahale tepki çekti', `${city}'daki eylemi izleyen basın mensuplarına müdahale edildi.`] : ['Force against journalists sparks outrage', `Reporters covering the protest in ${city} were hit.`];
  if (s.civHurt > 6 || s.wrongful > 8) return tr ? [`${city}'da olaylı gece: aşırı güç tartışması`, `${s.arrests} kişi gözaltına alındı, ${s.civHurt} gösterici yaralandı.`] : [`Turbulent night in ${city}: excessive force debate`, `${s.arrests} arrested, ${s.civHurt} protesters injured.`];
  if (s.shopBroken) return tr ? [`${city}'da vitrinler kırıldı`, `Esnaf zararını sayıyor; ${s.arrests} kişi gözaltına alındı.`] : [`Shopfronts smashed in ${city}`, `Shopkeepers count the damage; ${s.arrests} detained.`];
  if (s.ambulances) return tr ? [`${city}'da polis ambulansa koridor açtı`, `Yaralı gösterici hastaneye kaldırıldı; ${s.arrests} gözaltı.`] : [`Police open a corridor for an ambulance in ${city}`, `An injured protester was taken to hospital; ${s.arrests} arrests.`];
  if (res.avgT < 40) return tr ? [`${city}'da gergin bekleyiş sakin bitti`, s.arrests ? `Polis kontrolü sağladı; ${s.arrests} provokatör gözaltında.` : 'Polis kontrolü sağladı; gözaltı yapılmadı.'] : [`Tense standoff in ${city} ends calmly`, s.arrests ? `Police kept control; ${s.arrests} agitators detained.` : 'Police kept control; no arrests were made.'];
  return tr ? [`${city}'da arbede: hat korundu`, `${s.arrests} gözaltı, ${s.copsHurt} polis yaralı.`] : [`Clashes in ${city}: line holds`, `${s.arrests} arrests, ${s.copsHurt} officers hurt.`];
}

export { esc, FORMATIONS };
