import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PaketYazici } from './ikili.ts';
import { pusPaketi, pusSatinAlIstegi } from './pus.ts';

test('Power Up Store listesi ve kategorileri; başka XSafe iletisi yok sayılır', () => {
  const urunler = new PaketYazici().u8(0xa8).u32(1).u32(71).u32(489500000).u32(30).u8(5).u32(500).u8(1).baytlar();
  assert.deepEqual(pusPaketi(urunler), { urunler: [{ kimlik: 71, no: 489500000, kategori: 5, adet: 500, fiyat: 30, tl: true }] });
  const ad = new TextEncoder().encode('Ekipman');
  const kategoriler = new Uint8Array([...new PaketYazici().u8(0xd6).u32(1).u32(6).u16(ad.length).baytlar(), ...ad, 1]);
  assert.deepEqual(pusPaketi(kategoriler), { kategoriler: [{ kimlik: 6, ad: 'Ekipman', acik: true }] });
  assert.equal(pusPaketi(new Uint8Array([0xb5, 1, 2])), null);
  assert.equal(pusPaketi(new Uint8Array()), null);
});

test('Power Up Store bakiyesi ve satın alma isteği', () => {
  for (const tur of [0xa7, 0xa9, 0xb9]) assert.deepEqual(pusPaketi(new PaketYazici().u8(tur).u32(1500).u32(40).baytlar()), { cash: 1500, tl: 40 });
  assert.equal(pusPaketi(new Uint8Array([0xa9, 1, 2])), null);
  assert.deepEqual([...pusSatinAlIstegi(101)], [0xa8, 1, 101, 0, 0, 0, 1]);
});
