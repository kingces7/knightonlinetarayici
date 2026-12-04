// Çarpışma uygulama güvenceleri: geçici klasörde. Gerçek carpisma.bin'e, sunucu dosyasına ve düzenleme dosyalarına dokunmaz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OYUN_DIZINI, SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { carpismaDurumu, carpismaHazirla, carpismaYaz, isaretYaz, uygulananlariCikar, type CarpismaUretici } from './carpisma-uygula.ts';
import { carpismaKaynagi, carpismaUret } from './carpisma-uret.ts';
import { duzenlemeDenetle } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';

const nesneler = (silindi: number[]) => ({ degisti: [], silindi, eklendi: [] });
const duzenle = (silindi: number[], carpisma?: object, harita = 'test') => duzenlemeDenetle({ surum: 1, harita, nesneler: nesneler(silindi), ...(carpisma ? { carpisma } : {}) }, harita);
const gecici = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ke-carpisma-'));

test('çarpışma uygulama: doğrulama, yedek, yazma, işaret, tekrar uygulamama', () => {
  const kl = gecici(), bin = path.join(kl, 'carpisma.bin');
  const ozgun = Buffer.from(Float32Array.from({ length: 90 }, (_, i) => i).buffer); // 10 üçgen
  fs.writeFileSync(bin, ozgun);
  // sahte üretici: her zaman özgünden hesaplar; silinen "kimlik" = o sıradaki yüz
  const uret: CarpismaUretici = (_h, n) => {
    const yeni = Buffer.concat(Array.from({ length: 10 }, (_, t) => t).filter((t) => !n.silindi.includes(t)).map((t) => ozgun.subarray(t * 36, t * 36 + 36)));
    return { smd: Buffer.alloc(0), bin: yeni, yuz: { sunucu: [0, 0], istemci: [10, yeni.length / 36] }, uyarilar: [] };
  };

  assert.equal(carpismaDurumu(duzenle([]), bin), 'yok');
  const d1 = duzenle([5]);
  assert.equal(carpismaDurumu(d1, bin), 'gerekli');
  const plan = carpismaHazirla(d1, uret, bin);
  assert.equal(plan.degisecek, true);
  assert.ok(fs.readFileSync(bin).equals(ozgun), 'hazırlık hiçbir şey yazmaz');
  const isaret = carpismaYaz(plan, bin);
  assert.equal(isaret.uygulamaNo, 1);
  assert.ok(fs.readFileSync(bin).equals(plan.bin) && fs.readFileSync(`${bin}.bak`).equals(ozgun));
  assert.deepEqual(fs.readdirSync(kl).sort(), ['carpisma.bin', 'carpisma.bin.bak'], 'başka dosya yazılmaz');

  // işaret dosyaya yazılır, diğer alanlar korunur ve şemadan geçer
  const dosya = path.join(kl, 'test.json');
  fs.writeFileSync(dosya, JSON.stringify({ surum: 1, harita: 'test', nesneler: d1.nesneler, uygulamaNo: 3 }));
  isaretYaz(dosya, isaret);
  const okunan = duzenlemeDenetle(JSON.parse(fs.readFileSync(dosya, 'utf8')), 'test');
  assert.deepEqual(okunan.carpisma, isaret); assert.equal(okunan.uygulamaNo, 3); assert.deepEqual(okunan.nesneler.silindi, [5], 'nesne düzenlemeleri görüntü için dosyada kalır');

  assert.equal(carpismaDurumu(okunan, bin), 'uygulanmis', 'aynı düzenleme ikinci kez uygulanmaz');
  assert.equal(carpismaDurumu(duzenle([6], isaret), bin), 'gerekli', 'düzenleme değişince yeniden');
  assert.equal(carpismaDurumu(duzenle([], isaret), bin), 'gerekli', 'geri alınan düzenleme de uygulanır (özgüne dönüş)');
  fs.writeFileSync(bin, ozgun);
  assert.equal(carpismaDurumu(okunan, bin), 'gerekli', 'dosya yeniden üretilirse (npm run harita) yeniden uygulanır');

  // bozuk çıktı reddedilir
  const bozuk = (degistir: (c: ReturnType<CarpismaUretici>) => void): CarpismaUretici => (h, n) => { const c = uret(h, n); degistir(c); return c; };
  assert.throws(() => carpismaHazirla(d1, bozuk((c) => { c.bin = c.bin.subarray(0, c.bin.length - 4); }), bin), /36 baytın katı/);
  assert.throws(() => carpismaHazirla(d1, bozuk((c) => { c.bin.writeFloatLE(NaN, 0); }), bin), /sonlu olmayan/);
  assert.throws(() => carpismaHazirla(d1, bozuk((c) => { c.yuz.istemci[1]++; }), bin), /yüz sayısı raporu/);
  assert.throws(() => duzenle([], { ...isaret, istemci: 'x' }), /carpisma işareti geçersiz/);
  fs.rmSync(kl, { recursive: true, force: true });
});

test('uygulananları çıkarma: araç çalışırken editörün kaydettikleri korunur', () => {
  const kl = gecici(), dosya = path.join(kl, 'test.json');
  const npc = (x: number) => ({ islem: 'ekle', sid: 13001, x, z: 20, yon: 0 });
  const dok = (liste: object[], silindi: number[]) => ({ surum: 1, harita: 'test', nesneler: nesneler(silindi), npc: liste, uygulamaNo: 1 });
  const uygulanan = duzenlemeDenetle(dok([npc(10)], []), 'test', 512); // aracın başta okuduğu
  fs.writeFileSync(dosya, JSON.stringify(dok([npc(10), npc(11)], [7]))); // arada editör: yeni NPC + nesne silme
  uygulananlariCikar(dosya, 'test', 512, uygulanan, 2);
  const son = duzenlemeDenetle(JSON.parse(fs.readFileSync(dosya, 'utf8')), 'test', 512);
  assert.deepEqual(son.npc.map((n) => n.x), [11]); assert.deepEqual(son.nesneler.silindi, [7]); assert.equal(son.uygulamaNo, 2);
  fs.rmSync(kl, { recursive: true, force: true });
});

const H = '14th_oldmoradon';
const atla = (!fs.existsSync(path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd')) || !fs.existsSync(path.join(OYUN_DIZINI, 'Zones', `${H}.opd`))) && 'oyun/sunucu dosyaları yok';

test('çarpışma uygulama gerçek üreticiyle: kopyaya uygula, ikinci kez atla, geri alınca özgüne dön', { skip: atla }, () => {
  const kl = gecici(), bin = path.join(kl, 'carpisma.bin');
  const ozgun = carpismaUret(H, nesneler([])).bin; // kaynaktan: web klasöründeki dosya uygulanmış olabilir
  fs.writeFileSync(bin, ozgun);
  const [id] = Object.entries(carpismaKaynagi(H).sahiplik.nesneler).find(([, n]) => n.kesinlik === 'vmesh' && n.o.length)!;

  const d = duzenle([+id], undefined, H);
  const plan = carpismaHazirla(d, carpismaUret, bin);
  assert.ok(plan.yuz[1] < plan.yuz[0]);
  const isaret = carpismaYaz(plan, bin);
  const son = fs.readFileSync(bin);
  assert.ok(!son.equals(ozgun));
  assert.equal(carpismaDurumu(duzenle([+id], isaret, H), bin), 'uygulanmis');
  const yine = carpismaHazirla(d, carpismaUret, bin); // işaret kaybolsa bile ikinci uygulama zararsız
  assert.equal(yine.degisecek, false);

  const geri = duzenle([], isaret, H);
  assert.equal(carpismaDurumu(geri, bin), 'gerekli');
  carpismaYaz(carpismaHazirla(geri, carpismaUret, bin), bin, isaret);
  assert.ok(fs.readFileSync(bin).equals(ozgun), 'özgün dosya bayt bayt geri geldi');
  fs.rmSync(kl, { recursive: true, force: true });
});
