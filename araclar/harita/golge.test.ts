import { test } from 'node:test';
import assert from 'node:assert/strict';
import { golgePaketle, tltOku } from './golge.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';

test('gölge paketi: dizin karoyu atlas sırasına bağlar, atlas satırları korunur', () => {
  const renk = (v: number) => new Uint16Array(1024).fill(v);
  const p = golgePaketle([{ x: 1, z: 2, renk: renk(0x000a) }, { x: 3, z: 0, renk: renk(0xdd98) }], 8);
  assert.deepEqual([p.kolon, p.satir], [2, 1]);
  const dizin = new Uint16Array(p.bin.buffer, p.bin.byteOffset, 64);
  assert.equal(dizin[2 * 8 + 1], 1); assert.equal(dizin[0 * 8 + 3], 2); assert.equal(dizin.filter(Boolean).length, 2);
  const atlas = new Uint16Array(p.bin.buffer, p.bin.byteOffset + 128, (p.bin.length - 128) / 2);
  assert.equal(atlas.length, 64 * 32); assert.equal(atlas[0], 0x000a); assert.equal(atlas[32], 0xdd98); assert.equal(atlas[31 * 64 + 63], 0xdd98);
});

let od: OyunDosyalari | null = null;
try { const o = new OyunDosyalari(); od = o.var('Zones/14th_oldmoradon.tlt') ? o : null; } catch { od = null; }

test('14th_oldmoradon.tlt: bütün gölge dokuları okunur ve komşular kesintisiz birleşir', { skip: !od && 'oyun dosyaları yok' }, () => {
  const g = tltOku(od!.oku('Zones/14th_oldmoradon.tlt'), 128);
  assert.equal(g.length, 533);
  assert.equal(new Set(g.map((x) => `${x.x},${x.z}`)).size, 533);
  assert.ok(g.every((x) => x.x >= 0 && x.x < 32 && x.z >= 0 && x.z < 32));
  // 16 m'lik hücre okuması: yan yana iki dokunun ortak kenarı (1 px içeride) neredeyse aynı olmalı (yanlış okumada fark 10'un üstünde)
  const alfa = (r: Uint16Array, i: number) => (r[i] & 15) * 17;
  const m = new Map(g.map((x) => [`${x.x},${x.z}`, x.renk]));
  let fark = 0, n = 0;
  for (const x of g) {
    const sag = m.get(`${x.x + 1},${x.z}`);
    if (sag) for (let y = 1; y < 31; y++) { fark += Math.abs(alfa(x.renk, y * 32 + 31) - alfa(sag, y * 32 + 1)); n++; }
  }
  assert.ok(n > 1000 && fark / n < 5, `dikiş farkı ${(fark / n).toFixed(1)}`);
  assert.equal(g.reduce((m, x) => x.renk.reduce((a, v) => Math.max(a, v & 15), m), 0), 8); // en koyu yer 8/15
  assert.ok(g.every((x) => x.renk.every((v) => v >> 4 === 0)), 'Moradon dokuları siyah');
});

test('elmo2004.tlt: renkli ışık lekeleri korunur (sarımsı: kırmızı ve yeşil maviden yüksek)', { skip: !od && 'oyun dosyaları yok' }, () => {
  const g = tltOku(od!.oku('Zones/elmo2004.tlt'), 512);
  const sicak = g.flatMap((x) => [...x.renk]).filter((v) => (v >> 12) === 13 && ((v >> 8) & 15) >= 12 && ((v >> 4) & 15) === 9);
  assert.ok(sicak.length > 1000, `sarı texel ${sicak.length}`);
});
