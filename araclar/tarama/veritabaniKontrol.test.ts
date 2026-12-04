import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sqlSorgu } from './sql.ts';
import { grupYok, kirliBosluk } from './veritabaniKontrol.ts';

let atla: string | false = false;
try { sqlSorgu('SELECT 1 FROM MAKE_ITEM_GROUP_RANDOM WHERE 1 = 0'); } catch { atla = 'veritabanı yok'; }

test('grupYok: RANDOM ya da MAKE_ITEM_GROUP\'taki kod eksik sayılmaz, ikisinde de olmayan sayılır', { skip: atla }, () => {
  const random = sqlSorgu('SELECT TOP 1 GroupNo FROM MAKE_ITEM_GROUP_RANDOM WHERE ItemID <> 0')[0][0];
  const normal = sqlSorgu('SELECT TOP 1 iItemGroupNum FROM MAKE_ITEM_GROUP')[0][0];
  const eksik = sqlSorgu(`SELECT v.kod FROM (VALUES (${Number(random)}), (${Number(normal)}), (-1)) v(kod) WHERE ${grupYok('v.kod')}`).map((r) => r[0]);
  assert.deepEqual(eksik, ['-1']);
});

test('kirliBosluk: sondaki ve baştaki boşluk, sekme, NBSP yakalanır; temiz ad yakalanmaz', { skip: atla }, () => {
  const kirli = sqlSorgu(`SELECT v.no FROM (VALUES (1, 'a '), (2, ' a'), (3, 'a' + CHAR(9)), (4, 'a' + CHAR(160) + 'b'), (5, 'a b'), (6, '')) v(no, ad) WHERE ${kirliBosluk('v.ad')} ORDER BY v.no`).map((r) => r[0]);
  assert.deepEqual(kirli, ['1', '2', '3', '4']);
});
