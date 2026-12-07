// APK içi otomatik güncelleme (Capacitor + @capgo/capacitor-updater, kendi sunucumuz: GitHub Pages).
// Akış: açılışta version.json okunur → yeni BUILD varsa zip indirilir → uygulama yeni sürümle yeniden açılır.
// Kayıtlar (localStorage) aynı kalır: güncelleme uygulamanın kendi yerel sunucusundan servis edilir.
// İnternet yoksa ya da hata olursa sessizce içindeki sürümle devam eder. Tarayıcıda hiçbir şey yapmaz.
import { BUILD, UPDATE_URL } from './version.js';

export async function checkUpdate(t) {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !UPDATE_URL) return;
  const U = (C.Plugins && C.Plugins.CapacitorUpdater) || (C.registerPlugin && C.registerPlugin('CapacitorUpdater'));
  if (!U) return;
  try { await U.notifyAppReady(); } catch (e) { /* ilk açılış */ }
  let info;
  try {
    const r = await fetch(UPDATE_URL + 'version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    info = await r.json();
  } catch (e) { return; }
  if (!info || !(info.build > BUILD)) return;
  const box = document.createElement('div');
  box.id = 'updBox';
  box.textContent = `${t ? t('updating') : 'Güncelleniyor…'} v${info.version}`;
  document.body.appendChild(box);
  try {
    U.addListener && U.addListener('download', e => { box.textContent = `${t ? t('updating') : 'Güncelleniyor…'} v${info.version} · %${Math.round(e.percent || 0)}`; });
    const b = await U.download({ url: UPDATE_URL + info.zip, version: String(info.build) });
    await U.set({ id: b.id });   // uygulamayı yeni sürümle yeniden yükler
  } catch (e) {
    box.textContent = (t ? t('updateFail') : 'Güncelleme alınamadı') + ' — ' + (e && e.message || e);
    setTimeout(() => box.remove(), 4000);
  }
}
