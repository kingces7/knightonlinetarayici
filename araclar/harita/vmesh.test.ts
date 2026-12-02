import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { vmeshOku } from './vmesh.ts';

test('vmeshOku: gerçek .n3vmesh (fx paketi) beklenen sayıları verir', () => {
  const od = new OyunDosyalari();
  const yol = 'fx\\object\\baba_ga10_collision.n3vmesh';
  const veri = od.oku(yol);
  const b = vmeshOku(veri, yol);
  od.kapat();
  assert.equal(b.ad, 'collision');
  assert.equal(b.koseSayisi, 108);
  assert.equal(b.dizinSayisi, 0);
  assert.equal(b.ucgenSayisi, 36);
  assert.equal(b.okunmusBayt, veri.length);
});

test('vmeshOku: paketteki bütün .n3vmesh dosyaları baytı tam tüketir', () => {
  const od = new OyunDosyalari();
  const liste = od.listele('.n3vmesh');
  assert.ok(liste.length > 0);
  for (const y of liste) {
    const veri = od.oku(y);
    assert.equal(vmeshOku(veri, y).okunmusBayt, veri.length, y);
  }
  od.kapat();
});

test('vmeshOku: dizinli ağda üçgen sayısı dizin/3', () => {
  const ad = 'test';
  const buf = new ArrayBuffer(4 + ad.length + 4 + 3 * 12 + 4 + 3 * 2);
  const view = new DataView(buf);
  let o = 0;
  view.setInt32(o, ad.length, true); o += 4;
  new Uint8Array(buf).set(new TextEncoder().encode(ad), o); o += ad.length;
  view.setInt32(o, 3, true); o += 4 + 3 * 12;
  view.setInt32(o, 3, true); o += 4 + 3 * 2;
  const b = vmeshOku(new Uint8Array(buf), 'test');
  assert.deepEqual([b.ad, b.koseSayisi, b.dizinSayisi, b.ucgenSayisi, b.okunmusBayt], ['test', 3, 3, 1, o]);
});
