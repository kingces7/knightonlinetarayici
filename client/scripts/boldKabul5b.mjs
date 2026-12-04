// bold — kabul testi madde 5/4 (GM, gerçek giriş ekranıyla): Luferson'da bütün kapıların listeleri, 'Moradon' seçilince geçiş. KO_HESAP/KO_SIFRE (varuna). Argüman: karakter adı (varsayılan varuna)
import { baglan, bekle, GORSEL, metinTikla } from './boldKabulOrtak.mjs';
import { tahttaSec } from './_bold.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const karakter = process.argv[2] ?? 'varuna'; const onek = process.argv[3] ?? '5b';
const { tarayici, ctx } = await baglan();
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(4000);
let gezindi = false; s.on('framenavigated', (f) => { if (f === s.mainFrame()) gezindi = true; }); const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160)));
const hazir = (ad) => s.evaluate((ad) => !document.body.dataset.girisAcik && window.ke?.oyuncu?.ad === ad && !!window.ke?.benimBilgi && !document.getElementById('yukleniyor'), ad).catch(() => false);
const bekleHazir = async (ad, sn = 120) => { for (let i = 0; i < sn * 10; i++) { if (await hazir(ad)) return true; await bekle(100); } return false; };
await s.goto('http://localhost:5173/?unut=1&giris=1&sessiz'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz');
await s.waitForSelector('input[type=password]', { timeout: 120000 });
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await bekle(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }); await bekle(2500);
if (!(await tahttaSec(s, new RegExp(karakter)))) throw new Error(karakter + ' tahtta bulunamadı');
await s.keyboard.press('Enter'); console.log('oyuna giriş:', await bekleHazir(karakter));
const satirlar = () => s.evaluate(() => [...document.querySelectorAll('[data-id^=str_warp]')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none' && e.textContent.trim()).map((e) => e.textContent.trim()));
const durum = () => s.evaluate(() => ({ harita: new URL(location.href).searchParams.get('harita'), ad: window.ke.oyuncu.ad, x: +window.ke.oyuncu.konum.x.toFixed(0), z: +window.ke.oyuncu.konum.y.toFixed(0), kapilar: window.ke.kapilar.map((k) => [Math.round(k.konum.x), Math.round(k.konum.y)]), hud: window.ke.sunucuDurumu?.() ? 'sunucu' : 'yerel' }));
let d = await durum(); console.log('giriş sonrası', JSON.stringify(d));
await s.screenshot({ path: `${GORSEL}/${onek}-girildi.png` });
const kapiTara = async (d, hedefAd) => {
  const kapiListeleri = [];
  for (let i = 0; i < d.kapilar.length; i++) {
    await s.evaluate(([x, y]) => window.ke.sunucuIsinla(x + 1.5, y), d.kapilar[i]); await bekle(1500);
    await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), i); await bekle(2500);
    const l = await satirlar(); kapiListeleri.push(l); console.log(`${d.harita} kapı ${i} (${d.kapilar[i]}):`, JSON.stringify(l));
    if (l.some((x) => x === hedefAd)) await s.screenshot({ path: `${GORSEL}/${onek}-${d.harita}-kapi${i}.png` });
    await s.keyboard.press('Escape'); await bekle(500);
  }
  console.log('ARDREAM içeren satırlar:', JSON.stringify(kapiListeleri.flat().filter((x) => /ardream/i.test(x))));
  const mi = kapiListeleri.findIndex((l) => l.some((x) => x === hedefAd));
  if (mi < 0) { console.log(`Listede "${hedefAd}" satırı YOK`); return false; }
  await s.evaluate(([x, y]) => window.ke.sunucuIsinla(x + 1.5, y), d.kapilar[mi]); await bekle(1500);
  await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), mi); await bekle(2000);
  await metinTikla(s, hedefAd); await bekle(500); await s.screenshot({ path: `${GORSEL}/${onek}-${hedefAd.replace(/ /g, '_')}-secildi.png` });
  await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, t) => { window.__m.push(m); return o(m, t); }; }); const t0 = Date.now(); await metinTikla(s, 'Confirm'); for (let i = 0; i < 100 && !gezindi; i++) await bekle(100); console.log('sayfa yenilendi mi:', gezindi, 'mesajlar:', JSON.stringify(await s.evaluate(() => window.__m).catch(() => 'sayfa değişti')));
  gezindi = false; await bekle(3000); const ok = await bekleHazir(karakter); console.log(`${hedefAd}'a geçiş hazır:`, ok, ((Date.now() - t0) / 1000).toFixed(1), 'sn', JSON.stringify(await durum().catch((e) => e.message)));
  await s.screenshot({ path: `${GORSEL}/${onek}-${hedefAd.replace(/ /g, '_')}-geldi.png` });
  return ok;
};
if (d.kapilar.length === 2) { if (await kapiTara(d, 'Luferson Castle')) { d = await durum(); } }
if (d.kapilar.length !== 2) await kapiTara(d, 'Moradon');
console.log('hatalar', JSON.stringify(hatalar.slice(0, 5)));
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {});
await tarayici.close().catch(() => {});
