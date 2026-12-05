// Yeniden doğma taşları: hangi nesne olayları taş sayılır, tıklama kutusu, sunucu cevabı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error araclar'da three yok; client'ın kopyası yüklenir, testte tipsiz (any) kalması yeterli
import * as THREE from '../../client/node_modules/three/build/three.module.js';
import { dogusTaslari, tiklananTas, tasCevabi } from '../../client/src/oyun/dogusTasi.ts';

const olay = (indeks: number, x: number, z: number, ek: object = {}) => ({ indeks, tur: 0, durum: 1, npc: 0, x, y: 0, z, ...ek });
const kutu = (x: number, z: number) => new THREE.Box3(new THREE.Vector3(x - 1, 0, z - 1), new THREE.Vector3(x + 1, 4, z + 1));

test('taş süzme ve tıklama kutusu', () => {
  const taslar = dogusTaslari([olay(102, 100, 200), olay(5, 0, 0, { tur: 5 }), olay(1001, 0, 0, { npc: 7 }), olay(103, 500, 500)], [kutu(92, -200)]);
  assert.deepEqual(taslar.map((t) => t.indeks), [102, 103]);
  assert.equal(taslar[0]!.kutu.max.x, 93); // 8 m ötedeki model kutusu
  assert.deepEqual([taslar[0]!.konum.x, taslar[0]!.konum.y], [92, 200]); // 5 m'den uzak model: menzil modele göre
  assert.deepEqual([taslar[1]!.konum.x, taslar[1]!.konum.y], [500, 500]);
  assert.equal(taslar[1]!.kutu.max.x, 502.5); // model yok: noktanın çevresi
  const isin = new THREE.Ray(new THREE.Vector3(92, 2, -150), new THREE.Vector3(0, 0, -1));
  assert.equal(tiklananTas(taslar, isin)?.indeks, 102);
});

test('sunucu cevabı', () => {
  assert.equal(tasCevabi(new Uint8Array([0, 1])), 'Successfully designated a re-spawn point. ');
  assert.equal(tasCevabi(new Uint8Array([0, 0])), 'Failed designating re-spawn point. ');
  assert.equal(tasCevabi(new Uint8Array([5, 0])), null);
});
