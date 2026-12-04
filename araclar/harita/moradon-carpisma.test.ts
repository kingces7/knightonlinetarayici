// Eski Moradon (14th_oldmoradon) çarpışma düzeltmesinin regresyon testi: client hareket kodunun Node benzetimi (yuruyus-sim.ts) ile.
// Kök neden: sunucu old_moradon.smd'si client'ın görünen nesnelerinden farklı yerleşim; çarpışma client'ın kendi .opd'sinden yazılmalı (CARPISMA_OPD).
// Dönüştürülmüş harita yoksa atlanır (node harita/cli.ts 14th_oldmoradon).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, OYUN_DIZINI, SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { CARPISMA_OPD, bariyerleriAc } from './eslesme.ts';
import { Dunya, yuru } from './yuruyus-sim.ts';
import { yuzleriAl } from './carpisma-analiz.ts';

const H = '14th_oldmoradon';
const var_ = fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'harita', H, 'arazi.bin')) && fs.existsSync(path.join(OYUN_DIZINI, 'Zones', `${H}.opd`));
const smdVar = var_ && fs.existsSync(path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd'));
// Canlı carpisma.bin harita düzenlemesi uygulanınca değişir; test özgün kaynaktan (.opd) beslenir.
const opd = var_ ? new Dunya(H, 'opd') : (null as never);
const smd = smdVar ? new Dunya(H, 'smd') : (null as never);

test('CARPISMA_OPD: eski Moradon client .opd çarpışmasını kullanır', () => { assert.ok(CARPISMA_OPD.has(H)); });

test('CARPISMA_OPD: 1098 Moradon da client .opd çarpışmasını kullanır (32859 yüz)', { skip: !fs.existsSync(path.join(OYUN_DIZINI, 'Zones', 'moradon.opd')) && 'oyun dosyaları yok' }, () => {
  assert.ok(CARPISMA_OPD.has('moradon'));
  assert.equal(yuzleriAl('moradon', 'opd').length / 9, 32859);
});

test('özgün .opd çarpışması 10085 yüz (sunucu .smd 9421 değil)', { skip: !var_ }, () => {
  assert.equal(yuzleriAl(H, 'opd').length / 9, 10085);
});

test('köprü (171,370): iki yönde de geçilir', { skip: !var_ }, () => {
  assert.ok(yuru(opd, 162.2, 358.6, [[187.5, 397.4]]).vardi);
  assert.ok(yuru(opd, 187.5, 397.4, [[162.2, 358.6]]).vardi);
});

test('görünmez duvar yok: (167,348) ve (198,398) çevresinde 8 m her yöne yürünür', { skip: !var_ }, () => {
  for (const [x, z] of [[167, 348], [198, 398]] as [number, number][]) for (let a = 0; a < 360; a += 30) {
    const r = a * Math.PI / 180; const s = yuru(opd, x, z, [[x + 8 * Math.cos(r), z + 8 * Math.sin(r)]]);
    assert.ok(s.mesafe >= 7.5, `(${x},${z}) ${a}° yönünde ${s.mesafe} m`);
  }
});

test('merdivenler (318,354) ve (282,419) çıkılıp inilir; sunucu .smd ile çıkılamaz (kök neden kanıtı)', { skip: !var_ }, () => {
  assert.ok(yuru(opd, 313, 349, [[340, 368]]).vardi);
  assert.ok(yuru(opd, 340, 368, [[313, 349]]).vardi);
  assert.ok(yuru(opd, 272, 419, [[304, 419]]).vardi);
  if (smdVar) assert.ok(!yuru(smd, 313, 349, [[340, 368]]).vardi, 'eski smd ile merdiven çıkılabiliyorsa test varsayımı değişmiş');
});

test('bina (256,451) içine girilmez (smd ile doğudan girilebiliyordu)', { skip: !var_ }, () => {
  for (const [x, z] of [[252, 430], [272, 452], [235, 450]] as [number, number][]) assert.ok(!yuru(opd, x, z, [[252.5, 450.3]]).vardi, `(${x},${z}) → bina merkezine girildi`);
  if (smdVar) assert.ok(yuru(smd, 272, 452, [[252.5, 450.3]]).vardi);
});

test('kanal (346,458): orijinaldeki görünmez bariyerle karşıya geçilmez, kanala düşülmez', { skip: !var_ }, () => {
  for (const [a, b] of [[[346, 444], [346, 472]], [[346, 472], [346, 444]]] as [number, number][][]) {
    const s = yuru(opd, a[0], a[1], [b]);
    assert.ok(!s.vardi); assert.ok(s.enAlcakY >= 13, `kanala düştü: y ${s.enAlcakY}`);
  }
});

test('kale merdiveni (406,430): yalnız 4 bariyer üçgeni açılır; çıkılıp inilir, kanala düşülmez', { skip: !var_ }, () => {
  const ozgun = yuzleriAl(H, 'opd'), acik = bariyerleriAc(H, ozgun);
  assert.equal((ozgun.length - acik.length) / 9, 4);
  assert.ok(!yuru(opd, 404, 427, [[414, 440]]).vardi, 'özgün .opd merdiveni kapalı tutuyordu');
  const d = new Dunya(H, acik);
  const cikis = yuru(d, 404, 427, [[414, 440]]), inis = yuru(d, 414, 440, [[404, 427]], 4.5, cikis.y);
  assert.ok(cikis.vardi && cikis.y > 17 && cikis.enAlcakY >= 13, JSON.stringify([cikis.x, cikis.z, cikis.y, cikis.enAlcakY]));
  assert.ok(inis.vardi && inis.enAlcakY >= 13, JSON.stringify([inis.x, inis.z, inis.y, inis.enAlcakY]));
});
