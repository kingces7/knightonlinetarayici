import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { mektupGonderIstegi, mektupListesiIstegi, mektupPaketi, mektupSilIstegi } from './mektup.ts';

test('mektup istekleri', () => {
  assert.deepEqual([...mektupListesiIstegi(false)], [6, 2]);
  assert.deepEqual([...mektupGonderIstegi('Ab', 'k', 'm')], [6, 6, 2, 65, 98, 1, 107, 1, 1, 109]);
  assert.deepEqual([...mektupSilIstegi([7, 8])], [6, 7, 2, 7, 0, 0, 0, 8, 0, 0, 0]);
  assert.equal(mektupSilIstegi([1, 2, 3, 4, 5, 6])[2], 5);
});

test('liste: yazılı ve eşyalı satır, boş liste, hata', () => {
  const g = new PaketYazici().u8(6).u8(2).u8(1).u8(0)
    .u32(11).u8(1).yazi('Konu', false).yazi('Biri', false).u8(1).u32(20261205).u16(7)
    .u32(12).u8(1).yazi('Hediye', false).yazi('Sistem', false).u8(2).u32(389010000).u16(5).u32(100).u32(20261201).u16(0xfffe).baytlar();
  assert.deepEqual(mektupPaketi(g), { tur: 'liste', eski: false, liste: [
    { no: 11, konu: 'Konu', gonderen: 'Biri', tarih: 20261205, kalanGun: 7, esya: null },
    { no: 12, konu: 'Hediye', gonderen: 'Sistem', tarih: 20261201, kalanGun: -2, esya: { no: 389010000, adet: 5, altin: 100 } },
  ] });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 3, 1, 0)), { tur: 'liste', eski: true, liste: [] });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 2, 0xff)), { tur: 'liste', eski: false, liste: null });
});

test('okuma, gönderme, eşya, silme, sayı cevapları', () => {
  assert.deepEqual(mektupPaketi(new PaketYazici().u8(6).u8(5).u8(1).u32(11).yazi('selam', false).baytlar()), { tur: 'metin', no: 11, metin: 'selam' });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 5, 0)), { tur: 'metin', no: null, metin: null });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 6, 0xfd)), { tur: 'gonderildi', sonuc: -3 });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 4, 0xfb)), { tur: 'esya', sonuc: -5 });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 7, 1, 11, 0, 0, 0)), { tur: 'silindi', nolar: [11] });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 7, 0xfd)), { tur: 'silindi', nolar: null });
  assert.deepEqual(mektupPaketi(Uint8Array.of(6, 1, 3)), { tur: 'sayi', adet: 3 });
  assert.equal(mektupPaketi(Uint8Array.of(1, 1)), null); // pazar (STORE_OPEN)
});
