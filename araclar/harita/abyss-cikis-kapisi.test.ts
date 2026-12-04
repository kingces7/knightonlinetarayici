import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { kapiEkle } from './abyss-cikis-kapisi.ts';
import { smdOku, smdYaz } from './smd.ts';

const SMD = path.join(SUNUCU_HARITA_DIZINI, 'dungeon_b1th.smd');
test('Abyss çıkış kapısı: yalnız bir nesne olayı ve bir kapı eklenir', { skip: !fs.existsSync(SMD) && 'sunucu haritası yok' }, () => {
  const bayt = fs.readFileSync(SMD), yeni = kapiEkle(bayt), s = smdOku(yeni);
  const kapi = s.kapilar.find((k) => k.id === 3211)!;
  assert.deepEqual([kapi.ad, kapi.bolge, kapi.x, kapi.z, kapi.millet, kapi.ucret], ['Delos', 30, 478, 912, 0, 0]);
  assert.equal(s.nesneOlaylari.filter((o) => o.indeks === 4321 && o.tur === 5 && o.npc === 321 && o.durum === 1).length, 1);
  assert.equal(Math.floor(kapi.id / 10), 321, 'sunucu kapı listesini grup = id / 10 ile bulur');
  assert.ok(kapiEkle(yeni).equals(yeni), 'ikinci kez eklenmez');
  assert.ok(smdYaz(s).equals(yeni));
  if (yeni !== bayt) { // henüz yamalanmamış dosyada: ızgara ve eski olaylar aynen
    assert.equal(yeni.length, bayt.length + 24 + 320);
    const eski = smdOku(bayt);
    assert.deepEqual(s.karoOlay, eski.karoOlay);
    assert.deepEqual(s.nesneOlaylari.slice(0, eski.nesneOlaylari.length), eski.nesneOlaylari);
  }
});
