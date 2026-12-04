// Saf denetim testi (veritabanı gerekmez).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { degisimDenetle } from './degisim-duzenle.ts';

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
