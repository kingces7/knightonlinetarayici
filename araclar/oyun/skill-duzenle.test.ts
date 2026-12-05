// Skill Editor veri tarafı: hangi alan hangi skill'de görünür, sınırlar, oyuncu.json yaması ve MAGIC_TYPE1'in çift satırlı bir skill'inde yaz/geri al turu.
// Son test veritabanına yazar ve sonunda eski hâline döndürür; geçmiş ve oyuncu.json geçici dosyalara gider.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { BUFF_ALANLARI, hamDeger, ekranYazisi, kopyalar } from '../../client/src/skill/alanlar.ts';
import { ayar, degisen, farkDenetle, geriAl, liste, oyuncuYamala, skillBilgisi, skillKaydet, type HamSkill } from './skill-duzenle.ts';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';

const ham = (ek: Partial<HamSkill>): HamSkill => ({ no: 109009, ad: 'x', tip: 3, tip2: 0, moral: 7, hazirlik: 10, menzil: 40, mana: 15, ice: null, bekleme: 60, turler: {}, ...ek });
const t3 = { DirectType: 1, Radius: 0, FirstDamage: -200, TimeDamage: 0, Duration: 0, AddDmgPercToUser: 0, AddDmgPercToNpc: 0 };
const t4 = { BuffType: 40, Radius: 0, Duration: 10, Speed: 60, AttackSpeed: 100 };

test('yalnız oyunda etkisi olan alanlar görünür', () => {
  const yakin = skillBilgisi(ham({ tip: 1, hazirlik: 0, turler: { 1: { Range: 0, Hit: 150, AddDamage: 0, AddDmgPercToUser: 0, AddDmgPercToNpc: 0 } } }), 'oyuncu');
  assert.ok(!('isabet' in yakin.degerler) && !('menzil' in yakin.degerler) && !('t1Alan' in yakin.degerler), 'yakın dövüşte isabet/menzil yok');
  assert.equal(yakin.degerler.t1Vurus, 150);
  const calismayan = skillBilgisi(ham({ tip: 1, hazirlik: 0, turler: { 4: t4 } }), 'oyuncu');
  assert.ok(!('t4Hiz' in calismayan.degerler) && calismayan.etkisiz.some(([ad]) => ad === 'Süreli etki'));
  const buz = skillBilgisi(ham({ tip2: 4, turler: { 3: t3, 4: t4 } }), 'oyuncu');
  assert.equal(buz.degerler.etkiSansi, null);
  assert.equal(buz.degerler.t4Hiz, 60);
  assert.ok(!('t4SaldiriHizi' in buz.degerler) && !('t3Alan' in buz.degerler), 'bu BuffType yalnız hızı okur; yarıçapı 0 olan alan skill’i değil');
  assert.ok(!('t3Ilk' in skillBilgisi(ham({ turler: { 3: { ...t3, DirectType: 9 } } }), 'oyuncu').degerler), 'özel DirectType salt okunur');
  const canavar = skillBilgisi(ham({ turler: { 3: t3 } }), 'canavar');
  assert.deepEqual(Object.keys(canavar.degerler), ['hazirlik', 't3Ilk', 't3Sureli', 't3Sure']);
  const iksir = skillBilgisi(ham({ no: 490014, moral: 1, turler: { 3: { ...t3, FirstDamage: 720 } } }), 'esya');
  assert.ok(!('bekleme' in iksir.degerler) && !('hazirlik' in iksir.degerler) && !('mana' in iksir.degerler) && !('t3Npc' in iksir.degerler));
  const hizParsomeni = skillBilgisi(ham({ tip: 4, moral: 1, turler: { 4: { ...t4, BuffType: 5 } } }), 'esya');
  assert.ok(!('t4SaldiriHizi' in hizParsomeni.degerler), 'saldırı hızı eşyada kapalı');
  assert.deepEqual(BUFF_ALANLARI[28], ['t4ACPct', 't4Hiz']);
});

test('yazı ↔ ham değer ve sınırlar; fark denetimi', () => {
  assert.equal(hamDeger('t3Ilk', '-1500'), -1500);
  assert.equal(hamDeger('t3Ilk', '-40000'), null);
  assert.equal(hamDeger('mana', '-1'), null);
  assert.equal(hamDeger('mana', '1; DROP'), null);
  assert.equal(hamDeger('etkiSansi', '25,5'), 2550);
  assert.equal(ekranYazisi('bekleme', 60), '5,4');
  assert.deepEqual(farkDenetle({ mana: 5 }, { mana: 5 }, { mana: 9 }), { mana: 9 });
  assert.throws(() => farkDenetle({ mana: 5 }, { mana: 4 }, { mana: 9 }), /değişmiş/);
  assert.throws(() => farkDenetle({ mana: 5 }, {}, { t3Ilk: 1 }), /yok/);
  assert.throws(() => farkDenetle({ mana: 5 }, { mana: 5 }, { mana: '9' as unknown as number }), /tam sayı/);
  assert.equal(degisen({ no: 1, degerler: { mana: 9 } }, { mana: 9, t3Ilk: 1 }), null);
  const b = (no: number, sayfa: number) => ({ no, sayfa, ad: 'Spark' });
  assert.deepEqual(kopyalar(b(109009, 1095), [b(103009, 1030), b(110009, 1105), b(209009, 2095)]).map((x) => x.no), [110009, 209009]);
});

test('oyuncu.json yaması yalnız oyunun okuduğu yerlere yazar', () => {
  const o = { beceri: { 5: { msp: 1, tip1: { vurus: 100 }, tip3: { ilk: -5 } } as Record<string, unknown> }, yavaslatma: { 5: { hiz: 60 } } };
  oyuncuYamala(o, [{ skill: 5, degerler: { mana: 2, t1Vurus: 200, t3Ilk: -9, t4Hiz: 50, t1User: 7, t7Hasar: 3 } }]);
  assert.deepEqual(o, { beceri: { 5: { msp: 2, tip1: { vurus: 200 }, tip3: { ilk: -9 } } }, yavaslatma: { 5: { hiz: 50 } } });
});

// Başarısız olursa: sahada doğan bir canavarın modeli eksik demektir (node model/cli.ts <model no>).
test('veritabanı: canavar listesindeki her skill’in resmi (modeli) var', () => {
  const canavarlar = liste().filter((s) => s.grup === 'canavar');
  assert.ok(canavarlar.length > 50);
  assert.deepEqual(canavarlar.filter((s) => !s.model || !fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'karakter', `${s.model}.glb`))).map((s) => s.no), []);
});

test('veritabanı: MAGIC_TYPE1’de çift satırlı skill’de yalnız ilk satır yazılır, geri alınır', async () => {
  const NO = 102007;
  const satirlar = () => sqlSorgu(`SELECT Hit, AddDamage, Range FROM MAGIC_TYPE1 WHERE iNum = ${NO}`).map((r) => r.map(Number));
  const once = satirlar();
  assert.equal(once.length, 2);
  const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-skill-'));
  ayar.gecmis = path.join(klasor, 'gecmis.jsonl');
  ayar.oyuncu = path.join(klasor, 'oyuncu.json');
  fs.writeFileSync(ayar.oyuncu, JSON.stringify({ beceri: { [NO]: { tip1: { vurus: once[0][0] } } } }));
  const vurus = once[0][0];
  const { kayit } = await skillKaydet(NO, { t1Vurus: vurus }, { t1Vurus: vurus + 1 });
  try {
    assert.deepEqual(satirlar(), [[vurus + 1, once[0][1], once[0][2]], once[1]]);
    assert.equal(JSON.parse(fs.readFileSync(ayar.oyuncu, 'utf8')).beceri[NO].tip1.vurus, vurus + 1);
  } finally {
    await geriAl(kayit!.no);
  }
  assert.deepEqual(satirlar(), once);
  fs.rmSync(klasor, { recursive: true });
});
