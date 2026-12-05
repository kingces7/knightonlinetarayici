import { test } from 'node:test';
import assert from 'node:assert/strict';
import { silahKurali } from './beceriler.ts';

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
