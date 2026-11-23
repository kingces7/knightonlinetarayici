// bold — GPU kaynak sızıntısı teşhisi (savaş): renderer.info.memory büyümesi + aynı kaynağın tekrar tekrar yüklenmesi (resource timing) + doku/geometri kaynak tipi.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldSizinti.mjs [sure_sn=90]
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';
const SURE = Number(process.argv[2] ?? 90);
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
await sunucuyaBaglan(s); await bekle(2000);
await s.evaluate(() => window.ke.sunucuIsinla(222, 268)); for (let i = 0; i < 30 && !(await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))); i++) await bekle(500);
await s.evaluate(() => {
  // WebGL düzeyinde sayaç: oluşturulan/silinen doku ve tampon
  const gl = document.querySelector('canvas#oyun').getContext('webgl2'); window.__gl = { tex: 0, texSil: 0, buf: 0, bufSil: 0, vao: 0 };
  const sar = (ad, k) => { const o = gl[ad].bind(gl); gl[ad] = (...a) => { window.__gl[k]++; return o(...a); }; };
  sar('createTexture', 'tex'); sar('deleteTexture', 'texSil'); sar('createBuffer', 'buf'); sar('deleteBuffer', 'bufSil'); sar('createVertexArray', 'vao');
  performance.clearResourceTimings();
});
const once = await s.evaluate(() => ({ ...window.ke.cizici.info.memory }));
const SAVAS = `(() => { let son = -9999; return (t) => { const o = ke.oyuncu; if (o.olu) { ke.hud.yenidenDog?.(); return; } if (!o.hedef || o.hedef.olu) { const c = ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, b) => a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum))[0]; if (c) { o.hedef = c; if (c.konum.distanceTo(o.konum) > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); } } o.saldiriyor = !!o.hedef; if (t - son > 2000) { son = t; o.mana = o.enCokMana; ke.beceriKullan(205001); } }; })()`;
const snap = () => s.evaluate(() => ({ g: window.ke.cizici.info.memory.geometries, d: window.ke.cizici.info.memory.textures, tex: window.__gl.tex, texSil: window.__gl.texSil }));
const dilimler = [await snap()];
for (let i = 0; i < 3; i++) { await s.evaluate(olcEnjekte, [SURE / 3, SAVAS]); dilimler.push(await snap()); }
console.log('dilim (her ' + Math.round(SURE / 3) + ' sn): net geometri/doku artışı =', dilimler.slice(1).map((x, i) => `${x.g - dilimler[i].g}/${x.d - dilimler[i].d}`).join('  '), '| oluşturulan/silinen doku =', dilimler.slice(1).map((x, i) => `${x.tex - dilimler[i].tex}/${x.texSil - dilimler[i].texSil}`).join('  '));
const r = await s.evaluate(() => {
  const m = window.ke.cizici.info.memory; const k = performance.getEntriesByType('resource'); const say = {};
  for (const x of k) { const u = x.name.replace(/^.*\/\/[^/]+/, '').replace(/\?.*$/, ''); say[u] = (say[u] ?? 0) + 1; }
  const tekrar = Object.entries(say).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 12);
  return { sonra: { geometri: m.geometries, doku: m.textures }, gl: window.__gl, yeniIstek: k.length, tekrarYuklenen: tekrar, canavar: window.ke.canavarlar.length, ornekIstek: k.slice(0, 6).map((x) => x.name.replace(/^.*\/\/[^/]+/, '')) };
});
console.log('önce', JSON.stringify(once), 'sonra', JSON.stringify(r.sonra));
console.log('WebGL: oluşturulan doku', r.gl.tex, 'silinen', r.gl.texSil, '| tampon', r.gl.buf, 'silinen', r.gl.bufSil, '| VAO', r.gl.vao);
console.log('yeni ağ isteği', r.yeniIstek, '| tekrar yüklenen:', JSON.stringify(r.tekrarYuklenen), '| örnek:', JSON.stringify(r.ornekIstek));
await e.kapat();
