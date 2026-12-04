// bold — harita geçişi / karakter değişimi (/swap) UÇTAN UCA: gerçek giriş ekranıyla (giris=1) girilir; tetikten (Confirm ya da /swap Enter) yeni sayfada oyuncu hazır olana kadar süre,
// "already in the game" bekleme ekranı görüldü mü, sayfa hataları, sunucuda çifte giriş.
// Gereken: varuna hesabında Level 20 KoBoldA, KoBoldC, KoBoldD (Moradon), her birinde ≥5000 Gold (araclar/performans/test-karakter-gold-bold.sql, seviye-bold.sql).
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldGecis2.mjs [--json dosya]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { edgeAc, bekle, tahttaSec } from './_bold.mjs';
const arg = process.argv.slice(2); const ji = arg.indexOf('--json'); const JSON_DOSYA = ji >= 0 ? arg.splice(ji, 2)[1] : null;
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const sorgu = (q) => execFileSync('sqlcmd', ['-S', 'localhost\\SQLEXPRESS', '-E', '-C', '-d', 'LILITH_MYKO', '-W', '-h', '-1', '-Q', `SET NOCOUNT ON; ${q}`], { encoding: 'utf8' }).trim();
const e = await edgeAc({ en: 1280, boy: 720 });
const s = await e.ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 140))); s.on('console', (m) => { if (m.type() === 'error') hatalar.push('console: ' + m.text().slice(0, 140)); });
const kirik = new Set(); s.on('response', (x) => { if (x.status() >= 400) kirik.add(`${x.status()} ${x.url().replace('http://localhost:5173', '').slice(0, 90)}`); });
let gezinme = 0; s.on('framenavigated', (f) => { if (f === s.mainFrame()) gezinme++; });
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon');
await s.waitForSelector('input[type=password]', { timeout: 120000 });
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await bekle(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }); await bekle(2500);
if (!(await tahttaSec(s, /KoBoldA/))) throw new Error('KoBoldA tahtta bulunamadı');
const hazir = (ad) => s.evaluate((ad) => !document.body.dataset.girisAcik && window.ke?.oyuncu?.ad === ad && !!window.ke?.benimBilgi && !document.getElementById('yukleniyor'), ad).catch(() => false);
const bekleyisGorunur = () => s.evaluate(() => /Waiting for the previous session/i.test(document.body.innerText)).catch(() => false);
await s.keyboard.press('Enter'); for (let i = 0; i < 300 && !(await hazir('KoBoldA')); i++) await bekle(100);
console.log('ilk giriş tamam:', await s.evaluate(() => window.ke.oyuncu.ad), 'harita=', await s.evaluate(() => new URL(location.href).searchParams.get('harita')));
const sonuc = [];
const olc = async (etiket, hazirlik, tetik, hedefAd) => {
  await hazirlik(); gezinme = 0; const g0 = Date.now(); await tetik(); let ilkGezinme = null, bekleSn = 0, bekleGoruldu = false, sonBekle = null;
  for (let i = 0; i < 900; i++) { // en çok 90 sn
    await bekle(100);
    if (gezinme && ilkGezinme === null) ilkGezinme = Date.now() - g0;
    const b = await bekleyisGorunur(); if (b && !bekleGoruldu) { bekleGoruldu = true; sonBekle = Date.now(); } if (!b && sonBekle) { bekleSn += Date.now() - sonBekle; sonBekle = null; }
    if (gezinme && (await hazir(hedefAd))) break;
  }
  const toplam = Date.now() - g0; const harita = await s.evaluate(() => new URL(location.href).searchParams.get('harita')).catch(() => '?');
  const r = { etiket, hedef: hedefAd, tetiktenSayfaYenilemeyeMs: ilkGezinme, toplamMs: toplam, gezinmeSayisi: gezinme, bekleyisEkraniGorüldü: bekleGoruldu, bekleyisMs: bekleSn, sonHarita: harita, hazir: await hazir(hedefAd) };
  sonuc.push(r); console.log(JSON.stringify(r)); await bekle(2500); return r;
};
const tikla = async (metin) => { for (let i = 0; i < 40; i++) { const k = await s.evaluate((m) => { const l = [...document.querySelectorAll('div,span,button')].filter((x) => x.children.length === 0 && x.textContent.trim() === m && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'); const r = l.length ? l[l.length - 1].getBoundingClientRect() : null; return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, metin); if (k) { await s.mouse.click(k.x, k.y); return true; } await bekle(200); } throw new Error('bulunamadı: ' + metin); };
const kapiHazirlik = async () => { await s.evaluate(() => { const k = window.ke.kapilar[1]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }); await bekle(1500); await s.evaluate(() => window.ke.kapiyaGit(window.ke.kapilar[1])); await tikla('Luferson Castle'); await bekle(400); };
const kapiTetik = () => tikla('Confirm');
const yok = async () => {};
const swapHazirlik = (ad) => async () => { await s.evaluate(() => document.querySelector('[data-id=edit0] input')?.focus()); await s.keyboard.type(`/swap ${ad}`); };
const swapTetik = () => s.keyboard.press('Enter');
// Döngü: A (Moradon) kapı→Luferson; A→C (Luferson sayfasından Moradon karakteri: bölge yönlendirmesi dahil); C kapı; C→D; D kapı; D→A (A Luferson'da: aynı bölge)
await olc('kapı Moradon→Luferson (KoBoldA)', kapiHazirlik, kapiTetik, 'KoBoldA');
await olc('/swap farklı bölge (A Luferson → C Moradon)', swapHazirlik('KoBoldC'), swapTetik, 'KoBoldC');
await olc('kapı Moradon→Luferson (KoBoldC)', kapiHazirlik, kapiTetik, 'KoBoldC');
await olc('/swap farklı bölge (C Luferson → D Moradon)', swapHazirlik('KoBoldD'), swapTetik, 'KoBoldD');
await olc('kapı Moradon→Luferson (KoBoldD)', kapiHazirlik, kapiTetik, 'KoBoldD');
await olc('/swap aynı bölge (D Luferson → A Luferson)', swapHazirlik('KoBoldA'), swapTetik, 'KoBoldA');
console.log('sunucuda çevrimiçi satır (varuna):', sorgu("SELECT COUNT(*) FROM CURRENTUSER WHERE strAccountID='varuna'"), '| sayfa hataları:', JSON.stringify(hatalar.slice(0, 5)), '| HTTP hataları:', JSON.stringify([...kirik].slice(0, 6)));
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), sonuc, hatalar }, null, 1));
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {});
await e.kapat();
