// Örs yalnız Moradon'da (kullanıcı isteği 2026-12-06): başkentlerde çizilen örs yok, harita düzenleme dosyaları nesne listesiyle uyuşur,
// Moradon II-V örsü haritadaki nesnenin yerinde. Oyun dosyalarını ve dönüştürülmüş veriyi yalnız okur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { nesneKutuphanesiniCikart } from './nesneler.ts';
import { glbUyumsuzlugu } from './carpisma-uret.ts';
import { opdOku } from '../model/n3.ts';

test('Luferson ve El Morad: çizilen örs yok; harita düzenleme dosyaları yine uygulanabilir', () => {
  const od = new OyunDosyalari();
  for (const harita of ['karus2004', 'elmo2004']) {
    assert.ok(!nesneKutuphanesiniCikart(od, harita).some((n) => n.ad === 'obj_co_itemup'), `${harita}: kütüphanede örs var`);
    const glb = path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'nesneler.glb'), dosya = path.join(DEPO_KOKU, 'harita-duzenlemeleri', `${harita}.json`);
    if (!fs.existsSync(glb)) continue;
    const b = fs.readFileSync(glb), j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as { nodes: { name?: string; children?: number[] }[] };
    assert.ok(j.nodes.every((n) => n.name !== 'obj_co_itemup' || !n.children), `${harita}: glb'de çizilen örs var (node harita/nesne-yenile.ts ${harita})`);
    if (fs.existsSync(dosya)) assert.equal(glbUyumsuzlugu(harita, JSON.parse(fs.readFileSync(dosya, 'utf8').replace(/^﻿/, ''))), null, harita);
  }
  od.kapat();
});

test('Moradon II-V: SQL örsü haritadaki örs nesnesinin yerine taşır', () => {
  const od = new OyunDosyalari();
  const n = opdOku(od.oku('Zones/moradon.opd')).nesneler.find((x) => x.ad === 'obj_co_itemup')!;
  const sql = fs.readFileSync(path.join(import.meta.dirname, '..', 'sunucu', 'ors-moradon2-2026-12-06.sql'), 'utf8');
  const m = /SET PosX = ([\d.]+), PosY = [\d.]+, PosZ = ([\d.]+) WHERE/.exec(sql)!;
  assert.ok(Math.hypot(Number(m[1]) - n.konum[0], Number(m[2]) - n.konum[2]) < 0.1);
  od.kapat();
});
