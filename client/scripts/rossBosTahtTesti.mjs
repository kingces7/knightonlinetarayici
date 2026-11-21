// Geliştirme aracı (ross): seçim ekranında BOŞ tahtta Create/Delete yerleşimi. Edge CDP 9333.
import { chromium } from 'playwright-core';
const [yol = 'bos_taht.png'] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0');
await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120000 }); await s.waitForTimeout(2500);
await s.evaluate(async () => {
  window.ke.arayuz().genel.hepsiniKapat(); try { localStorage.removeItem('ke_giris_sifre'); localStorage.removeItem('ke_giris_hesap'); } catch {}
  const { SecimEkrani } = await import('/src/arayuz/secimEkrani.ts');
  const k = document.createElement('div'); Object.assign(k.style, { position: 'fixed', inset: '0', zIndex: '9500' }); document.body.appendChild(k);
  const u = new SecimEkrani(k); u.goster('ka'); u.bilgi('', '', ''); window.__u = u;
});
await s.waitForTimeout(3500); await s.screenshot({ path: yol }); await s.close(); await t.close();
