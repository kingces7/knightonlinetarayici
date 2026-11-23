// bold — harita geçişi süresi (kapı → Zone List → Confirm → yeni harita yüklenip oyuncu hazır). KoBoldA (Gold gerekli: araclar/performans/test-karakter-gold-bold.sql).
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldGecis.mjs
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon', { ek: '&bolgeYonlendir=1' });
await sunucuyaBaglan(s); await bekle(2500);
const log = []; s.on('framenavigated', (f) => { if (f === s.mainFrame()) log.push({ t: Date.now(), url: f.url().replace('http://localhost:5173', '') }); });
const hazir = () => s.evaluate(() => !!window.ke?.oyuncu && !document.getElementById('yukleniyor') && !!window.ke.benimBilgi).catch(() => false);
const gec = async (kapiNo, ad) => {
  const mevcut = await s.evaluate(() => new URL(location.href).searchParams.get('harita') ?? '(varsayılan)');
  await s.evaluate((i) => { const k = window.ke.kapilar[i]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }, kapiNo); await bekle(1500);
  await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), kapiNo);
  const tikla = async (metin) => { for (let i = 0; i < 40; i++) { const k = await s.evaluate((m) => { const e = [...document.querySelectorAll('div,span,button')].filter((x) => x.children.length === 0 && x.textContent.trim() === m && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'); const r = e.length ? e[e.length - 1].getBoundingClientRect() : null; return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, metin); if (k) { await s.mouse.click(k.x, k.y); return true; } await bekle(200); } throw new Error('bulunamadı: ' + metin); };
  await tikla(ad); await bekle(400);
  const t0 = Date.now(); log.length = 0;
  await tikla('Confirm');
  let ilk = null; while (ilk === null && Date.now() - t0 < 30000) { await bekle(100); if (log.length) ilk = Date.now() - t0; }
  // Yenileme sonrası: önce harita yüklenir (ke.oyuncu), sonra (test modunda elle) sunucuya yeniden girilir
  const haritaHazir = async () => { for (let i = 0; i < 1200; i++) { if (await s.evaluate(() => !!window.ke?.oyuncu && !document.getElementById('yukleniyor')).catch(() => false)) return Date.now() - t0; await bekle(100); } return null; };
  const harita = await haritaHazir();
  const tg = Date.now(); await sunucuyaBaglan(s); const giris = Date.now() - tg;
  const bitis = Date.now() - t0;
  const yeni = await s.evaluate(() => new URL(location.href).searchParams.get('harita') ?? '(varsayılan)').catch(() => '?');
  console.log(`${mevcut} → ${ad}: onaydan sayfa yenilemeye ${ilk} ms | yeni harita yüklendi (onaydan) ${harita} ms | sunucuya yeniden giriş ${giris} ms | toplam ${(bitis / 1000).toFixed(1)} sn | yeni harita=${yeni}`);
  await bekle(3000);
  return yeni;
};
const m1 = await gec(1, 'Luferson Castle');
console.log('Luferson kapıları:', JSON.stringify(await s.evaluate(() => window.ke.kapilar.map((k) => [Math.round(k.konum.x), Math.round(k.konum.y)])).catch(() => null)));
await s.screenshot({ path: process.argv[2] ?? 'bold-gecis.png' });
await s.evaluate(() => window.ke.sunucudanAyril?.()).catch(() => {});
await e.kapat();
