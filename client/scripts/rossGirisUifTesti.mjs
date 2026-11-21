// Geliştirme aracı (ross): resmî giriş UIF'ini (giris_orijinal / giris_orijinal_el) çıplak çizer. Edge CDP 9333.
import { chromium } from 'playwright-core';
const [ad = 'giris_orijinal', yol = 'giris_uif.png'] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
await s.setViewportSize({ width: 1024, height: 768 });
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
await s.goto('http://localhost:5173/?giris=0');
await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120000 }); await s.waitForTimeout(1500);
await s.evaluate(async (ad) => {
  window.ke.arayuz().genel.hepsiniKapat();
  const { UiPencere } = await import('/src/arayuz/orijinal.ts');
  const p = await UiPencere.yukle(ad); const k = document.createElement('div');
  Object.assign(k.style, { position: 'fixed', inset: '0', background: '#000', zIndex: '9999' }); k.appendChild(p.el); p.el.style.left = '0'; p.el.style.top = '0'; document.body.appendChild(k);
}, ad);
await s.waitForTimeout(1500); await s.screenshot({ path: yol }); console.log(JSON.stringify(hatalar));
await s.close(); await t.close();
