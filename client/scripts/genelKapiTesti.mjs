// Geliştirme aracı (fast): ışınlanma kapıları uçtan uca — sol tık yeşil halka, sağ tık kapı listesi (İngilizce mi), listeden seçip bölge değişimi, varış noktası.
// Yalnız TEST hesabı/karakteri (KoGm). Hazırlık: Edge `--headless=new --remote-debugging-port=9333`, köprü + sunucu + `npm run dev` açık.
//   KO_HESAP=kotest KO_SIFRE=<şifre> node scripts/genelKapiTesti.mjs <rapor.json> <ekran-klasörü> [adım ...]
// Adım = "<liste-satırı regex>" (ör. "Luferson|El Morad Castle", "Moradon", "Ardream"); varsayılan rota: Karus/El Morad şehri → Moradon → Ardream → Moradon.
// Sonra: araclar/sunucu/test-karakter-sil.sql
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
const [rapor, klasor, ...adimlar0] = process.argv.slice(2);
const { KO_HESAP: h, KO_SIFRE: p } = process.env;
if (!h || !p || !rapor) { console.log('KO_HESAP, KO_SIFRE ve <rapor.json> gerekli'); process.exit(1); }
if (klasor) fs.mkdirSync(klasor, { recursive: true });
const sql = (q) => execFileSync('sqlcmd', ['-S', '.\\SQLEXPRESS', '-E', '-C', '-d', 'LILITH_MYKO', '-h', '-1', '-W', '-s', '|', '-Q', `SET NOCOUNT ON; ${q}`], { encoding: 'utf8' }).trim();
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const AD = 'KoGm';
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const ctx = await t.newContext();
const hatalar = [];
const sonuc = { adimlar: [], hatalar };

const sayfa = async (url) => {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
  s.on('pageerror', (e) => hatalar.push('pageerror: ' + e.message.slice(0, 160)));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push('console: ' + m.text().slice(0, 160)); });
  await s.goto(url); await s.waitForFunction(() => window.ke?.kapilar, null, { timeout: 180000 }); await s.waitForTimeout(2500);
  return s;
};
const baglan = (s) => s.evaluate(async ([hs, sf, ad]) => {
  await window.ke.sunucuyaBaglan(hs, sf, undefined, undefined, async (yuvalar, araclar) => {
    if (!yuvalar.some((y) => y.ad && y.ad.toLowerCase() === ad.toLowerCase())) {
      const yuva = yuvalar.findIndex((y) => !y.ad);
      const kod = await araclar.olustur({ yuva, ad, irk: 1, sinif: 101, yuz: 1, sac: 1, str: 75, sta: 65, dex: 60, int: 50, cha: 50 });
      if (kod !== 0) throw new Error(`olusturma ${ad} kod ${kod}`);
      await araclar.yenile();
    }
    return ad;
  });
  await new Promise((r) => setTimeout(r, 4000));
  return { ad: window.ke.oyuncu.ad, konum: [window.ke.oyuncu.konum.x, window.ke.oyuncu.konum.y], url: location.search };
}, [h, p, AD]);

// ---- hazırlık: karakteri oluştur, GM + 80 seviye + bol coin (yalnız bu test karakteri), moradon'a koy
if (!process.env.KO_ZONE_HAZIR) {
  { const s = await sayfa('http://localhost:5173/?giris=0&harita=14th_oldmoradon&sessiz'); await baglan(s); await s.close(); await bekle(7000); }
  sql(`UPDATE USERDATA SET Authority = 0, Level = 80, Gold = 50000000, Zone = ${process.env.KO_ZONE ?? 21}, PX = ${process.env.KO_PX ?? 26400}, PZ = ${process.env.KO_PZ ?? 30200} WHERE strUserID = '${AD}'`);
}

const adimlar = adimlar0.length ? adimlar0 : ['Luferson|El Morad Castle', 'Moradon', 'Ardream', 'Moradon'];
let url = process.env.KO_BASLA ?? 'http://localhost:5173/?giris=0&bolgeYonlendir=1&harita=14th_oldmoradon&sessiz';
for (const regex of adimlar) {
  const kayit = { adim: regex };
  const s = await sayfa(url);
  const girdi = await baglan(s).catch((e) => ({ hata: String(e) }));
  kayit.giris = girdi; await s.waitForTimeout(6000);
  kayit.harita = await s.evaluate(() => new URLSearchParams(location.search).get('harita'));
  kayit.baslangicKonum = await s.evaluate(() => [Math.round(window.ke.oyuncu.konum.x), Math.round(window.ke.oyuncu.konum.y), +window.ke.arazi.yukseklikAl(window.ke.oyuncu.konum.x, window.ke.oyuncu.konum.y).toFixed(1)]);
  const kapilar = await s.evaluate(() => window.ke.kapilar.map((k) => ({ indeks: k.indeks, x: Math.round(k.konum.x), z: Math.round(k.konum.y) })));
  kayit.kapiSayisi = kapilar.length;
  if (!kapilar.length) { kayit.sonuc = 'KALDI: haritada kapı yok'; sonuc.adimlar.push(kayit); console.log(JSON.stringify(kayit)); await s.close(); break; }
  // en çok satırlı listeyi bulmak için tüm kapıları sırayla dene; regex'e uyan satırı ilk bulunan kapıda seç
  let secildi = false; kayit.kapiDenemeleri = [];
  for (const kapi of kapilar) {
    await s.evaluate((k) => { const g = window.ke.kapilar.find((x) => x.indeks === k); window.ke.sunucuIsinla(g.konum.x + 3, g.konum.y); }, kapi.indeks); await s.waitForTimeout(2500);
    const ekran = await s.evaluate((k) => { const g = window.ke.kapilar.find((x) => x.indeks === k); const v = g.kutu.position.clone().project(window.ke.kamera.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, onde: v.z < 1 }; }, kapi.indeks);
    const deneme = { indeks: kapi.indeks, ekran: { x: Math.round(ekran.x), y: Math.round(ekran.y) } };
    // sol tık → yeşil halka (hedef_halka dokulu mesh görünür ve kapının üstünde mi)
    await s.mouse.click(ekran.x, ekran.y); await s.waitForTimeout(600);
    deneme.halka = await s.evaluate((k) => { let m = null; window.ke.sahne.traverse((o) => { if (o.isMesh && o.material?.map?.image?.src?.includes('hedef_halka')) m = o; }); const g = window.ke.kapilar.find((x) => x.indeks === k); return m ? { gorunur: m.visible, uzaklik: m.visible ? +Math.hypot(m.position.x - g.kutu.position.x, m.position.z - g.kutu.position.z).toFixed(2) : null } : null; }, kapi.indeks);
    if (klasor) await s.screenshot({ path: `${klasor}/kapi_${kayit.harita}_${kapi.indeks}_sol.png` });
    // sağ tık → liste
    await s.mouse.click(ekran.x, ekran.y, { button: 'right' }); await s.waitForTimeout(2500);
    deneme.liste = await s.evaluate(() => { const r = []; for (let i = 0; i < 20; i++) { const e = [...document.querySelectorAll(`[data-id="str_warp${i}"]`)].find((x) => x.offsetParent); if (e && e.textContent.trim()) r.push({ no: i, ad: e.textContent.trim(), gri: getComputedStyle(e).color }); } return r; });
    deneme.ingilizce = deneme.liste.every((x) => !/[^\x20-\x7E]/.test(x.ad));
    if (klasor) await s.screenshot({ path: `${klasor}/kapi_${kayit.harita}_${kapi.indeks}_liste.png` });
    kayit.kapiDenemeleri.push(deneme);
    const hedef = deneme.liste.find((x) => new RegExp(regex, 'i').test(x.ad));
    if (hedef) {
      await s.evaluate((no) => { const e = [...document.querySelectorAll(`[data-satir="${no}"]`)].find((x) => x.offsetParent); e.click(); }, hedef.no); await s.waitForTimeout(600);
      await s.evaluate(() => [...document.querySelectorAll('[data-id="Btn_Ok"]')].find((x) => x.offsetParent)?.click());
      kayit.secilen = hedef.ad; secildi = true;
      await s.waitForFunction((h0) => new URLSearchParams(location.search).get('harita') !== h0, kayit.harita, { timeout: 40000 }).catch(() => { kayit.sonuc = 'KALDI: bölge değişmedi (yönlenmedi)'; });
      break;
    }
    await s.evaluate(() => [...document.querySelectorAll('[data-id="Btn_Cancel"]')].find((x) => x.offsetParent)?.click()); await s.waitForTimeout(500);
  }
  if (!secildi) kayit.sonuc ??= `KALDI: "${regex}" satırı hiçbir kapının listesinde yok`;
  if (secildi && !kayit.sonuc) { kayit.yeniUrl = await s.evaluate(() => location.search); kayit.sonuc = 'geçti (yönlendi)'; url = 'http://localhost:5173/' + kayit.yeniUrl.replace(/&?sessiz=?/, "") + "&sessiz"; }
  sonuc.adimlar.push(kayit); console.log(JSON.stringify(kayit).slice(0, 1500));
  fs.writeFileSync(rapor, JSON.stringify(sonuc, null, 1));
  await s.close(); await bekle(7000);
  if (!kayit.sonuc.startsWith('geçti')) break;
}
// son varış
{ const s = await sayfa(url); const g = await baglan(s).catch((e) => ({ hata: String(e) })); await s.waitForTimeout(6000);
  sonuc.varis = { giris: g, harita: await s.evaluate(() => new URLSearchParams(location.search).get('harita')), konum: await s.evaluate(() => [Math.round(window.ke.oyuncu.konum.x), Math.round(window.ke.oyuncu.konum.y), +window.ke.arazi.yukseklikAl(window.ke.oyuncu.konum.x, window.ke.oyuncu.konum.y).toFixed(1)]) };
  if (klasor) await s.screenshot({ path: `${klasor}/kapi_son_varis.png` }); await s.close(); }
fs.writeFileSync(rapor, JSON.stringify(sonuc, null, 1));
console.log('VARIŞ', JSON.stringify(sonuc.varis), 'hatalar', JSON.stringify([...new Set(hatalar)].slice(0, 6)));
await ctx.close(); await t.close();
