import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { USKO_DIZINI } from '../ortak/yollar.ts';
import { duzAnimOku, isikOku } from './intro.ts';

const yol = (n: string) => path.join(USKO_DIZINI, 'Intro', n);
const yok = !fs.existsSync(yol('intro.n3anim')) && 'resmî USKO istemcisi yok';

test('giriş sahnesi: şifresiz animasyon tek döngü, 650 kare / 30', { skip: yok }, () => {
  assert.deepEqual(duzAnimOku(fs.readFileSync(yol('intro.n3anim'))), [{ ad: 'loop', bas: 0, son: 650, hiz: 30, vurus: 0 }]);
});

test('giriş sahnesi: ışıklar (sıcak ışık yarı zayıflamalı, üçüncüsü kapalı)', { skip: yok }, () => {
  const [a, b, c] = [0, 1, 2].map((i) => isikOku(fs.readFileSync(yol(`${i}.n3light`))));
  assert.deepEqual(a.konum, [-500, 100, -50]);
  assert.deepEqual(a.renk.map((x) => Math.round(x * 255)), [232, 226, 215]);
  assert.equal(a.zayiflama[0], 0.5);
  assert.deepEqual([a.acik, b.acik, c.acik], [true, true, false]);
});
