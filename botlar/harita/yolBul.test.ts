/**
 * Yol bulma testi: gerçek Moradon verisi (oyundaki Moradon bölge 21 = 14th_oldmoradon, 129×129, 4 m aralık = 512 m).
 * Kullanım (depo kökünden): node --test botlar/harita/yolBul.test.ts
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import { yuzleriAl } from '../../araclar/harita/carpisma-analiz.ts';
import {
  haritaBilgisiYukle, yolBul, yurunebilirMi, dunyaYolBul, dunyaYurunebilir, yukseklikDunya, hucreDunya,
  type HaritaBilgisi,
} from './yolBul.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KLASOR = path.resolve(__dirname, '../../donusturulmus/web/harita/14th_oldmoradon');
const N = 129, BIRIM = 4;

let onbellek: HaritaBilgisi | null = null;
function moradon(): HaritaBilgisi {
  if (onbellek) return onbellek;
  // Canlı carpisma.bin harita düzenlemesi uygulanınca değişir; test özgün .opd yüzlerinden geçici bir dosyayla çalışır.
  const gecici = path.join(os.tmpdir(), `ke-yolbul-${process.pid}.bin`), f = yuzleriAl('14th_oldmoradon', 'opd');
  fs.writeFileSync(gecici, Buffer.from(f.buffer, f.byteOffset, f.byteLength));
  try { onbellek = haritaBilgisiYukle('14th_oldmoradon', gecici, path.join(KLASOR, 'arazi.bin'), N, BIRIM, 2); } finally { fs.rmSync(gecici, { force: true }); }
  return onbellek;
}

describe('ölçek ve koordinatlar', () => {
  test('512 m harita 2 m hücrelerle 256×256 ızgaraya oturur', () => {
    const h = moradon();
    assert.strictEqual(h.genislik, 512);
    assert.strictEqual(h.hucreM, 2);
    assert.strictEqual(h.boyut, 256);
    assert.strictEqual(h.calisanAlanlar.length, 256 * 256);
  });

  test('uzak köşe (400 m) da ızgara içinde: hücre indeksi 200', () => {
    const h = moradon();
    assert.deepStrictEqual(hucreDunya(h, 400, 400), { x: 200, z: 200 });
  });

  test('Moradon doğum noktası (264, 302) yürünebilir', () => {
    assert.ok(dunyaYurunebilir(moradon(), 264, 302));
  });

  test('engel oranı makul (zemin engel sayılmıyor; eski hata tüm haritayı kapatıyordu)', () => {
    const h = moradon();
    let engel = 0;
    for (const c of h.calisanAlanlar) if (c === 0) engel++;
    const oran = engel / h.calisanAlanlar.length;
    assert.ok(oran < 0.25, `engel oranı ${(oran * 100).toFixed(1)}%`);
  });

  test('yükseklik dizilimi x*N+z (arazi.bin ham değerleriyle bilinear örnek karşılaştırması)', () => {
    const h = moradon();
    const ham = new Float32Array(new Uint8Array(fs.readFileSync(path.join(KLASOR, 'arazi.bin')).subarray(0, N * N * 4)).buffer);
    const at = (i: number, j: number) => ham[i * N + j]; // sıra x*N+z
    // Hücre merkezleri (yükseklik hücre değeridir): 1, 3, 5... m
    for (const [x, z] of [[265, 303], [101, 381], [401, 121]]) {
      const fx = x / BIRIM, fz = z / BIRIM, ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
      const a = at(ix, iz) * (1 - ax) + at(ix + 1, iz) * ax;
      const b = at(ix, iz + 1) * (1 - ax) + at(ix + 1, iz + 1) * ax;
      const beklenen = a * (1 - az) + b * az;
      assert.ok(Math.abs(yukseklikDunya(h, x, z) - beklenen) < 1e-3, `(${x},${z}) yükseklik ${yukseklikDunya(h, x, z)} ≠ ${beklenen}`);
    }
  });
});

describe('A* yol bulma', () => {
  test('Moradon (264,302) → (420,180): yol bulunur, uç noktalar doğru', () => {
    const h = moradon();
    const yol = dunyaYolBul(h, { x: 264, z: 302 }, { x: 420, z: 180 });
    assert.ok(yol.length > 0, 'yol bulunmalı');
    const ilk = yol[0], son = yol[yol.length - 1];
    assert.ok(Math.hypot(ilk.x - 264, ilk.z - 302) <= 2 * Math.SQRT2, 'ilk nokta başlangıç hücresinde');
    assert.ok(Math.hypot(son.x - 420, son.z - 180) <= 2 * Math.SQRT2, 'son nokta hedef hücresinde');
  });

  test('yol ardışık hücreler arasında (adım ≤ √2·2 m) ve hepsi yürünebilir', () => {
    const h = moradon();
    const yol = dunyaYolBul(h, { x: 264, z: 302 }, { x: 420, z: 180 });
    for (let i = 0; i < yol.length; i++) {
      assert.ok(dunyaYurunebilir(h, yol[i].x, yol[i].z), `nokta ${i} yürünemez`);
      if (i > 0) assert.ok(Math.hypot(yol[i].x - yol[i - 1].x, yol[i].z - yol[i - 1].z) <= 2 * Math.SQRT2 + 1e-9, `adım ${i} büyük`);
    }
  });

  test('yol en kısa mıdır: uzunluk düz çizgi mesafesine çok yakın (eski hata g=0 ile yol rastgele uzuyordu)', () => {
    const h = moradon();
    const bas = { x: 264, z: 302 }, hed = { x: 420, z: 180 };
    const yol = dunyaYolBul(h, bas, hed);
    let uzunluk = 0, onceki = bas;
    for (const p of yol) { uzunluk += Math.hypot(p.x - onceki.x, p.z - onceki.z); onceki = p; }
    const dogru = Math.hypot(hed.x - bas.x, hed.z - bas.z); // ~198 m
    assert.ok(uzunluk >= dogru * 0.99, `yol ${uzunluk.toFixed(1)} m, düz mesafe ${dogru.toFixed(1)} m`);
    assert.ok(uzunluk <= dogru * 1.08 + 4, `yol ${uzunluk.toFixed(1)} m fazla uzun (düz ${dogru.toFixed(1)} m)`);
  });

  test('yürünemez hücreden başlayan yol boş döner', () => {
    const h = moradon();
    const engel = h.calisanAlanlar.indexOf(0);
    assert.ok(engel >= 0, 'test için bir engel hücresi olmalı');
    const hx = engel % h.boyut, hz = Math.floor(engel / h.boyut);
    assert.deepStrictEqual(yolBul(h, { x: hx, z: hz }, { x: 130, z: 150 }), []);
    assert.strictEqual(yurunebilirMi(h, hx, hz), false);
  });

  test('aynı nokta: tek elemanlı yol', () => {
    const h = moradon();
    const yol = yolBul(h, { x: 132, z: 151 }, { x: 132, z: 151 });
    assert.strictEqual(yol.length, 1);
  });
});
