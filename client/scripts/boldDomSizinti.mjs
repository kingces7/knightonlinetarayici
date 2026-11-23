// bold — DOM/bellek büyümesi teşhisi: her eylemi N kez tekrarlar, çöp toplama sonrası düğüm sayısını ve yığını karşılaştırır; ayrıca window.__op (bilinmeyen paket günlüğü) uzunluğunu bildirir.
// Kullanım: KO_HESAP=varuna KO_SIFRE=<şifre> node scripts/boldDomSizinti.mjs [tekrar=30]
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const N = Number(process.argv[2] ?? 30);
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
await sunucuyaBaglan(s); await bekle(3000);
const cdp = await e.ctx.newCDPSession(s); await cdp.send('Performance.enable');
const olc = async () => { await cdp.send('HeapProfiler.collectGarbage'); await bekle(250); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { dugum: m.Nodes, dinleyici: m.JSEventListeners, yiginMB: +(m.JSHeapUsedSize / 1048576).toFixed(2) }; };
const eylemler = {
  envanter: async () => { await s.evaluate(() => window.ke.arayuz().ac('envanter', true)); await bekle(120); await s.evaluate(() => window.ke.arayuz().ac('envanter', false)); await bekle(80); },
  harita: async () => { await s.evaluate(() => void window.ke.arayuz().genel.ac('re_minimap')); await bekle(150); await s.evaluate(() => window.ke.arayuz().genel.kapat('re_minimap')); await bekle(80); },
  beceri: async () => { await s.evaluate(() => window.ke.arayuz().ac('beceri', true)); await bekle(120); await s.evaluate(() => window.ke.arayuz().ac('beceri', false)); await bekle(80); },
  durum: async () => { await s.evaluate(() => window.ke.arayuz().ac('durum', true)); await bekle(120); await s.evaluate(() => window.ke.arayuz().ac('durum', false)); await bekle(80); },
  magaza: async () => { await s.evaluate(async () => { const n = window.ke.npcler.find((x) => x.ad.includes('Weapon Merchant')); if (!window.__sf) { const m = await (await fetch('/magaza/magaza.json')).json(); for (const x of Object.values(m.esyalar)) x.simge = x.simge ? `/esya/${x.simge}` : ''; window.__sf = (g) => m.gruplar[String(g)].map((sf) => sf.filter(Boolean).map((no) => m.esyalar[String(no)]).filter(Boolean)); } window.ke.arayuz().magazaAc(n.ad, window.__sf(n.tanim.satis)); }); await bekle(150); await s.evaluate(() => window.ke.arayuz().magazaYeni?.kapat()); await bekle(80); },
  sohbet: async () => { await s.evaluate(() => window.ke.hud.mesaj('perf test satiri ' + Math.random(), 'bilgi')); await bekle(30); },
};
console.log('eylem'.padEnd(10), 'düğüm başı→sonu', ' dinleyici', ' yığın MB');
for (const [ad, f] of Object.entries(eylemler)) {
  try { await f(); await f(); } catch (x) { console.log(ad.padEnd(10), 'HATA', String(x.message).slice(0, 100)); continue; } // ısınma
  const a = await olc(); for (let i = 0; i < N; i++) await f(); const b = await olc();
  console.log(ad.padEnd(10), `${a.dugum} → ${b.dugum} (${b.dugum - a.dugum >= 0 ? '+' : ''}${b.dugum - a.dugum}, ${((b.dugum - a.dugum) / N).toFixed(1)}/tekrar)`.padEnd(30), `${a.dinleyici} → ${b.dinleyici}`.padEnd(14), `${a.yiginMB} → ${b.yiginMB}`);
}
console.log('window.__op (bilinmeyen paket günlüğü):', JSON.stringify(await s.evaluate(() => ({ uzunluk: (window.__op ?? []).length, ornek: (window.__op ?? []).slice(0, 4) }))));
await e.kapat();
