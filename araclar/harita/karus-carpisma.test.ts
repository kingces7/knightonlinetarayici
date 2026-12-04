// Luferson (karus2004) çarpışma regresyon testi: çarpışma client .opd'sinden (CARPISMA_OPD); sunucu 1098karus2004.smd görünen nesnelerle %55 uyuşuyordu (docs/raporlar/2026-11-21-genel-test-fast.md).
// Dönüştürülmüş harita yoksa atlanır (npm run harita -- karus2004).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, OYUN_DIZINI } from '../ortak/yollar.ts';
import { CARPISMA_OPD } from './eslesme.ts';
import { Dunya, yuru } from './yuruyus-sim.ts';
import { yuzleriAl } from './carpisma-analiz.ts';

const H = 'karus2004';
const var_ = fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'harita', H, 'arazi.bin')) && fs.existsSync(path.join(OYUN_DIZINI, 'Zones', `${H}.opd`));
// Canlı carpisma.bin harita düzenlemesi uygulanınca değişir; test özgün kaynaktan (.opd) beslenir.
const d = var_ ? new Dunya(H, 'opd') : (null as never);

test('CARPISMA_OPD: Luferson client .opd çarpışmasını kullanır', () => { assert.ok(CARPISMA_OPD.has(H)); });
test('özgün .opd çarpışması 31423 yüz', { skip: !var_ }, () => { assert.equal(yuzleriAl(H, 'opd').length / 9, 31423); });
test('gri yapı (1872,1200) içinden geçilmez (eski .smd çarpışmasında yoktu)', { skip: !var_ }, () => {
  assert.equal(yuru(d, 1840, 1200, [[1900, 1200]]).vardi, false);
  assert.equal(yuru(d, 1872, 1170, [[1872, 1230]]).vardi, false);
});
test('açık arazide ve şehir çıkışında yürünür', { skip: !var_ }, () => {
  assert.ok(yuru(d, 1776, 1630, [[1776, 1670]]).vardi);
  assert.ok(yuru(d, 441, 1625, [[433, 1660]]).vardi);
});
