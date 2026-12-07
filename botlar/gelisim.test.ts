import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAT_SIRASI, skillAgaci, terfiGerekli } from './gelisim.ts';

test('gelişim: skill ağacı seviye sınırı, terfi şartı, stat sırası', () => {
  assert.equal(skillAgaci([20, 0, 0, 0, 0, 0, 0, 0, 0], 12), 5);
  assert.equal(skillAgaci([20, 0, 0, 0, 0, 12, 0, 0, 0], 12), 6);
  assert.equal(skillAgaci([1, 0, 0, 0, 0, 12, 12, 12, 0], 12), 0);
  assert.ok(terfiGerekli(101, 10, 3000));
  assert.ok(!terfiGerekli(101, 9, 9999) && !terfiGerekli(101, 10, 2999) && !terfiGerekli(205, 30, 9999));
  for (const s of Object.values(STAT_SIRASI)) assert.ok(s.length === 3 && s.every((n) => n >= 1 && n <= 5));
});
