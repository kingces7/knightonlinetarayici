import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { boyala, klansizPelerin, pelerinDokuAdlari } from '../../client/src/dunya/pelerinDoku.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { OYUN_DIZINI } from '../ortak/yollar.ts';
import { plugOku } from './silahlar.ts';

test('pelerin kimliği → kumaş ve kenar süsü', () => {
  assert.deepEqual(pelerinDokuAdlari(3), ['c_03', null]);
  assert.deepEqual(pelerinDokuAdlari(99), ['c_99', null]);
  assert.deepEqual(pelerinDokuAdlari(102), ['c_02', 'm_01']);
  assert.deepEqual(pelerinDokuAdlari(30), ['c_30', null]);
  // kaydırılmış aileler: 10 black, 18 light green, 48 light green
  assert.deepEqual([10, 17, 18, 40, 48].map((k) => pelerinDokuAdlari(k)[0]), ['c_11', 'c_18', 'c_10', 'c_41', 'c_40']);
  assert.deepEqual(pelerinDokuAdlari(510), ['c_11', 'm_05']);
});

test('boya: kumaşın baskın tonu tam boya rengi olur, açık-koyu ayrıntı kalır', () => {
  const gri = (l: number, a = 255) => [l, l, l, a];
  // baskın ton 70 (koyu gri), bir koyu, bir açık, bir beyaz, bir saydam piksel
  const p = new Uint8ClampedArray([...gri(35), ...gri(70), ...gri(70), ...gri(70), ...gri(160), ...gri(255), ...gri(0, 0)]);
  boyala(p, (200 << 16) | (120 << 8) | 40);
  const al = (i: number) => [...p.slice(i * 4, i * 4 + 4)];
  assert.deepEqual(al(1), [200, 120, 40, 255]); // koyu gri kumaş → seçilen renk, kararmadan
  assert.deepEqual(al(0), [100, 60, 20, 255]);  // yarı koyuluk → aynı rengin koyusu
  assert.ok(al(4)[0] > 200 && al(4)[1] > 120 && al(4)[2] > 40); // açık yer → aynı rengin açığı
  assert.deepEqual(al(5), [255, 255, 255, 255]);
  assert.equal(al(6)[3], 0);
});

test('klan kalkınca yalnız kral pelerini kalır', () => {
  assert.deepEqual([-1, 0, 3, 102, 97, 99].map(klansizPelerin), [-1, -1, -1, -1, 97, 99]);
});

test('klan kolluğu: eklem 10, insan ırklarında küçültülmüş', { skip: !fs.existsSync(path.join(OYUN_DIZINI, 'Item', 'item.hdr')) }, () => {
  const od = new OyunDosyalari();
  const k = plugOku(od.oku('item/clanaddon_001_5.n3cplug')), e = plugOku(od.oku('item/clanaddon_012_5.n3cplug'));
  od.kapat();
  assert.deepEqual([k.eklem, e.eklem], [10, 10]);
  assert.equal(k.olcek[0], 1);
  assert.ok(Math.abs(e.olcek[0] - 0.79) < 0.01);
  assert.match(e.mesh, /clanaddon_el_5\.n3pmesh/i);
});
