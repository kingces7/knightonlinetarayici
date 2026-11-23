// bold — efekt başına GPU geometri/tampon artışı (önce ısıtma turu, sonra her efekt 3 kez). Hangi efekt sızdırıyor?
import fs from 'node:fs';
import path from 'node:path';
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const klasor = path.resolve(import.meta.dirname, '../../donusturulmus/web/efekt/fx');
const idler = fs.readdirSync(klasor).filter((f) => /^\d+\.json$/.test(f)).map((f) => Number(f.replace('.json', ''))).sort((a, b) => a - b);
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon'); await bekle(3000);
await s.evaluate(() => { const gl = document.querySelector('canvas#oyun').getContext('webgl2'); window.__gl = { buf: 0, bufSil: 0 }; const sar = (a, k) => { const o = gl[a].bind(gl); gl[a] = (...x) => { window.__gl[k]++; return o(...x); }; }; sar('createBuffer', 'buf'); sar('deleteBuffer', 'bufSil'); });
const bitir = async () => { for (let i = 0; i < 60; i++) { await bekle(100); if (!(await s.evaluate(() => window.ke.efektler.aktif.length))) break; } await bekle(200); };
const oyna = (id) => s.evaluate((id) => window.ke.efektler.oynat(id, window.ke.oyuncu.grup, { sure: 1.2 }), id);
for (const id of idler) { await oyna(id); await bitir(); } // ısıtma
const bilgi = await s.evaluate(() => Object.fromEntries([...window.ke.efektler.onbellek.entries()].map(([k]) => [k, 1])) && 1).catch(() => 1);
for (const id of idler) {
  const a = await s.evaluate(() => ({ g: window.ke.cizici.info.memory.geometries, b: window.__gl.buf - window.__gl.bufSil }));
  for (let i = 0; i < 3; i++) { await oyna(id); await bitir(); }
  const b = await s.evaluate(() => ({ g: window.ke.cizici.info.memory.geometries, b: window.__gl.buf - window.__gl.bufSil }));
  const v = JSON.parse(fs.readFileSync(path.join(klasor, `${id}.json`), 'utf8'));
  const tur = (v.parcalar ?? []).map((p) => p.tur ?? p.tip ?? p.kind ?? '?').join(',');
  if (b.g !== a.g || b.b !== a.b) console.log(`efekt ${id}: 3 oynatımda net geometri +${b.g - a.g}, tampon +${b.b - a.b}  | parça türleri: ${tur}  | anahtarlar: ${Object.keys(v.parcalar?.[0] ?? {}).slice(0, 12).join(',')}`);
}
console.log('bitti');
await e.kapat();
