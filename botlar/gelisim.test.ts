import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAT_SIRASI, siradakiStat, skillAgaci, terfiGerekli } from './gelisim.ts';

test('gelişim: skill ağacı seviye sınırı, terfi şartı, stat sırası', () => {
  assert.equal(skillAgaci([20, 0, 0, 0, 0, 0, 0, 0, 0], 12), 5);
  assert.equal(skillAgaci([20, 0, 0, 0, 0, 12, 0, 0, 0], 12), 6);
  assert.equal(skillAgaci([1, 0, 0, 0, 0, 12, 12, 12, 0], 12), 0);
  assert.ok(terfiGerekli(101, 10, 3000));
  assert.ok(!terfiGerekli(101, 9, 9999) && !terfiGerekli(101, 10, 2999) && !terfiGerekli(205, 30, 9999));
  for (const s of Object.values(STAT_SIRASI)) assert.ok(s.length === 3 && s.every((n) => n >= 1 && n <= 5));
});

test('stat: Mage/Priest önce başlangıç silahının şartını doldurur, sonra sıraya döner', () => {
  assert.equal(siradakiStat(3, [50, 50, 70, 80, 60], 0), 5);
  assert.equal(siradakiStat(3, [50, 50, 70, 80, 68], 0), STAT_SIRASI[3][0]);
  assert.equal(siradakiStat(4, [60, 60, 60, 70, 50], 1), 4);
  assert.equal(siradakiStat(1, [65, 65, 60, 50, 50], 2), STAT_SIRASI[1][2]);
});

test('int yolundaki Priest puanı int\'e verir, str yolu str\'ye', () => {
  const d = [60, 60, 60, 80, 50];
  assert.deepEqual([0, 1, 2].map((n) => siradakiStat(4, d, n, 'int')), [4, 4, 2]);
  assert.deepEqual([0, 1, 2].map((n) => siradakiStat(4, d, n)), [1, 1, 2]);
});
