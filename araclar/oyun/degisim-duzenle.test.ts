// Saf denetim testi (veritabanı gerekmez).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { degisimDenetle, dongu } from './degisim-duzenle.ts';

// 1 ve 3 yığılmaz, 2 yığılır, 900000000 özel (Coin), 9 yok
const yigin = (no: number) => new Map([[1, 0], [2, 1], [3, 0], [900000000, 2]]).get(no);
const temel = { istenen: 1, istenenAdet: 10, verilen: 2, verilenAdet: 9999 };
const d = (ek: object) => () => degisimDenetle({ ...temel, ...ek }, yigin);

test('geçerli değişim', () => {
  assert.deepEqual(d({ fazla: 'alan' })(), temel, 'fazla alan atılır');
});

test('reddedilenler', () => {
  assert.throws(d({ istenen: 9 }), /veritabanında yok/);
  assert.throws(d({ verilen: 900000000 }), /özel kayıt/);
  assert.throws(d({ verilen: 1, verilenAdet: 1 }), /aynı eşya/);
  assert.throws(d({ istenenAdet: 29 }), /yığılmayan/);
  assert.throws(d({ verilenAdet: 10000 }), /adedi/);
  assert.throws(d({ istenenAdet: 0 }), /adedi/);
  assert.throws(d({ istenen: 1.5 }), /tam sayı/);
  assert.throws(d({ istenen: '1' }), /tam sayı/);
  assert.throws(() => degisimDenetle(null, yigin), /tam sayı/);
});

test('döngü: kazançlı olan bulunur, kazançsızın kazancı 1, döngü yoksa null', () => {
  const s = (istenen: number, istenenAdet: number, verilen: number, verilenAdet: number) => ({ istenen, istenenAdet, verilen, verilenAdet });
  assert.equal(dongu([], s(1, 1, 2, 2)), null);
  assert.equal(dongu([s(1, 1, 2, 2), s(2, 1, 3, 1)], s(4, 1, 1, 9)), null);
  assert.deepEqual(dongu([s(1, 1, 2, 2)], s(2, 1, 1, 1)), { yol: [2, 1, 2], kazanc: 2 }, '1A→2B + 1B→1A: sınırsız eşya');
  assert.equal(dongu([s(1, 1, 2, 1)], s(2, 1, 1, 1))!.kazanc, 1);
  assert.ok(dongu([s(1, 3, 2, 1)], s(2, 1, 1, 2))!.kazanc < 1, 'zararına dönüş');
  assert.ok(Math.abs(dongu([s(1, 1, 2, 3)], s(2, 3, 1, 1))!.kazanc - 1) < 1e-9, 'yuvarlama kazanç sayılmaz');
  // uzun döngü ve iki yoldan en kazançlısı
  const d = dongu([s(1, 1, 2, 1), s(2, 1, 3, 1), s(1, 1, 3, 5)], s(3, 4, 1, 1))!;
  assert.deepEqual(d.yol, [3, 1, 3]);
  assert.ok(Math.abs(d.kazanc - 5 / 4) < 1e-9);
});
