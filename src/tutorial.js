// v0.3 eğitim bölümü: adım adım rehber. Her adım bir koşul bekler; kalabalık eğitim boyunca sakin tutulur,
// gözaltı adımında bir kışkırtıcı öne çıkar. Sim metotları sarılarak oyuncunun ne yaptığı izlenir.
const $ = s => document.querySelector(s);
const ST = { CALM: 0, YEL: 1, ORA: 2, RED: 3 };

const STEPS = [
  { k: 'walk', ok: (S, A, F) => Math.hypot(S.chief.x - F.c0.x, S.chief.z - F.c0.z) > 4 },
  { k: 'pan', ok: (S, A) => A.cam.free },
  { k: 'camBack', ok: (S, A) => !A.cam.free },
  { k: 'box', ok: (S, A) => A.sel.size >= 2 },
  { k: 'send', ok: (S, A, F) => F.orderMove },
  { k: 'line', ok: (S, A, F) => F.orderLine },
  { k: 'regroup', ok: (S, A, F) => F.setFreeOff },
  { k: 'toma', ok: (S, A, F) => F.tomaOrder || S.toma.off },
  { k: 'mega', ok: (S, A, F) => F.megaphone },
  { k: 'arrest', ok: (S, A, F) => F.arrest, hot: true },
  { k: 'gas', ok: (S, A, F) => F.gasAt, hot: true },
  { k: 'done', ok: () => false, end: true }
];

export function startTutorial({ app, t, radio, onQuit }) {
  const S = app.sim, F = { c0: { x: S.chief.x, z: S.chief.z } };
  let i = 0, wait = 0;
  const wrap = (name, flag, cond = r => r === 'ok' || r === true) => {
    const fn = S[name].bind(S);
    S[name] = (...a) => { const r = fn(...a); if (cond(r, a)) F[flag || name] = true; return r; };
  };
  wrap('orderMove'); wrap('orderLine'); wrap('tomaOrder'); wrap('megaphone'); wrap('arrest'); wrap('gasAt');
  wrap('setFree', 'setFreeOff', (r, a) => a[0] === false);
  // kişisel yardım kartı
  const el = document.createElement('div'); el.id = 'tut';
  document.getElementById('hud').appendChild(el);
  // eğitimde gaz ve kalkan tükenmesin
  const sup = app.career.supply; sup.gas = Math.max(sup.gas, 3);
  function show() {
    const st = STEPS[i];
    el.innerHTML = `<small>${t('tutTitle')} · ${i + 1}/${STEPS.length}</small><b>${t('tut_' + st.k)}</b>` +
      `<div class="tb2">${st.end ? `<button data-x="end" class="pri">${t('tutFinish')}</button>` : `<button data-x="skip">${t('tutSkip')}</button>`}<button data-x="quit">${t('tutQuit')}</button></div>`;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'skip') next();
    else if (b.dataset.x === 'quit') { api.stop(); onQuit(); }
    else api.stop();
  });
  function next() {
    i = Math.min(STEPS.length - 1, i + 1); wait = 0.6; show();
    app.audio.sfx('cash');
    if (STEPS[i].hot) {
      // bir kışkırtıcıyı hattın önüne çıkar
      const s = S.squad, fw = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
      const c = S.civs.filter(c => c.st <= ST.YEL && !c.press && !c.sit).sort((a, b) => Math.hypot(a.x - s.ax - fw.x * 9, a.z - s.az - fw.z * 9) - Math.hypot(b.x - s.ax - fw.x * 9, b.z - s.az - fw.z * 9))[0];
      if (c) { c.st = ST.RED; c.tutHot = true; }
    }
  }
  const api = {
    active: true,
    tick(dt) {
      if (!api.active) return;
      // eğitim boyunca: süre durur, kalabalık sakin, hat aşılmaz
      S.timer = Math.max(S.timer, 120); S.breach = 0;
      if (!STEPS[i].hot) { for (const c of S.civs) if ((c.st === ST.ORA || c.st === ST.RED) && !c.tutHot) c.st = ST.YEL; S.tension = Math.min(S.tension, 25); }
      if (wait > 0) { wait -= dt; return; }
      if (STEPS[i].ok(S, app, F)) next();
    },
    stop() {
      api.active = false; el.remove();
      radio(t('tutEnd'), 'good');
    }
  };
  show();
  return api;
}
