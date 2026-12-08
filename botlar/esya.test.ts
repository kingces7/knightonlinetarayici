import { test } from 'node:test';
import assert from 'node:assert/strict';
import { YUVA, alinacak, bankaPlani, bankalik, iksirSec, kusanmaPlani, puan, satilacak, sinifUygun, SAKLAMA_SINIRI, type EsyaBilgisi, type Satici, type Yigin } from './esya.ts';
import { priestSilahi } from '../client/src/oyun/silahKurali.ts';

const e = (no: number, ozellik: Partial<EsyaBilgisi>): EsyaBilgisi => ({ no, tur: 21, yuva: 0, sinif: 1, vurus: 5, savunma: 0, seviye: 0, seviyeMax: 83, str: 0, sta: 0, dex: 0, int: 0, cha: 0, fiyat: 100, gecikme: 110, menzil: 10, dayanim: 5000, ...ozellik });
const KILIC = e(1, {}), IYI_KILIC = e(2, { vurus: 20, str: 70, fiyat: 5000 }), KALKAN = e(3, { tur: 60, yuva: 2, sinif: 0, vurus: 0, savunma: 40 });
const BALTA = e(4, { tur: 32, yuva: 3, vurus: 30 }), HANCER = e(5, { tur: 11, sinif: 2, vurus: 50 }), GOGUS = e(6, { tur: 210, yuva: 5, vurus: 0, savunma: 20, fiyat: 1000 });
const IKSIR = e(389010000, { yuva: 17, fiyat: 70 });
const tablo = new Map([KILIC, IYI_KILIC, KALKAN, BALTA, HANCER, GOGUS, IKSIR].map((x) => [x.no, x]));
const g = { sinif: 101, meslek: 1 as const, seviye: 5, str: 75, sta: 65, dex: 60, int: 50, cha: 50 };
const canta = (...n: number[]): Yigin[] => Array.from({ length: 28 }, (_, i) => (n[i] ? { no: n[i], adet: 1 } : null));
const ustunde = (o: Record<number, number> = {}): Yigin[] => Array.from({ length: 14 }, (_, i) => (o[i] ? { no: o[i], adet: 1 } : null));

test('sınıf kısıtı: temel, terfili, usta', () => {
  assert.ok(sinifUygun(0, 204) && sinifUygun(1, 101) && sinifUygun(1, 105) && !sinifUygun(1, 102));
  assert.ok(!sinifUygun(5, 101) && sinifUygun(5, 105) && sinifUygun(5, 106) && !sinifUygun(6, 105) && sinifUygun(6, 106) && sinifUygun(11, 211));
});

test('giyme: en kazançlı eşya, sınıf ve iki el kuralı', () => {
  assert.deepEqual(kusanmaPlani(canta(1, 2, 5), ustunde(), g, tablo), { canta: 1, yuva: YUVA.SAG_EL, no: 2 }); // hançer Rogue'un
  assert.equal(kusanmaPlani(canta(1), ustunde({ [YUVA.SAG_EL]: 2 }), g, tablo), null); // daha kötüsü takılmaz
  assert.equal(kusanmaPlani(canta(4), ustunde({ [YUVA.SOL_EL]: 3 }), g, tablo), null); // kalkan varken iki elli takılmaz
  assert.equal(kusanmaPlani(canta(3), ustunde({ [YUVA.SAG_EL]: 4 }), g, tablo), null);
  assert.equal(kusanmaPlani(canta(2), ustunde(), { ...g, str: 60 }, tablo), null); // güç yetmiyor
});

test('satış ve alış: iksir satılmaz; iksir sonra parası yeten eşya alınır', () => {
  assert.deepEqual(satilacak(canta(389010000, 1), new Set(), tablo), { yuva: 1, no: 1, adet: 1 });
  assert.equal(satilacak(canta(389010000, 1), new Set([1]), tablo), null);
  assert.equal(iksirSec(60).no, 389010000); assert.equal(iksirSec(2000).no, 389013000);
  const s: Satici = { bolge: 21, sid: 1, x: 0, z: 0, grup: 253000, urunler: [{ no: 389010000, sayfa: 0, sira: 0 }] };
  assert.deepEqual(alinacak(s, canta(), ustunde({ [YUVA.SAG_EL]: 1 }), { ...g, altin: 1400, canMax: 60 }, tablo), { urun: s.urunler[0], adet: 10, yuva: 0 });
  // silahsız: iksire para gitmez, silah 2.000 payı beklemeden alınır
  assert.equal(alinacak(s, canta(), ustunde(), { ...g, altin: 1400, canMax: 60 }, tablo), null);
  assert.equal(alinacak({ ...s, grup: 201001, urunler: [{ no: 1, sayfa: 0, sira: 0 }] }, canta(), ustunde(), { ...g, altin: 150, canMax: 60 }, tablo)?.urun.no, 1);
  const silahci: Satici = { ...s, grup: 201001, urunler: [{ no: 2, sayfa: 0, sira: 3 }, { no: 6, sayfa: 1, sira: 0 }] };
  assert.equal(alinacak(silahci, canta(), ustunde({ [YUVA.SAG_EL]: 1 }), { ...g, altin: 8000, canMax: 60 }, tablo)?.urun.no, 2);
  assert.equal(alinacak(silahci, canta(), ustunde({ [YUVA.SAG_EL]: 2 }), { ...g, altin: 3500, canMax: 60 }, tablo)?.urun.no, 6);
  assert.equal(alinacak(silahci, canta(), ustunde(), { ...g, altin: 1900, canMax: 60 }, tablo), null); // 2.000 iksir payı
});

test('Priest warrior kılıç ve sopasını takar; balta, mızrak, kalkan, zırh ve öteki sınıflar hariç', () => {
  for (const tur of [21, 22, 41, 42]) assert.ok(priestSilahi(1, tur, 104) && priestSilahi(1, tur, 212), `açık olmalı: ${tur}`);
  for (const tur of [31, 32]) assert.ok(!priestSilahi(1, tur, 112), `balta kapalı: ${tur}`);
  for (const tur of [51, 52]) assert.ok(!priestSilahi(1, tur, 112), `mızrak (Raptor dahil) kapalı: ${tur}`);
  assert.ok(!priestSilahi(1, 60, 111) && !priestSilahi(1, 210, 111) && !priestSilahi(2, 21, 111));
  assert.ok(!priestSilahi(1, 22, 103) && !priestSilahi(1, 22, 107));
});

test('örs malzemesi ve değerli eşya satılmaz; sınır aşılınca ucuz değerli satılır', () => {
  const t = new Map(tablo);
  for (let n = 100; n < 100 + SAKLAMA_SINIRI + 1; n++) t.set(n, e(n, { degerli: true, fiyat: n }));
  assert.equal(satilacak(canta(379016000, 700002000, 100), new Set(), t), null); // parşömen, Trina, değerli
  const dolu = canta(...Array.from({ length: SAKLAMA_SINIRI + 1 }, (_, i) => 100 + i));
  assert.deepEqual(satilacak(dolu, new Set(), t), { yuva: 0, no: 100, adet: 1 }); // en ucuzu gider
});

test('giyim puanı sınıfın baskın statını sayar', () => {
  const str = e(10, { yuva: 5, savunma: 20, bonus: [5, 0, 0, 0, 0, 0, 0] }), dex = e(11, { yuva: 5, savunma: 20, bonus: [0, 0, 5, 0, 0, 0, 0] });
  assert.ok(puan(str, 1) > puan(dex, 1) && puan(dex, 2) > puan(str, 2));
  const int = e(12, { yuva: 5, savunma: 20, bonus: [0, 0, 0, 5, 0, 0, 0] });
  assert.ok(puan(str, 4) > puan(int, 4) && puan(int, 4, 'int') > puan(str, 4, 'int'));
});

test('banka: giyilince kazandıranı çeker, giyemediği değerliyi yatırır', () => {
  const t = new Map(tablo);
  t.set(50, e(50, { vurus: 50, degerli: true })); // warrior silahı
  t.set(51, e(51, { sinif: 2, degerli: true })); // başka sınıfın
  const bos: Yigin[] = Array.from({ length: 192 }, () => null);
  assert.deepEqual(bankalik(canta(50, 51, 1), ustunde(), g, t, new Set()), [1]); // 50 giyilecek, 1 değerli değil
  assert.deepEqual(bankaPlani(bos, canta(51), ustunde(), g, t, new Set()), { tur: 'yatir', banka: 0, canta: 0, no: 51, adet: 1 });
  const dolu = bos.slice(); dolu[30] = { no: 50, adet: 1 };
  assert.deepEqual(bankaPlani(dolu, canta(51), ustunde(), g, t, new Set()), { tur: 'cek', banka: 30, canta: 1, no: 50, adet: 1 });
  assert.equal(bankaPlani(dolu, canta(), ustunde({ [YUVA.SAG_EL]: 50 }), g, t, new Set()), null);
});
