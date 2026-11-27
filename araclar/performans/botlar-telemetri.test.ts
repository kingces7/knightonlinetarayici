// botlar-telemetri.ts testi: yapay (elle yazılmış) olaylarla eğri hesabının doğruluğunu denetler.
// Çalıştırma: node --test araclar/performans/botlar-telemetri.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { botEgrisiHesapla, durumOku, egriRaporuHesapla, egriRaporuMarkdown, jsonlOku, kayitlariOku, telemetriKaydet, type AnlikSatir, type Olay } from './botlar-telemetri.ts';

const SA = 3600000, T0 = Date.UTC(2026, 10, 28, 0, 0, 0);
const o = (botId: string, ad: string, dt: number, tur: Olay['tur'], bilgi?: Record<string, unknown>): Olay => ({ zaman: T0 + dt, botId, ad, tur, ...(bilgi ? { bilgi } : {}) });

function ornekOlaylar(): Olay[] {
  return [
    o('b01', 'Aaaa', 0, 'oturum-basladi', { bolge: 21, seviye: 1, coin: 0 }),
    o('b01', 'Aaaa', 10 * 60000, 'oldur', {}), o('b01', 'Aaaa', 11 * 60000, 'coin', { miktar: 40 }), o('b01', 'Aaaa', 12 * 60000, 'esya', { no: 5, adet: 2 }),
    o('b01', 'Aaaa', 20 * 60000, 'seviye', { seviye: 2, onceki: 1 }),
    o('b01', 'Aaaa', 70 * 60000, 'oldu', {}), o('b01', 'Aaaa', 80 * 60000, 'oldur', {}), o('b01', 'Aaaa', 90 * 60000, 'seviye', { seviye: 3, onceki: 2 }),
    o('b01', 'Aaaa', 100 * 60000, 'harita', { bolge: 1, harita: 'karus2004' }),
    o('b02', 'Bbbb', 5 * 60000, 'oturum-basladi', { bolge: 21, seviye: 1 }),
    o('b02', 'Bbbb', 30 * 60000, 'seviye', { seviye: 2, onceki: 1 }),
    o('b02', 'Bbbb', 40 * 60000, 'oturum-bitti', { neden: 'koptu' }),
    o('b02', 'Bbbb', 50 * 60000, 'oturum-basladi', { bolge: 21, seviye: 2 }),
    o('b02', 'Bbbb', 130 * 60000, 'oldur', {}),
  ];
}

test('1 saat kontrol noktası: olaydan önceki durum alınır, sonrası sayılmaz', () => {
  const olaylar = ornekOlaylar();
  const veriSonu = T0 + 130 * 60000;
  const b = botEgrisiHesapla('b01', olaylar, [], veriSonu)!;
  assert.equal(b.kontrol['1h']!.seviye, 2);
  assert.equal(b.kontrol['1h']!.oldurme, 1);
  assert.equal(b.kontrol['1h']!.coin, 40);
  assert.equal(b.kontrol['1h']!.esya, 2);
  assert.equal(b.kontrol['1h']!.olum, 0);
  assert.equal(b.simdi.seviye, 3);
  assert.equal(b.simdi.oldurme, 2);
  assert.equal(b.simdi.olum, 1);
  assert.equal(b.kontrol['6h'], null, 'gözlem 6 saate ulaşmadı: tahmin yapılmaz');
  assert.deepEqual(b.haritalar, ['karus2004']);
});

test('aktif süre: oturum-bitti ile yeniden başlama arası sayılmaz', () => {
  const veriSonu = T0 + 130 * 60000;
  const b = botEgrisiHesapla('b02', ornekOlaylar(), [], veriSonu)!;
  // 5..40 dk (35) + 50..130 dk (80) = 115 dk
  assert.ok(Math.abs(b.simdi.aktifSaat - 115 / 60) < 1e-9, String(b.simdi.aktifSaat));
});

test('birleşik özet: 1 saat satırı yalnız 1 saati dolduran botları içerir', () => {
  const r = egriRaporuHesapla(ornekOlaylar())!;
  const s1 = r.birlesik.find((x) => x.aralik === '1h')!;
  assert.equal(s1.botSayisi, 2); // b02 ilk 5. dk'da girdi; 65. dk <= 130. dk veri sonu
  assert.equal(r.birlesik.find((x) => x.aralik === '24h')!.botSayisi, 0);
  const sn = r.birlesik.find((x) => x.aralik === 'simdi')!;
  assert.equal(sn.enHizli?.ad, 'Aaaa');
  assert.equal(sn.enHizli?.seviye, 3);
  assert.equal(sn.enYavas?.ad, 'Bbbb');
  assert.equal(sn.oldurmeOlumBasina, 3, '3 öldürme / 1 ölüm');
  assert.match(egriRaporuMarkdown(r, '2026-11-28'), /Bot öğrenme eğrileri/);
});

test('olay yoksa rapor üretilmez (null)', () => {
  assert.equal(egriRaporuHesapla([]), null);
});

test('JSONL yazma/okuma: boş liste dosya açmaz, bozuk satır sayılır, günlük dosyalar sıralı okunur', () => {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), 'bold-tel-'));
  try {
    telemetriKaydet(path.join(k, 'olaylar-2026-11-28.jsonl'), []);
    assert.equal(fs.existsSync(path.join(k, 'olaylar-2026-11-28.jsonl')), false);
    telemetriKaydet(path.join(k, 'olaylar-2026-11-28.jsonl'), [o('b01', 'Aaaa', 0, 'login')]);
    telemetriKaydet(path.join(k, 'olaylar-2026-11-27.jsonl'), [o('b01', 'Aaaa', -1000, 'login')]);
    fs.appendFileSync(path.join(k, 'olaylar-2026-11-28.jsonl'), '{bozuk\n');
    const r = jsonlOku<Olay>(path.join(k, 'olaylar-2026-11-28.jsonl'));
    assert.equal(r.satirlar.length, 1); assert.equal(r.bozuk, 1);
    const hepsi = kayitlariOku<Olay>(k, 'olaylar');
    assert.deepEqual(hepsi.dosyalar, ['olaylar-2026-11-27.jsonl', 'olaylar-2026-11-28.jsonl']);
    assert.equal(hepsi.satirlar.length, 2);
    assert.equal(kayitlariOku<Olay>(k, 'olaylar', '2026-11-27').satirlar.length, 1);
    assert.equal(kayitlariOku<AnlikSatir>(k, 'anlik').satirlar.length, 0);
    assert.equal(durumOku(path.join(k, 'yok.json')), null);
  } finally { fs.rmSync(k, { recursive: true, force: true }); }
});
