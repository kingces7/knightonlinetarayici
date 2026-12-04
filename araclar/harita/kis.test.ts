import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Shape } from '../model/n3.ts';
import { kisPlani } from './kis.ts';

const n = (ad: string, x: number, z: number, carpismaAdi = ''): Shape => ({ ad, konum: [x, 0, z], donus: [0, 0, 0, 1], olcek: [1, 1, 1], parcalar: [], carpismaAdi } as unknown as Shape);

test('kış planı: aynı nesne kalır, yerinde değişen alınır, tür karşılığı uygulanır, yer bitkisi gizlenir, yapılar çiftlenmez', () => {
  const asil = [n('obj_house', 0, 0), n('obj_treeA', 10, 0), n('obj_treeA', 20, 0), n('obj_grass_a', 30, 0), n('obj_grass_b', 40, 0, 'v.n3vmesh'), n('obj_mora_wall01', 50, 0), n('obj_mora_fence', 60, 0)];
  const kar = [n('obj_house', 0, 0), n('obj_tree_br', 10.5, 0), n('obj_snowman', 100, 0), n('obj_mora_castl_wal', 200, 0), n('obj_tree_br', 50, 0)];
  const p = kisPlani(asil, kar, 6);
  assert.equal(p.degisen.has(0), false, 'bina aynen');
  assert.equal(p.degisen.get(1)!.ad, 'obj_tree_br', 'aynı yerde kış ağacı');
  assert.deepEqual([p.degisen.get(2)!.ad, p.degisen.get(2)!.konum], ['obj_tree_br', [20, 0, 0]], 'karşılığı yok: türün kış hâli, kendi yerinde');
  assert.equal(p.degisen.get(3), null, 'duvarsız yer bitkisi gizlenir');
  assert.equal(p.degisen.has(4), false, 'duvarlı bitki gizlenmez');
  assert.equal(p.degisen.has(5), false, 'duvar yapıdır, değişmez');
  assert.equal(p.degisen.has(6), false, 'sonradan eklenen (adet dışı) değişmez');
  assert.deepEqual(p.susler.map((s) => s.ad), ['obj_snowman'], 'yapı süs olarak eklenmez');
});
