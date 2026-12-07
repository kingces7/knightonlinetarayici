import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZORLANMA, Zorlanma, altSeviye, noktaKapasitesi, noktaSec, type AvNoktasi } from './av.ts';

const n = (x: number, seviye: number, adet = 5, bolge = 21): AvNoktasi => ({ bolge, x, z: 0, protoNo: seviye, seviye, adet });

test('av noktası: seviye aralığı, bölge, doluluk, yasak', () => {
  const l = [n(10, 1), n(200, 14), n(20, 30), n(15, 14, 5, 1), n(90, 15)];
  const sec = (seviye: number, doluluk = (_: AvNoktasi) => 0, uygun = (_: AvNoktasi) => true) => noktaSec(l, { bolge: 21, x: 0, z: 0, seviye, uygun, doluluk });
  assert.equal(altSeviye(3), 1); assert.equal(altSeviye(15), 10);
  assert.equal(sec(1)?.seviye, 1);
  assert.equal(sec(15)?.x, 90); // 1 ve 30 aralık dışı, başka bölgedeki sayılmaz; yakın olan
  assert.equal(noktaKapasitesi(l[4]), 3);
  assert.equal(sec(15, (a) => (a.x === 90 ? 3 : 0))?.x, 200); // dolu nokta yerine uzaktaki boş
  assert.equal(sec(15, undefined, (a) => a.x !== 90)?.x, 200);
  assert.equal(sec(50), null);
});

test('zorlanma: 10 dk içinde 3 ölüm ya da art arda 3 kaçırma türü 3 dk yasaklar', () => {
  assert.equal(ZORLANMA.yasakMs, 180_000);
  const z = new Zorlanma();
  assert.equal(z.oldum(7, 0), false);
  assert.equal(z.oldum(7, ZORLANMA.pencereMs + 1), false); // ilk ölüm pencere dışında kaldı
  assert.equal(z.oldum(7, ZORLANMA.pencereMs + 2), false);
  assert.equal(z.oldum(7, ZORLANMA.pencereMs + 3), true);
  assert.ok(z.yasakli(7, ZORLANMA.pencereMs + 4) && z.zorda(ZORLANMA.pencereMs + 4) && !z.yasakli(8));
  assert.ok(!z.yasakli(7, ZORLANMA.pencereMs + 3 + ZORLANMA.yasakMs));
  z.kacirdim(9, 0); z.kacirdim(9, 0); z.oldurdum(9); // arada öldürdü: sayaç sıfırlanır
  assert.equal(z.kacirdim(9, 0), false); assert.equal(z.kacirdim(9, 0), false); assert.equal(z.kacirdim(9, 0), true);
});
