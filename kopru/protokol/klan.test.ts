import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { KLAN_KURMA_ILETI, klanAtIstegi, klanDavetCevabi, klanDavetIstegi, klanHataIletisi, klanKurIstegi, klanKurmaPaketi, klanPaketi, pelerinCevabi } from './klan.ts';

test('klan kurma isteği ve cevapları', () => {
  assert.deepEqual([...klanKurIstegi('Ab')], [1, 2, 0, 65, 98]);
  const basari = new PaketYazici().u8(1).u8(1).u16(7).u16(3).yazi('Ab').u8(5).u8(0).u32(1500000).baytlar();
  assert.deepEqual(klanKurmaPaketi(basari), { kod: 1, id: 7, klanNo: 3, ad: 'Ab', derece: 5, altin: 1500000 });
  assert.deepEqual(klanKurmaPaketi(Uint8Array.of(1, 2)), { kod: 2 });
  assert.equal(klanKurmaPaketi(Uint8Array.of(2, 1)), null); // başka alt komut (katılma)
  for (let k = 1; k <= 9; k++) assert.ok(KLAN_KURMA_ILETI[k], `kod ${k} iletisi`);
});

test('üyelik istekleri', () => {
  assert.deepEqual([...klanDavetIstegi(7)], [2, 7, 0]);
  assert.deepEqual([...klanDavetCevabi(true, 7, 15002)], [17, 1, 7, 0, 0x9a, 0x3a]);
  assert.deepEqual([...klanAtIstegi('Ab')], [4, 2, 0, 65, 98]);
});

test('üye listesi (çevrimiçi ve çevrimdışı satır) ve klansız cevap', () => {
  const g = new PaketYazici().u8(13).u8(1).u16(0).u16(2).u16(36).yazi('duyuru').u16(2)
    .yazi('Lider').u8(1).u8(0).u8(60).u16(201).u8(1).yazi('').u32(0)
    .yazi('Cirak').u8(5).u8(0).u8(10).u16(102).u8(0).yazi('not').u32(50).baytlar();
  assert.deepEqual(klanPaketi(g), { tur: 'liste', liste: { azami: 36, uyeler: [{ ad: 'Lider', gorev: 1, seviye: 60, sinif: 201, cevrimici: true, saat: 0 }, { ad: 'Cirak', gorev: 5, seviye: 10, sinif: 102, cevrimici: false, saat: 50 }] } });
  assert.deepEqual(klanPaketi(Uint8Array.of(13, 2)), { tur: 'liste', liste: null });
});

test('davet, katılma, ayrılma, görev, devir ve retler', () => {
  assert.deepEqual(klanPaketi(new PaketYazici().u8(17).u8(1).u16(7).u16(3).yazi('Ab').baytlar()), { tur: 'davet', davetci: 7, klanNo: 3, klanAdi: 'Ab' });
  const katil = new PaketYazici().u8(2).u8(1).u16(9).u16(3).u8(5).u8(1).u16(0).u16(0xffff).u8(1).u8(2).u8(3).u8(0).i16(0).yazi('Ab').u8(4).u8(0).baytlar();
  assert.deepEqual(klanPaketi(katil), { tur: 'katildi', id: 9, klanNo: 3, gorev: 5, ad: 'Ab', derece: 4, pelerinNo: -1, pelerinRengi: 0x010203 });
  assert.deepEqual(klanPaketi(new PaketYazici().u8(3).u8(1).u16(9).u16(0).u8(0).baytlar()), { tur: 'ayrildi', id: 9 });
  assert.deepEqual(klanPaketi(new PaketYazici().u8(16).u8(1).u16(9).u16(0).u8(0).baytlar()), { tur: 'gorev', id: 9, klanNo: 0, gorev: 0 });
  assert.deepEqual(klanPaketi(Uint8Array.of(5, 1)), { tur: 'dagitildi' });
  assert.deepEqual(klanPaketi(new PaketYazici().u8(79).yazi('A').yazi('B').baytlar()), { tur: 'devredildi', eski: 'A', yeni: 'B' });
  assert.deepEqual(klanPaketi(Uint8Array.of(63, 3)), { tur: 'hata', alt: 63, kod: 3 });
  assert.deepEqual(klanPaketi(Uint8Array.of(2, 11)), { tur: 'hata', alt: 2, kod: 11 });
  assert.equal(klanPaketi(Uint8Array.of(39, 2, 65, 98)), null); // çevrimiçi bildirimi
  assert.equal(klanHataIletisi(2, 5), 'This user is already in a clan. ');
  assert.equal(klanHataIletisi(4, 5), 'This user is not in the clan. ');
});

test('pelerin değişimi: üyelere klan güncellemesi (36), lidere WIZ_CAPE', () => {
  const uye = (pelerin: number) => new PaketYazici().u8(36).u16(3).u8(2).u16(pelerin).u8(192).u8(32).u8(16).u8(0).baytlar();
  assert.deepEqual(klanPaketi(uye(102)), { tur: 'pelerin', klanNo: 3, pelerinNo: 102, pelerinRengi: 0xc02010 });
  assert.equal(klanPaketi(uye(0xffff))?.tur === 'pelerin' && (klanPaketi(uye(0xffff)) as { pelerinNo: number }).pelerinNo, -1);
  assert.equal(klanPaketi(Uint8Array.of(36)), null); // ittifakta rolü olmayan klan: gövdesiz
  const lider = new PaketYazici().u16(1).u16(0).u16(3).u16(30).u8(1).u8(2).u8(3).u8(0).baytlar();
  assert.deepEqual(pelerinCevabi(lider), { tur: 'pelerin', klanNo: 3, pelerinNo: 30, pelerinRengi: 0x010203 });
  assert.equal(pelerinCevabi(new PaketYazici().i16(-6).baytlar()), null); // ret kodu
});
