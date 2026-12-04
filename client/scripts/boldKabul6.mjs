// bold — kabul testi madde 6: Luferson'daki Amon [Scrolls] mağazasında Flash eşyalarının ipucu metni (ham <font etiketi yok, renk okunur). KO_HESAP/KO_SIFRE (varuna), karakter KoBoldK
import fs from 'node:fs';
import { baglan, bekle, GORSEL, metinTikla } from './boldKabulOrtak.mjs';
import { tahttaSec } from './_bold.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const karakter = 'KoBoldK';
const { tarayici, ctx } = await baglan();
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(4000);
const hazir = (ad) => s.evaluate((ad) => !document.body.dataset.girisAcik && window.ke?.oyuncu?.ad === ad && !!window.ke?.benimBilgi && !document.getElementById('yukleniyor'), ad).catch(() => false);
const bekleHazir = async (sn = 120) => { for (let i = 0; i < sn * 10; i++) { if (await hazir(karakter)) return true; await bekle(100); } return false; };
await s.goto('http://localhost:5173/?unut=1&giris=1&sessiz'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz');
await s.waitForSelector('input[type=password]', { timeout: 120000 });
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await bekle(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }); await bekle(2500);
if (!(await tahttaSec(s, new RegExp(karakter)))) throw new Error('karakter yok');
await s.keyboard.press('Enter'); console.log('giriş', await bekleHazir());
const kapi = async (i) => { await s.evaluate((i) => { const k = window.ke.kapilar[i]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }, i); await bekle(1500); await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), i); await bekle(2000); };
if ((await s.evaluate(() => window.ke.kapilar.length)) === 2) { await kapi(1); await metinTikla(s, 'Luferson Castle'); await bekle(500); await metinTikla(s, 'Confirm'); await bekle(3000); console.log('Luferson', await bekleHazir()); await bekle(2000); }
const npcler = await s.evaluate(() => window.ke.npcler.filter((n) => n.tanim.satis === 281000).map((n) => ({ ad: n.ad, x: +n.konum.x.toFixed(0), y: +n.konum.y.toFixed(0), satis: n.tanim.satis })));
console.log('Amon NPC\'leri:', JSON.stringify(npcler));
const a = npcler[0]; await s.evaluate(([x, y]) => window.ke.sunucuIsinla(x - 1.5, y), [a.x, a.y]); await bekle(2500);
const nokta = await s.evaluate(() => { const n = window.ke.npcler.find((n) => n.tanim.satis === 281000); const v = n.grup.position.clone(); v.y += 1.2; v.project(window.ke.kamera.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
await s.mouse.click(nokta.x, nokta.y, { button: 'right' }); await bekle(1500);
if (!(await s.evaluate(() => !!window.ke.arayuz().magazaYeni?.acik))) { await metinTikla(s, 'I want to trade.').catch(() => {}); await bekle(1500); }
const bilgi = await s.evaluate(() => { const m = window.ke.arayuz().magazaYeni; return { acik: !!m?.acik, sayfa: m?.sayfalar?.length, flash: (m?.sayfalar ?? []).flatMap((sf, i) => sf.map((e, j) => e && /flash|scroll/i.test(e.ad) ? { i, j, ad: e.ad } : null).filter(Boolean)) }; });
console.log('mağaza:', JSON.stringify(bilgi));
await s.screenshot({ path: `${GORSEL}/60-amon-magaza.png` });
const sonuc = [];
for (const f of bilgi.flash.filter((x) => /flash/i.test(x.ad))) {
  await s.evaluate((sf) => { const m = window.ke.arayuz().magazaYeni; if (m.sayfa !== sf) { m.sayfa = sf; m.imza = ''; m.ciz(); } }, f.i); await bekle(300);
  const k = await s.evaluate((j) => { const r = window.ke.arayuz().magazaYeni.magaza[j].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, f.j);
  await s.mouse.move(k.x, k.y); await bekle(150); await s.mouse.move(k.x + 2, k.y + 1); await bekle(400);
  const t = await s.evaluate(() => { const e = document.querySelector('.esya-bilgi'); if (!e || e.getBoundingClientRect().width === 0) return null; const renkler = [...e.querySelectorAll('span,div')].map((x) => getComputedStyle(x).color).filter((v, i, a) => a.indexOf(v) === i); return { metin: e.innerText, html: e.innerHTML.length, hamEtiket: /<\s*\/?\s*(font|b|u)\b|&lt;\s*\/?\s*(font|b|u)/i.test(e.innerHTML) || /<font|@#|&lt;/i.test(e.innerText), renkler }; });
  sonuc.push({ ...f, t }); console.log(JSON.stringify({ ad: f.ad, ham: t?.hamEtiket, renkler: t?.renkler, metin: t?.metin?.replace(/\n/g, ' | ') }));
  if (f === bilgi.flash.filter((x) => /flash/i.test(x.ad))[0]) await s.screenshot({ path: `${GORSEL}/61-amon-ipucu.png` });
}
fs.writeFileSync(`${GORSEL}/amon-ipuclari.json`, JSON.stringify(sonuc, null, 1));
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {});
await tarayici.close().catch(() => {});
