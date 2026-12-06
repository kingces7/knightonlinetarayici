// İstemcinin Item Editor katmanı (ek.json `duzenlenen` / `yeni`): client/src/oyun/veri.ts, sahte fetch ile.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esyaBulSunucu, esyaDegeriUygula, esyaFiyatiAyarla, magazaSayfalari, magazaYukle, silahModelNo, tumEsyalariYukle } from '../../client/src/oyun/veri.ts';

const taban = (no: number, ad: string) => ({ no, ad, aciklama: '', simge: 'ikon/a.png', tur: 'silah', tip: 21, yuva: 1, hasar: 10, gecikme: 100, savunma: 0, fiyat: 50 });
const dosyalar: Record<string, unknown> = {
  '/esya/tum.json': [taban(110110000, 'Dagger')],
  '/esya/ek.json': {
    alanlar: [], unique: [], ek: {}, ad: { 110110000: 'Yeni Ad' }, fiyat: { 110110000: 70 },
    deger: { 110110000: [0, 11, 20, 0, 0, 0, 0, 0, 0] },
    duzenlenen: { 110110000: { hasar: 99, simge: '/esya/ikon/b.png', fiyat: 60 } },
    yeni: { 110990000: { ...taban(110990000, 'Copy Dagger'), simge: '/esya/ikon/a.png', modelNo: 110110000 } },
  },
  '/magaza/magaza.json': { gruplar: { 1: [[110110000, 0]] }, esyalar: { 110110000: taban(110110000, 'Dagger') } },
};
globalThis.fetch = (async (u: string) => ({ json: async () => structuredClone(dosyalar[u]) })) as unknown as typeof fetch;

test('düzenlenen alanlar en son uygulanır, +N\'e sızmaz; yeni eşya ve mağaza kopyası', async () => {
  await tumEsyalariYukle(); await magazaYukle();
  const e = esyaBulSunucu(110110000);
  assert.deepEqual([e.ad, e.hasar, e.simge], ['Yeni Ad', 99, '/esya/ikon/b.png']);
  const g = esyaDegeriUygula(e);
  assert.deepEqual([g.hasar, g.dayanim, g.fiyat], [99, 20, 60]); // düzenleme deger/fiyat katmanlarının üstünde
  assert.equal(esyaBulSunucu(110110007).hasar, 10); // +7 taban tanımını kullanır, +0 değişikliği sızmaz
  const m = magazaSayfalari(1)![0][0];
  assert.deepEqual([m.ad, m.hasar, m.fiyat], ['Yeni Ad', 99, 60]);
  esyaFiyatiAyarla(110110000, 80); // Drop Editor'de sonradan değişen fiyat hemen görünür
  assert.deepEqual([esyaDegeriUygula(e).fiyat, magazaSayfalari(1)![0][0].fiyat], [80, 80]);
  const y = esyaBulSunucu(110990000);
  assert.deepEqual([y.ad, y.sunucuNo, y.simge], ['Copy Dagger', 110990000, '/esya/ikon/a.png']);
  assert.deepEqual([silahModelNo(110990000), silahModelNo(110110000)], [110110000, 110110000]);
});
