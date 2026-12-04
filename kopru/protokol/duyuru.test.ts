import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketYazici } from './ikili.ts';
import { bolgePaketi, bolgeUyarisi, duyuruPaketi, etkinlikPaketi } from './duyuru.ts';

const b = (...l: number[]) => Uint8Array.from(l);

test('duyuru: giriş satırları (1 bayt uzunluk) ve eksik sayılan ek satır', () => {
  const g = new PaketYazici().u8(1).u8(1).yazi('MykoNetwork', false).yazi('Exp Event', false).baytlar();
  assert.deepEqual(duyuruPaketi(g), { tur: 'satirlar', satirlar: ['MykoNetwork', 'Exp Event'] });
});

test('duyuru: tür 2 başlık + "|" ile bölünen metin, boş liste, GM listesi', () => {
  const g = new PaketYazici().u8(2).u8(1).yazi('Baslik').yazi('bir|iki').baytlar();
  assert.deepEqual(duyuruPaketi(g), { tur: 'satirlar', satirlar: ['Baslik', 'bir', 'iki'] });
  assert.deepEqual(duyuruPaketi(b(2, 0)), { tur: 'satirlar', satirlar: [] }); // canlıda görülen
  assert.equal(duyuruPaketi(b(5, 0)), null);
});

test('duyuru: başlıklı duyuru ekle / kaldır', () => {
  assert.deepEqual(duyuruPaketi(new PaketYazici().u8(4).u8(1).yazi('Clan Notice').yazi('merhaba').baytlar()), { tur: 'baslik', baslik: 'Clan Notice', metin: 'merhaba' });
  assert.deepEqual(duyuruPaketi(new PaketYazici().u8(4).u8(2).yazi('Clan Notice').baytlar()), { tur: 'baslikSil', baslik: 'Clan Notice' });
  assert.deepEqual(duyuruPaketi(new PaketYazici().u8(4).u8(1).yazi('GM List').yazi('A|B|').baytlar()), { tur: 'baslik', baslik: 'GM List', metin: 'A, B' });
});

test('bölge kuralları, durum ve etkinlik (canlı yakalanan baytlar)', () => {
  assert.deepEqual(bolgePaketi(b(1, 1, 0, 1, 10, 0)), { alt: 1, ticaret: true, bolgeTuru: 0, konusma: true, vergi: 10 });
  assert.deepEqual(bolgePaketi(b(2, 2, 0)), { alt: 2, durum: 2, basladi: false });
  assert.equal(bolgeUyarisi(0), null);
  assert.match(bolgeUyarisi(1)!, /PK/);
  assert.equal(etkinlikPaketi(b(7, 0xff, 0xff, 0, 0)), null);
  assert.deepEqual(etkinlikPaketi(b(7, 4, 0, 0x2c, 1)), { ad: 'Border Defence War', kalanSn: 300 });
});
