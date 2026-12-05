import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alinabilirAdet, alisToplami, magazaCevabi, satinAlmaIstegi, satisIstegi, vergiliTutar } from './magaza.ts';

const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

test('gerçek sunucu: alım, satım ve hata cevapları', () => {
  assert.deepEqual(magazaCevabi(bayt('0181b700003f00000000')), { basarili: true, altin: 46977, fiyat: 63 });
  assert.deepEqual(magazaCevabi(bayt('018cb700000b00000000')), { basarili: true, altin: 46988, fiyat: 11 });
  assert.deepEqual(magazaCevabi(bayt('0001')), { basarili: false, hata: 1 });
});

test('istekler: alım = 8 + 9 bayt / eşya, satım = 8 + 7 bayt / eşya', () => {
  assert.equal(satinAlmaIstegi(253000, 8347, [{ no: 389010000, yuva: 3, adet: 1, sayfa: 0, sira: 0 }]).length, 1 + 4 + 2 + 1 + 9);
  assert.equal(satisIstegi(253000, 8347, [{ no: 389010000, yuva: 3, adet: 1 }]).length, 1 + 4 + 2 + 1 + 7);
});

test('bölge vergisi: sunucu formülü (10 = vergisiz) ve paranın yettiği adet', () => {
  assert.equal(vergiliTutar(1005, 10, 1), 1005);
  assert.equal(vergiliTutar(1005, 0, 1), 905); // 1005 - floor(100,5)
  assert.equal(vergiliTutar(1005, 20, 1), 1105);
  assert.equal(vergiliTutar(1005, 13, 1), 1035); // %3
  assert.equal(vergiliTutar(1005, 21, 1), 1005); // tarife aralık dışı
  assert.equal(vergiliTutar(1000, 0, 379068000), 1000); // vergisiz eşya
  assert.equal(alisToplami(5, 100, true, 20, 1), 550);  // tek satır
  assert.equal(alisToplami(5, 100, false, 20, 1), 500); // 100 ayrı alış: floor(0,5) = 0
  assert.equal(alinabilirAdet(1000, 100, true, 20, 1), 9);
  assert.equal(alinabilirAdet(950, 100, true, 0, 1), 9);   // 10 tanesi 900 eder ama sunucu vergisiz 1000'i de ister
  assert.equal(alinabilirAdet(950, 100, false, 0, 1), 10); // tek tek: son alışta 140 kalır
  assert.equal(alinabilirAdet(1000, 100, false, 20, 1), 9);
  assert.equal(alinabilirAdet(99, 100, false, 0, 1), 0);
});
