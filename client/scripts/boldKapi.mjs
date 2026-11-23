// bold — harita geçişi (kapı) denemesi: kapı listesi, kullanım sonucu mesajları, geçiş süresi. Düşük seviyeli test karakteri: seviye şartı reddi de bir sonuçtur.
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
await sunucuyaBaglan(s); await bekle(2500);
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, t) => { window.__m.push(m); return o(m, t); }; });
console.log('kapılar:', JSON.stringify(await s.evaluate(() => window.ke.kapilar.map((k) => ({ ad: k.ad ?? k.tanim?.ad ?? null, x: +k.konum.x.toFixed(0), y: +k.konum.y.toFixed(0) })))));
for (let i = 0; i < 2; i++) {
  await s.evaluate((i) => { const k = window.ke.kapilar[i]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }, i); await bekle(1500);
  await s.evaluate((i) => { window.__m.length = 0; window.ke.kapiyaGit(window.ke.kapilar[i]); }, i); await bekle(4000);
  console.log(`kapı ${i}: mesajlar`, JSON.stringify(await s.evaluate(() => window.__m.slice(0, 6))), 'liste açık mı:', await s.evaluate(() => !!document.querySelector('[data-id*=warp], [data-id*=Warp]')));
}
await s.screenshot({ path: process.argv[2] ?? 'bold-kapi.png' });
await e.kapat();
