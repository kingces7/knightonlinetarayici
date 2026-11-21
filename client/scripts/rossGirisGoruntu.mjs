// Geliştirme aracı (ross): giriş ekranı + sunucu listesi görüntüsü. Kullanım: node scripts/rossGirisGoruntu.mjs <klasör>. Edge CDP 9333.
import { chromium } from 'playwright-core';
const [k = '.'] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
await s.setViewportSize({ width: 1024, height: 768 });
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
await s.goto('http://localhost:5173/?giris=0');
await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120000 }); await s.waitForTimeout(2000);
await s.evaluate(async () => {
  window.ke.arayuz().genel.hepsiniKapat(); try { localStorage.removeItem('ke_giris_sifre'); localStorage.removeItem('ke_giris_hesap'); } catch {}
  const { GirisEkrani } = await import('/src/arayuz/girisEkrani.ts');
  const g = new GirisEkrani({ kok: document.body, baglan: async () => { await new Promise(() => {}); }, cevrimdisi: () => undefined }); window.__g = g; await g.ac();
});
await s.waitForTimeout(2000); await s.screenshot({ path: `${k}/giris_a.png` });
await s.evaluate(() => { window.__g.idKutusu.value = 'kingces'; window.__g.sifreKutusu.value = 'sifre12'; }); await s.screenshot({ path: `${k}/giris_c.png` }); await s.evaluate(() => { window.__g.idKutusu.value = 'kingces'; window.__g.sifreKutusu.value = 'sifre12'; window.__g.girisYap(); });
await s.waitForTimeout(800); await s.screenshot({ path: `${k}/giris_b.png` });
console.log(JSON.stringify(hatalar)); await s.close(); await t.close();
