import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { opdOku } from './n3.ts';
import { OYUN_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';

const atla = !fs.existsSync(path.join(OYUN_DIZINI, 'Zones', '14th_oldmoradon.opd')) && 'oyun klasörü yok';

// Kayıtlar arasındaki blok nesne sayılınca her haritada SON nesne okunmuyordu.
test('opd: okunan nesne sayısı başlıktaki sayıya eşit, son nesne dahil', { skip: atla }, () => {
  const od = new OyunDosyalari();
  try {
    for (const [harita, son] of [['14th_oldmoradon', 'obj_mora_stair1'], ['moradon', 'bat_ship'], ['karus2004', 'obj_04el_sign_wepo'], ['elmo2004', 'obj_dun_corpsgate00']]) {
      const o = opdOku(od.oku(`Zones/${harita}.opd`));
      assert.equal(o.nesneler.length, o.bildirilen, harita);
      assert.equal(o.atlanan, 0, harita);
      assert.equal(o.nesneler.at(-1)!.ad, son, harita);
    }
  } finally { od.kapat(); }
});
