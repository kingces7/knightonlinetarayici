import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { KLAN_KURMA_ILETI, klanKurIstegi, klanKurmaPaketi } from './klan.ts';

test('klan kurma isteği ve cevapları', () => {
  assert.deepEqual([...klanKurIstegi('Ab')], [1, 2, 0, 65, 98]);
  const basari = new PaketYazici().u8(1).u8(1).u16(7).u16(3).yazi('Ab').u8(5).u8(0).u32(1500000).baytlar();
  assert.deepEqual(klanKurmaPaketi(basari), { kod: 1, id: 7, klanNo: 3, ad: 'Ab', altin: 1500000 });
  assert.deepEqual(klanKurmaPaketi(Uint8Array.of(1, 2)), { kod: 2 });
  assert.equal(klanKurmaPaketi(Uint8Array.of(2, 1)), null); // başka alt komut (katılma)
  for (let k = 1; k <= 9; k++) assert.ok(KLAN_KURMA_ILETI[k], `kod ${k} iletisi`);
});
