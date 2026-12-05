import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { beceriKayitlari, silahKurali } from './beceriler.ts';

test('1298 animasyon kararları: Piercing balta vuruşu, Priest hazırlık hareketleri', () => {
  const od = new OyunDosyalari();
  try {
    const { satirlar, kayit, duzelt } = beceriKayitlari(od);
    const al = (no: number) => duzelt(kayit(satirlar.find((s) => Number(s[0]) === no)!, null));
    assert.deepEqual([al(102003).okSayisi, al(107515).okSayisi, al(107555).okSayisi], [undefined, 3, 5]);
    for (const no of [101009, 105009, 206009]) { assert.equal(al(no).anim, 114); assert.equal(al(no).vurusAnim, 114); }
    for (const [no, anim] of [[104002, 16], [212007, 16], [111008, 17], [104006, 18], [204005, 17]]) assert.equal(al(no).anim, anim, String(no));
  } finally { od.kapat(); }
});

test('silahKurali: orijinal CheckValidSkillMagic silah şartı', () => {
  assert.equal(silahKurali(1010, 0, 1, 0), 'yakin'); // warrior Stroke
  assert.equal(silahKurali(1020, 7, 2, 0), 'grup:7'); // Archery: yay
  assert.equal(silahKurali(1030, 9, 3, 0), 'yok'); // mage Flash: eşya gerekmez
  assert.equal(silahKurali(1040, 0, 3, 0), 'yok'); // büyü, grup 0: denetim yok
  assert.equal(silahKurali(1100, 11, 1, 0), 'grup:11'); // asa
  assert.equal(silahKurali(2055, 0, 1, 0), 'ikiTek');
  assert.equal(silahKurali(1056, 0, 1, 0), 'ciftElli');
  assert.equal(silahKurali(1056, 9, 7, 0), 'yok'); // Binding: savunma ağacı, kalkanla atılır
  assert.equal(silahKurali(2055, 9, 4, 0), 'yok'); // vuruş olmayan skill'e sayfa kuralı uygulanmaz
});
