import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MASTERMIND_BETIGI, ustalikTablosu } from './ustalik.ts';
import { ustaAnahtari, ustaEksigi } from '../../client/src/oyun/ustaKosulu.ts';

const tablo = ustalikTablosu(fs.readFileSync(MASTERMIND_BETIGI, 'utf8'));

test('Mastermind betiğinden 8 ulus/meslek, seviye 60, 2 Gold bar, Coin yok', () => {
  assert.equal(Object.keys(tablo).length, 8);
  assert.deepEqual(tablo[203], { seviye: 60, npc: 'Mastermind', para: 0, esyalar: [
    { no: 330310014, adet: 1 }, { no: 379046000, adet: 1 }, { no: 379044000, adet: 50 }, { no: 379236000, adet: 2 }, { no: 379068000, adet: 2 }] });
  assert.deepEqual(tablo[101].esyalar.map((e) => e.no), [320410011, 320410012, 320410013, 379236000, 379068000]);
  for (const k of Object.values(tablo)) assert.deepEqual(k.esyalar.at(-1), { no: 379068000, adet: 2 });
  assert.throws(() => ustalikTablosu('local SEVIYE = 60;\nlocal UCRET = 1;\n'));
});

test('Wake Up engelleri: sınıf, seviye, eşya (yığılan tek yığın, Gold bar iki yuva)', () => {
  assert.equal(ustaAnahtari(109), 103);
  assert.equal(ustaAnahtari(211), 204);
  const k = tablo[103];
  const zombi = (adet: number) => ({ no: 379044000, adet, sayilabilir: true }), kulce = { no: 379068000 };
  const envanter = [null, { no: 330310014 }, { no: 1, sunucuNo: 379046000 }, zombi(50), { no: 379236000, adet: 2, sayilabilir: true }, kulce, kulce];
  const o = { seviye: 60, sinif: 109, envanter };
  assert.equal(ustaEksigi(o, k), null);
  assert.equal(ustaEksigi({ ...o, sinif: 110 }, k), 'Zaten ustasın.');
  assert.match(ustaEksigi({ ...o, sinif: 103 }, k)!, /ilk terfi/);
  assert.match(ustaEksigi({ ...o, seviye: 59 }, k)!, /training/);
  assert.match(ustaEksigi({ ...o, envanter: envanter.slice(0, -1) }, k)!, /eksik/); // tek Gold bar yetmez
  // iki yığına bölünmüş Zombie Eye sunucuda sayılmaz
  assert.match(ustaEksigi({ ...o, envanter: [...envanter.slice(0, 3), zombi(20), ...envanter.slice(4), zombi(30)] }, k)!, /eksik/);
});
