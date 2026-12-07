import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaGoreTopla, aramaBicimi, AYRIK, ayrikAdi, birlestirme, okMu, ortalama, paylastir, yuzdeOku, yuzdeYaz } from '../../client/src/ganimet/hesap.ts';

test('birini ver: toplam oran ve ağırlık olarak girdi sayıları', () => {
  assert.deepEqual(birlestirme([200, 100]), { oran: 300, adetler: [2, 1], paylar: [200, 100] });
  assert.deepEqual(birlestirme([100, 100, 100]), { oran: 300, adetler: [1, 1, 1], paylar: [100, 100, 100] });
  assert.deepEqual(birlestirme([333, 667]).paylar, [333, 667]);
  assert.deepEqual(birlestirme([8000, 8000]), { oran: 10000, adetler: [1, 1], paylar: [5000, 5000] }); // %100'ü geçemez
  const kucuk = birlestirme([1, 9999]); // en çok 200 girdi: çok küçük pay en az 1/200 olur
  assert.deepEqual([kucuk.adetler, kucuk.paylar], [[1, 199], [50, 9950]]);
  for (const o of [[250, 125, 5, 3000], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 9000]]) {
    const b = birlestirme(o);
    assert.ok(b.adetler.every((a) => a >= 1) && b.adetler.reduce((t, a) => t + a, 0) <= 200, JSON.stringify(b));
  }
  assert.ok(okMu(391010000) && !okMu(379006000) && !okMu(392010000));
});

test('aynı adlı canavarlar alt alta, sıra korunur', () => {
  const l = ['Harpy', 'Raven Harpy', 'harpy ', 'Worm', 'Raven Harpy'].map((ad, sid) => ({ ad, sid }));
  assert.deepEqual(adaGoreTopla(l).map((c) => c.sid), [0, 2, 1, 4, 3]);
});

test('canavar araması: boşluk, büyük harf ve İ/ı fark etmez', () => {
  assert.equal(aramaBicimi(' Lizard Man '), aramaBicimi('lizardman'));
  assert.equal(aramaBicimi('İMP'), 'imp');
  assert.equal(aramaBicimi('lızard'), 'lizard');
});

test('ganimet yüzde okuma/yazma ve ortalama', () => {
  assert.equal(yuzdeOku('2,5'), 250);
  assert.equal(yuzdeOku('100'), 10000);
  assert.equal(yuzdeOku('0.01'), 1);
  assert.equal(yuzdeOku('0'), 0);
  for (const kotu of ['', 'a', '-1', '101', '0.001']) assert.equal(yuzdeOku(kotu), null, kotu);
  assert.equal(yuzdeYaz(250), '2,5');
  assert.equal(ortalama(1000), 'ortalama 10 kesimde bir');
  assert.equal(ortalama(2500, 50), 'ortalama 200 kesimde bir');
  assert.equal(ortalama(3500), 'ortalama 2,9 kesimde bir');
  assert.equal(ortalama(0), 'hiç düşmez');
});

test('gruptan ayırma: oran adetlerle orantılı bölünür, toplam korunur; kopyanın adından asıl grup okunur', () => {
  assert.deepEqual(paylastir(1000, [3, 1]), [750, 250]);
  assert.deepEqual(paylastir(100, [1, 1, 1]), [34, 33, 33]);
  assert.equal(paylastir(2, [1, 1, 1]), null);
  assert.deepEqual(paylastir(5, [100, 1, 1]), [3, 1, 1]); // küçük paylar en az 0,01
  for (const [oran, adetler] of [[100, Array<number>(40).fill(1)], [41, [55, 1, 1, 1]], [3, [200, 1, 1]]] as const) {
    const p = paylastir(oran, [...adetler])!;
    assert.ok(p.every((x) => x >= 1) && p.reduce((a, b) => a + b, 0) === oran, JSON.stringify(p));
  }
  for (const ad of ['FP SETS', '', 'x'.repeat(80)]) {
    const k = ayrikAdi(20002, ad);
    assert.ok(k.length <= 60 && AYRIK.exec(k)?.[1] === "20002", k);
  }
  assert.equal(ayrikAdi(20002, 'FP SETS').replace(AYRIK, ''), 'FP SETS');
});
