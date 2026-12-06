import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaGoreTopla, aramaBicimi, ortalama, yuzdeOku, yuzdeYaz } from '../../client/src/ganimet/hesap.ts';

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
