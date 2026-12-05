import { test } from 'node:test';
import assert from 'node:assert/strict';
import { npcUyarilari, saldirdigiUluslar } from './npc-saldiri.ts';

const hera = { tur: 21, grup: 3, act: 7, arama: 14 }; // 2026-12-05 öncesi Hera

test('saldırma kuralı', () => {
  assert.deepEqual(saldirdigiUluslar(hera, 1, false), ['Karus', 'El Morad']);
  assert.deepEqual(saldirdigiUluslar({ ...hera, grup: 1 }, 1, false), ['El Morad'], 'karşı ulus');
  assert.deepEqual(saldirdigiUluslar({ ...hera, grup: 2 }, 2, false), ['Karus']);
  for (const [ad, n, bolge, dost] of [['Moradon', hera, 21, false], ['dost NPC bölgesi', hera, 11, true], ['grup 0', { ...hera, grup: 0 }, 1, false],
    ['pasif', { ...hera, act: 1 }, 1, false], ['muhafız', { ...hera, tur: 11 }, 1, false], ['arama 0', { ...hera, arama: 0 }, 1, false]] as const)
    assert.deepEqual(saldirdigiUluslar(n, bolge, dost), [], ad);
});

test('uyarılar yalnız eklenen/taşınan saldırgan NPC için', () => {
  const sorgu = (sql: string) => (sql.includes('ZONE_INFO1098') ? [['0']] : [['13001', 'Hera', '21', '3', '7', '14'], ['22301', 'Charon', '21', '3', '1', '14']]);
  const u = npcUyarilari([{ islem: 'ekle', sid: 13001, x: 5, z: 6 }, { islem: 'tasi', sid: 22301, x: 1, z: 1 }, { islem: 'sil', sid: 13001 }], 1, sorgu);
  assert.deepEqual(u, ['"Hera" (5,6) bu bölgede Karus ve El Morad oyuncularına saldırır.']);
  assert.deepEqual(npcUyarilari([{ islem: 'sil', sid: 1 }], 1, () => assert.fail('sorgu yapılmamalı')), []);
});
