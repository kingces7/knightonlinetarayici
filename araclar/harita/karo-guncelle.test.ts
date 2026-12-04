import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { ayakIzi, dokunulanKarolar, izgaraDisiAyni, karoGuncelle, izgaraGuncellenebilir, karoOfseti, karoYaz, ucgenler, yedekleYaz } from './karo-guncelle.ts';
import { smdOku } from './smd.ts';
import { carpismaKaynagi, carpismaUret } from './carpisma-uret.ts';

const N = 16, B = 4;
const karo = (x: number, z: number) => x * N + z;
/** (x0,z0)-(x1,z1) arasında dikey duvar (iki üçgen). */
const duvar = (x0: number, z0: number, x1: number, z1: number) => [[x0, 0, z0, x1, 0, z1, x1, 3, z1], [x0, 0, z0, x1, 3, z1, x0, 3, z0]];
/** Köşesi (x,z) olan 12×12 m'lik dört duvarlı oda: dıştan 3×3 karoluk halka, ortasında tek iç karo. */
const oda = (x: number, z: number) => [...duvar(x + 2, z + 2, x + 10, z + 2), ...duvar(x + 10, z + 2, x + 10, z + 10), ...duvar(x + 10, z + 10, x + 2, z + 10), ...duvar(x + 2, z + 10, x + 2, z + 2)];

test('ayak izi duvar karolarını ve içini kapsar', () => {
  assert.equal(dokunulanKarolar(oda(0, 0), N, B).size, 8);
  const iz = ayakIzi(oda(0, 0), N, B);
  assert.equal(iz.size, 9);
  assert.ok(iz.has(karo(1, 1)));
});

test('taşıma: eski yer açılır, yeni yer kapanır; olay karosu ve başka duvarın karosu korunur', () => {
  const baska = duvar(1, 9, 3, 9); // eski odanın köşesindeki karoya da değen, taşınmayan duvar
  const orijinal = new Int16Array(N * N).fill(1);
  for (const i of ayakIzi(oda(0, 0), N, B)) orijinal[i] = 0;
  orijinal[karo(0, 1)] = 7; // eski yerde olay karosu
  orijinal[karo(9, 8)] = 5; // yeni yerde olay karosu
  const sonrakiYuzler = Float32Array.from([...oda(32, 32), ...baska].flat());
  const r = karoGuncelle(orijinal, N, B, sonrakiYuzler, [{ eski: oda(0, 0), yeni: oda(32, 32) }]);
  assert.equal(r.karo[karo(1, 1)], 1, 'eski iç açıldı');
  assert.equal(r.karo[karo(2, 2)], 1);
  assert.equal(r.karo[karo(0, 2)], 0, 'başka duvarın karosu kapalı kalır');
  assert.equal(r.karo[karo(0, 1)], 7);
  assert.equal(r.karo[karo(8, 8)], 0, 'yeni duvar kapandı');
  assert.equal(r.karo[karo(9, 8)], 5);
  assert.equal(r.karo[karo(9, 9)], 1, 'yeni yerde iç kapatılmaz (orijinal kural: yalnız duvarın bastığı karo)');
  assert.deepEqual(karoGuncelle(orijinal, N, B, sonrakiYuzler, []).karo, orijinal, 'düzenleme yoksa değişmez');
});

const SMD = path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd');
test('old_moradon: kural orijinal ızgarayı tutturur; yazma yalnız ızgarayı değiştirir', { skip: !fs.existsSync(SMD) && 'sunucu haritası yok' }, () => {
  const bayt = fs.readFileSync(SMD), s = smdOku(bayt);
  const d = dokunulanKarolar(ucgenler(s.yuzler), s.boyut, s.birim);
  const isabet = [...d].filter((i) => s.karoOlay[i] === 0).length / d.size;
  assert.ok(isabet > 0.98, `duvarlı karoların yalnız %${(isabet * 100).toFixed(1)}'i engel`);
  assert.ok(karoYaz(bayt, s.karoOlay).equals(bayt));
  const degisik = Int16Array.from(s.karoOlay); degisik[0] = 1 - Math.min(1, degisik[0]); degisik[degisik.length - 1] = 3;
  const yeni = karoYaz(bayt, degisik);
  assert.deepEqual(smdOku(yeni).karoOlay, degisik);
  assert.ok(izgaraDisiAyni(bayt, yeni));
  const baslik = Buffer.from(bayt); baslik[karoOfseti(bayt) - 1] ^= 1;
  assert.ok(!izgaraDisiAyni(bayt, baslik));
  assert.ok(!izgaraDisiAyni(bayt, bayt.subarray(0, bayt.length - 1)));
});

test('14th_oldmoradon: gerçek bir binayı taşımak/silmek', { skip: !fs.existsSync(SMD) && 'sunucu haritası yok' }, () => {
  const H = '14th_oldmoradon', k = carpismaKaynagi(H);
  const bos = () => ({ degisti: [], silindi: [] as number[], eklendi: [] });
  // en çok sunucu duvarı olan nesne
  const id = Number(Object.entries(k.sahiplik.nesneler).sort((a, b) => b[1].s.length - a[1].s.length)[0][0]);
  const n = k.nesneler[id];
  const hesapla = (nesneler: Parameters<typeof carpismaUret>[1]) => { const r = carpismaUret(H, nesneler); return karoGuncelle(k.s.karoOlay, k.s.boyut, k.s.birim, smdOku(r.smd).yuzler, r.parcalar ?? []); };
  assert.equal(hesapla(bos()).acilan.length + hesapla(bos()).kapanan.length, 0);
  const sil = hesapla({ ...bos(), silindi: [id] });
  assert.ok(sil.acilan.length > 0);
  assert.equal(sil.kapanan.length, 0);
  const tasima = { ...bos(), degisti: [{ id, konum: [n.konum[0] + 40, n.konum[1], n.konum[2] + 40] as [number, number, number], donus: n.donus, olcek: n.olcek }] };
  const t = hesapla(tasima);
  assert.ok(t.acilan.length > 0 && t.kapanan.length > 0);
  assert.deepEqual(hesapla(tasima).karo, t.karo, 'iki kez hesaplamak aynı sonucu verir');
});

test('yedekleYaz: eski içerik yedekte kalır, dosya yenisiyle değişir', () => {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), 'karo-'));
  try {
    const f = path.join(k, 'a.smd'); fs.writeFileSync(f, 'eski');
    const yedek = yedekleYaz(f, Buffer.from('yeni'), path.join(k, 'yedek'));
    assert.equal(fs.readFileSync(f, 'utf8'), 'yeni');
    assert.equal(fs.readFileSync(yedek, 'utf8'), 'eski');
    assert.ok(!fs.existsSync(`${f}.tmp`));
  } finally { fs.rmSync(k, { recursive: true, force: true }); }
});

test('eslantzone: sunucu duvarı olmayan nesnede client duvarı ızgarayı günceller', { skip: !fs.existsSync(path.join(SUNUCU_HARITA_DIZINI, 'k_eslant.smd')) && 'sunucu haritası yok' }, () => {
  const k = carpismaKaynagi('eslantzone');
  const id = Number(Object.entries(k.sahiplik.nesneler).filter(([, v]) => !v.s.length && v.o.length).sort((a, b) => b[1].o.length - a[1].o.length)[0][0]);
  const n = k.nesneler[id];
  const r = carpismaUret('eslantzone', { degisti: [{ id, konum: [n.konum[0] + 40, n.konum[1], n.konum[2] + 40], donus: n.donus, olcek: n.olcek }], silindi: [], eklendi: [] });
  assert.ok(r.parcalar![0].eski.length > 0 && r.parcalar![0].yeni.length === r.parcalar![0].eski.length);
  const g = karoGuncelle(k.s.karoOlay, k.s.boyut, k.s.birim, smdOku(r.smd).yuzler, r.parcalar!);
  assert.ok(g.kapanan.length > 0);
  assert.ok([...k.s.karoOlay].every((v, i) => v < 2 || g.karo[i] === v), 'çıkış karoları korunur');
});

test('izgaraGuncellenebilir: tamamı 0 ya da sahası 0 karoda olan haritaya dokunulmaz', () => {
  const yerler = (z: number) => Array.from({ length: 12 }, (_, i) => [i * 4, z] as [number, number]);
  const g = new Int16Array(N * N).fill(1); for (let x = 0; x < N; x++) g[karo(x, 0)] = 0;
  assert.equal(izgaraGuncellenebilir(new Int16Array(N * N), N, B, yerler(4)), false);
  assert.equal(izgaraGuncellenebilir(g, N, B, yerler(4)), true);
  assert.equal(izgaraGuncellenebilir(g, N, B, yerler(0)), false);
});
