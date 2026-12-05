import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ustalikTablosu } from './ustalik.ts';

test('ustalık tablosu: anahtar ulus*100+meslek, boş çift atlanır, Coin para olur', () => {
  const t = ustalikTablosu([['2', '3', '60', 'Drake', '330310014', '1', '379044000', '50', '900000000', '1000', '0', '0']]);
  assert.deepEqual(t, { 203: { seviye: 60, npc: 'Drake', esyalar: [{ no: 330310014, adet: 1 }, { no: 379044000, adet: 50 }], para: 1000 } });
});

test('aynı ulus/meslek iki kez gelirse hata (sessizce ezilmez)', () => {
  assert.throws(() => ustalikTablosu([['1', '1', '60', 'a'], ['1', '1', '60', 'b']]));
});
