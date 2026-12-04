import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { carpismaKaynagi, carpismaUret, sunucuSmdAdi } from './carpisma-uret.ts';
import { carpismaBinYaz, smdOku } from './smd.ts';
import { opdYuzleri } from '../model/n3.ts';
import { bariyerleriAc } from './eslesme.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { OYUN_DIZINI, SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';

const H = '14th_oldmoradon';
const atla = (!fs.existsSync(path.join(OYUN_DIZINI, 'Zones', `${H}.opd`)) || !fs.existsSync(path.join(SUNUCU_HARITA_DIZINI, sunucuSmdAdi(H)))) && 'oyun/sunucu dosyaları yok';

// Canlı carpisma.bin düzenleme uygulanınca değişir; özgün hâli kaynaktan (.opd) üretilir.
const ozgunBin = () => { const od = new OyunDosyalari(); try { return carpismaBinYaz(bariyerleriAc(H, opdYuzleri(od.oku(`Zones/${H}.opd`)))).bin; } finally { od.kapat(); } };

const bos = () => ({ degisti: [], silindi: [], eklendi: [] });
const dilimler = (b: Buffer) => Array.from({ length: b.length / 36 }, (_, t) => b.toString('base64', t * 36, t * 36 + 36));
const smdYuzleri = (b: Buffer) => { const f = smdOku(b).yuzler; return dilimler(Buffer.from(f.buffer, f.byteOffset, f.byteLength)); };
/** Hem S hem O yüzü olan, kesin sahipli ilk nesne */
const ornekNesne = () => {
  const k = carpismaKaynagi(H);
  const [id, x] = Object.entries(k.sahiplik.nesneler).find(([, n]) => n.kesinlik === 'vmesh' && n.s.length && n.o.length)!;
  return { k, id: +id, x, n: k.nesneler[+id] };
};

test('carpismaUret: düzenleme yokken .smd ve carpisma.bin orijinalle bayt bayt aynı', { skip: atla }, () => {
  const r = carpismaUret(H, bos());
  assert.ok(Buffer.compare(r.smd, fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, sunucuSmdAdi(H)))) === 0, '.smd');
  assert.ok(Buffer.compare(r.bin, ozgunBin()) === 0, 'carpisma.bin');
  assert.deepEqual(r.uyarilar, []);
});

test('carpismaUret: taşınan nesnenin yüz sayısı korunur, yalnız onun yüzleri 5 m kayar', { skip: atla }, () => {
  const { k, id, x, n } = ornekNesne();
  const r = carpismaUret(H, { ...bos(), degisti: [{ id, konum: [n.konum[0] + 5, n.konum[1], n.konum[2]], donus: n.donus, olcek: n.olcek }] });
  assert.deepEqual(r.yuz.sunucu, [k.s.yuzler.length / 9, k.s.yuzler.length / 9]);
  const ko = bariyerleriAc(H, k.o); // açılan bariyer client çıktısında yok (dosyanın son yüzleri: nesne yüz sıraları kaymaz)
  assert.deepEqual(r.yuz.istemci, [ko.length / 9, ko.length / 9]);
  const s = smdOku(r.smd).yuzler, o = new Float32Array(r.bin.buffer.slice(r.bin.byteOffset, r.bin.byteOffset + r.bin.length));
  for (const [eski, yeni, sahip] of [[k.s.yuzler, s, new Set(x.s)], [ko, o, new Set(x.o)]] as const) {
    for (let i = 0; i < eski.length; i++) {
      const fark = sahip.has(Math.floor(i / 9)) && i % 3 === 0 ? 5 : 0;
      if (fark) assert.ok(Math.abs(yeni[i] - eski[i] - fark) < 2e-3, `taşınan yüz ${Math.floor(i / 9)}`);
      else if (sahip.has(Math.floor(i / 9))) assert.ok(Math.abs(yeni[i] - eski[i]) < 2e-3);
      else assert.ok(Object.is(yeni[i], eski[i]), `dokunulmaması gereken yüz ${Math.floor(i / 9)}`);
    }
  }
});

test('carpismaUret: silinen nesnenin yüzleri çıkar, kalanlar sırasıyla aynı', { skip: atla }, () => {
  const { k, id, x } = ornekNesne();
  const r = carpismaUret(H, { ...bos(), silindi: [id] });
  const bekle = (tum: string[], sil: number[]) => { const c = new Set(sil); return tum.filter((_, t) => !c.has(t)); };
  assert.deepEqual(smdYuzleri(r.smd), bekle(smdYuzleri(k.smdBayt), x.s));
  assert.deepEqual(dilimler(r.bin), bekle(dilimler(ozgunBin()), x.o));
  const n = bariyerleriAc(H, k.o).length / 9;
  assert.deepEqual(r.yuz.istemci, [n, n - x.o.length]);
});

test('carpismaUret: eklenen nesne tür şablonu kadar yüz getirir', { skip: atla }, () => {
  const k = carpismaKaynagi(H);
  const [ad, sab] = Object.entries(k.sahiplik.sablonlar).find(([, v]) => v.s.length && v.o.length)!;
  const r = carpismaUret(H, { ...bos(), eklendi: [{ yeniId: 'e1', ornek: ad, konum: [300, 10, 300], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] });
  assert.equal(r.yuz.sunucu[1] - r.yuz.sunucu[0], sab.s.length);
  assert.equal(r.yuz.istemci[1] - r.yuz.istemci[0], sab.o.length);
  assert.equal(smdOku(r.smd).yuzler.length / 9, r.yuz.sunucu[1]);
  assert.deepEqual(smdYuzleri(r.smd).slice(0, r.yuz.sunucu[0]), smdYuzleri(k.smdBayt));
});

test('carpismaUret: bilinmeyen kimlik/örnek ve geçersiz harita Türkçe hata verir; iki çağrı aynı baytlar', { skip: atla }, () => {
  assert.throws(() => carpismaUret(H, { ...bos(), silindi: [999999] }), /Bilinmeyen nesne kimliği/);
  assert.throws(() => carpismaUret(H, { ...bos(), eklendi: [{ yeniId: 'e1', ornek: 'yok_boyle', konum: [1, 1, 1], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] }), /Bilinmeyen örnek/);
  assert.throws(() => carpismaUret('../x', bos()), /Geçersiz harita adı/);
  const { id } = ornekNesne();
  assert.ok(Buffer.compare(carpismaUret(H, { ...bos(), silindi: [id] }).smd, carpismaUret(H, { ...bos(), silindi: [id] }).smd) === 0);
});
