import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAKAS_COIN, takasCevabi, takasEkleIstegi, takasIstegi, takasPaketi } from './takas.ts';
import { TakasDurumu, takasUygula, type TakasEsyaBilgisi } from './takasDurumu.ts';

const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));
const le = (n: number, uzunluk: number) => Array.from({ length: uzunluk }, (_, i) => (n >> (8 * i)) & 255);

test('takas istekleri ve gelen paketler (sunucu TradeHandler.cpp biçimi)', () => {
  assert.deepEqual([...takasIstegi(261)], [1, 5, 1]);
  assert.deepEqual([...takasCevabi(false)], [2, 0]);
  assert.deepEqual([...takasEkleIstegi(255, TAKAS_COIN, 100)], [3, 255, ...le(TAKAS_COIN, 4), 100, 0, 0, 0]);
  assert.deepEqual(takasPaketi(bayt('010501')), { komut: 1, isteyen: 261 });
  assert.deepEqual(takasPaketi(bayt('020100')), { komut: 2, kabul: true });
  assert.deepEqual(takasPaketi(bayt('020000')), { komut: 2, kabul: false });
  assert.deepEqual(takasPaketi(Uint8Array.from([4, ...le(389010000, 4), 3, 0, 0, 0, 1, 0, 0, 0, 0, 0])), { komut: 4, no: 389010000, adet: 3, dayanim: 1 });
  const bitti = Uint8Array.from([7, 1, ...le(5000, 4), 2, 0, 4, ...le(389010000, 4), 3, 0, 1, 0, 0, 0, 0, 0, 0, 7, ...le(120250000, 4), 1, 0, 40, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(takasPaketi(bitti), { komut: 7, basarili: true, coin: 5000, esyalar: [{ yuva: 4, no: 389010000, adet: 3, dayanim: 1 }, { yuva: 7, no: 120250000, adet: 1, dayanim: 40 }] });
  assert.deepEqual(takasPaketi(bayt('0700')), { komut: 7, basarili: false, coin: 0, esyalar: [] });
  assert.deepEqual(takasPaketi(bayt('08')), { komut: 8 });
});

const iksir = (adet: number) => ({ no: 389010000, adet, sayilabilir: true });

test('takas durumu: tek bekleyen ekleme, miktar/coin sınırı, 9 satır, aynı yığın iki yuvadan yok, takas edilemez', () => {
  const t = new TakasDurumu(); t.baslat('acik', 5);
  assert.equal(typeof t.ekle(0, 6, iksir(5)), 'string', 'yuvadakinden fazlası olmaz');
  assert.equal(typeof t.ekle(0, 3, iksir(5)), 'object');
  assert.match(t.ekle(1, 1, iksir(5)) as string, /bekleniyor/);
  t.eklemeSonucu(true);
  assert.equal(typeof t.ekle(0, 3, iksir(5)), 'string', 'kalan 2');
  assert.match(t.ekle(1, 1, iksir(5)) as string, /başka bir yuvadan/);
  assert.equal(typeof t.ekle('coin', 101, 100), 'string');
  assert.equal(typeof t.ekle('coin', 100, 100), 'object'); t.eklemeSonucu(true);
  assert.equal(typeof t.ekle('coin', 1, 100), 'string', 'verilen coin ikinci kez sayılmaz');
  for (let i = 2; i <= 9; i++) { assert.equal(typeof t.ekle(i, 1, { no: 120000000 + i }), 'object', `satır ${i}`); t.eklemeSonucu(true); }
  assert.match(t.ekle(20, 1, { no: 120000099 }) as string, /en çok 9/);
  assert.equal(typeof t.ekle(0, 2, iksir(5)), 'object', 'var olan yığın satırına eklenebilir'); t.eklemeSonucu(false);
  const u = new TakasDurumu(); u.baslat('acik', 5);
  for (const e of [{ no: 800112000 }, { no: 1, tip: 151 }]) assert.match(u.ekle(0, 1, e) as string, /cannot be traded/);
  assert.equal(typeof u.ekle(0, 1, { no: 910017000, sayilabilir: true, adet: 3 }), 'object', 'eski takas dışı aralığa istemci karışmaz: sunucu karar verir'); u.eklemeSonucu(false);
  u.onayladim = true; assert.match(u.ekle(0, 1, iksir(1)) as string, /Onayladıktan sonra/);
});

test('başarılı takas: verilen düşer, gelen yığına eklenir ya da boş yuvaya (boşalan yuva dahil) konur', () => {
  type E = TakasEsyaBilgisi & { dayanim?: number };
  const env: (E | null)[] = [iksir(5), { no: 120250000 }, iksir(2), null];
  takasUygula<E>(env, [{ yuva: 0, no: 389010000, adet: 2, sayilabilir: true }, { yuva: 1, no: 120250000, adet: 1, sayilabilir: false }, { yuva: 255, no: TAKAS_COIN, adet: 10, sayilabilir: true }],
    [{ yuva: 1, no: 130000000, adet: 1, dayanim: 30 }, { yuva: 2, no: 389010000, adet: 4, dayanim: 1 }], (no, adet, dayanim) => ({ no, adet, dayanim }));
  assert.deepEqual(env, [{ no: 389010000, adet: 3, sayilabilir: true }, { no: 130000000, adet: 1, dayanim: 30 }, { no: 389010000, adet: 6, sayilabilir: true }, null]);
});
