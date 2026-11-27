/**
 * Harita bilgisi API testi.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { haritaBilgisiAc, bolgeleriBilgisiAc, guvenliMi, kapilariBagla } from './arayuz.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('Harita bilgisi API', () => {
  test('14th_oldmoradon: harita bilgisini aç', () => {
    const jsonYolu = path.resolve(
      __dirname,
      '../../donusturulmus/botlar/harita-14th_oldmoradon.json',
    );
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bilgi = haritaBilgisiAc(jsonYolu, bolgelerYolu);

    assert.ok(bilgi, 'harita bilgisi açılabilir');
    assert.strictEqual(bilgi!.ad, '14th_oldmoradon');
    assert.strictEqual(bilgi!.boyut, 129);
    assert.ok(bilgi!.kapilar.length > 0, 'kapılar var');
  });

  test('kapı bilgisi doğru biçimde', () => {
    const jsonYolu = path.resolve(
      __dirname,
      '../../donusturulmus/botlar/harita-14th_oldmoradon.json',
    );
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bilgi = haritaBilgisiAc(jsonYolu, bolgelerYolu);
    const kapi = bilgi!.kapilar[0];

    assert.ok(kapi.id, 'kapı ID var');
    assert.ok(kapi.ad, 'kapı adı var');
    assert.ok(typeof kapi.x === 'number', 'kapı x konumu sayı');
    assert.ok(typeof kapi.z === 'number', 'kapı z konumu sayı');
    assert.ok(typeof kapi.maliyet === 'number', 'kapı maliyeti sayı');
  });

  test('güvenli noktalar tanımlanmış', () => {
    const jsonYolu = path.resolve(
      __dirname,
      '../../donusturulmus/botlar/harita-14th_oldmoradon.json',
    );
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bilgi = haritaBilgisiAc(jsonYolu, bolgelerYolu);

    assert.ok(bilgi!.guvenliNoktalar.length > 0, 'güvenli noktalar var');
    assert.ok(
      bilgi!.guvenliNoktalar.some((p) => p.x === bilgi!.baslangic.x),
      'başdoğum başlangıç güvenli noktasında',
    );
  });

  test('guvenliMi() fonksiyonu doğru çalışır', () => {
    const jsonYolu = path.resolve(
      __dirname,
      '../../donusturulmus/botlar/harita-14th_oldmoradon.json',
    );
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bilgi = haritaBilgisiAc(jsonYolu, bolgelerYolu);
    const { x, z } = bilgi!.baslangic;

    assert.ok(guvenliMi(bilgi!, x, z), 'başdoğum güvenli');
    assert.ok(!guvenliMi(bilgi!, x + 1000, z + 1000), 'uzak nokta güvenli değil');
  });

  test('kapıları bağla', () => {
    const jsonYolu = path.resolve(
      __dirname,
      '../../donusturulmus/botlar/harita-14th_oldmoradon.json',
    );
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bilgi = haritaBilgisiAc(jsonYolu, bolgelerYolu);
    const bagla = kapilariBagla(bilgi!);

    assert.ok(bagla.size > 0, 'kapı bağlantıları var');
    for (const [bolgeNo, bag] of bagla) {
      assert.ok(typeof bolgeNo === 'number', 'bölge numarası sayı');
      assert.ok(bag.kapiAdi, 'kapı adı var');
      assert.ok(typeof bag.maliyet === 'number', 'maliyet sayı');
    }
  });

  test('bölgeler bilgisi', () => {
    const bolgelerYolu = path.resolve(
      __dirname,
      '../../donusturulmus/web/harita/bolgeler.json',
    );

    const bolgeler = bolgeleriBilgisiAc(bolgelerYolu);

    assert.ok(bolgeler.size > 0, 'bölgeler okundu');
    for (const [no, bolge] of bolgeler) {
      assert.ok(typeof no === 'number', 'bölge numarası sayı');
      assert.ok(bolge.ad, 'bölge harita adı var');
      assert.ok(typeof bolge.dusukSeviye === 'number', 'min seviye sayı');
      assert.ok(typeof bolge.yuksekSeviye === 'number', 'max seviye sayı');
    }
  });
});
