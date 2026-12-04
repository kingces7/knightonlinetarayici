// bold — giriş ekranı + taht salonu: açılış süreleri, kare süresi, GİZLİ OYUN SAHNESİ de çiziliyor mu (ke.cizici.render sayacı).
// Kullanım: KO_HESAP=varuna KO_SIFRE=<şifre> node scripts/boldGiris.mjs [--json dosya]
import fs from 'node:fs';
import { edgeAc, bekle, tahttaSec } from './_bold.mjs';
const arg = process.argv.slice(2); const ji = arg.indexOf('--json'); const JSON_DOSYA = ji >= 0 ? arg.splice(ji, 2)[1] : null;
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (!/^(varuna|tangaroa)$/.test(h ?? '') || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const sonuc = {}; const yaz = (a, v) => { sonuc[a] = v; console.log(a.padEnd(24), JSON.stringify(v)); };
const e = await edgeAc();
const s = await e.ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
let t0 = Date.now();
await s.goto('http://localhost:5173/?giris=1&sessiz'); await s.waitForSelector('input[type=password]', { timeout: 180000 });
yaz('giris_formu_acilis_sn', +((Date.now() - t0) / 1000).toFixed(2));
// Ölçüm: rAF kare süresi + her iki çizicinin çağrı sayaçları (gizli oyun sahnesi çiziliyor mu?)
const olc = (sure) => s.evaluate(async (sure) => {
  const ke = window.ke; const sahne = globalThis.keSahne; let oyunCizim = 0;
  const asil = ke?.cizici?.render?.bind(ke.cizici); if (asil) ke.cizici.render = (...a) => { oyunCizim++; return asil(...a); };
  const k = []; await new Promise((res) => { let onc = performance.now(); const t0 = onc; const g = () => { const t = performance.now(); k.push(t - onc); onc = t; if (t - t0 < sure * 1000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  if (asil) ke.cizici.render = asil; k.shift(); const kk = [...k].sort((a, b) => a - b), n = kk.length, top = kk.reduce((a, b) => a + b, 0);
  const oyunInfo = ke?.cizici?.info; const sInfo = sahne?.cizici?.info;
  return { fps: +(1000 * n / top).toFixed(1), p99: +kk[Math.floor(n * 0.99)].toFixed(1), enUzun: +kk[n - 1].toFixed(1), gizliOyunCizimi: oyunCizim, girisSahnesi: sInfo ? { cagri: sInfo.render.calls, ucgen: sInfo.render.triangles, doku: sInfo.memory.textures } : null, oyunSahnesi: oyunInfo ? { cagri: oyunInfo.render.calls, ucgen: oyunInfo.render.triangles } : null };
}, sure);
yaz('giris_ekrani_8sn', await olc(8));
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); t0 = Date.now(); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 });
await s.waitForFunction(() => globalThis.keSahne?.durum().klipler.slice(0, 2).every((k) => k) || globalThis.keSahne?.durum().irkler.some((r) => r), null, { timeout: 90000 }).catch(() => {});
yaz('taht_salonu_acilis_sn', +((Date.now() - t0) / 1000).toFixed(2)); await bekle(2500);
yaz('taht_salonu_8sn', await olc(8));
await s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-taht.png` : 'bold-taht.png' });
// Tahtlar arası geçiş sırasında kare süresi
yaz('taht_gecis_6sn', await s.evaluate(() => new Promise((res) => { const b = [...document.querySelectorAll('[data-id=btn_left]')].pop(); b?.click(); setTimeout(() => { [...document.querySelectorAll('[data-id=btn_right]')].pop()?.click(); }, 2500); res(true); })).then(() => olc(6)));
// Oyuna giriş: katman kalkınca oyun sahnesi yeniden çizilmeli
// Oyuna giriş YALNIZ KoBold* test karakteriyle (hesabın ana karakteri varuna ile oyuna girilmez): tahtlar arasında ◀▶ ile KoBold karakteri aranır
const bulundu = await tahttaSec(s, /KoBold/);
if (!bulundu) { yaz('oyuna_giris', 'atlandı: hesapta KoBold* test karakteri yok (boldHazirla.mjs ile oluşturun)'); await s.evaluate(() => window.ke?.sunucudanAyril?.()); await e.kapat(); process.exit(0); }
t0 = Date.now(); await s.keyboard.press('Enter');
await s.waitForFunction(() => !document.body.dataset.girisAcik && /^KoBold/.test(window.ke?.oyuncu?.ad ?? ''), null, { timeout: 60000 });
yaz('oyuna_giris_sn', +((Date.now() - t0) / 1000).toFixed(2)); await bekle(3000);
yaz('oyun_8sn', await olc(8));
await s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-oyun.png` : 'bold-oyun.png' });
await s.evaluate(() => window.ke?.sunucudanAyril?.());
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), sonuc }, null, 1));
await e.kapat();
