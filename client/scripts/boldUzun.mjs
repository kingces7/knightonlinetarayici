// bold — uzun oturum / bellek sızıntısı: sunucu modunda döngü (savaş + koşu + pencere aç/kapa) × N dakika; her dakika başı çöp toplama sonrası ölçüm.
// Kullanım: KO_HESAP=varuna KO_SIFRE=<şifre> node scripts/boldUzun.mjs [dakika=12] [--json dosya]
import fs from 'node:fs';
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';
const arg = process.argv.slice(2); const ji = arg.indexOf('--json'); const JSON_DOSYA = ji >= 0 ? arg.splice(ji, 2)[1] : null;
const DAKIKA = Number(arg[0] ?? 12);
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160)));
await sunucuyaBaglan(s); await bekle(2000);
// Karakter son kayıtlı konumda başlar: canavar bölgesine ışınla, canavarlar gelene kadar bekle
await s.evaluate(() => window.ke.sunucuIsinla(222, 268)); for (let i = 0; i < 30 && !(await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))); i++) await bekle(500);
const cdp = await e.ctx.newCDPSession(s); await cdp.send('Performance.enable');
const ornek = async (etiket, fps) => {
  await cdp.send('HeapProfiler.collectGarbage'); await bekle(300);
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const k = await s.evaluate(() => { const ke = window.ke; let n = 0; ke.sahne.traverse(() => n++); const i = ke.cizici.info; return { geometri: i.memory.geometries, doku: i.memory.textures, sahneNesne: n, canavar: ke.canavarlar.length, diger: ke.digerOyuncular.length, efekt: ke.efektSayisi(), kutu: ke.kutular?.length ?? 0, seviye: ke.oyuncu.seviye }; });
  const r = { etiket, yiginMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), dugum: m.Nodes, dinleyici: m.JSEventListeners, ...k, fps };
  console.log(JSON.stringify(r)); return r;
};
const sonuc = [await ornek('baslangic', null)];
const SAVAS = `(() => { let son = -9999; return (t) => { const o = ke.oyuncu; if (o.olu) { ke.hud.yenidenDog?.(); return; } if (!o.hedef || o.hedef.olu) { const c = ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, b) => a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum))[0]; if (c) { o.hedef = c; if (c.konum.distanceTo(o.konum) > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); } } o.saldiriyor = !!o.hedef; if (t - son > 2000) { son = t; o.mana = o.enCokMana; ke.beceriKullan(205001); } }; })()`;
const KOS = `(() => { const o = ke.oyuncu; const bas = { x: 222, y: 268 }; let aci = 0, son = -9999; return (t) => { if (t - son > 1800) { son = t; aci += 1.1; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 14, bas.y + Math.sin(aci) * 14); } }; })()`;
for (let d = 1; d <= DAKIKA; d++) {
  const f1 = await s.evaluate(olcEnjekte, [40, SAVAS]);
  await s.evaluate(() => { window.ke.oyuncu.saldiriyor = false; window.ke.oyuncu.hedef = null; if (window.ke.oyuncu.olu) window.ke.hud.yenidenDog?.(); window.ke.sunucuIsinla(222, 268); }); await bekle(1500);
  const f2 = await s.evaluate(olcEnjekte, [10, KOS]);
  await s.evaluate(() => { window.ke.oyuncu.yuruHedef = null; });
  for (let i = 0; i < 3; i++) { await s.evaluate(() => window.ke.arayuz().ac('envanter', true)); await bekle(400); await s.evaluate(() => window.ke.arayuz().ac('envanter', false)); await bekle(300); }
  for (let i = 0; i < 2; i++) { await s.evaluate(() => void window.ke.arayuz().genel.ac('re_minimap')); await bekle(500); await s.evaluate(() => window.ke.arayuz().genel.kapat('re_minimap')); await bekle(400); }
  await bekle(3000);
  sonuc.push(await ornek(`dk${d}`, { savasFps: f1.fps, savasP99: f1.p99, savasEnUzun: f1.enUzun, kosuFps: f2.fps, kosuP99: f2.p99 }));
}
const ilk = sonuc[1], son = sonuc[sonuc.length - 1];
console.log('ÖZET yığın MB:', sonuc.map((x) => x.yiginMB).join(' → '), '| düğüm', ilk.dugum, '→', son.dugum, '| dinleyici', ilk.dinleyici, '→', son.dinleyici, '| geometri', ilk.geometri, '→', son.geometri, '| doku', ilk.doku, '→', son.doku, '| sahne nesne', ilk.sahneNesne, '→', son.sahneNesne);
console.log('hatalar', JSON.stringify(hatalar.slice(0, 5)));
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), sonuc, hatalar }, null, 1));
await e.kapat();
