import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blokOdulu, bloklariOku } from './gorevAyrinti.ts';

const LUA = `
if (EVENT == 185) then
  MonsterCount = CountMonsterQuestSub(UID, 60, 1);
end
if (EVENT == 187) then
  RunQuestExchange(UID,5);
  SaveEvent(UID, 50); -- tamamlandı
end
elseif EVENT == 200 then
  if (Class == 1) then
    GiveItem(UID, 110610006, 1);
  else
    GiveItem(UID, 120610006, 1);
  end
  SaveEvent(UID, 90)
if(EVENT == 210) then
  RunQuestExchange(UID, 7, STEP, 1);
  ExpChange(UID, 100); GoldGain(UID, 250)
  -- GiveItem(UID, 999, 1);
`;
const takas = new Map([[5, { rastgele: 0, verilen: [[900001000, 50], [389010000, 10], [900000000, 7]] as [number, number][] }], [7, { rastgele: 0, verilen: [[389016000, 2]] as [number, number][] }]]);

test('Lua blokları: kayıt, takas ve ödül çağrıları', () => {
  const b = bloklariOku(LUA);
  assert.equal(b.length, 4);
  assert.deepEqual([b[1].kayitlar, b[1].takaslar, b[1].dallanan], [[50], [{ no: 5, secmeli: false }], false]);
  assert.deepEqual(blokOdulu(b[1], takas, new Set()), { esyalar: [[389010000, 10]], exp: 50, coin: 7, np: 0, degisken: false });
  assert.deepEqual(blokOdulu(b[2], takas, new Set()), { esyalar: [], exp: 0, coin: 0, np: 0, degisken: true }, 'sınıfa göre dallanan ödül yazılmaz');
  assert.deepEqual(blokOdulu(b[3], takas, new Set([7])), { esyalar: [[389016000, 2]], exp: 100, coin: 250, np: 0, degisken: true }, 'seçmeli ek ödül işaretlenir; yorum satırı sayılmaz');
  assert.equal(blokOdulu(b[3], takas, new Set()).degisken, false);
  assert.equal(blokOdulu(b[1], new Map(), new Set()).degisken, true, 'bilinmeyen takas');
});
