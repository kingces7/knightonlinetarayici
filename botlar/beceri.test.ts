import { test } from 'node:test';
import assert from 'node:assert/strict';
import { becerileriHazirla, beceriSec, sinifBecerileri, type BeceriDurumu } from './beceri.ts';
import { hedefYuvalar, YUVA, type EsyaBilgisi } from './esya.ts';
import { skillAgaci } from './gelisim.ts';

const kayit = (no: number, ad: string, sayfa: number, seviye: number, ek: object = {}) => ({ no, ad, sayfa, seviye, ...ek });
const kural = (tip: number, moral: number, ek: object = {}) => ({ tip, moral, msp: 10, yenidenKullanim: 0, ...ek });

test('bot skill\'leri: türler ayrılır; yasaklı, eşya harcayan ve alan skill\'leri girmez; seviye/puan/mana/silah süzülür', () => {
  const l = becerileriHazirla([
    kayit(111005, 'Light healing', 1110, 5), kayit(111004, 'Strength', 1110, 4), kayit(111003, 'Light strike', 1110, 2),
    kayit(111505, 'Healing', 1115, 9), kayit(107005, 'Stab', 1070, 5, { silah: 'grup:1' }), kayit(111265, 'Anger Explosion', 1110, 50),
    kayit(111900, 'Magic blade', 1110, 9), kayit(111901, 'Arrow', 1110, 1, { tuketim: 391010000 }), kayit(111902, 'Nova', 1110, 1), kayit(111903, 'Fire blast', 1110, 1),
  ], {
    111005: kural(3, 2, { tip3: { ilk: 30, sureli: 0, sure: 0, yaricap: 0 } }), 111505: kural(3, 2, { tip3: { ilk: 120, sureli: 0, sure: 0, yaricap: 0 } }),
    111004: kural(4, 2, { tip4: { turu: 3, sure: 600 } }), 111003: kural(3, 7, { tip3: { ilk: -29, sureli: 0, sure: 0, yaricap: 0 } }),
    107005: kural(1, 7), 111265: kural(3, 10), 111900: kural(4, 1, { tip4: { turu: 9, sure: 60 } }), 111901: kural(1, 7),
    111902: kural(3, 7, { tip3: { ilk: -100, sureli: 0, sure: 0, yaricap: 10 } }), 111903: kural(3, 7, { tip3: { ilk: -280, sureli: 0, sure: 0, yaricap: 0 } }),
  });
  assert.deepEqual(l.map((b) => [b.ad, b.tur]), [['Light healing', 'iyilestirme'], ['Strength', 'guc'], ['Light strike', 'saldiri'], ['Healing', 'iyilestirme'], ['Stab', 'saldiri']]);
  const rahip = sinifBecerileri(l, 111);
  assert.equal(rahip.some((b) => b.ad === 'Stab'), false);
  const d: BeceriDurumu = { seviye: 15, puanlar: [0, 0, 0, 0, 0, 0, 0, 0, 0], mana: 100, sag: 181, sol: 0 };
  assert.equal(beceriSec(rahip, 'iyilestirme', d)?.ad, 'Light healing'); // ağaç puanı yokken Healing kapalı
  assert.equal(beceriSec(rahip, 'iyilestirme', { ...d, puanlar: [0, 0, 0, 0, 0, 9] })?.ad, 'Healing');
  assert.equal(beceriSec(rahip, 'saldiri', { ...d, mana: 5 }), null);
  const rogue = sinifBecerileri(l, 107);
  assert.equal(beceriSec(rogue, 'saldiri', { ...d, sag: 21 }), null); // Stab hançer ister
  assert.equal(beceriSec(rogue, 'saldiri', { ...d, sag: 11 })?.ad, 'Stab');
});

test('koşu hızı: büyücü/rahip savaşçı Sprint\'ini alır, haydutta kendi skill\'leri; parşömen ve yavaşlatma girmez', () => {
  const hizli = (hiz: number, sure: number) => kural(4, 1, { tip4: { turu: 6, sure, hiz } });
  const l = becerileriHazirla([
    kayit(101002, 'Sprint', 1010, 1), kayit(107002, 'Sprint', 1070, 1), kayit(107010, 'Swift', 1070, 10), kayit(201002, 'Sprint', 2010, 1),
    kayit(500265, 'Scroll', 1070, 10), kayit(109900, 'Slow', 1090, 1),
  ], { 101002: hizli(150, 10), 107002: hizli(150, 10), 107010: hizli(150, 600), 201002: hizli(150, 10), 500265: hizli(150, 600), 109900: hizli(60, 10) });
  const hizlar = (sinif: number) => sinifBecerileri(l, sinif).filter((b) => b.tur === 'hiz').map((b) => b.no);
  assert.deepEqual(hizlar(107), [107002, 107010]);
  assert.deepEqual(hizlar(109), [101002]);
  assert.deepEqual(hizlar(204), [201002]);
  assert.equal(l.find((b) => b.no === 101002)?.hiz, 150);
});

test('Rogue yalnız hançer takar ve puanını önce hançer ağacına verir', () => {
  const silah = (tur: number) => ({ tur, yuva: 0, vurus: 30 }) as EsyaBilgisi;
  assert.deepEqual(hedefYuvalar(silah(21), 2), []);
  assert.deepEqual(hedefYuvalar(silah(11), 2), [YUVA.SAG_EL]);
  assert.deepEqual(hedefYuvalar(silah(21), 1), [YUVA.SAG_EL]);
  assert.equal(skillAgaci([], 20, 2), 6);
  assert.equal(skillAgaci([], 20, 1), 5);
});
