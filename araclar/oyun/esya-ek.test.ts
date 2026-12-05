import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istemciAdFarki as ad } from './esya-ek.ts';

test('client\'ın tek başına bildiği ad doğruysa kayıt yazılmaz', () => {
  assert.equal(ad(111110003, 5, 'Mirage Dagger(+3)', 'Mirage Dagger'), null);
  assert.equal(ad(111110003, 5, 'Mirage Dagger', 'Mirage Dagger'), null); // sunucuda +N yazmıyor: client'ınki daha bilgili
  assert.equal(ad(145712702, 5, 'Panic', 'Great Mace'), null); // yalnız ek sözcüğü
  assert.equal(ad(1110574841, 12, 'Sarenga (+1)', 'Saronga'), null); // yazım farkı: +N aynı, gövde client'tan
});

test('+N sunucudan, gövde client tablosundan', () => {
  assert.equal(ad(159431299, 12, 'Chaos Nebiros(+29)', 'Chaos Nebiros'), 'Chaos Nebiros(+29)');
  assert.equal(ad(180630041, 11, 'Mage Staff(+11)', 'Mage Staff'), 'Mage Staff(+11)');
  assert.equal(ad(340110055, 1, 'Silver Belt(+0)', 'Silver Belt'), 'Silver Belt'); // numara 5 ile bitse de +0
});

test('unique ve craft: sunucudaki tam ad', () => {
  assert.equal(ad(310310005, 4, 'Warrior Earring', 'Rare Accessories'), 'Warrior Earring');
  assert.equal(ad(282003268, 3, 'Goblin Helmet', 'Priest Helmet'), 'Goblin Helmet');
  assert.equal(ad(111110140, 4, 'Mirage Dagger(+10)', 'Mirage Dagger'), 'Mirage Dagger(+10)');
  assert.equal(ad(1110564721, 4, 'Mj?nir', 'Mjolnir'), null); // bozulmuş harfli ad alınmaz
  assert.equal(ad(179121281, 4, 'supply item', 'Dream Seeker'), null); // yer tutucu ad alınmaz
});
