// Arazi köşegeni: yükseklik işlevi çizilen üçgenlerle aynı olmalı ve orijinaldeki gibi dama düzeninde dönmeli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { araziYuksekligi, karoUcgenleri } from '../../client/src/dunya/yukseklik.ts';

const n = 4, b = 4;
const h = Float32Array.from({ length: n * n }, (_, i) => (i * 7919) % 13); // düzlem olmayan örnek

test('köşegen orijinaldeki gibi: çift karoda (0,0)-(1,1), tek karoda (1,0)-(0,1)', () => {
  const orta = (ix: number, iz: number) => araziYuksekligi(h, n, b, (ix + 0.5) * b, (iz + 0.5) * b);
  assert.equal(orta(0, 0), (h[0] + h[n + 1]) / 2);
  assert.equal(orta(0, 1), (h[n + 1] + h[2]) / 2);
});

test('yükseklik, çizilen üçgenlerin yüzeyiyle aynı; üçgen normali yukarı bakar', () => {
  for (let ix = 0; ix < n - 1; ix++) for (let iz = 0; iz < n - 1; iz++) {
    const u = karoUcgenleri(n, ix, iz);
    for (const t of [0, 3]) {
      const [p, q, r] = [0, 1, 2].map((k) => ({ x: Math.floor(u[t + k] / n) * b, z: (u[t + k] % n) * b, y: h[u[t + k]] }));
      // sahne z = -KO z: normalin y bileşeni artı olmalı
      assert.ok((-(q.z - p.z)) * (r.x - p.x) - (q.x - p.x) * (-(r.z - p.z)) > 0, `karo ${ix},${iz} ters yüz`);
      for (const [wp, wq] of [[0.2, 0.3], [0.6, 0.2], [0.1, 0.8]]) {
        const wr = 1 - wp - wq, al = (k: 'x' | 'y' | 'z') => p[k] * wp + q[k] * wq + r[k] * wr;
        assert.ok(Math.abs(araziYuksekligi(h, n, b, al('x'), al('z')) - al('y')) < 1e-4, `karo ${ix},${iz} üçgen ${t / 3}`);
      }
    }
  }
});
