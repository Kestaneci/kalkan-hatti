// v0.3 ekran düzeni editörü: oyuncu HUD gruplarını sürükleyip taşır, büyütür/küçültür, saydamlığını ayarlar.
// Düzen settings.hud içinde { parça: { x, y, s, o } } olarak saklanır ve oyunda applyHud ile uygulanır.
const $ = s => document.querySelector(s);
export const HUD_PARTS = [
  ['top', '#hud .top'], ['joy', '#joy'], ['mini', '#mini'], ['ctl', '#ctl'],
  ['squad', '#squadBar'], ['tools', '#tools'], ['cmds', '#cmds'], ['radio', '#radio']
];

export function applyHud(layout) {
  for (const [k, sel] of HUD_PARTS) {
    const el = $(sel); if (!el) continue;
    const L = layout && layout[k];
    el.style.translate = L && (L.x || L.y) ? `${L.x}px ${L.y}px` : '';
    el.style.scale = L && L.s && L.s !== 1 ? String(L.s) : '';
    el.style.opacity = L && L.o != null && L.o < 1 ? String(L.o) : '';
    if (k === 'mini') { const b = $('#bCam'); if (b) b.style.translate = el.style.translate; }
  }
}

export function openHudEditor({ layout, t, onDone }) {
  const work = JSON.parse(JSON.stringify(layout || {}));
  const ed = document.createElement('div');
  ed.id = 'hudEd';
  ed.innerHTML = `<div class="hbar"><b>${t('hudTitle')}</b><span>${t('hudHint')}</span>
    <div class="hsel" hidden><button data-h="smaller">−</button><em></em><button data-h="bigger">+</button><button data-h="fade">◐</button></div>
    <button data-h="reset">${t('hudReset')}</button><button data-h="cancel">${t('hudCancel')}</button><button class="pri" data-h="save">${t('hudSave')}</button></div>`;
  document.body.appendChild(ed);
  let sel = null;
  const boxes = {};
  const get = k => (work[k] ||= { x: 0, y: 0, s: 1, o: 1 });
  function place() {
    applyHud(work);
    for (const [k, s] of HUD_PARTS) {
      const el = $(s), b = boxes[k]; if (!el || !b) continue;
      const r = el.getBoundingClientRect();
      const vis = r.width > 4 && r.height > 4;
      b.hidden = !vis;
      Object.assign(b.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
      b.classList.toggle('on', sel === k);
    }
    const hs = ed.querySelector('.hsel');
    hs.hidden = !sel;
    if (sel) hs.querySelector('em').textContent = `${t('hud_' + sel)} · ${Math.round(get(sel).s * 100)}%`;
  }
  for (const [k] of HUD_PARTS) {
    const b = document.createElement('div');
    b.className = 'hbox'; b.innerHTML = `<span>${t('hud_' + k)}</span>`;
    ed.appendChild(b); boxes[k] = b;
    let start = null;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId);
      sel = k; const L = get(k);
      start = { px: e.clientX, py: e.clientY, x: L.x, y: L.y };
      place();
    });
    b.addEventListener('pointermove', e => {
      if (!start) return;
      const L = get(k);
      L.x = Math.round(start.x + e.clientX - start.px); L.y = Math.round(start.y + e.clientY - start.py);
      // ekran dışına kaçmasın
      const el = $(HUD_PARTS.find(p => p[0] === k)[1]); applyHud(work);
      const r = el.getBoundingClientRect();
      if (r.left < 0) L.x -= r.left; if (r.top < 0) L.y -= r.top;
      if (r.right > innerWidth) L.x -= r.right - innerWidth; if (r.bottom > innerHeight) L.y -= r.bottom - innerHeight;
      place();
    });
    const up = () => { start = null; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    // fare tekerleği ile boyut
    b.addEventListener('wheel', e => { e.preventDefault(); sel = k; const L = get(k); L.s = Math.max(0.6, Math.min(1.6, +(L.s + (e.deltaY < 0 ? 0.05 : -0.05)).toFixed(2))); place(); }, { passive: false });
  }
  ed.querySelector('.hbar').addEventListener('click', e => {
    const h = e.target.closest('[data-h]'); if (!h) return;
    const k = h.dataset.h;
    if (k === 'bigger' || k === 'smaller') { const L = get(sel); L.s = Math.max(0.6, Math.min(1.6, +(L.s + (k === 'bigger' ? 0.1 : -0.1)).toFixed(2))); }
    else if (k === 'fade') { const L = get(sel); L.o = L.o <= 0.55 ? 1 : +(L.o - 0.15).toFixed(2); }
    else if (k === 'reset') { for (const p of Object.keys(work)) delete work[p]; sel = null; }
    else if (k === 'cancel' || k === 'save') {
      ed.remove(); removeEventListener('resize', place);
      const out = k === 'save' ? work : layout;
      applyHud(out);
      onDone(k === 'save' ? out : null);
      return;
    }
    place();
  });
  addEventListener('resize', place);
  requestAnimationFrame(place);
}
