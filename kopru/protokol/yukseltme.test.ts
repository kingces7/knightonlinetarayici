import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { ORS_PARSOMENLERI, ORS_REVERSE, orsDuyurusu,orsEfekti, orsKurali, orsPaketi, orsSiralari, orsUygula, takiSiralari, yukseltmeIstegi, type OrsVerisi } from './yukseltme.ts';

test('sıralar: parşömen ve Trina hangi sırayla verilirse verilsin [eşya, parşömen, Trina]; bozuk dizilim null', () => {
  const canta = [100110001, 379221000, 353000000, 379016000, 0];
  const s = (esya: number, m: number[]) => orsSiralari((y) => canta[y] ?? 0, esya, m)?.map((x) => x.yuva) ?? null;
  assert.deepEqual(s(0, [1]), [0, 1]);
  assert.deepEqual(s(0, [2, 1]), [0, 1, 2]);
  assert.equal(s(0, [2]), null); // yalnız Trina
  assert.equal(s(0, [1, 3]), null); // iki parşömen
  assert.equal(s(0, [1, 1]), null); // aynı yuva iki kez
  assert.equal(s(0, [1, 4]), null); // boş yuva
  assert.equal(s(1, [1]), null); // eşya = parşömen
  assert.equal(s(4, [1]), null); // eşya yok
});

test('istek: eşya + parşömen (+ Trina), kalan sıralar boş', () => {
  const beklenen = (dolu: [number, number][]) => {
    const y = new PaketYazici().u8(2).u8(1).u16(10005);
    for (const [no, yuva] of dolu) y.i32(no).i8(yuva);
    for (let i = dolu.length; i < 10; i++) y.i32(0).i8(-1);
    assert.equal(y.uzunluk, 54);
    return y.baytlar();
  };
  const esya = { no: 100110001, yuva: 3 }, parsomen = { no: 379221000, yuva: 0 };
  assert.deepEqual(yukseltmeIstegi(10005, [esya, parsomen]), beklenen([[100110001, 3], [379221000, 0]]));
  assert.deepEqual(yukseltmeIstegi(10005, [esya, parsomen, { no: 353000000, yuva: 5 }]), beklenen([[100110001, 3], [379221000, 0], [353000000, 5]]));
});

test('cevaplar: açma, başarı, yanma (logos baytı), boş ret', () => {
  assert.deepEqual(orsPaketi(Uint8Array.of(1, 0x15, 0x27)), { tur: 'ac', npcId: 10005 });
  const liste = [{ no: 100110002, yuva: 3 }, { no: 379221000, yuva: 0 }];
  const govde = (kod: number) => { const y = new PaketYazici().u8(2).u8(1).i8(kod); if (kod === 0) y.u8(0); for (const e of liste) y.i32(e.no).i8(e.yuva); return y.baytlar(); };
  assert.deepEqual(orsPaketi(govde(1)), { tur: 'sonuc', kod: 1, esyalar: liste });
  assert.deepEqual(orsPaketi(govde(0)), { tur: 'sonuc', kod: 0, esyalar: liste });
  assert.deepEqual(orsPaketi(Uint8Array.of(2, 1, 2)), { tur: 'sonuc', kod: 2, esyalar: [] });
  assert.equal(orsPaketi(Uint8Array.of(7, 1, 1)), null);
});

test('örs efekti ve duyuru', () => {
  assert.deepEqual(orsEfekti(Uint8Array.of(8, 1, 0x15, 0x27)), { basarili: true, npcId: 10005 });
  assert.deepEqual(orsEfekti(Uint8Array.of(8, 0, 0x15, 0x27)), { basarili: false, npcId: 10005 });
  assert.equal(orsEfekti(Uint8Array.of(5, 1, 0, 0)), null);
  const g = new PaketYazici().u8(2).u8(5).u8(0).yazi('Deneme', false).u32(100110007).i8(-1).baytlar();
  assert.deepEqual(orsDuyurusu(g), { basarili: false, ad: 'Deneme', no: 100110007 });
  assert.equal(orsDuyurusu(Uint8Array.of(2, 4, 0)), null);
});

test('kural: hedef, ItemClass kısıtı, son ayar satırı, uymayanlar', () => {
  const veri: OrsVerisi = {
    ayar: [[379221000, 5, 1, 1], [379221000, 5, 1, 5000], [379016000, 5, 99, 40000]],
    grup: [['5,1,1', '221000:1 16000:2', '100110001,10'], ['5,9,3', '221000:1 16000:1', '200000001']],
  };
  const k = orsKurali(veri);
  assert.deepEqual(k(100110001, 379221000), { yeni: 100110002, ucret: 5000 });
  assert.deepEqual(k(100110011, 379016000), { yeni: 100110013, ucret: 40000 });
  assert.equal(k(200000001, 379221000), null); // sınıf 3 düşük parşömen almaz
  assert.deepEqual(k(200000001, 379016000), { yeni: 200000002, ucret: 40000 });
  assert.equal(k(100110001, 379021000), null); // bu parşömenle satır yok
  assert.equal(k(1, 379221000), null);
});

test('kural: ücret aile sınıfı ve seviyeye göre, bütün yükseltme parşömenlerinde aynı; unique ve diğer parşömenler tablodan', () => {
  const k = orsKurali({
    ayar: [[379221000, 5, 99, 1], [379205000, 5, 99, 2], [379021000, 5, 99, 3], [379021000, 4, 99, 4], [379026000, 5, 99, 5], [379221000, 5, 99, 9, 353000000]],
    grup: [['5,6,1', '221000:1 205000:1 21000:1 26000:1', '100000006'], ['5,3,2', '205000:1', '200000003'], ['5,7,3', '21000:1', '300000007'], ['4,6,1', '21000:1', '400000006'], ['5,2,1', '221000:1', '100000012']],
  });
  for (const p of [379221000, 379205000, 379021000, 379152000]) assert.equal(k(100000006, p)?.ucret, 20_000, `low +6 ${p}`);
  assert.equal(k(100000006, 379221000, 353000000)?.ucret, 20_000);
  assert.equal(k(100000006, 379026000)?.ucret, 5); // enchant parşömeni: ücret değişmez
  assert.equal(k(200000003, 379205000)?.ucret, 50_000);
  assert.equal(k(300000007, 379021000)?.ucret, 1_000_000);
  assert.equal(k(400000006, 379021000)?.ucret, 4); // unique
  assert.equal(k(100000012, 379221000)?.ucret, 1); // kuralda yazmayan seviye
});

test('kural: Trina kendi ayar satırını ister, Trina\'sız satır onun yerine geçmez', () => {
  const k = orsKurali({
    ayar: [[379221000, 5, 1, 5000, 0], [379221000, 5, 1, 7000, 353000000], [379016000, 5, 1, 40000, 0]],
    grup: [['5,1,1', '221000:1 16000:2', '100110001']],
  });
  assert.deepEqual(k(100110001, 379221000), { yeni: 100110002, ucret: 5000 });
  assert.deepEqual(k(100110001, 379221000, 353000000), { yeni: 100110002, ucret: 7000 });
  assert.equal(k(100110001, 379221000, 700002000), null); // yanlış Trina
  assert.equal(k(100110001, 379016000, 353000000), null); // bu parşömenin Trina'sı yok
});

test('element, dispel, enchant ve Reduce parşömenleri: listede (Reverse değil), ItemClass sınıf kısıtı onlara da uygulanır', () => {
  assert.equal(ORS_PARSOMENLERI.length, 51);
  assert.equal(new Set(ORS_PARSOMENLERI).size, 51);
  assert.ok(!ORS_PARSOMENLERI.includes(ORS_REVERSE));
  const hepsi = [379025000, 379214000, 379229000, 379138000, 379215000, 379235000, 379017000, 379206000, 379222000];
  const k = orsKurali({
    ayar: hepsi.map((p) => [p, 5, 99, 0, 0]),
    grup: [1, 2, 3, 4].map((sinif) => [`5,1,${sinif}`, hepsi.map((p) => `${p - 379000000}:40`).join(' '), String(sinif * 1000)]),
  });
  const gecen = (sinif: number) => hepsi.filter((p) => k(sinif * 1000, p));
  assert.deepEqual(gecen(1), hepsi);
  assert.deepEqual(gecen(2), [379025000, 379214000, 379138000, 379215000, 379017000, 379206000]); // düşük sınıf parşömen almaz
  assert.deepEqual(gecen(3), [379025000, 379138000, 379017000]); // yalnız yüksek
  assert.deepEqual(gecen(4), []);
});

test('takı: [takı×3, parşömen, Trina?], alt 3, unique yalnız +0, yanma cevabında logos baytı yok', () => {
  const canta = [310110000, 310110000, 310110000, 379159000, 354000000, 310120000, 379221000];
  const s = (takilar: number[], m: number[]) => takiSiralari((y) => canta[y] ?? 0, takilar, m)?.map((x) => x.yuva) ?? null;
  assert.deepEqual(s([2, 0, 1], [4, 3]), [2, 0, 1, 3, 4]);
  assert.deepEqual(s([0, 1, 2], [3]), [0, 1, 2, 3]);
  assert.equal(s([0, 1], [3]), null); // iki takı
  assert.equal(s([0, 0, 0], [3]), null); // aynı yuva üç kez
  assert.equal(s([0, 1, 5], [3]), null); // farklı takı
  assert.equal(s([0, 1, 2], [4]), null); // yalnız Trina
  assert.equal(s([0, 1, 2], [6]), null); // takı parşömeni değil
  const istek = yukseltmeIstegi(10005, takiSiralari((y) => canta[y] ?? 0, [0, 1, 2], [3, 4])!, 3);
  assert.deepEqual([...istek.slice(0, 4), istek.length], [3, 1, 0x15, 0x27, 54]);
  const g = new PaketYazici().u8(3).u8(1).i8(0).i32(310110000).i8(0).i32(310110000).i8(1).baytlar();
  assert.deepEqual(orsPaketi(g), { tur: 'sonuc', kod: 0, esyalar: [{ no: 310110000, yuva: 0 }, { no: 310110000, yuva: 1 }] });

  const k = orsKurali({
    ayar: [[379159000, 4, 0, 100, 0], [379159000, 4, 0, 200, 354000000], [379159000, 4, 1, 300, 0], [379021000, 11, 99, 1, 0]],
    grup: [['4,0,8', '159000:1', '310110000'], ['4,1,8', '159000:1', '310110001'], ['4,0,3', '159000:1', '310120000'], ['11,0,0', '21000:1', '275002000']],
  });
  assert.deepEqual(k(310110000, 379159000), { yeni: 310110001, ucret: 100 });
  assert.deepEqual(k(310110000, 379159000, 354000000), { yeni: 310110001, ucret: 200 });
  assert.equal(k(310110001, 379159000), null); // +1 ve üstü kapalı
  assert.equal(k(310120000, 379159000), null); // takı sınıfı değil
  assert.equal(k(275002000, 379021000), null); // rebirth eşyası
});

test('stat takısı: birleştirme +6..+9, +10 takıya ilk bonus (parşömen sırada tanınır)', () => {
  const canta = [310110020, 310110020, 310110020, 379163000];
  assert.deepEqual(takiSiralari((y) => canta[y] ?? 0, [0, 1, 2], [3])?.map((x) => x.no), canta);
  const k = orsKurali({
    ayar: [[379159000, 5, 6, 5, 0], [379159000, 5, 9, 9, 0], [379159000, 5, 10, 1, 0], [379163000, 5, 10, 10, 0]],
    grup: [['5,5,0', '159000:1', '310110005'], ['5,6,0', '159000:1', '310110006'], ['5,9,0', '159000:1 163000:681', '310110009'], ['5,10,8', '159000:1 163000:651', '310110040']],
  });
  assert.deepEqual(k(310110006, 379159000), { yeni: 310110007, ucret: 5 });
  assert.deepEqual(k(310110009, 379159000), { yeni: 310110010, ucret: 9 });
  assert.equal(k(310110006, 379159000, 354000000), null); // Trina yalnız +0'da (stat takısına ayar satırı yok)
  assert.equal(k(310110005, 379159000), null); // +5 birleşmez
  assert.equal(k(310110040, 379159000), null); // +10 birleşmez
  assert.deepEqual(k(310110040, 379163000), { yeni: 310110691, ucret: 10 });
  assert.equal(k(310110009, 379163000), null); // bonus +9'a olmaz
});

test('2. ve 3. bonus: bonuslu takı ilk bonusun parşömeniyle +1 → +2 → +3; Compound ve dördüncü yok', () => {
  const k = orsKurali({
    ayar: [[379163000, 5, 1, 11, 0], [379163000, 5, 2, 12, 0], [379163000, 5, 3, 13, 0], [379159000, 5, 1, 14, 0]],
    grup: [['5,1,8', '163000:1 159000:1', '310110691'], ['5,2,0', '163000:1', '310110692'], ['5,3,8', '163000:1', '310110693']],
  });
  assert.deepEqual(k(310110691, 379163000), { yeni: 310110692, ucret: 11 });
  assert.deepEqual(k(310110692, 379163000), { yeni: 310110693, ucret: 12 });
  assert.equal(k(310110693, 379163000), null); // en fazla 3 bonus
  assert.equal(k(310110691, 379159000), null); // Compound bonuslu takıya basmaz
  assert.equal(k(310110691, 379161000), null); // bu parşömenin tarifi yok
});

test('Blessed: 379152000 takma ad (tarif, ücret, Trina), satır eşyanın grubuna göre; orta/düşükte Trina\'lı satır yok', () => {
  const k = orsKurali({
    ayar: [[379021000, 5, 9, 10, 0, 1], [379021000, 5, 9, 30, 0, 3], [379021000, 5, 9, 20, 0, 2], [379021000, 5, 9, 31, 700002000, 3], [379205000, 5, 9, 50, 0, 0]], // +9: ücret kuralının yazmadığı seviye (tablodaki ücret görünür)
    grup: [['5,9,2,1', '21000:1 205000:1', '100000001'], ['5,9,3,3', '21000:1', '200000001']],
  });
  for (const p of [379021000, 379152000]) {
    assert.deepEqual(k(100000001, p), { yeni: 100000002, ucret: 10 });
    assert.deepEqual(k(200000001, p), { yeni: 200000002, ucret: 30 });
    assert.deepEqual(k(200000001, p, 700002000), { yeni: 200000002, ucret: 31 });
    assert.equal(k(100000001, p, 700002000), null);
  }
  assert.deepEqual(k(100000001, 379205000), { yeni: 100000002, ucret: 50 }); // grubu 0 olan satır her eşyaya
});

test('cevabın çantaya uygulanması: başarı, yanma, ret', () => {
  type E = { no: number; adet?: number };
  const yeni = (no: number): E => ({ no });
  const ilk = (): (E | null)[] => [{ no: 100110001 }, { no: 379221000, adet: 2 }, { no: 5 }];
  const liste = [{ no: 100110002, yuva: 0 }, { no: 379221000, yuva: 1 }];
  const c = ilk(); orsUygula(c, 1, liste, yeni);
  assert.deepEqual(c, [{ no: 100110002 }, { no: 379221000, adet: 1 }, { no: 5 }]);
  orsUygula(c, 0, liste, yeni);
  assert.deepEqual(c, [null, null, { no: 5 }]);
  const d = ilk(); orsUygula(d, 4, liste, yeni); orsUygula(d, 2, [], yeni);
  assert.deepEqual(d, ilk());
});
