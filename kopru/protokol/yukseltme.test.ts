import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { orsDuyurusu, orsEfekti, orsKurali, orsPaketi, orsUygula, yukseltmeIstegi, type OrsVerisi } from './yukseltme.ts';

test('istek: eşya + parşömen, kalan sekiz sıra boş', () => {
  const y = new PaketYazici().u8(2).u8(1).u16(10005).i32(100110001).i8(3).i32(379221000).i8(0);
  for (let i = 0; i < 8; i++) y.i32(0).i8(-1);
  assert.deepEqual(yukseltmeIstegi(10005, 100110001, 3, 379221000, 0), y.baytlar());
  assert.equal(y.uzunluk, 54);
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
    grup: [['5,1,1', '221000:1 16000:2', '100110001,10'], ['5,1,3', '221000:1 16000:1', '200000001']],
  };
  const k = orsKurali(veri);
  assert.deepEqual(k(100110001, 379221000), { yeni: 100110002, ucret: 5000 });
  assert.deepEqual(k(100110011, 379016000), { yeni: 100110013, ucret: 40000 });
  assert.equal(k(200000001, 379221000), null); // sınıf 3 düşük parşömen almaz
  assert.deepEqual(k(200000001, 379016000), { yeni: 200000002, ucret: 40000 });
  assert.equal(k(100110001, 379021000), null); // bu parşömenle satır yok
  assert.equal(k(1, 379221000), null);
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
