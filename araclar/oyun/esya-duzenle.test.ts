// Item Editor veri tarafı: saf işlevler + veritabanını yalnız OKUYAN tur (hiçbir şey yazmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sqlSayi, sqlSorgu } from '../tarama/sql.ts';
import { adGruplari, adKoku, aileEtiketi, ayrinti, betikVerisleri, eldeKapanisi, gorunenAd, grup, katalog, liste, satirlariKur, seviye, suz1098, type Kalem } from './esya-duzenle.ts';

test('1098 süzgeci ve Power Up Store bayrağı', () => {
  const k = new Map([1000000, 2000000, 3000000].map((no) => [no, { no, gorunen: `E${no}`, kind: 0, simge: '' } as Kalem]));
  assert.equal(suz1098(k, [], [2000000]), k, 'liste boşsa hiçbir şey gizlenmez');
  const g = suz1098(k, [1000000], [3000000]);
  assert.deepEqual([...g.keys()], [1000000, 3000000]);
  assert.deepEqual(satirlariKur(g, new Set(), new Set(), new Set([3000000])).map((s) => s.pus), [false, true]);
});

test('ad kökü ve görünen ad: +N atılır, client adı önce gelir', () => {
  assert.equal(adKoku('Raptor(+10)'), 'Raptor');
  assert.equal(adKoku('Iron Bow (+ 3) '), 'Iron Bow');
  assert.equal(seviye('Ruby Earring(+0)', 'Ruby Earring'), 10, '(+0) adlı eşya +10');
  assert.equal(seviye('Raptor(+7)', 'Raptor(+7)'), 7);
  assert.equal(seviye('Holy water', 'Holy water'), 0);
  const tum = new Map([[156210000, 'Raptor']]);
  assert.equal(gorunenAd(156210007, 'Raptor(+7)', tum, {}), 'Raptor(+7)');
  assert.equal(gorunenAd(156210000, 'x', tum, {}), 'Raptor');
  assert.equal(gorunenAd(156210007, 'x', tum, { 156210007: 'Panic Raptor' }), 'Panic Raptor');
  assert.equal(gorunenAd(999999999, 'Yalnız Sunucu', tum, {}), 'Yalnız Sunucu');
  assert.equal(adGruplari([{ no: 1, gorunen: 'Raptor(+1)' }, { no: 2, gorunen: 'raptor' }]).size, 1, 'aynı ad tek satır');
  assert.equal(aileEtiketi([11, 11, 0]), 'Reverse');
  assert.equal(aileEtiketi([0, 5, 1]), '');
});

test('elde edilebilir kapanışı: bütün girdiler gerekir, coin serbest, zincir izlenir, döngü kendini var etmez', () => {
  const e = eldeKapanisi([10, 20], [
    { girdi: [40], cikti: 50 }, // 40 sonradan elde edilir (sıra önemsiz)
    { girdi: [10, 20], cikti: 40 },
    { girdi: [10, 99], cikti: 60 }, // 99 yok
    { girdi: [900000000, 10], cikti: 70 },
    { girdi: [81], cikti: 80 }, { girdi: [80], cikti: 81 },
  ]);
  assert.deepEqual([...e].sort((a, b) => a - b), [10, 20, 40, 50, 70]);
});

test('betik verişleri: yalnız giriş olayından ulaşılan, görev istemeyen bloklar', () => {
  const lua = `
if (EVENT == 100) then
  SelectMsg(UID, 2, -1, 4131, NPC, 45487, 200,
    8975, 300);
end
if (EVENT == 200) then
  if (HowmuchItem(UID, 800420000) > 0) then
    RobItem(UID, 800420000, 1);
    GiveItem(UID, 927001607, 1)
    --GiveItem(UID, 111111000, 1)
  end
  EVENT = 201
end
if EVENT == 201 then RunExchange(UID, 77); RunGiveItemExchange(UID, 5) end
if (EVENT == 300) then
  if (CheckExistEvent(UID, 5, 1)) then GiveItem(UID, 222222000, 1); RunQuestExchange(UID, 88) end
end
if (EVENT == 999) then GiveItem(UID, 333333000, 1) end -- menüde yok
`;
  assert.deepEqual(betikVerisleri(lua, [100]), { verilen: [{ girdi: [800420000], cikti: 927001607 }], takaslar: [77], hediyeler: [5] });
  assert.deepEqual(betikVerisleri(lua, []), { verilen: [], takaslar: [], hediyeler: [] });
  // zarla seçilen takas satırı (Shozin, Moira): RollDice 0..n
  assert.deepEqual(betikVerisleri('if EVENT == 1 then\n Roll = RollDice(UID, 2) \n found = Roll + 12220\n RunRandomExchange(UID, found);\nend', [1]).takaslar, [12220, 12221, 12222]);
});

test('veritabanı (yalnız okuma): liste, aileler, ayrıntı', async () => {
  const l = await liste(), toplam = sqlSayi('SELECT COUNT(*) FROM ITEM');
  const gorunen = (await katalog()).gorunur.size, suzgecli = gorunen < toplam; // 1098 listeleri kuruluysa bir kısmı gizli
  assert.equal(l.reduce((t, s) => t + s.adet, 0), gorunen, 'her görünen numara tam bir satırda');
  assert.ok(l.length > 500 && l.length < 5000, `satır sayısı ${l.length}`); // 1098 süzgeciyle ~870, süzgeçsiz ~3160
  assert.equal(new Set(l.map((s) => s.ad.toLowerCase())).size, l.length, 'aynı ad iki satır olmuş');
  const raptor = l.find((s) => s.ad === 'Raptor')!;
  assert.ok(raptor && (suzgecli || raptor.aile >= 2) && raptor.simge && raptor.elde, JSON.stringify(raptor));
  const g = await grup(raptor.no);
  assert.ok(suzgecli || g.aileler.some((a) => a.etiket === 'Reverse'),'Reverse ailesi aynı satırda: ' + g.aileler.map((a) => `${a.kok}:${a.etiket}`));
  assert.ok(g.aileler.flatMap((a) => a.numaralar).some((n) => n.arti === 7));
  assert.equal((await grup(310110010)).aileler.flatMap((a) => a.numaralar).find((n) => n.no === 310110010)!.arti, 10);
  const a = await ayrinti(156210007);
  const alanlar = a.bolumler.flatMap((b) => b.alanlar.map(([ad]) => ad));
  const sutun = sqlSorgu("SELECT name FROM sys.columns WHERE object_id = OBJECT_ID('ITEM')").map((r) => r[0]);
  assert.deepEqual([...alanlar].sort(), [...sutun].sort(), 'her ITEM sütunu bir bölümde');
  assert.equal(a.bolumler[0].alanlar[0][1], '156210007');
  await assert.rejects(ayrinti('1; DROP TABLE ITEM'));
  await assert.rejects(grup(5));
  // Kaynak denetimi: GM Market tek başına bir eşyayı "elde edilebilir" yapmaz.
  const elde = (await katalog()).elde;
  console.log(`satır ${l.length}, elde edilebilir satır ${l.filter((s) => s.elde).length}, numara ${elde.size}/${toplam}`);
  assert.ok(l.some((s) => !s.elde), 'süzgeç hiçbir şeyi elemiyor');
  assert.ok(!elde.has(900017000), 'yalnız görev betiğinin verdiği eşya (Certificate of Victory) elde edilebilir sayılmaz');
});
