// Geliştirme aracı: NPC konuşma menüleri (Inn Hostess, Sundries, Weapon/Armor/Accessory tüccarı) — menü açılır mı, seçenekler çalışır mı (mağaza/depo açılır, "Walk away" kapatır, tamir seçeneği tamir modunu açar).
// Yalnız kotest: KO_HESAP=.. KO_SIFRE=.. [KO_KARAKTER=KoTestK]  Kullanım: node scripts/npcDiyalogTesti.mjs <klasör>   (Edge: --headless=new --remote-debugging-port=9333)
import { chromium } from 'playwright-core';
const [klasor = '.'] = process.argv.slice(2);
const t = await chromium.connectOverCDP(process.env.KO_CDP ?? 'http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(([h, p, k]) => window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (y) => (y.find((x) => x.ad === k) ?? y.find((x) => x.ad)).ad), [process.env.KO_HESAP, process.env.KO_SIFRE, process.env.KO_KARAKTER ?? 'KoTestK']);
await s.waitForTimeout(4000);
let sorun = 0; const kontrol = (ad, tamam, ek = '') => { console.log(`${tamam ? 'TAMAM' : 'HATA '} ${ad} ${ek}`); if (!tamam) sorun++; };
const npcAc = (parca) => s.evaluate(async (parca) => { const n = window.ke.npcler.find((x) => x.tanim.ad.includes(parca)); if (!n) return null; window.ke.sunucuIsinla(n.konum.x + 2, n.konum.y); await new Promise((r) => setTimeout(r, 3500)); window.ke.npcTikla(n); await new Promise((r) => setTimeout(r, 1500)); return n.tanim.ad; }, parca);
const kapat = () => s.evaluate(() => { const a = window.ke.arayuz(); a.diyalogKapat?.(); a.npcPencereleriniKapat?.(); });
const durum = () => s.evaluate(() => { const a = window.ke.arayuz(); return { diyalog: !!a.diyalog?.acik, npcPencere: a.npcPencereAcik(), depo: a.acik.has('depo'), tamir: document.body.classList.contains('tamir-modu') }; });
const dugme = (i) => s.evaluate((i) => { const b = document.querySelector(`.ui-pencere:not(.kapali) [data-id="btn_${i}"]`); b?.click(); return !!b; }, i);
const secim = async (i) => { await dugme(i); await s.waitForTimeout(1800); };

for (const [parca, dosya] of [['Neria', 'inn'], ['Zarta', 'sundries'], ['Gargameth', 'silah'], ['Hesta', 'zirh'], ['Hera', 'taki']]) {
  const ad = await npcAc(parca); kontrol(`${parca}: NPC bulundu`, !!ad, ad ?? '');
  if (!ad) continue;
  const d = await durum(); kontrol(`${parca}: konuşma menüsü açıldı`, d.diyalog);
  await s.screenshot({ path: `${klasor}/npcdiyalog_${dosya}.png` });
  const gecerli = parca === 'Neria';
  await secim(0); const d1 = await durum(); kontrol(`${parca}: ilk seçenek ${gecerli ? 'depoyu' : 'mağazayı'} açtı`, gecerli ? d1.depo : d1.npcPencere && !d1.diyalog);
  await kapat(); await s.waitForTimeout(500);
  if (parca !== 'Neria' && parca !== 'Zarta') {
    await npcAc(parca); await secim(1); const d2 = await durum(); kontrol(`${parca}: "I want to repair" tamir modunu açtı`, d2.tamir); await kapat();
    await s.keyboard.press('Escape'); await s.waitForTimeout(400);
    await npcAc(parca); await secim(3); const d3 = await durum(); kontrol(`${parca}: "Walk away" menüyü kapattı`, !d3.diyalog && !d3.npcPencere); await kapat();
  }
}
console.log(sorun ? `${sorun} HATA` : 'hepsi tamam', 'sayfa hataları', JSON.stringify(hatalar));
await s.close(); await t.close();
