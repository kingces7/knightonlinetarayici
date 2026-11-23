// Geliştirme aracı (ross): genel test turu — giriş ekranı (boyutlar, hata iletisi, Tab/Enter/Esc, sunucu listesi) ve taht salonu arayüzü boyutları. Sahte bağlantı. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const konsol = []; s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) konsol.push(m.text().slice(0, 160)); }); s.on('pageerror', (e) => konsol.push('pageerror ' + e.message.slice(0, 160)));
const r = {};
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(async () => {
  window.ke.arayuz().genel.hepsiniKapat(); try { localStorage.removeItem('ke_giris_sifre'); localStorage.removeItem('ke_giris_hesap'); } catch {}
  const { GirisEkrani } = await import('/src/arayuz/girisEkrani.ts');
  window.__cagri = 0;
  const g = new GirisEkrani({ kok: document.body, baglan: async (h, sf, sec) => { window.__cagri++; if (window.__cagri === 1) throw new Error('Wrong ID or password.'); await new Promise(() => {}); }, cevrimdisi: () => undefined });
  window.__g = g; await g.ac();
});
const boyut = [['16x9', 1600, 900], ['dar', 700, 900], ['genis', 2560, 1080], ['kare', 1024, 768]];
for (const [ad, w, h] of boyut) { await s.setViewportSize({ width: w, height: h }); await s.waitForTimeout(600); await s.screenshot({ path: `${k}/t1_giris_${ad}.png` }); }
await s.setViewportSize({ width: 1600, height: 900 }); await s.waitForTimeout(500);
// Tab / Enter / hata iletisi
r.odak0 = await s.evaluate(() => document.activeElement?.type ?? document.activeElement?.tagName);
await s.keyboard.type('kotest'); await s.keyboard.press('Tab'); r.odakTab = await s.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.type ?? ''));
await s.evaluate(() => window.__g.sifreKutusu.focus()); await s.keyboard.type('yanlis'); await s.keyboard.press('Enter'); await s.waitForTimeout(900);
await s.screenshot({ path: `${k}/t1_sunucu.png` }); r.listeAcik = await s.evaluate(() => !!window.__g.sunucuKarari);
await s.keyboard.press('Escape'); await s.waitForTimeout(500); r.escSonrasi = await s.evaluate(() => ({ liste: !!window.__g.sunucuKarari, odak: document.activeElement?.type }));
await s.keyboard.press('Enter'); await s.waitForTimeout(700); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); // liste → bağlan → hata
r.hataIletisi = await s.evaluate(() => window.__g.durumYazisi.textContent); r.sifreTemizlendi = await s.evaluate(() => window.__g.sifreKutusu.value === '');
await s.screenshot({ path: `${k}/t1_giris_hata.png` });
// boş alan uyarısı
await s.evaluate(() => { window.__g.idKutusu.value = ''; window.__g.girisYap(); }); await s.waitForTimeout(300); r.bosUyari = await s.evaluate(() => window.__g.durumYazisi.textContent);
// tam ekran
r.tamEkranApi = await s.evaluate(() => typeof document.documentElement.requestFullscreen);
// taht salonu boyutları (boş + dolu)
await s.evaluate(async () => { window.__g.kapat(); const { SecimEkrani } = await import('/src/arayuz/secimEkrani.ts'); const kk = document.createElement('div'); Object.assign(kk.style, { position: 'fixed', inset: '0', zIndex: '9500' }); document.body.appendChild(kk); const u = new SecimEkrani(kk); u.goster('ka'); u.bilgi('kotestkar', 12, 'Warrior'); window.__u = u; });
await s.waitForTimeout(3500);
for (const [ad, w, h] of boyut) { await s.setViewportSize({ width: w, height: h }); await s.waitForTimeout(900); await s.screenshot({ path: `${k}/t2_taht_${ad}.png` }); }
r.konsol = konsol.slice(0, 8);
console.log(JSON.stringify(r, null, 1)); await s.close(); await t.close();
