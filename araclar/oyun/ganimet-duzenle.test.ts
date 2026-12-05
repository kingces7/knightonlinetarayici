// Ganimet düzenleyicisi: denetimler + veritabanında yaz/geri al turu (sahada olmayan, düşüşü ve zarı olmayan bir canavarda; sonunda satır kalmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { ayar, canavarListesi, canavarOku, FIYAT_AZAMI, fiyatKaydet, fiyatlar, satisKaydet, gecmisOzet, gecmisSatirlari, satisHesapla, dususKaydet, esyaAra, esyaUyarilari, geriAl, gecmisOku, yuvaDenetle, zarDenetle, zarKaydet, zarNormal, grupDenetle, grupKaydet, grupOku, gruplar, type Yuva } from './ganimet-duzenle.ts';

const bos = (): Yuva[] => Array.from({ length: 12 }, () => ({ no: 0, oran: 0 }));
const var_ = () => true, yok = () => false;

test('denetim: yalnız tam sayılar, sınırlar ve var olan eşyalar kabul edilir', () => {
  const liste = bos(); liste[0] = { no: 379016000, oran: 500 };
  assert.deepEqual(yuvaDenetle(liste, null, var_, var_), liste);
  const bozuk = (y: unknown) => { const l: unknown[] = bos(); l[0] = y; return () => yuvaDenetle(l, null, var_, var_); };
  assert.throws(bozuk({ no: '1; DROP TABLE ITEM', oran: 1 }));
  assert.throws(bozuk({ no: 379016000, oran: 10001 }));
  assert.throws(bozuk({ no: 379016000, oran: 1.5 }));
  assert.throws(bozuk({ no: 0, oran: 5 }));
  assert.throws(() => yuvaDenetle(liste, null, yok, yok));
  assert.deepEqual(yuvaDenetle(liste, liste, yok, yok), liste, 'veritabanında zaten duran değer değişmiyorsa engellenmez');
  assert.throws(() => yuvaDenetle(liste.slice(1), null, var_, var_));
  const takas = [liste[1], liste[0], ...liste.slice(2)];
  assert.deepEqual(yuvaDenetle(takas, liste, yok, yok), takas, 'yuva değiştirmek yeni eşya eklemek değildir');
  const z = { sira: 1, esik: 50, oran: 2500, esyalar: [180110008, 0, 0, 0, 0, 0, 0, 0] };
  assert.deepEqual(zarDenetle([z], var_), [z]);
  assert.deepEqual(zarDenetle([{ ...z, sira: 2 }, z], var_).map((x) => x.sira), [1, 2], 'sira düzenine konur');
  assert.deepEqual(zarDenetle([], var_), [], 'boş liste = zar yok');
  assert.throws(() => zarDenetle([{ ...z, esik: 0 }], var_));
  assert.throws(() => zarDenetle([{ ...z, esyalar: Array(8).fill(0) }], var_));
  assert.throws(() => zarDenetle([z, z], var_), /yineleniyor/);
  assert.throws(() => zarDenetle([{ ...z, sira: 0 }], var_));
  assert.throws(() => zarDenetle(Array.from({ length: 9 }, (_, i) => ({ ...z, sira: i + 1 })), var_), /en çok 8/);
  assert.throws(() => zarDenetle(z, var_), 'tek nesne kabul edilmez');
  assert.throws(() => zarDenetle([z], yok));
  assert.deepEqual(zarNormal({ esik: 5, oran: 100, esyalar: z.esyalar }), [{ sira: 1, esik: 5, oran: 100, esyalar: z.esyalar }], 'eski geçmiş kaydı');
  assert.deepEqual(zarNormal(null), []);
});

test('uyarılar: beyaz eşya ve +6 üstü', () => {
  assert.equal(esyaUyarilari(110610000, 'Stiletto', 11, 0).length, 1);
  assert.equal(esyaUyarilari(110610008, 'Stiletto(+8)', 11, 5).length, 1);
  assert.equal(esyaUyarilari(110610006, 'Stiletto(+6)', 11, 5).length, 0);
  assert.equal(esyaUyarilari(379016000, 'Upgrade Scroll', 98, 0).length, 0);
});

let sql = true;
try { sqlSorgu('SELECT 1'); } catch { sql = false; }

test('veritabanı: kaydet, bayat kayıt reddi, geri al', { skip: !sql && 'SQL Server yok' }, () => {
  const gercek = ayar.gecmis;
  ayar.gecmis = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ganimet-')), 'gecmis.jsonl');
  const sahadaki = new Set(canavarListesi().filter((c) => c.saha.length).map((c) => c.sid));
  const aday = sqlSorgu('SELECT m.sSid FROM K_MONSTER m WHERE m.sItem > 0 AND NOT EXISTS (SELECT 1 FROM K_MONSTER_ITEM i WHERE i.sIndex = m.sItem) AND NOT EXISTS (SELECT 1 FROM ZAR_DUSUSU z WHERE z.sSid = m.sSid) AND (SELECT COUNT(*) FROM K_MONSTER o WHERE o.sItem = m.sItem) = 1 ORDER BY m.sSid DESC')
    .map((r) => Number(r[0])).find((s) => !sahadaki.has(s));
  assert.ok(aday, 'uygun deneme canavarı yok');
  const { sid, sIndex } = canavarOku(aday);
  const ozel = (s: number) => canavarListesi().find((c) => c.sid === s)?.ozel;
  try {
    assert.deepEqual([ozel(32600), ozel(sid)], [true, false], 'bizim eklediğimiz canavar hep listede; dokunulmamış doğuşsuz olan değil');
    assert.ok(esyaAra('stiletto', 8, false).sonuc.some((e) => e.no === 110610008));
    const liste = bos(); liste[0] = { no: 379016000, oran: 100 };
    const k1 = dususKaydet(sid, null, liste)!;
    assert.equal(ozel(sid), true, 'düşüşü değiştirilen canavar listede kalır');
    assert.deepEqual(canavarOku(sid).yuvalar, liste);
    assert.throws(() => dususKaydet(sid, null, liste), { kod: 409 });
    assert.equal(dususKaydet(sid, liste, liste), null, 'değişiklik yoksa yazılmaz');
    const zar = { sira: 1, esik: 5, oran: 2500, esyalar: [110610008, 0, 0, 0, 0, 0, 0, 0] };
    const zar2 = { sira: 2, esik: 20, oran: 10000, esyalar: [379016000, 0, 0, 0, 0, 0, 0, 0] };
    const k2 = zarKaydet(sid, [], [zar])!;
    assert.deepEqual(canavarOku(sid).zarlar, [zar]);
    assert.throws(() => zarKaydet(sid, [], [zar2]), { kod: 409 });
    const k2b = zarKaydet(sid, [zar], [zar, zar2])!;
    assert.deepEqual(canavarOku(sid).zarlar, [zar, zar2]);
    geriAl(k2b.no);
    assert.deepEqual(canavarOku(sid).zarlar, [zar]);
    // tek zarlı dönemden kalan geçmiş kaydı (once/sonra tek nesne ya da null) hâlâ geri alınabilir
    const { sira: _, ...eskiZar } = zar;
    fs.appendFileSync(ayar.gecmis, JSON.stringify({ ...k2, no: 'eski-1', once: null, sonra: eskiZar }) + '\n');
    geriAl('eski-1');
    assert.deepEqual(canavarOku(sid).zarlar, []);
    geriAl(k1.no);
    assert.equal(canavarOku(sid).yuvalar, null);
    assert.throws(() => geriAl(k1.no), { kod: 409 });
    assert.equal(gecmisOku().length, 7);

    // aynı sIndex'li iki FARKLI satır: geri alma ikisini de kendi eski içeriğine döndürür
    const sutun = 'sIndex, iItem01, sPersent01';
    sqlSorgu(`INSERT INTO K_MONSTER_ITEM (${sutun}) VALUES (${sIndex}, 379016000, 100); INSERT INTO K_MONSTER_ITEM (${sutun}) VALUES (${sIndex}, 389016000, 200)`);
    const oku = () => sqlSorgu(`SELECT iItem01, sPersent01 FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex} ORDER BY iItem01`).map((r) => r.join(' '));
    const once = canavarOku(sid);
    assert.equal(once.satir, 2);
    const yeni = once.yuvalar!.map((y, i) => (i === 0 ? { no: 379016000, oran: 900 } : { no: y.no, oran: y.oran }));
    const k3 = dususKaydet(sid, once.yuvalar, yeni)!;
    assert.deepEqual(oku(), ['379016000 900', '379016000 900']);
    geriAl(k3.no);
    assert.deepEqual(oku(), ['379016000 100', '389016000 200']);
  } finally {
    sqlSorgu(`DELETE FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}; DELETE FROM ZAR_DUSUSU WHERE sSid = ${sid}`);
    fs.rmSync(path.dirname(ayar.gecmis), { recursive: true, force: true });
    ayar.gecmis = gercek;
  }
});

test('grup denetimi: ad ve eşya numaraları', () => {
  const g = { ad: ' Kılıçlar ', icerik: [110610006, 110610006] };
  assert.deepEqual(grupDenetle(g, null, var_), { ad: 'Kılıçlar', icerik: g.icerik });
  assert.throws(() => grupDenetle({ ...g, ad: '   ' }, null, var_));
  assert.throws(() => grupDenetle({ ...g, ad: 'x'.repeat(61) }, null, var_));
  assert.throws(() => grupDenetle({ ...g, ad: 'a\nb' }, null, var_));
  assert.throws(() => grupDenetle({ ...g, icerik: [9001] }, null, var_), 'grup numarası eşya yerine geçemez');
  assert.throws(() => grupDenetle({ ...g, icerik: ['1; DROP TABLE ITEM'] }, null, var_));
  assert.throws(() => grupDenetle({ ...g, icerik: Array(201).fill(110610006) }, null, var_));
  assert.throws(() => grupDenetle(g, null, yok), /veritabanında yok/);
  assert.deepEqual(grupDenetle(g, { ad: 'e', icerik: [110610006] }, yok).icerik, g.icerik, 'grupta zaten duran eşya engellenmez');
});

test('veritabanı: grup aç, düzenle, geri al', { skip: !sql && 'SQL Server yok' }, () => {
  const gercek = { ...ayar }, klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ganimet-grup-'));
  ayar.gecmis = path.join(klasor, 'gecmis.jsonl'); ayar.grupAdlari = path.join(klasor, 'grup-adlari.json');
  let no = 0;
  try {
    assert.throws(() => grupKaydet(0, null, { ad: 'x', icerik: [1] }));
    const ad = "Deneme çğışİ'; DROP TABLE ITEM; --";
    const a = grupKaydet(0, null, { ad, icerik: [] }); no = a.no;
    assert.ok(no >= 20000 && no < 30000);
    assert.deepEqual([grupOku(no).ad, grupOku(no).icerik, grupOku(no).salt], [ad, [], false]);
    assert.ok(gruplar().some((x) => x.no === no && x.ad === ad), 'boş ama adlı grup listede');
    assert.ok(Number(sqlSorgu('SELECT COUNT(*) FROM ITEM')[0][0]) > 1000, 'ad sorguya girmedi');
    const once = { ad, icerik: [] as number[] }, yeni = { ad: 'Deneme 2', icerik: [379016000, 379016000, 110610006] };
    const k = grupKaydet(no, once, yeni).kayit!;
    assert.deepEqual(grupOku(no).icerik, yeni.icerik);
    assert.throws(() => grupKaydet(no, once, yeni), { kod: 409 });
    assert.equal(grupKaydet(no, yeni, yeni).kayit, null);
    assert.throws(() => grupKaydet(8888, null, yeni), { kod: 404 });
    geriAl(k.no);
    assert.deepEqual([grupOku(no).ad, grupOku(no).icerik], [ad, []]);
    geriAl(a.kayit!.no);
    assert.equal(sqlSorgu(`SELECT COUNT(*) FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = ${no}`)[0][0], '0');
    assert.equal(grupOku(no).ad, '');
    assert.equal(gecmisOku().length, 4);
  } finally {
    if (no) sqlSorgu(`DELETE FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = ${no}`);
    fs.rmSync(klasor, { recursive: true, force: true });
    Object.assign(ayar, gercek);
  }
});

test('satış fiyatı: sunucu kuralı (alış/6; tam fiyat bayrağı; NPC sabit fiyatı)', () => {
  assert.deepEqual(satisHesapla(1000, 0, 0, 0), { alis: 1000, satis: 166, kural: '' });
  assert.deepEqual(satisHesapla(1000, 333, 0, 0).satis, 166, '1 dışındaki bayrak normal satış');
  assert.deepEqual(satisHesapla(1000, 1, 0, 0), { alis: 1000, satis: 1000, kural: 'tam' });
  assert.deepEqual(satisHesapla(1000, 1, 1, 77), { alis: 1000, satis: 77, kural: 'npc' });
  assert.equal(satisHesapla(1000, 0, 1, 0).satis, 166);
});

test('geçmiş: bozuk satır atlanır ve sayılır', () => {
  const dosya = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gecmis-')), 'g.jsonl');
  fs.writeFileSync(dosya, '{"no":"1"}\n<<<<<<< HEAD\n123\n\n{"no":"2"}\r\n');
  assert.deepEqual(gecmisSatirlari(dosya), { kayitlar: [{ no: '1' }, { no: '2' }], bozuk: 2 });
  fs.rmSync(path.dirname(dosya), { recursive: true, force: true });
});

test('veritabanı: fiyat değiştir, yedekle, geri al; bozuk geçmiş değeri SQL\'e girmez', { skip: !sql && 'SQL Server yok' }, () => {
  const gercek = ayar.gecmis, klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ganimet-fiyat-'));
  ayar.gecmis = path.join(klasor, 'gecmis.jsonl');
  const no = 110610008, sid = canavarListesi()[0].sid;
  const yedekte = () => sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NOT NULL SELECT BuyPrice FROM ITEM_EDITOR_YEDEK WHERE Num = ${no}`).map((r) => Number(r[0]));
  const oku = () => Number(sqlSorgu(`SELECT BuyPrice FROM ITEM WHERE Num = ${no}`)[0][0]);
  const eski = oku(), yedekVardi = yedekte().length > 0;
  try {
    for (const yeni of [-1, 1.5, '5', null, FIYAT_AZAMI + 1, '1; DROP TABLE ITEM']) assert.throws(() => fiyatKaydet(sid, no, eski, yeni), { kod: 400 });
    assert.throws(() => fiyatKaydet(sid, no, eski + 1, 5), { kod: 409 });
    assert.throws(() => fiyatKaydet(sid, 900000000, 0, 5), { kod: 400 }, 'Coin gibi özel kayıtta fiyat yok');
    assert.equal(fiyatKaydet(sid, no, eski, eski).kayit, null);
    const r = fiyatKaydet(sid, no, eski, eski + 600);
    assert.deepEqual([oku(), r.fiyat.alis, r.kayit!.tur, r.kayit!.esya, r.kayit!.sid], [eski + 600, eski + 600, 'fiyat', no, sid]);
    if (!yedekVardi) assert.deepEqual(yedekte(), [eski], 'yedek ilk hâli tutar');
    const r2 = fiyatKaydet(sid, no, eski + 600, 12);
    if (!yedekVardi) assert.deepEqual(yedekte(), [eski], 'ikinci değişiklikte yedek ezilmez');
    assert.throws(() => geriAl(r.kayit!.no), { kod: 409 });
    for (const bozuk of [{ sid: '1; DROP TABLE ITEM' }, { sIndex: '0 OR 1=1' }, { esya: '1 OR 1=1' }, { once: '0 WHERE 1=1' }]) {
      fs.appendFileSync(ayar.gecmis, JSON.stringify({ ...r2.kayit, no: 'bozuk', ...bozuk }) + '\n');
      assert.throws(() => geriAl('bozuk'), { kod: 400 });
      fs.writeFileSync(ayar.gecmis, fs.readFileSync(ayar.gecmis, 'utf8').split('\n').filter((s) => !s.includes('"bozuk"')).join('\n'));
      assert.equal(oku(), 12);
    }
    geriAl(r2.kayit!.no); geriAl(r.kayit!.no);
    assert.equal(oku(), eski);
    const ilk = gecmisOzet()[0];
    assert.equal('tur' in ilk && ilk.tur, 'fiyat');
  } finally {
    sqlSorgu(`UPDATE ITEM SET BuyPrice = ${eski} WHERE Num = ${no}`);
    if (!yedekVardi) sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NOT NULL DELETE FROM ITEM_EDITOR_YEDEK WHERE Num = ${no}`);
    fs.rmSync(klasor, { recursive: true, force: true });
    ayar.gecmis = gercek;
  }
});

test('veritabanı: satış fiyatı sabitle, otomatiğe döndür, geri al; mağazada coin açığı reddedilir', { skip: !sql && 'SQL Server yok' }, () => {
  const gercek = ayar.gecmis, klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ganimet-satis-'));
  ayar.gecmis = path.join(klasor, 'gecmis.jsonl');
  const sid = canavarListesi()[0].sid, sutunlar = Array.from({ length: 24 }, (_, i) => `Item${i + 1}`).join(', ');
  const no = Number(sqlSorgu(`SELECT TOP 1 i.Num FROM ITEM i JOIN ITEM_SELLTABLE s ON i.Num IN (${sutunlar}) WHERE s.iSellingGroup <> 249000 AND i.BuyPrice > 100 AND ISNULL(i.SellPrice, 0) = 0 AND ISNULL(i.SellNpcType, 0) = 0 AND ISNULL(i.Countable, 0) <> 2 ORDER BY i.Num`)[0][0]);
  const alan = () => sqlSorgu(`SELECT SellNpcType, SellNpcPrice FROM ITEM WHERE Num = ${no}`)[0];
  const yedekte = () => sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_SATIS_YEDEK') IS NOT NULL SELECT Num FROM ITEM_EDITOR_SATIS_YEDEK WHERE Num = ${no}`).length > 0;
  const ilkHal = alan(), alis = fiyatlar([no])[no].alis, yedekVardi = yedekte();
  try {
    for (const yeni of [0, -1, 1.5, '5', FIYAT_AZAMI + 1, '1; DROP TABLE ITEM']) assert.throws(() => satisKaydet(sid, no, null, yeni), { kod: 400 });
    assert.throws(() => satisKaydet(sid, no, 5, 7), { kod: 409 });
    assert.throws(() => satisKaydet(sid, no, null, alis + 1), { kod: 400, message: /sınırsız coin/ });
    assert.equal(satisKaydet(sid, no, null, null).kayit, null);
    const r = satisKaydet(sid, no, null, alis - 1);
    assert.deepEqual([r.fiyat.satis, r.fiyat.kural, alan(), r.kayit!.tur, yedekte()], [alis - 1, 'npc', ['1', String(alis - 1)], 'satis', true]);
    assert.throws(() => fiyatKaydet(sid, no, alis, alis - 2), { kod: 400 }, 'alış sabit satışın altına indirilemez');
    const r2 = satisKaydet(sid, no, alis - 1, null);
    assert.deepEqual([r2.fiyat.kural, r2.fiyat.satis], ['', Math.floor(alis / 6)]);
    assert.throws(() => geriAl(r.kayit!.no), { kod: 409 });
    geriAl(r2.kayit!.no); geriAl(r.kayit!.no);
    assert.deepEqual(alan(), ilkHal, 'ham değerler (NULL dahil) birebir döner');
  } finally {
    const [tur, fiyat] = ilkHal.map((x) => (x === '' ? 'NULL' : Number(x)));
    sqlSorgu(`UPDATE ITEM SET SellNpcType = ${tur}, SellNpcPrice = ${fiyat} WHERE Num = ${no}`);
    if (!yedekVardi) sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_SATIS_YEDEK') IS NOT NULL DELETE FROM ITEM_EDITOR_SATIS_YEDEK WHERE Num = ${no}`);
    fs.rmSync(klasor, { recursive: true, force: true });
    ayar.gecmis = gercek;
  }
});
