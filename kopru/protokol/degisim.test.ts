import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { degisimListesiIstegi, degisimPaketi, degisimUygulaIstegi } from './degisim.ts';

const k = { no: 3, istenen: 389010000, istenenAdet: 5, verilen: 389016000, verilenAdet: 1 };

test('değişim istekleri', () => {
  assert.deepEqual([...degisimListesiIstegi()], [1]);
  assert.deepEqual(degisimUygulaIstegi(0x2102, k), new PaketYazici().u8(2).u16(0x2102).u32(3).u32(389010000).u16(5).u32(389016000).u16(1).baytlar());
  assert.equal(degisimUygulaIstegi(1, k).length, 19);
});

test('liste ve sonuç cevapları', () => {
  const g = new PaketYazici().u8(1).u16(1).u32(3).u32(389010000).u16(5).u32(389016000).u16(1).baytlar();
  assert.deepEqual(degisimPaketi(g), { tur: 'liste', kayitlar: [k] });
  assert.deepEqual(degisimPaketi(Uint8Array.of(1, 0, 0)), { tur: 'liste', kayitlar: [] });
  assert.deepEqual(degisimPaketi(Uint8Array.of(2, 4, 3, 0, 0, 0)), { tur: 'sonuc', sonuc: 4, no: 3 });
  assert.equal(degisimPaketi(Uint8Array.of(9)), null);
});
