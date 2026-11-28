// bold — kabul testi madde 2: sürekli temel saldırı animasyonu, GERÇEK sunucu + GERÇEK canavar. GM tek vuruşta öldürdüğü için (sunucu kuralı, Npc.cpp) saldırı paketi
// (WIZ.SALDIRI) yalnız bu test sayfasında Vite çıktısı yamanarak engellenir: canavar ölmez, istemcinin animasyon/kovalama davranışı süren canavarla ölçülür.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node boldKabul2j.mjs   (Edge 9471 portunda açık olmalı)
import fs from 'node:fs';
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const { tarayici, ctx } = await baglan();
await ctx.route('**/src/main.ts*', async (r) => {
  const y = await r.fetch(); let g = await y.text();
  const n0 = (g.match(/sunucuOturumu\.gonder\(WIZ\.SALDIRI,/g) ?? []).length;
  g = g.replaceAll('sunucuOturumu.gonder(WIZ.SALDIRI,', '(!window.__engel && sunucuOturumu).gonder?.(WIZ.SALDIRI,');
  console.log('yamanan saldırı gönderimi:', n0);
  await r.fulfill({ response: y, body: g, headers: { ...y.headers(), 'content-type': 'application/javascript' } });
});
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(3000);
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160)));
await s.goto('http://localhost:5173/?harita=14th_oldmoradon&giris=0&sessiz');
await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 120000, polling: 100 });
await s.evaluate(() => { window.__engel = true; });
await s.evaluate(async ([h, p]) => { await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async () => 'varuna'); await new Promise((r) => setTimeout(r, 3500)); }, [h, p]);
console.log('giriş:', JSON.stringify(await s.evaluate(() => ({ ad: window.ke.oyuncu.ad, x: +window.ke.oyuncu.konum.x.toFixed(0), z: +window.ke.oyuncu.konum.y.toFixed(0), ekipman: window.ke.oyuncu.ekipman.map((e, i) => e ? `${i}:${e.ad}` : null).filter(Boolean), canta: window.ke.oyuncu.envanter.map((e, i) => e ? `${i}:${e.ad}` : null).filter(Boolean) }))));
// ekipman yardımcıları: gerçek sağ tık
const sag = async (ad, tur) => { // tur 'c' çanta (ad = eşya adı), 'e' ekipman yuvası (ad = yuva no)
  const k = await s.evaluate(([ad, tur]) => { const ui = window.ke.arayuz(), o = window.ke.oyuncu; let el = null; if (tur === 'c') { const i = o.envanter.findIndex((e) => e?.ad === ad); if (i < 0) return null; el = ui.canta()[i]; } else el = ui.ekipman(ad); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [ad, tur]);
  if (!k) return false; await s.mouse.click(k.x, k.y, { button: 'right' }); await bekle(1500); return true;
};
const duzen = async (kilic, kalkan) => {
  await s.evaluate(() => window.ke.arayuz().ac('envanter', true)); await bekle(800);
  const e = await s.evaluate(() => window.ke.oyuncu.ekipman.map((x) => x?.ad ?? null));
  if (e[8] && !kalkan) await sag(8, 'e'); if (!e[8] && kalkan) await sag('Small Shield', 'c');
  if (e[6] && !kilic) await sag(6, 'e'); if (!e[6] && kilic) await sag('Short Sword', 'c');
  await s.evaluate(() => window.ke.arayuz().ac('envanter', false)); await bekle(600);
  return s.evaluate(() => ({ ekipman: window.ke.oyuncu.ekipman.map((x, i) => x ? `${i}:${x.ad}` : null).filter(Boolean), silahTipi: window.ke.oyuncu.model.silahTipi }));
};
const kayitCalistir = (sure) => s.evaluate(async (sure) => {
  const ke = window.ke, o = ke.oyuncu, m = o.model; const kare = []; const t0 = performance.now();
  const R = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
  const c = ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2 && c.tur.seviye <= 40).sort((a, b) => b.can - a.can)[0]; // en çok canlı canavar: yerel hasar tahmini testi bitirmesin
  const d0 = c.konum.distanceTo(o.konum); if (d0 > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); await new Promise((r) => setTimeout(r, 1500));
  o.hedef = c; o.saldiriyor = false; R(); const hedefAd = c.tur.ad;
  return await new Promise((res) => {
    const g = () => {
      const t = performance.now() - t0; const a = m.aktif;
      kare.push({ t, ad: m.aktifAd, klip: a?.getClip()?.name ?? '-', oran: a ? Math.round((a.time / a.getClip().duration) * 100) : null, sv: !!(o.hedef && !o.hedef.olu && o.saldiriyor), sr: m.saldiriKlibiSuruyor(), d: o.hedef ? +o.konum.distanceTo(o.hedef.konum).toFixed(2) : null });
      if (t < sure * 1000) requestAnimationFrame(g); else { const son = { hedefAd, hedefOlu: c.olu, saldiriyor: o.saldiriyor }; o.saldiriyor = false; o.hedef = null; res({ kare, son }); }
    };
    requestAnimationFrame(g);
  });
}, sure);
const coz = (kare) => {
  let vurus = 0; const kesilen = []; let bekleAra = 0, kosGecis = 0, savasKare = 0, bekleKare = 0, kosKare = 0;
  for (let i = 1; i < kare.length; i++) {
    const p0 = kare[i - 1], c = kare[i]; if (!c.sv || !p0.sv) continue; savasKare++;
    const yeni = c.ad !== p0.ad || c.klip !== p0.klip || (c.oran < p0.oran - 30);
    if (yeni && c.ad.startsWith('saldir')) vurus++;
    if (yeni && p0.ad.startsWith('saldir')) { if ((p0.oran ?? 100) < 90) kesilen.push({ ms: Math.round(c.t), once: `${p0.ad}%${p0.oran}`, sonra: c.ad }); if (c.ad === 'bekle') bekleAra++; }
    if ((c.ad === 'kos') !== (p0.ad === 'kos')) kosGecis++;
    if (c.ad === 'bekle') bekleKare++; if (c.ad === 'kos') kosKare++;
  }
  return { savasKare, vurus, kesilen, bekleAra, kosGecis, bekleKare, kosKare };
};
const rle = (kare) => { const r = []; for (const k of kare) { const ad = `${k.ad}${k.sv ? '' : '(sv-yok)'}`; const e = r[r.length - 1]; if (e && e.ad === ad) { e.n++; e.son = k.oran; } else r.push({ ad, bas: Math.round(k.t), n: 1, son: k.oran }); } return r; };
const sonuc = {};
for (const [etiket, kilic, kalkan] of [['kilic-2', true, false], ['kilic-kalkan-2', true, true], ['kilic-3', true, false]]) {
  const d = await duzen(kilic, kalkan); console.log(`\n== ${etiket}:`, JSON.stringify(d));
  await s.evaluate(() => { window.ke.sunucuIsinla(264, 302); }); await bekle(2500);
  const { kare, son } = await kayitCalistir(25);
  const c = coz(kare); const r = rle(kare);
  console.log(`hedef ${son.hedefAd} (ölü=${son.hedefOlu}), ${kare.length} kare, savaş karesi ${c.savasKare}, vuruş klibi ${c.vurus}, YARIDA KESİLEN ${c.kesilen.length} ${JSON.stringify(c.kesilen.slice(0, 5))}, saldırıdan bekleye ${c.bekleAra}, bekle karesi ${c.bekleKare}, koş karesi ${c.kosKare}, koş-diğer geçiş ${c.kosGecis}`);
  console.log('segmentler:', r.slice(0, 30).map((e) => `${e.bas}:${e.ad}x${e.n}(->%${e.son})`).join(' '));
  sonuc[etiket] = { d, c, rle: r.slice(0, 120) };
  await s.screenshot({ path: `${GORSEL}/21-savas-${etiket}.png` });
}
fs.writeFileSync(`${GORSEL}/savas-sonuc-2.json`, JSON.stringify(sonuc, null, 1));
console.log('hatalar', JSON.stringify(hatalar.slice(0, 5)));
await tarayici.close().catch(() => {});
