// node --test oyun/yazitipi.test.ts — küçültülmüş yazı tipi ve sekme simgesi (kaynak dosyalar yoksa atlanır).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { altKume, harfEslemesi, tablolar, woff2, KAYNAK } from './yazitipi.ts';
import { exeSimgesi, KAYNAK as EXE } from './simge.ts';

test('yazı tipi: Latin/Türkçe çizimleri bayt bayt aynı, Korece yok, WOFF2 başlığı tutarlı', { skip: !fs.existsSync(KAYNAK) && 'oyun klasörü yok' }, () => {
  const ttf = fs.readFileSync(KAYNAK), asil = tablolar(ttf), kucuk = altKume(ttf);
  const eski = harfEslemesi(asil.get('cmap')!), yeni = harfEslemesi(kucuk.get('cmap')!);
  const cizim = (t: Map<string, Buffer>, g: number) => t.get('glyf')!.subarray(t.get('loca')!.readUInt32BE(g * 4), t.get('loca')!.readUInt32BE(g * 4 + 4));
  for (const c of 'AaZz09 []()çÇöÖüÜ') {
    const g = eski(c.charCodeAt(0));
    assert.equal(yeni(c.charCodeAt(0)), g, c);
    if (g) assert.deepEqual(cizim(kucuk, g).subarray(0, cizim(asil, g).length), cizim(asil, g), c);
  }
  assert.ok(eski(0xac00) && !yeni(0xac00), 'Korece (가) kalmamalı');
  assert.ok(!yeni(0x131), 'geniş ı kalmamalı (yedek tipten gelir)');
  const w = woff2(kucuk);
  assert.equal(w.toString('latin1', 0, 4), 'wOF2');
  assert.equal(w.readUInt32BE(8), w.length);
  assert.ok(w.length < 100_000, `beklenenden büyük: ${w.length}`);
  // sıkıştırılmış akış, dizindeki tabloların toplam boyuna açılır
  let o = 48, toplam = 0;
  for (let i = 0; i < w.readUInt16BE(12); i++) {
    if ((w[o++] & 63) === 63) o += 4;
    let v = 0; do v = v * 128 + (w[o] & 127); while (w[o++] & 128);
    toplam += v;
  }
  assert.equal(zlib.brotliDecompressSync(w.subarray(o, o + w.readUInt32BE(20))).length, toplam);
});

test('sekme simgesi: 16 ve 32 piksel, kayıtların gösterdiği veri dosyanın içinde', { skip: !fs.existsSync(EXE) && 'USKO klasörü yok' }, () => {
  const ico = exeSimgesi(fs.readFileSync(EXE));
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 2);
  assert.deepEqual([ico[6], ico[22]].sort((a, b) => a - b), [16, 32]);
  for (const i of [0, 1]) assert.ok(ico.readUInt32LE(6 + 16 * i + 12) + ico.readUInt32LE(6 + 16 * i + 8) <= ico.length);
});
