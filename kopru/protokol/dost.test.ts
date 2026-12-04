import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { dostEkleIstegi, dostListesiIstegi, dostPaketi, dostSilIstegi } from './dost.ts';

test('dost istekleri', () => {
  assert.deepEqual([...dostListesiIstegi()], [1]);
  assert.deepEqual([...dostEkleIstegi('ab')], [3, 2, 0, 97, 98]);
  assert.deepEqual([...dostSilIstegi('ab')], [4, 2, 0, 97, 98]);
});

test('dost cevapları: liste, ekleme, silme', () => {
  const liste = new PaketYazici().u8(2).u16(2).yazi('ptah').i16(5).u8(3).yazi('yok').i16(-1).u8(0).baytlar();
  assert.deepEqual(dostPaketi(liste), { alt: 2, dostlar: [{ ad: 'ptah', durum: 3 }, { ad: 'yok', durum: 0 }] });
  assert.deepEqual(dostPaketi(new PaketYazici().u8(2).u16(0).baytlar()), { alt: 2, dostlar: [] });
  assert.deepEqual(dostPaketi(new PaketYazici().u8(3).u8(2).yazi('x').i16(1).u8(1).baytlar()), { alt: 3, sonuc: 2, dost: { ad: 'x', durum: 1 } });
  assert.deepEqual(dostPaketi(new PaketYazici().u8(4).u8(0).yazi('x').i16(-1).u8(0).baytlar()), { alt: 4, sonuc: 0, dost: { ad: 'x', durum: 0 } });
  assert.equal(dostPaketi(Uint8Array.of(9)), null);
});
