// bold — kabul testi: varuna ile (isteğe bağlı saldırı paketi engelli) sunucu moduna girer; sayfa açık kalır. KO_HESAP/KO_SIFRE ortam değişkeni. Argüman: --engel
import { baglan, bekle } from './boldKabulOrtak.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const engel = process.argv.includes('--engel');
const { tarayici, ctx } = await baglan();
if (engel) await ctx.route('**/src/main.ts*', async (r) => { const y = await r.fetch(); const g = (await y.text()).replaceAll('sunucuOturumu.gonder(WIZ.SALDIRI,', '(!window.__engel && sunucuOturumu).gonder?.(WIZ.SALDIRI,').replaceAll('sunucuOturumu?.gonder(WIZ.BECERI,', '(!window.__engel && sunucuOturumu)?.gonder?.(WIZ.BECERI,'); await r.fulfill({ response: y, body: g, headers: { ...y.headers(), 'content-type': 'application/javascript' } }); });
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(4000);
await s.goto('http://localhost:5173/?harita=14th_oldmoradon&giris=0&sessiz');
await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 120000, polling: 100 });
await s.evaluate(() => { window.__engel = true; });
await s.evaluate(async ([h, p]) => { await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async () => 'varuna'); await new Promise((r) => setTimeout(r, 3500)); }, [h, p]);
console.log(JSON.stringify(await s.evaluate(() => { const ke = window.ke, o = ke.oyuncu; return { ad: o.ad, x: +o.konum.x.toFixed(0), z: +o.konum.y.toFixed(0), ekipman: o.ekipman.map((e, i) => e ? `${i}:${e.ad}` : null).filter(Boolean), digerOyuncu: ke.digerOyuncular.length, canavar: ke.canavarlar.length }; })));
await tarayici.close().catch(() => {});
