import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { alisKurIstegi, alisListeIstegi, alisSatIstegi, pazarAlIstegi, pazarCikarIstegi, pazarEkleIstegi, pazarKurIstegi, pazarPaketi, pazarYenilenecekler } from './pazar.ts';

const E = 389010000;

test('pazar istekleri', () => {
  assert.deepEqual([...pazarEkleIstegi(20, 3, E, 5, 1000)], [0xb5, 3, ...new PaketYazici().u32(E).u16(5).u32(1000).baytlar(), 20, 3, 0, 0]);
  assert.deepEqual([...pazarAlIstegi(3, E, 2, 20)], [6, ...new PaketYazici().u32(E).u16(2).baytlar(), 3, 20]);
  assert.deepEqual([...pazarCikarIstegi(3)], [4, 3]);
  assert.deepEqual([...pazarKurIstegi('ab')], [7, 2, 0, 97, 98]);
});

test('pazar kurma cevapları', () => {
  assert.deepEqual(pazarPaketi(Uint8Array.of(1, 30, 0)), { tur: 'ac', kod: 30 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(1, 0xfe, 0xff)), { tur: 'ac', kod: -2 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(2, 7, 1)), { tur: 'kapandi', kimlik: 263 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(3, 0, 0, 1, 2)), { tur: 'ekle', basarili: false });
  assert.deepEqual(pazarPaketi(Uint8Array.of(4, 1, 0, 5)), { tur: 'cikar', yuva: 5 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(4, 0xfd, 0xff)), { tur: 'cikar', yuva: null });
  const esyalar = [E, ...Array<number>(11).fill(0)];
  const y = new PaketYazici().u8(7).u16(1).yazi('Ucuz').u16(300).u8(0);
  for (const e of esyalar) y.u32(e);
  assert.deepEqual(pazarPaketi(y.baytlar()), { tur: 'kuruldu', mesaj: 'Ucuz', kimlik: 300, premium: false, esyalar });
});

test('pazar alışveriş cevapları ve tabela', () => {
  const y = new PaketYazici().u8(5).u16(1).u16(300).u32(E).u16(5).u16(1).u32(1000).u32(0);
  for (let i = 1; i < 12; i++) y.u32(0).u16(0).u16(0).u32(0).u32(0);
  for (let i = 0; i < 12; i++) y.u8(0);
  const liste = pazarPaketi(y.baytlar());
  assert.deepEqual(liste, { tur: 'liste', kimlik: 300, yuvalar: [{ no: E, adet: 5, dayanim: 1, fiyat: 1000, kc: false }, ...Array<null>(11).fill(null)] });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(5).i16(-7).yazi('ali', false).baytlar()), { tur: 'dolu', bakan: 'ali' });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(6).u16(1).u32(E).u16(3).u8(2).u8(20).baytlar()), { tur: 'al', basarili: true, kalan: 3, yuva: 2 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(6, 0xee, 0xff)), { tur: 'al', basarili: false, yuva: 0, kalan: 0 });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(9).u32(E).yazi('veli').baytlar()), { tur: 'satildi', no: E, alici: 'veli' });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(0x31).u8(1).u16(300).u8(0).u8(0).u32(E).u32(0).u32(0).u32(0).baytlar()), { tur: 'tabela', kimlik: 300, durum: 0, premium: false, esyalar: [E, 0, 0, 0] });
  assert.equal(pazarPaketi(Uint8Array.of(0x31, 4)), null);
  assert.deepEqual(pazarYenilenecekler(new PaketYazici().u8(1).u16(2).u16(300).u8(0).u8(0).u16(7).u8(0).u8(0).baytlar()), [300, 7]);
  assert.deepEqual(pazarYenilenecekler(new PaketYazici().u8(2).u16(300).u8(1).u8(0).u8(3).baytlar()), [300]);
});

test('alış pazarı istek ve cevapları', () => {
  assert.deepEqual([...alisKurIstegi([{ no: E, adet: 10, fiyat: 500 }])], [0x22, 1, ...new PaketYazici().u32(E).u16(10).u32(500).baytlar()]);
  assert.deepEqual([...alisListeIstegi(300)], [0x23, 44, 1]);
  assert.deepEqual([...alisSatIstegi(5, 2, 300)], [0x24, 5, 2, 44, 1]);
  assert.deepEqual(pazarPaketi(Uint8Array.of(0x21, 1, 0)), { tur: 'alisAc', kod: 1 });
  assert.deepEqual(pazarPaketi(Uint8Array.of(0x22, 1)), { tur: 'alisKuruldu' });
  const y = new PaketYazici().u8(0x23).u8(1).u16(300).u32(E).u16(10).u16(1).u32(500);
  for (let i = 1; i < 12; i++) y.u32(0).u16(0).u16(0).u32(0);
  assert.deepEqual(pazarPaketi(y.baytlar()), { tur: 'alisListe', kimlik: 300, yuvalar: [{ no: E, adet: 10, dayanim: 1, fiyat: 500 }, ...Array<null>(11).fill(null)] });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(0x25).u8(1).u8(2).u16(7).u8(5).u16(3).baytlar()), { tur: 'alisSattim', yuva: 2, kalan: 7, cantaYuvasi: 5, cantaKalan: 3 });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(0x26).u8(2).u16(0).yazi('veli').baytlar()), { tur: 'alisAldim', yuva: 2, satici: 'veli' });
  assert.deepEqual(pazarPaketi(Uint8Array.of(0x27, 44, 1)), { tur: 'kapandi', kimlik: 300 });
  assert.deepEqual(pazarPaketi(new PaketYazici().u8(0x28).u16(300).u32(E).u32(0).u32(0).u32(0).baytlar()), { tur: 'tabela', kimlik: 300, durum: 1, premium: false, esyalar: [E, 0, 0, 0] });
  assert.deepEqual(pazarPaketi(Uint8Array.of(29, 1, 0)), { tur: 'alisBakilanKapandi' });
  assert.equal(pazarPaketi(Uint8Array.of(0x24, 1)), null);
});
