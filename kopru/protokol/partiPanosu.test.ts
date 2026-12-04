// Paketler sunucu koduna (PartyHandler.cpp) göre elle kurulur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PaketYazici } from './ikili.ts';
import { panoCikIstegi, panoKaydolIstegi, panoListeIstegi, panoListesi, panoUyeAraIstegi } from './partiPanosu.ts';

/** SendPartyBBSNeeded çıktısının kurulumu: başlık, kayıtlar, 12 baytlık dolgular, kuyruk. */
function cevap(sayfa: number, adet: number, kayitlar: [string, number, number, boolean, string, number, number][], toplamSayfa: number): Uint8Array {
  const y = new PaketYazici().u8(0).u8(0x0b).u8(1).u16(sayfa).u16(adet);
  for (const [ad, sinif, seviye, lider, mesaj, bolge, uye] of kayitlar) y.u8(2).u8(0).yazi(ad).u16(sinif).u16(0).i16(seviye).u8(lider ? 3 : 2).yazi(mesaj, false).u8(bolge).u8(uye);
  for (let i = adet; i < 22; i++) y.ham(new Uint8Array(12));
  return y.u16(sayfa).i32(toplamSayfa).baytlar();
}

test('istekler sunucunun okuma sırasıyla kurulur', () => {
  assert.deepEqual([...panoListeIstegi(1, { durum: 3, seviye: 2, bolge: 21 })], [0, 0x0b, 1, 0, 3, 21, 2]);
  assert.deepEqual([...panoKaydolIstegi('hi')], [0, 1, 2, 0x68, 0x69]);
  assert.deepEqual([...panoUyeAraIstegi([1, 4], 'hi')], [0, 4, 9, 0, 0, 0, 2, 0, 0x68, 0x69]);
  assert.deepEqual([...panoCikIstegi()], [0, 2]);
});

test('liste: tek oyuncu ve lider kaydı, dolgu atlanır', () => {
  const l = panoListesi(cevap(0, 2, [['Aaa', 108, 70, false, 'lf party', 21, 0], ['Bbb', 0b1010, 83, true, 'priest pls', 71, 3]], 2));
  assert.deepEqual(l, { sayfa: 0, toplamSayfa: 2, kayitlar: [
    { ad: 'Aaa', sinif: 108, seviye: 70, lider: false, mesaj: 'lf party', bolge: 21, uyeSayisi: 0 },
    { ad: 'Bbb', sinif: 0, seviye: 83, lider: true, mesaj: 'priest pls', bolge: 71, uyeSayisi: 3, arananSiniflar: [2, 4] },
  ] });
});

test('liste: boş pano ve dolu sayfa (adet 22, 21 kayıt)', () => {
  assert.deepEqual(panoListesi(cevap(0, 0, [], 0)), { sayfa: 0, toplamSayfa: 0, kayitlar: [] });
  const dolu = panoListesi(cevap(0, 22, Array.from({ length: 21 }, (_, i) => [`K${i}`, 101, 10, false, 'x', 21, 0]), 2));
  assert.equal(dolu?.kayitlar.length, 21);
});

test('liste olmayan paketler yok sayılır', () => {
  assert.equal(panoListesi(new PaketYazici().u8(0).u8(1).u8(1).ham(new Uint8Array(200)).baytlar()), null); // kaydol onayı
  assert.equal(panoListesi(Uint8Array.of(0, 3, 0)), null); // sayfa sınırı hatası
  assert.equal(panoListesi(cevap(0, 0, [], 0).map((b, i) => (i === 0 ? 2 : b))), null); // Dungeon Defence
});
