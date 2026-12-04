import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duyguAnimNo, duyguDegeri, duyguIstegi } from './komut.ts';

test('duygu: istek `u8 4, u32 değer`; değer ↔ animasyon numarası', () => {
  assert.deepEqual([...duyguIstegi(11)], [4, 11, 0, 0, 0]);
  for (const [deger, anim] of [[1, 104], [2, 105], [3, 106], [11, 107], [12, 108], [13, 109]]) { assert.equal(duyguAnimNo(deger), anim); assert.equal(duyguDegeri(anim), deger); }
  assert.equal(duyguAnimNo(14), 0); assert.equal(duyguDegeri(103), 0);
});
