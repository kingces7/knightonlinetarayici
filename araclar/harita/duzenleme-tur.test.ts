// Ad / boy (tür) değişiklikleri: şema, halkadaki boy hesabı ve duzenleme-uygula.ts'in SQL'i (gerçek veritabanında --sina: hiçbir şey kalıcı yazılmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { adHatasi, canavarTabani, duzenlemeDenetle, npcTabani } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';
import { uygulananlariCikar } from './carpisma-uygula.ts';
import { boyHesapla } from '../../client/src/duzenleyici/yonHalkasi.ts';
import { sqlSorgu } from '../tarama/sql.ts';
import { KOK } from '../../botlar/ortak.ts';

const dosya = (turler: object[]) => ({ surum: 1, harita: 'x', nesneler: { degisti: [], silindi: [], eklendi: [] }, npc: [], canavar: [], turler });

test('ad kuralı: Latin1 dışı harf, boşluk, uzunluk ve | $ reddedilir', () => {
  for (const iyi of ["Kecoon Chief's", 'Çömez Muhafiz', '[Merchant] Lyla', '<Gate>']) assert.equal(adHatasi(iyi), null, iyi);
  for (const kotu of ['', ' a', 'a ', 'Muhafız', 'Şef', 'a|b', 'a$b', 'a\nb', 'x'.repeat(41), 'Ω']) assert.notEqual(adHatasi(kotu), null, JSON.stringify(kotu));
});

test('şema: tür değişikliği; boy yalnız canavarda, değişen alan şart, yinelenen reddedilir', () => {
  const t = { tur: 'canavar', sid: 5, eski: { ad: 'Kecoon', boyut: 100 }, boyut: 150 };
  assert.deepEqual(duzenlemeDenetle(dosya([t]), 'x').turler, [t]);
  assert.equal(duzenlemeDenetle(dosya([]), 'x').turler, undefined);
  for (const kotu of [{ ...t, tur: 'npc' }, { ...t, boyut: 5 }, { ...t, boyut: undefined }, { ...t, ad: 'Şef' }, { ...t, eski: { ad: 'Kecoon' } }, { ...t, eski: { ad: 'a$(x)', boyut: 100 } }]) assert.throws(() => duzenlemeDenetle(dosya([kotu]), 'x'), /turler\[0\]/);
  assert.throws(() => duzenlemeDenetle(dosya([t, t]), 'x'), /birden çok/);
});

test('uygulanan tür kaydı dosyadan çıkar; kalan yoksa alan yazılmaz', () => {
  const a = { tur: 'canavar', sid: 5, eski: { ad: 'Kecoon', boyut: 100 }, boyut: 150 } as const, b = { tur: 'npc', sid: 7, eski: { ad: 'Guard' }, ad: 'Muhafiz' } as const;
  const yol = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ke-tur-')), 'x.json');
  const oku = () => JSON.parse(fs.readFileSync(yol, 'utf8'));
  fs.writeFileSync(yol, JSON.stringify(dosya([a, b])));
  uygulananlariCikar(yol, 'x', 4096, { npc: [], canavar: [], turler: [{ ...a }] }, 1);
  assert.deepEqual(oku().turler, [b]);
  uygulananlariCikar(yol, 'x', 4096, { npc: [], canavar: [], turler: [{ ...b }] }, 2);
  assert.equal('turler' in oku(), false);
});

test('halka: bir yarıçap dışarı iki kat, içeri yarı boy; Shift 10 adım; sınırlar', () => {
  assert.equal(boyHesapla(100, 5, 10, 5, false), 200);
  assert.equal(boyHesapla(100, 5, 0, 5, false), 50);
  assert.equal(boyHesapla(100, 5, 6, 5, true), 110);
  assert.equal(boyHesapla(600, 5, 30, 5, false), 1000);
  assert.equal(boyHesapla(15, 5, 0, 5, false), 10);
});

test('sınama: canavar adı+boyu ve NPC adı (K_NPC ve konum satırı) yazılır, geri alınır', () => {
  const harita = '14th_oldmoradon';
  const web = (ad: string) => JSON.parse(fs.readFileSync(path.join(KOK, 'donusturulmus', 'web', 'harita', harita, ad), 'utf8').replace(/^﻿/, ''));
  const npc = web('npc.json').npc as { sid: number; ad: string }[];
  const csid = (web('canavar.json').yerlesim as { sid: number }[])[0].sid;
  const canavarSorgusu = () => sqlSorgu(`SELECT RTRIM(strName), sSize FROM K_MONSTER WHERE sSid=${csid}`)[0];
  const [cad, cboy] = canavarSorgusu();
  const duz = npc.find((n) => n.sid < 10000)!, konumlu = npc.find((n) => n.sid >= 10000 && n.sid < 30000 && n.sid !== 29990)!;
  const yol = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ke-tur-')), `${harita}.json`);
  fs.writeFileSync(yol, JSON.stringify({ surum: 1, harita, nesneler: { degisti: [], silindi: [], eklendi: [] }, npc: [], canavar: [], npcTaban: npcTabani(web('npc.json').npc), canavarTaban: canavarTabani(web('canavar.json').yerlesim), turler: [
    { tur: 'canavar', sid: csid, eski: { ad: cad, boyut: Number(cboy) }, ad: "Sinama'adi", boyut: 130 },
    { tur: 'npc', sid: duz.sid, eski: { ad: duz.ad }, ad: 'Sinama Muhafiz' },
    { tur: 'npc', sid: konumlu.sid, eski: { ad: konumlu.ad }, ad: '[Sinama] Satici' },
  ] }));
  const calistir = () => spawnSync(process.execPath, [path.join(KOK, 'araclar', 'harita', 'duzenleme-uygula.ts'), harita, '--sina', '--dosya', yol], { encoding: 'utf8' });
  const r = calistir();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /#1 ad\/boy: 1 satır güncellendi; tür kaydı şimdi "Sinama'adi", boy %130/);
  assert.match(r.stdout, /#2 ad\/boy: 1 satır güncellendi; tür kaydı şimdi "Sinama Muhafiz"/);
  assert.match(r.stdout, /#3 ad\/boy: \d+ satır güncellendi/);
  assert.match(r.stdout, /veritabanı DEĞİŞMEDİ/);
  assert.deepEqual(canavarSorgusu(), [cad, cboy]);
  // veritabanındaki ad düzenleyicinin gördüğünden farklıysa hiçbir şey yazılmaz
  fs.writeFileSync(yol, JSON.stringify({ ...JSON.parse(fs.readFileSync(yol, 'utf8')), turler: [{ tur: 'canavar', sid: csid, eski: { ad: 'boyle bir ad yok' }, ad: 'X' }] }));
  const k = calistir();
  assert.equal(k.status, 1);
  assert.match(k.stdout + k.stderr, /eşleşen satır yok/);
});

const cift = sqlSorgu('SELECT TOP 1 sSid FROM K_MONSTER GROUP BY sSid HAVING COUNT(*) > 1')[0]?.[0];
test("K_MONSTER'da iki satırlı sid'in adı değiştirilemez", { skip: !cift && 'veritabanında yinelenen sid yok' }, () => {
  const harita = '14th_oldmoradon';
  const web = (ad: string) => JSON.parse(fs.readFileSync(path.join(KOK, 'donusturulmus', 'web', 'harita', harita, ad), 'utf8').replace(/^﻿/, ''));
  const ad = sqlSorgu(`SELECT TOP 1 RTRIM(strName) FROM K_MONSTER WHERE sSid=${cift}`)[0][0];
  const yol = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ke-tur-')), `${harita}.json`);
  fs.writeFileSync(yol, JSON.stringify({ surum: 1, harita, nesneler: { degisti: [], silindi: [], eklendi: [] }, npc: [], canavar: [], npcTaban: npcTabani(web('npc.json').npc), canavarTaban: canavarTabani(web('canavar.json').yerlesim), turler: [{ tur: 'canavar', sid: Number(cift), eski: { ad }, ad: 'Sinama' }] }));
  const r = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'harita', 'duzenleme-uygula.ts'), harita, '--sina', '--dosya', yol], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /K_MONSTER'da 2 satır/);
});
