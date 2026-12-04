import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OYUN_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';
import { aciklamaIngilizce } from '../../client/src/arayuz/esyaAciklama.ts';
import { turkceIz } from './turkce-iz.ts';

const duzeltme = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'aciklama-duzeltme.json'), 'utf8')) as Record<string, { ad?: string; aciklama?: string }>;

test('turkceIz: Türkçe metni yakalar, İngilizce kısaltmayı yakalamaz', () => {
  assert.ok(turkceIz('Power Up Store\'de satilmaktadir.'));
  assert.ok(turkceIz('Drop Scroll (5 Adet)'));
  assert.equal(turkceIz("Hit it with all you've got."), null);
});

// Ekranda görünen = düzeltme tablosu (üretim) + client'ın esyaAciklama.ts çevirisi
test('eşya adı ve açıklamalarında ekranda Türkçe kalmaz (Item_Org_us)', { skip: !fs.existsSync(path.join(OYUN_DIZINI, 'Data', 'Item_Org_us.tbl')) && 'oyun dosyaları yok' }, () => {
  const kalan: string[] = [];
  const bilinen = new Set<string>();
  for (const s of tbldenOku(new OyunDosyalari().oku('Data/Item_Org_us.tbl'), 'windows-1252').satirlar) {
    const d = duzeltme[String(s[0])];
    bilinen.add(String(s[0]));
    const gorunen = aciklamaIngilizce((d?.aciklama ?? String(s[3])).replace(/\|\s*/g, ' ')).replace(/<[^>]*>?/g, ' ');
    const iz = turkceIz(d?.ad ?? String(s[2])) ?? turkceIz(gorunen);
    if (iz) kalan.push(`${s[0]} (${iz})`);
  }
  assert.deepEqual(kalan, []);
  assert.deepEqual(Object.keys(duzeltme).filter((no) => !bilinen.has(no)), [], 'tabloda olmayan eşya numarası');
});
