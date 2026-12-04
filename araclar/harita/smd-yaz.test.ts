import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { carpismaBinYaz, smdOku, smdYaz } from './smd.ts';
import { CIKTI_DIZINI, OYUN_DIZINI, SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { CARPISMA_OPD, SUNUCU_HARITASI } from './eslesme.ts';

const smdVar = fs.existsSync(SUNUCU_HARITA_DIZINI);
const smdler = smdVar ? fs.readdirSync(SUNUCU_HARITA_DIZINI).filter((f) => f.toLowerCase().endsWith('.smd')).sort() : [];

// Başlık ve hücrelerden sonrası (olaylar, kapılar) ham kopyalanır; bu test yalnız yüz ve hücre ızgarası yazımını sınar.
test('smdYaz: sunucudaki bütün .smd dosyaları okunup yazılınca bayt bayt aynı (yüzler ve hücre ızgarası yeniden yazılır)', { skip: !smdler.length && 'sunucu .smd dosyaları yok' }, () => {
  for (const f of smdler) {
    const b = fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, f));
    const y = smdYaz(smdOku(b));
    assert.equal(y.length, b.length, `${f}: boyut`);
    assert.ok(Buffer.compare(b, y) === 0, `${f}: baytlar aynı değil`);
  }
});

test('smdYaz: hücre ızgarası değişmezleri (var 0-3, üçlü indeks, artan sıra) ve kuyruk korunur', { skip: !smdler.includes('old_moradon.smd') && 'old_moradon.smd yok' }, () => {
  const s = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd')));
  assert.equal(s.hucreHam.size, s.hucreler.size);
  assert.ok(s.kuyruk.length > s.boyut * s.boyut * 2); // karo olayları + olaylar + kapılar
  for (const [k, alt] of s.hucreler) {
    assert.ok(s.hucreHam.get(k)!.var >= 1 && s.hucreHam.get(k)!.var <= 3);
    for (const a of alt) for (let i = 0; i < a.length; i += 3) {
      assert.equal(a[i] % 3, 0); assert.equal(a[i + 1], a[i] + 1); assert.equal(a[i + 2], a[i] + 2);
      if (i) assert.ok(a[i] > a[i - 3], 'alt hücrede yüz sırası artan olmalı');
    }
  }
});

test('smdYaz: NaN taşıyan bozuk yüzler bit bit korunur (1098freezone_a)', { skip: !smdler.includes('1098freezone_a.smd') && '1098freezone_a.smd yok' }, () => {
  const b = fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, '1098freezone_a.smd'));
  const s = smdOku(b);
  assert.ok(s.bozukYuz > 0);
  assert.ok(Buffer.compare(smdYaz(s), b) === 0);
});

test('carpismaBinYaz: bozuk yüzleri atar, geri kalanı ham float32', () => {
  const y = new Float32Array(27);
  y.set([1, 2, 3, 4, 5, 6, 7, 8, 9], 0);
  y.set([1, 2, NaN, 4, 5, 6, 7, 8, 9], 9);
  y.set([9, 8, 7, 6, 5, 4, 3, 2, 1], 18);
  const { bin, atlanan } = carpismaBinYaz(y);
  assert.equal(atlanan, 1);
  assert.equal(bin.length, 2 * 36);
  assert.equal(bin.readFloatLE(36), 9);
});

// Var olan carpisma.bin dosyaları (npm run harita ile üretilmiş) yazıcıyla birebir aynı mı? Kaynak seçimi cli.ts ile aynı.
const webHarita = path.join(CIKTI_DIZINI, 'web', 'harita');
const binler = fs.existsSync(webHarita) ? fs.readdirSync(webHarita).filter((h) => fs.existsSync(path.join(webHarita, h, 'carpisma.bin'))) : [];

test('carpismaBinYaz: 14th_oldmoradon carpisma.bin = .opd yüzleri, bayt bayt aynı', { skip: (!binler.includes('14th_oldmoradon') || !fs.existsSync(path.join(OYUN_DIZINI, 'Zones', '14th_oldmoradon.opd'))) && 'dosyalar yok' }, () => {
  const od = new OyunDosyalari();
  try {
    const { bin } = carpismaBinYaz(opdYuzleri(od.oku('Zones/14th_oldmoradon.opd')));
    const var_ = fs.readFileSync(path.join(webHarita, '14th_oldmoradon', 'carpisma.bin'));
    assert.equal(bin.length, var_.length);
    assert.ok(Buffer.compare(bin, var_) === 0);
  } finally { od.kapat(); }
});

test('smdYaz: hucreHam kaydı olmayan hücre ve aralık dışı yüz indeksi hata verir', { skip: !smdler.includes('old_moradon.smd') && 'old_moradon.smd yok' }, () => {
  const s = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd')));
  const [anahtar, alt] = [...s.hucreler][0];
  assert.throws(() => smdYaz({ ...s, hucreHam: new Map([...s.hucreHam].filter(([k]) => k !== anahtar)) }), /tutarsız/);
  const bozuk = alt.map((a, i) => (i ? a : Uint32Array.of(s.yuzler.length / 3, 0, 0)));
  assert.throws(() => smdYaz({ ...s, hucreler: new Map(s.hucreler).set(anahtar, bozuk) }), /aralık dışı/);
});

test('carpismaBinYaz: sunucu .smd kaynaklı carpisma.bin dosyaları bayt bayt aynı', { skip: (!binler.length || !smdler.length) && 'carpisma.bin ya da .smd yok' }, () => {
  let sinanan = 0;
  for (const h of binler) {
    if (CARPISMA_OPD.has(h)) continue; // .opd kaynaklılar yukarıda / oyun dosyası gerekir
    const ad = SUNUCU_HARITASI[h] ?? `${h}.smd`;
    const dosya = smdler.find((f) => f.toLowerCase() === ad.toLowerCase());
    if (!dosya) continue;
    const var_ = fs.readFileSync(path.join(webHarita, h, 'carpisma.bin'));
    const { bin } = carpismaBinYaz(smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, dosya))).yuzler);
    assert.ok(var_.length === bin.length && Buffer.compare(var_, bin) === 0, `${h} (${dosya}): carpisma.bin yazıcıyla aynı değil`);
    sinanan++;
  }
  assert.ok(sinanan > 0, 'hiçbir carpisma.bin karşılaştırılmadı');
});
