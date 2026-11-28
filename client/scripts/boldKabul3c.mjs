// bold — kabul testi madde 3 (devam): skill animasyonu sürerken R. Skill, sunucuda GM tek vuruşunu tetikleyebilir: R, vuruş inmeden (≤150 ms) basılır.
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
await s.evaluate(() => { window.__m = []; if (!window.__mSar) { window.__mSar = true; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, t) => { window.__m.push(m); return o(m, t); }; } });
const durum = () => s.evaluate(() => { const o = window.ke.oyuncu, m = o.model, a = m.aktif; return { ad: m.aktifAd, klip: a?.getClip()?.name ?? '-', oran: a ? Math.round((a.time / a.getClip().duration) * 100) : null, kilit: +o.animKilidi.toFixed(2), saldiriyor: o.saldiriyor, hedef: !!o.hedef, hedefOlu: !!o.hedef?.olu, mana: o.mana }; });
for (const [ad, no, hedefli] of [['Stroke', 101001, true], ['Slash', 101003, true]]) {
  await s.evaluate(async (hedefli) => {
    const ke = window.ke, o = ke.oyuncu; o.mana = 200; o.saldiriyor = false; o.animKilidi = 0;
    const c = ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2 && c.tur.seviye <= 40).sort((a, b) => b.can - a.can)[0];
    ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); await new Promise((r) => setTimeout(r, 1500)); o.hedef = c; window.__m.length = 0;
  }, hedefli);
  await s.keyboard.press('r'); await bekle(700); // temel saldırı açık
  const on = await durum();
  await s.evaluate((no) => { window.ke.beceriKullan(no); }, no);
  let skill = null; for (let i = 0; i < 40; i++) { const d = await durum(); if (!d.ad.startsWith('saldir') && d.ad !== 'bekle' || d.kilit > 0) { skill = d; break; } await bekle(10); }
  const mesaj = await s.evaluate(() => window.__m.slice(0, 4));
  const r1 = await (async () => { await s.keyboard.press('r'); return durum(); })(); await bekle(80); const r2 = await durum();
  console.log(`${ad}: önce ${on.ad}(%${on.oran}) | skill ${JSON.stringify(skill)} | mesaj ${JSON.stringify(mesaj)}\n     R hemen ${JSON.stringify(r1)} | +80ms ${JSON.stringify(r2)}`);
  await s.evaluate(() => { const o = window.ke.oyuncu; o.saldiriyor = false; o.hedef = null; o.animKilidi = 0; }); await bekle(1500);
}
await s.screenshot({ path: `${GORSEL}/32-skill-R.png` });
await tarayici.close().catch(() => {});
