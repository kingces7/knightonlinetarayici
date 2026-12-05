import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESYA_YONU, esyaTasimaCevabi, esyaTasimaIstegi } from './envanter.ts';

const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

test('taşıma isteği: 1 + yön + u32 eşya + kaynak + hedef (8 bayt)', () => {
  const b = esyaTasimaIstegi(ESYA_YONU.YUVADAN_CANTAYA, 120110001, 6, 3);
  assert.deepEqual([...b.slice(0, 2), ...b.slice(6)], [1, 2, 6, 3]); assert.equal(new DataView(b.buffer, b.byteOffset).getUint32(2, true), 120110001);
  assert.equal(b.length, 8);
});

test('gerçek sunucu: başarılı taşıma cevabı (özet) ve hata', () => {
  const c = esyaTasimaCevabi(bayt('010104004600e40c0000000047003300000000000000000000000000000000000000000000000000000000000000000000000000000000004b07000047003300'));
  assert.deepEqual(c, { basarili: true, hasar: 4, savunma: 70, azamiAgirlik: 3300, azamiCan: 71, azamiMana: 51, statEk: [0, 0, 0, 0, 0], direnc: { ates: 0, buz: 0, simsek: 0, buyu: 0, hastalik: 0, zehir: 0 }, yenileme: false, can: 71, mana: 51 });
  assert.deepEqual(esyaTasimaCevabi(bayt('0100')), { basarili: false });
  // sonuç 2 = yalnız değer yenilemesi; dirençler sırayla ateş, buz, şimşek, büyü, lanet, zehir
  const y = esyaTasimaCevabi(bayt('0102' + '0400' + '4600' + 'e40c0000' + '0000' + '4700' + '3300' + '05000000000000000000' + '0a00' + '1400' + '1e00' + '2800' + '3200' + '3c00' + '00000000' + '00'.repeat(14) + '00000000' + '4700' + '3300'));
  assert.equal(y.yenileme, true); assert.deepEqual(y.statEk, [5, 0, 0, 0, 0]); assert.deepEqual(y.direnc, { ates: 10, buz: 20, simsek: 30, buyu: 40, hastalik: 50, zehir: 60 }); assert.equal(y.mana, 51);
});

import { esyaSilmeCevabi, esyaSilmeIstegi } from './envanter.ts';
test('eşya silme: istek 6 bayt, cevap 1 = başarılı', () => {
  const b = esyaSilmeIstegi(false, 3, 389010000); assert.equal(b.length, 6); assert.deepEqual([...b.slice(0, 2)], [0, 3]);
  assert.equal(esyaSilmeCevabi(Uint8Array.of(1)), true); assert.equal(esyaSilmeCevabi(Uint8Array.of(0)), false);
});

import { esyaAdediDegisti } from './envanter.ts';
test('gerçek sunucu: ok atınca yığın adedi (200 → 199)', () => {
  assert.deepEqual(esyaAdediDegisti(bayt('01000101d0564e17c700000000a00f00000000000000000000')), [{ yuva: 1, no: 391010000, adet: 199, dayanim: 4000, yeni: false }]);
});
test('gerçek sunucu: iksir içince yığın adedi (Potion of soul 9 → 8, çanta yuvası 10)', () => {
  assert.deepEqual(esyaAdediDegisti(bayt('010001' + '0a' + '60f92f17' + '08000000' + '00' + '0100' + '00000000' + '00000000' + '0000')), [{ yuva: 10, no: 389020000, adet: 8, dayanim: 1, yeni: false }]);
  // iki kayıt: ikinci kayıt da doğru hizada okunur (eski çözücü kayıt başına 14 bayt sanıyordu)
  const iki = esyaAdediDegisti(bayt('0200' + '01' + '00' + '50d22f17' + '09000000' + '00' + '0100' + '00000000' + '00000000' + '0000' + '01' + '06' + 'c0e92f17' + '00000000' + '00' + '0000' + '00000000' + '00000000' + '0000'));
  assert.deepEqual(iki, [{ yuva: 0, no: 389010000, adet: 9, dayanim: 1, yeni: false }, { yuva: 6, no: 389016000, adet: 0, dayanim: 0, yeni: false }]);
});
test('yeni eşya bayrağı (mektuptan, ödülden gelen eşya)', () => {
  assert.equal(esyaAdediDegisti(bayt('010001' + '00' + '50d22f17' + '05000000' + '64' + '0100' + '0000000000000000' + '0000'))[0].yeni, true);
});

import { dayanimDegisti, esyaTamirIstegi, esyaTamirCevabi, tamirUcreti } from './envanter.ts';
test('dayanıklılık paketi, tamir isteği/cevabı ve ücret formülü', () => {
  assert.deepEqual(dayanimDegisti(bayt('06e803')), { yuva: 6, dayanim: 1000 });
  assert.deepEqual([...esyaTamirIstegi(1, 6, 0x2001, 120110000)], [1, 6, 0x01, 0x20, ...[...Buffer.from([0, 0, 0, 0])].map((_, i) => Buffer.alloc(4).fill(0) && (120110000 >> (8 * i)) & 255)]);
  assert.deepEqual(esyaTamirCevabi(bayt('01e8030000')), { basarili: true, altin: 1000 });
  assert.equal(tamirUcreti(1000, 8000, 8000), 0);
  assert.ok(tamirUcreti(1000, 8000, 4000) > 0);
  assert.equal(tamirUcreti(1532, 10000, 1000), 220); // Dagger(+5): kendi BuyPrice ve azami dayanıklılığıyla
  assert.equal(tamirUcreti(383, 6000, 1000), 72); // taban Dagger ile aynı eksik farklı ücret
});

import { premiumPaketi, premiumTamirUcreti, satisBoleni } from './envanter.ts';
test('premium tamir ücreti: sunucudaki yüzde ve yuvarlama; WIZ_PREMIUM çözümü', () => {
  assert.equal(premiumTamirUcreti(221, 0, false), 221);
  assert.equal(premiumTamirUcreti(221, 7, false), 110); // Platinum: %50 ödenir
  assert.equal(premiumTamirUcreti(221, 3, false), 176); // Bronze: %20 indirim (176,8 aşağı yuvarlanır)
  assert.equal(premiumTamirUcreti(221, 4, false), 165); // Silver: %25 indirim
  assert.equal(premiumTamirUcreti(221, 7, true), 55); // sonra klan premium'u: 110 → 55
  assert.equal(premiumTamirUcreti(221, 1, false), 221); // tabloda 0
  assert.deepEqual(premiumPaketi(bayt('01' + '02' + '07' + '1800' + '0b' + '0100' + '0b' + '00000000')), { tur: 11 });
  assert.deepEqual(premiumPaketi(bayt('02' + '04' + '10270000' + '0000' + '02')), { klan: true });
  assert.deepEqual(premiumPaketi(bayt('02' + '00' + '00000000' + '0000' + '02')), { klan: false });
  assert.deepEqual(premiumPaketi(bayt('04' + '00' + 'ffff')), {});
});

test('satış böleni: satış yüzdeli premiumda alış / 4, diğerlerinde / 6', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 7, 8, 13].map(satisBoleni), [6, 6, 6, 4, 4, 6, 4, 6, 4]);
});
