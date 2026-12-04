import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { OYUN_DIZINI, USKO_DIZINI } from '../ortak/yollar.ts';
import { parcaOku, deriOku } from './karakter.ts';
import { irkGorunumu } from './yuzSac.ts';

const atla = !fs.existsSync(OYUN_DIZINI) || !fs.existsSync(USKO_DIZINI);

test('yüz/saç: numaralı 1298 parçaları; Karus büyücüde saç yok ve yüz tam kafa', { skip: atla }, () => {
  const g = irkGorunumu(new OyunDosyalari());
  const buyucu = g.parcalar(3)!;
  assert.match(buyucu[2], /upc_ka_wt_face01\.n3cpart$/i);
  assert.equal(buyucu[5], '');
  // numarasız dosyada 74 köşe (yarım yüz) vardı; face01 tam kafa
  assert.ok(deriOku(g.dosyalar.oku(parcaOku(g.dosyalar.oku(buyucu[2])).deri)).konum.length / 3 > 150);
  for (const irk of [1, 2, 4, 11, 12, 13]) {
    const p = g.parcalar(irk)!;
    for (const y of [p[2], p[5]]) { assert.match(y, /_(face|hair)01\.n3cpart$/i); assert.ok(g.dosyalar.var(y), y); }
  }
  assert.equal(g.parcalar(99), null);
});
