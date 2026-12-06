// Item Editor yazma testi. GERÇEK veritabanına YAZMAZ (yalnız okur): tablolar tempdb'ye kopyalanır; bekleyen ve geçmiş geçici klasöre yazılır.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-esya-'));
process.env.KE_SQL_VERITABANI = 'tempdb';
process.env.KE_ESYA_BEKLEYEN = path.join(klasor, 'bekleyen.json');
process.env.KE_ESYA_GECMIS = path.join(klasor, 'gecmis.jsonl');
const { SQL_VERITABANI, sqlSorgu, sqlSayi } = await import('../tarama/sql.ts');
const y = await import('./esya-yaz.ts');
const { editorKatmani } = await import('./esya-ek.ts');
assert.equal(SQL_VERITABANI, 'tempdb');

const A = 156210001, B = 156210002, C = 156210003, D = 156210004, E = 156210005, IKSIRLI = 156210012; // Raptor ailesinin ilk 12 numarası
const TABLOLAR = 'ITEM, ITEM_SELLTABLE, MAGIC, ITEM_EDITOR_TAM_YEDEK, ITEM_EDITOR_YEDEK, ITEM_EDITOR_SATIS_YEDEK, ITEM_EDITOR_YENI';
const hucre = (no: number, sutun: string) => sqlSorgu(`SELECT ${sutun} FROM ITEM WHERE Num = ${no}`)[0]?.[0];
const asilindanFarkli = () => sqlSayi('SELECT COUNT(*) FROM (SELECT * FROM ITEM EXCEPT SELECT * FROM LILITH_MYKO.dbo.ITEM) x');
const gecmisBoyu = () => (fs.existsSync(y.ayar.gecmis) ? fs.statSync(y.ayar.gecmis).size : 0);
const bekleyenSayisi = () => { const b = y.bekleyenOku(); return Object.keys(b.degisiklik).length + Object.keys(b.yeni).length + b.silinecek.length; };

before(() => {
  sqlSorgu(`DROP TABLE IF EXISTS ${TABLOLAR};
    SELECT * INTO ITEM FROM LILITH_MYKO.dbo.ITEM WHERE Num BETWEEN ${A} AND ${IKSIRLI};
    SELECT TOP 1 * INTO ITEM_SELLTABLE FROM LILITH_MYKO.dbo.ITEM_SELLTABLE WHERE iSellingGroup <> 249000;
    SELECT TOP 1 * INTO MAGIC FROM LILITH_MYKO.dbo.MAGIC WHERE UseItem > 0`);
  sqlSorgu(`UPDATE ITEM_SELLTABLE SET Item1 = ${B}; UPDATE MAGIC SET UseItem = ${IKSIRLI}`);
});
after(() => { sqlSorgu(`DROP TABLE IF EXISTS ${TABLOLAR}`); fs.rmSync(klasor, { recursive: true, force: true }); });

test('değer denetimi: aralık, tür ve veritabanında saklanamayan harf', async () => {
  const l = await y.sutunlar(), s = (ad: string) => l.find((x) => x.ad === ad)!;
  assert.equal(y.degerOku(s('BuyPrice'), ' 5000 '), 5000);
  assert.throws(() => y.degerOku(s('Damage'), '-1'), /arası/);
  assert.throws(() => y.degerOku(s('BuyPrice'), '1,5'), /tam sayı/);
  assert.throws(() => y.degerOku(s('strName'), 'Kılıç'), /saklanamaz/);
  assert.throws(() => y.degerOku(s('strName'), '  '), /boş/);
  assert.match(y.sqlDeger(s('strName'), "x'); DROP TABLE ITEM;--"), /^CAST\(0x[0-9a-f]+ AS varchar\(50\)\)$/);
});

test('değiştirme yalnız bekleyene yazar; riskli alan ve coin açığı reddedilir', async () => {
  assert.equal(await y.degistir(A, { BuyPrice: '5000' }, false, false), 1);
  assert.deepEqual(y.bekleyenOku().degisiklik[A].BuyPrice, { once: 1161916, sonra: 5000 });
  assert.equal(hucre(A, 'BuyPrice'), '1161916');
  await y.degistir(A, { BuyPrice: '1161916' }, false, false); // eski değere dönünce bekleyen kalmaz
  assert.equal(bekleyenSayisi(), 0);
  await assert.rejects(y.degistir(A, { Kind: '21' }, false, false), /onay/);
  await assert.rejects(y.degistir(A, { Num: '5' }, false, true), /değiştirilemez/);
  await assert.rejects(y.degistir(A, { 'BuyPrice] = 0;--': '1' }, false, true), /böyle bir sütun yok/);
  await assert.rejects(y.degistir(B, { SellNpcType: '1', SellNpcPrice: '999999' }, false, false), /sınırsız coin/);
  assert.equal(bekleyenSayisi(), 0);
  assert.equal(await y.degistir(A, { strName: 'Deneme’s Édge' }, true, false), 12);
  assert.equal(y.bekleyenOku().degisiklik[B].strName.sonra, 'Deneme’s Édge(+2)');
  y.vazgec();
  assert.equal(bekleyenSayisi(), 0);
});

test('uygula: veritabanı, yedek, geçmiş; geri al her şeyi eski hâline getirir', async () => {
  await y.degistir(A, { BuyPrice: '5000', strName: 'Deneme’s Édge(+1)' }, false, false);
  const { kayit, kuralDosyasi } = await y.uygula();
  assert.equal(kuralDosyasi, false);
  assert.equal(hucre(A, 'BuyPrice'), '5000');
  assert.equal(hucre(A, 'strName'), 'Deneme’s Édge(+1)');
  assert.deepEqual(sqlSorgu('SELECT Num, BuyPrice FROM ITEM_EDITOR_YEDEK'), [[String(A), '1161916']]);
  assert.equal(sqlSayi(`SELECT COUNT(*) FROM ITEM_EDITOR_TAM_YEDEK WHERE Num = ${A} AND BuyPrice = 1161916`), 1);
  assert.equal(bekleyenSayisi(), 0);
  assert.equal(y.gecmisOku().kayitlar.length, 1);
  const katman = editorKatmani(klasor, () => undefined);
  assert.equal(katman.duzenlenen[A].fiyat, 5000);
  assert.equal(katman.adlar[A], 'Deneme’s Édge(+1)');

  assert.equal(await y.geriAl(kayit.no), 1);
  await y.uygula();
  assert.equal(asilindanFarkli(), 0);
  assert.deepEqual(editorKatmani(klasor, () => undefined).duzenlenen, {});
});

test('yeni eşya: kopya açılır, geri alınınca silinir, silme geri alınınca aynen döner', async () => {
  const [n] = await y.yeniEsya(A, undefined, 'Deneme Blade', false);
  assert.ok(y.numaraGecerli(n, A) && n % 1000 === 1 && Math.floor(n / 1000) !== 156210);
  const acma = (await y.uygula()).kayit;
  assert.equal(hucre(n, 'strName'), 'Deneme Blade');
  assert.equal(hucre(n, 'Damage'), hucre(A, 'Damage'));
  await y.degistir(n, { BuyPrice: '7' }, false, false);
  await y.uygula();
  assert.equal(sqlSayi(`SELECT COUNT(*) FROM ITEM_EDITOR_TAM_YEDEK WHERE Num = ${n}`), 0); // yeni eşyanın "ilk hâli" yoktur

  const kaynakTanimi = { no: A, ad: 'Raptor(+1)', simge: 'ikon/15621000.png', tur: 'silah', tip: 52, fiyat: 1161916 };
  const yeni = editorKatmani(klasor, (no) => (no === A ? kaynakTanimi : undefined)).yeni.get(n)!;
  assert.deepEqual([yeni.no, yeni.ad, yeni.modelNo, yeni.fiyat, yeni.simge, yeni.tur], [n, 'Deneme Blade', A, 7, '/esya/ikon/15621000.png', 'silah']);

  await y.geriAl(acma.no);
  const silme = (await y.uygula()).kayit;
  assert.equal(hucre(n, 'Num'), undefined);
  assert.equal(sqlSayi('SELECT COUNT(*) FROM ITEM_EDITOR_YENI'), 0);
  // kaynak o arada değişse de silinen kopya birebir döner
  await y.degistir(A, { Weight: '123' }, false, false);
  const agirlikKaydi = (await y.uygula()).kayit, agirlik = agirlikKaydi.ogeler[0].alanlar.Weight.once;
  await y.geriAl(silme.no);
  await y.uygula();
  assert.deepEqual([hucre(n, 'strName'), hucre(n, 'BuyPrice'), hucre(n, 'Weight')], ['Deneme Blade', '7', String(agirlik)]);

  // aynı Uygula'da kaynak hem değişip hem kopyalanırsa kopya eski (görülen) değeri alır
  const [m] = await y.yeniEsya(A, undefined, undefined, false);
  await y.degistir(A, { Weight: '124' }, false, false);
  await y.uygula();
  assert.deepEqual([hucre(m, 'Weight'), hucre(A, 'Weight')], ['123', '124']);

  const aile = await y.yeniEsya(A, undefined, 'Kopya', true);
  assert.equal(aile.length, 12);
  assert.equal(y.bekleyenOku().yeni[aile[1]].alanlar.strName.sonra, 'Kopya(+2)');
  y.vazgec();
  await assert.rejects(y.numaraOner(IKSIRLI), /kopyalanamaz/);
  await assert.rejects(y.yeniEsya(A, B, undefined, false), /dolu/);
  await assert.rejects(y.yeniEsya(A, 200000001, undefined, false), /ile başlamalı/);
});

test('ya hep ya hiç: çakışmada ve veritabanı hatasında hiçbir şey yazılmaz', async () => {
  await y.degistir(C, { BuyPrice: '1' }, false, false);
  sqlSorgu(`UPDATE ITEM SET BuyPrice = 2 WHERE Num = ${C}`);
  let boy = gecmisBoyu();
  await assert.rejects(y.uygula(), /değişmiş/);
  assert.deepEqual([hucre(C, 'BuyPrice'), gecmisBoyu(), bekleyenSayisi()], ['2', boy, 1]);
  y.vazgec();

  sqlSorgu('ALTER TABLE ITEM ADD CONSTRAINT ke_sinama CHECK (BuyPrice <> 777)');
  const once = hucre(D, 'BuyPrice');
  await y.degistir(D, { BuyPrice: '10' }, false, false);
  await y.degistir(E, { BuyPrice: '777' }, false, false);
  boy = gecmisBoyu();
  await assert.rejects(y.uygula(), /SQL hatası/);
  assert.deepEqual([hucre(D, 'BuyPrice'), gecmisBoyu(), bekleyenSayisi()], [once, boy, 2]);
  y.vazgec();
});
