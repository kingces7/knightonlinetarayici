// Harita düzenleyicisinin yön kuralları: döndürme halkasının açı hesabı ve düzenleme dosyasındaki yön alanları. Veritabanı gerekmez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yonDuzelt, yonHesapla } from '../../client/src/duzenleyici/yonHalkasi.ts';
import { duzenlemeDenetle } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';

const rad = (d: number) => (d * Math.PI) / 180;

test('halka: imleç merkez çevresinde tam tur dönünce yön hep ileri gider', () => {
  const iz = [45, 90, 135, 180, -135, -90, -45, 0].map((a) => yonHesapla(10, 0, rad(a), false));
  assert.deepEqual(iz, [55, 100, 145, 190, 235, 280, 325, 10]);
});

test('halka: Shift 15° adımlarına oturur, sonuç 0-359', () => {
  assert.equal(yonHesapla(10, 0, rad(40), true), 45);
  assert.equal(yonHesapla(350, 0, rad(12), true), 0);
  assert.equal(yonDuzelt(-90), 270);
  assert.equal(yonDuzelt(360), 0);
});

const dosya = (npc: object[], canavar: object[]) => ({ surum: 1, harita: 'x', nesneler: { degisti: [], silindi: [], eklendi: [] }, npc, canavar });
const bolge = { sid: 1, x: 5, z: 5, alan: 3, adet: 2, dogus: 30 };

test('şema: canavar yönü isteğe bağlı; geçersizse reddedilir', () => {
  assert.equal(duzenlemeDenetle(dosya([], [{ islem: 'ekle', ...bolge }]), 'x').canavar[0].yon, undefined);
  assert.equal(duzenlemeDenetle(dosya([], [{ islem: 'degistir', kayit: 0, eski: bolge, ...bolge, yon: 270 }]), 'x').canavar[0].yon, 270);
  assert.throws(() => duzenlemeDenetle(dosya([], [{ islem: 'ekle', ...bolge, yon: 360 }]), 'x'), /yon/);
});

test('şema: veritabanında yönü 360 olan NPC taşınabilir (eski ham kalır)', () => {
  const eski = { sid: 1, x: 5, z: 5, yon: 360 };
  assert.equal(duzenlemeDenetle(dosya([{ islem: 'tasi', kayit: 0, eski, sid: 1, x: 6, z: 5, yon: 0 }], []), 'x').npc[0].eski!.yon, 360);
});
