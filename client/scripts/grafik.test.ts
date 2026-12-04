// node --test client/scripts/grafik.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Texture } from 'three';
import { grafik, grafikAyari, grafikDegisince, grafikDuzeyi, suzme } from '../src/oyun/grafik.ts';

const doku = () => ({ anisotropy: 1, needsUpdate: false }) as unknown as Texture & { needsUpdate: boolean };

test('varsayılan yüksek; düşük sınırlar uygulanır ve geri alınır', () => {
  assert.equal(grafikDuzeyi(), 'yuksek');
  const karo = doku(), nesne = doku();
  suzme(karo, 'arazi', 4); suzme(nesne, 'nesne', 8);
  assert.deepEqual([karo.anisotropy, nesne.anisotropy], [4, 8]);

  let cagri = 0; grafikDegisince(() => cagri++);
  assert.equal(grafikAyari('dusuk'), true); // kenar yumuşatma açılışta kuruldu: yeniden yükleme gerekir
  assert.deepEqual([karo.anisotropy, nesne.anisotropy, karo.needsUpdate, grafik().cozunurluk, cagri], [2, 4, true, 0.75, 1]);
  const sonradan = doku(); suzme(sonradan, 'arazi', 8); assert.equal(sonradan.anisotropy, 2);

  assert.equal(grafikAyari('yuksek'), false);
  assert.deepEqual([karo.anisotropy, nesne.anisotropy, sonradan.anisotropy, grafik().cozunurluk], [4, 8, 8, 1]);
});
