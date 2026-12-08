import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adUygunMu, benzersizAd, benzersizHesap, hesapUygunMu, sifreUret, tohumluRastgele } from './adlar.ts';
import { EK_SINIF_ADEDI, botSec, dagilimPlani, izinliIrklar, priestPlani, statDagit, TABAN_STAT } from './dagilim.ts';
import { IRK_MESLEKLERI } from '../kopru/protokol/olustur.ts';
import type { BotHesabi } from './ortak.ts';

test('ad kuralları: harf/rakam, 4–16, harfle başlar, "bot"/GM adı yok', () => {
  assert.ok(adUygunMu('KaraKartal')); assert.ok(adUygunMu('Emre34'));
  for (const a of ['abc', 'Kara_Kartal', '34Emre', 'ShadowBot', 'xBotx', 'GmAli', 'AdminX', 'Çağan', 'a'.repeat(17), 'Odinson']) assert.equal(adUygunMu(a), false, a);
  assert.ok(hesapUygunMu('karakartal1987')); assert.equal(hesapUygunMu('Kara'), false); assert.equal(hesapUygunMu('robot12'), false);
});

test('50 benzersiz ad ve hesap: çakışma yok, var olan adlar atlanır, çeşitli', () => {
  const r = tohumluRastgele(12345);
  const dolu = new Set(['admin', 'kingces', 'ustura', 'emre34']);
  const adlar: string[] = [], hesaplar: string[] = [];
  for (const p of dagilimPlani()) { const a = benzersizAd(r, p.cinsiyet, dolu); adlar.push(a); hesaplar.push(benzersizHesap(r, a, dolu)); }
  assert.equal(new Set(adlar.map((a) => a.toLowerCase())).size, 50);
  assert.equal(new Set([...adlar, ...hesaplar].map((a) => a.toLowerCase())).size, 100);
  for (const a of adlar) { assert.ok(adUygunMu(a), a); assert.ok(!/bot/i.test(a), a); assert.ok(a.length <= 20); }
  for (const h of hesaplar) assert.ok(hesapUygunMu(h), h);
  assert.ok(!adlar.some((a) => ['admin', 'kingces', 'ustura', 'emre34'].includes(a.toLowerCase())));
  // çeşitlilik: hiçbir ek/önek 10'dan fazla tekrar etmesin (bot listesi gibi görünmesin)
  const son3 = new Map<string, number>(); for (const a of adlar) son3.set(a.slice(-3), (son3.get(a.slice(-3)) ?? 0) + 1);
  assert.ok(Math.max(...son3.values()) <= 10, JSON.stringify([...son3]));
});

test('şifre: 16 karakter, yalnız harf+rakam, rastgele', () => {
  let i = 0; const s1 = sifreUret(16, (n) => (i++ * 7) % n), s2 = sifreUret(16, (n) => (i++ * 13) % n);
  assert.match(s1, /^[A-Za-z0-9]{16}$/); assert.notEqual(s1, s2);
});

test('dağılım: 25 Karus + 25 El Morad, her ulusta 7/6/6/6, ırk sınıfa uygun ve yayılmış', () => {
  const p = dagilimPlani();
  assert.equal(p.length, 50);
  for (const u of [1, 2]) {
    assert.equal(p.filter((b) => b.ulus === u).length, 25);
    assert.deepEqual([1, 2, 3, 4].map((m) => p.filter((b) => b.ulus === u && b.meslek === m).length), [7, 6, 6, 6]);
  }
  for (const b of p) { assert.ok(IRK_MESLEKLERI[b.irk].includes(b.meslek), `${b.irk}/${b.meslek}`); assert.equal(b.sinif, b.ulus * 100 + b.meslek); }
  assert.deepEqual(izinliIrklar(1, 3), [3, 4]); assert.deepEqual(izinliIrklar(2, 1), [11, 12, 13]); assert.deepEqual(izinliIrklar(1, 4), [2, 4]);
  // El Morad savaşçıları üç ırka yayılır (Barbarian, Human erkek/kadın)
  assert.deepEqual([...new Set(p.filter((b) => b.ulus === 2 && b.meslek === 1).map((b) => b.irk))].sort(), [11, 12, 13]);
});

test('ek botlar: 5 Karus + 5 El Morad, her ulusta 2/1/1/1, ırk sınıfa uygun', () => {
  const p = dagilimPlani(EK_SINIF_ADEDI);
  for (const u of [1, 2]) assert.deepEqual([1, 2, 3, 4].map((m) => p.filter((b) => b.ulus === u && b.meslek === m).length), [2, 1, 1, 1]);
  assert.equal(p.length, 10);
  for (const b of p) assert.ok(IRK_MESLEKLERI[b.irk].includes(b.meslek), `${b.irk}/${b.meslek}`);
});

test('statlar: toplam 300, her biri ≥ 50, taban statın altına inmez', () => {
  const r = tohumluRastgele(7);
  for (const m of [1, 2, 3, 4] as const) for (let i = 0; i < 20; i++) {
    const s = statDagit(m, r), t = TABAN_STAT[m];
    assert.equal(s.str + s.sta + s.dex + s.int + s.cha, 300);
    for (const k of ['str', 'sta', 'dex', 'int', 'cha'] as const) { assert.ok(s[k] >= 50); assert.ok(s[k] >= t[k]); }
  }
});

test('az bot seçimi dağılımı korur: 1 → Karus Warrior, 8 → her ulus × meslekten biri', () => {
  const botlar = dagilimPlani().map((p, i) => ({ id: `b${i}`, ulus: p.ulus, meslek: p.meslek }) as unknown as BotHesabi);
  const b1 = botSec(botlar, 1); assert.equal(b1.length, 1); assert.equal(b1[0].ulus, 1); assert.equal(b1[0].meslek, 1);
  const b8 = botSec(botlar, 8); assert.equal(new Set(b8.map((b) => `${b.ulus}-${b.meslek}`)).size, 8);
  assert.equal(botSec(botlar, 50).length, 50); assert.equal(new Set(botSec(botlar, 50).map((b) => b.id)).size, 50);
});

test('20 Priest: ulus başına 5 int + 5 str; str yolunun bonus puanı str/sta', () => {
  const p = priestPlani();
  assert.equal(p.length, 20);
  for (const ulus of [1, 2]) for (const yol of ['int', 'str']) assert.equal(p.filter((b) => b.ulus === ulus && b.meslek === 4 && b.yol === yol).length, 5);
  const s = statDagit(4, () => 0.5, 'str'), i = statDagit(4, () => 0.5, 'int');
  assert.ok(s.str === TABAN_STAT[4].str + 5 && s.int === TABAN_STAT[4].int && i.int === TABAN_STAT[4].int + 5 && i.str === TABAN_STAT[4].str);
});
