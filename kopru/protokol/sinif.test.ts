import { test } from 'node:test';
import assert from 'node:assert/strict';
import { altinDegisti, sinifDegisti, ulusPuaniDegisti } from './sinif.ts';

test('terfi (gerçek sunucu örneği 06 cd00 0200): El Morad novice savaşçı 205, kimlik 2', () => {
  assert.deepEqual(sinifDegisti(Uint8Array.from([6, 0xcd, 0, 2, 0])), { alt: 6, sinif: 205, id: 2 });
});
test('skill sıfırlama cevabı: başarıda Coin ve boş skill puanı; "puan yok" yalnız sonuç', () => {
  assert.deepEqual(sinifDegisti(Uint8Array.from([4, 1, 0xa0, 0x86, 1, 0, 62])), { alt: 4, sonuc: 1, altin: 100000, skillPuani: 62 });
  assert.deepEqual(sinifDegisti(Uint8Array.from([4, 2, 10, 0, 0, 0])), { alt: 4, sonuc: 2 });
  assert.deepEqual(sinifDegisti(Uint8Array.from([4, 0, 0x39, 0x30, 0, 0])), { alt: 4, sonuc: 0, fiyat: 12345 }); // Coin yetmedi: istenen ücret
});
test('stat sıfırlama cevabı, pencere açma ve fiyat', () => {
  const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));
  // 3, 1, Coin 100000, str 60 sta 60 dex 70 int 50 cha 50, can 500, mana 300, vuruş 200, ağırlık 3000, puan 127
  assert.deepEqual(sinifDegisti(bayt('0301' + 'a0860100' + '3c003c00460032003200' + 'f401' + '2c01' + 'c800' + 'b80b0000' + '7f00')), { alt: 3, sonuc: 1, altin: 100000, stat: { str: 60, sta: 60, dex: 70, int: 50, cha: 50 }, enCokCan: 500, enCokMana: 300, azamiAgirlik: 3000, puan: 127 });
  assert.deepEqual(sinifDegisti(bayt('030400000000')), { alt: 3, sonuc: 4 });
  assert.deepEqual(sinifDegisti(bayt('01')), { alt: 1 });
  assert.deepEqual(sinifDegisti(bayt('05' + '39300000')), { alt: 5, fiyat: 12345 });
});
test('Noah değişimi (örnek 02 b80b0000 edab0000): 3000 harcandı, kalan 44013', () => {
  assert.deepEqual(altinDegisti(Uint8Array.from([2, 0xb8, 0x0b, 0, 0, 0xed, 0xab, 0, 0])), { tur: 2, degisim: 3000, toplam: 44013 });
});

test('National Point değişimi (UserLoyaltySystem.cpp): alt 1 puan ve aylık; alt 2 (Manner) yok sayılır', () => {
  const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));
  assert.deepEqual(ulusPuaniDegisti(bayt('01f4010000' + '2c010000' + '0'.repeat(16))), { puan: 500, aylik: 300 });
  assert.equal(ulusPuaniDegisti(bayt('02f4010000')), null);
});
