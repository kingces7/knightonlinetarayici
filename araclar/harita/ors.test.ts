// Başkent örsleri: istemcide görünen nesne (nesneler.ts) ile sunucu satırı (SQL) aynı yerde olmalı. Oyun dosyalarını yalnız okur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { EK_NESNELER, nesneKutuphanesiniCikart } from './nesneler.ts';

test('Luferson ve El Morad: örs nesne listesinde, koordinatı SQL ile aynı', () => {
  const od = new OyunDosyalari();
  const sql = fs.readFileSync(path.join(import.meta.dirname, '..', 'sunucu', 'ors-baskent-2026-12-06.sql'), 'utf8');
  for (const harita of ['karus2004', 'elmo2004']) {
    const ek = EK_NESNELER[harita].find((e) => e.ornek === 'obj_co_itemup')!;
    assert.ok(nesneKutuphanesiniCikart(od, harita).some((n) => n.ad === 'obj_co_itemup' && String(n.kimlik).startsWith('ek_')), harita);
    assert.match(sql, new RegExp(`${ek.konum[0]}\\.0, [\\d.]+, ${ek.konum[2]}\\.0\\)`), `${harita}: SQL'de aynı x, z yok`);
  }
  od.kapat();
});
