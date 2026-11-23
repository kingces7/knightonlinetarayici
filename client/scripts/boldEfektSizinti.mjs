// bold — efekt (skill/halka/şerit) GPU sızıntısı: mevcut bütün efektleri 3 tur oynatır; 1. tur önbelleği ısıtır, 2.-3. turlar arası NET artış sızıntıdır.
// Çevrimdışı mod (hesap gerekmez). Kullanım: node scripts/boldEfektSizinti.mjs [harita]
import fs from 'node:fs';
import path from 'node:path';
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const klasor = path.resolve(import.meta.dirname, '../../donusturulmus/web/efekt/fx');
const idler = fs.readdirSync(klasor).filter((f) => /^\d+\.json$/.test(f)).map((f) => Number(f.replace('.json', ''))).sort((a, b) => a - b);
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, process.argv[2] ?? '14th_oldmoradon');
await bekle(3000);
await s.evaluate(() => { const gl = document.querySelector('canvas#oyun').getContext('webgl2'); window.__gl = { tex: 0, texSil: 0, buf: 0, bufSil: 0 }; const sar = (a, k) => { const o = gl[a].bind(gl); gl[a] = (...x) => { window.__gl[k]++; return o(...x); }; }; sar('createTexture', 'tex'); sar('deleteTexture', 'texSil'); sar('createBuffer', 'buf'); sar('deleteBuffer', 'bufSil'); });
const snap = () => s.evaluate(() => { const m = window.ke.cizici.info.memory; let n = 0; window.ke.sahne.traverse(() => n++); return { g: m.geometries, d: m.textures, sahne: n, tex: window.__gl.tex, texSil: window.__gl.texSil, buf: window.__gl.buf, bufSil: window.__gl.bufSil }; });
const sonuc = []; let once = await snap(); const calindi = new Set();
for (let tur = 1; tur <= 3; tur++) {
  for (const id of idler) {
    const ok = await s.evaluate(async (id) => { const ke = window.ke; ke.oyuncu.model?.oynat?.('bekle'); return await ke.efektler.oynat(id, ke.oyuncu.grup, { sure: 1.2 }); }, id);
    if (ok) calindi.add(id);
    for (let i = 0; i < 60; i++) { await bekle(100); if (!(await s.evaluate(() => window.ke.efektler.aktif.length))) break; }
  }
  await bekle(500); const x = await snap();
  sonuc.push({ tur, geometri: x.g - once.g, doku: x.d - once.d, sahneNesne: x.sahne - once.sahne, glDoku: `${x.tex - once.tex}/${x.texSil - once.texSil}`, glTampon: `${x.buf - once.buf}/${x.bufSil - once.bufSil}` }); once = x;
}
console.log('çalan efekt:', calindi.size, '/', idler.length, '(id:', [...calindi].join(','), ')');
for (const r of sonuc) console.log(`tur ${r.tur}: net geometri ${r.geometri >= 0 ? '+' : ''}${r.geometri}, net doku ${r.doku >= 0 ? '+' : ''}${r.doku}, sahne nesne ${r.sahneNesne >= 0 ? '+' : ''}${r.sahneNesne} | GL oluşan/silinen doku ${r.glDoku}, tampon ${r.glTampon}`);
await e.kapat();
