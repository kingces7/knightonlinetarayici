import { test } from 'node:test';
import assert from 'node:assert/strict';
import { takasSql } from './takas-listesi.ts';

test('takas listesi SQL: yalnız tam sayılar, 1000\'lik parçalar, boş kümede yazma yok', () => {
  assert.throws(() => takasSql([]), /değiştirilmedi/);
  assert.throws(() => takasSql([0, NaN, 1.5]), /değiştirilmedi/);
  const sql = takasSql(Array.from({ length: 1001 }, (_, i) => 900000001 + i).concat(900000001, '1); DROP TABLE x' as unknown as number));
  assert.equal(sql.match(/INSERT INTO #e/g)?.length, 2);
  assert.equal(sql.match(/\(900000001\)/g)?.length, 1);
  assert.doesNotMatch(sql, /DROP/);
  assert.match(sql, /INSERT INTO dbo\.KE_TAKAS_SURELI[^;]*KE_PUS_EKIPMAN/, 'süreli takas yalnız mağaza ekipmanına');
});
