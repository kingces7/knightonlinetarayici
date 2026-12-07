import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PaketYazici } from './ikili.ts';
import { pusPaketi } from './pus.ts';

test('Power Up Store listesi ve kategorileri; başka XSafe iletisi yok sayılır', () => {
  const urunler = new PaketYazici().u8(0xa8).u32(1).u32(101).u32(508013318).u32(0).u8(6).u32(1).u8(0).baytlar();
  assert.deepEqual(pusPaketi(urunler), { urunler: [{ kimlik: 101, no: 508013318, kategori: 6, adet: 1 }] });
  const ad = new TextEncoder().encode('Ekipman');
  const kategoriler = new Uint8Array([...new PaketYazici().u8(0xd6).u32(1).u32(6).u16(ad.length).baytlar(), ...ad, 1]);
  assert.deepEqual(pusPaketi(kategoriler), { kategoriler: [{ kimlik: 6, ad: 'Ekipman', acik: true }] });
  assert.equal(pusPaketi(new Uint8Array([0xa7, 1, 2])), null);
  assert.equal(pusPaketi(new Uint8Array()), null);
});
