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
import { YAMAC_HARITALARI, dikYokus } from '../../client/src/dunya/yamac.ts';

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
test('yamaç kuralı: 40°den dik yokuş çıkılmaz, iniş ve hafif yokuş serbest, kenar şeridi muaf', () => {
  const N = 9, egim = (metre: number) => Array.from({ length: N * N }, (_, i) => Math.floor(i / N) * metre); // x yönünde karo (4 m) başına `metre` yükselir
  const dik = egim(3.6), hafif = egim(3.1); // 42° ve 38°
  assert.equal(dikYokus(dik, N, 4, 14, 14, 1, 0), true, 'dik yokuş yukarı');
  assert.equal(dikYokus(dik, N, 4, 14, 14, 0, 1), true, 'yamaç boyunca (orijinalde de kapalı)');
  assert.equal(dikYokus(dik, N, 4, 14, 14, -1, 0), false, 'iniş');
  assert.equal(dikYokus(hafif, N, 4, 14, 14, 1, 0), false, 'hafif yokuş');
  assert.equal(dikYokus(dik, N, 4, 5, 14, 1, 0), false, 'kenar şeridi');
});
test('yamaç kuralı: Luferson dağ sırtlarına tırmanılamaz (eskiden tırmanılıyordu)', { skip: !var_ }, () => {
  assert.ok(YAMAC_HARITALARI.has(H));
  const kuralsiz = Object.assign(new Dunya(H, 'opd'), { harita: 'kuralsiz' }) as Dunya;
  for (const [x0, z0, x1, z1] of [[240, 232, 280, 232], [1040, 1120, 1040, 1160], [1440, 1504, 1400, 1504]]) {
    assert.ok(yuru(kuralsiz, x0, z0, [[x1, z1]]).vardi, `kuralsız (${x0},${z0})`);
    assert.equal(yuru(d, x0, z0, [[x1, z1]]).vardi, false, `kurallı (${x0},${z0})`);
  }
});
// El Morad (kullanıcı kararı 2026-12-05): aynı kural; çarpışması .opd değil sunucu .smd'sinden.
const E = 'elmo2004';
const elmoVar = fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'harita', E, 'arazi.bin'));
test('yamaç kuralı: El Morad dağ sırtlarına tırmanılamaz, şehirde yürünür', { skip: !elmoVar }, () => {
  assert.ok(YAMAC_HARITALARI.has(E));
  const e = new Dunya(E, 'smd'), kuralsiz = Object.assign(new Dunya(E, 'smd'), { harita: 'kuralsiz' }) as Dunya;
  for (const [x0, z0, x1, z1] of [[384, 440, 344, 440], [384, 1392, 424, 1392], [160, 1728, 160, 1768]]) {
    assert.ok(yuru(kuralsiz, x0, z0, [[x1, z1]]).vardi, `kuralsız (${x0},${z0})`);
    assert.equal(yuru(e, x0, z0, [[x1, z1]]).vardi, false, `kurallı (${x0},${z0})`);
  }
  assert.ok(yuru(e, 1595, 412, [[1600, 428]]).vardi, 'şehir');
});
