import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PartiDurumu } from './partiDurumu.ts';
import { partiPaketi, PARTI_LIDER_KONUMU, type PartiUyesi } from './parti.ts';
import { PaketYazici } from './ikili.ts';

const uye = (id: number, ad: string, ek: Partial<PartiUyesi> = {}): PartiUyesi => ({ id, ad, enCokCan: 100, can: 100, seviye: 5, sinif: 201, enCokMana: 50, mana: 50, ulus: 2, ...ek });
const benKaydi = (id: number, ad: string) => uye(id, ad);
const adlar = (l: PartiUyesi[]) => l.map((u) => u.ad).join(',');

/** Sunucunun PARTY_INSERT paketi (gerçek biçim: i16 soket, u8 konum, ad, can…) → çözülmüş paket. */
const insert = (id: number, ad: string, konum = 1) => partiPaketi(new PaketYazici().u8(3).i16(id).u8(konum).yazi(ad).i16(100).i16(100).u8(5).u16(201).i16(50).i16(50).u8(2).u8(0).i16(-1).u8(255).u8(0).baytlar());

test('lider tarafı: partiyi kuran liderin kendisi sunucudan gelmez; liste başta kendimizle tamamlanır', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); // biz = soket 1 (lider)
  d.davetGonderildi();
  assert.equal(d.partide, true); assert.deepEqual(d.liste(benKaydi(1, 'Lider')), []); // üye yokken liste boş
  assert.deepEqual(d.uygula(insert(2, 'Uye2')), { olay: 'katildi', ad: 'Uye2' });
  assert.equal(adlar(d.liste(benKaydi(1, 'Lider'))), 'Lider,Uye2'); assert.equal(d.uyeSayisi, 2);
});

test('üye tarafı: katılana lider dahil herkes gelir (lider ilk), kendimiz de listede; liderlik sunucu sırasına göre', () => {
  const d = new PartiDurumu(() => 2, () => benKaydi(2, 'Kendim2'));
  d.uygula(insert(1, 'Lider')); d.uygula(insert(2, 'Ben'));
  assert.equal(adlar(d.liste(benKaydi(2, 'Ben'))), 'Lider,Ben'); assert.equal(d.uyeSayisi, 2);
});

test('lider devri (konum 100): yeni lider başa geçer; eski lider listede kalır — her iki tarafta', () => {
  // eski lider (soket 1): sunucu listesinde yalnız soket 2 var
  const eski = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); eski.uygula(insert(2, 'Uye2'));
  assert.deepEqual(eski.uygula(insert(2, 'Uye2', PARTI_LIDER_KONUMU)), { olay: 'liderDegisti', ad: 'Uye2', ben: false });
  assert.equal(adlar(eski.liste(benKaydi(1, 'Lider'))), 'Uye2,Lider'); // eskiden lider hâlâ başta görünüyordu
  // yeni lider (soket 2): listesi [Lider, Uye2]
  const yeni = new PartiDurumu(() => 2, () => benKaydi(2, 'Kendim2')); yeni.uygula(insert(1, 'Lider')); yeni.uygula(insert(2, 'Uye2'));
  assert.deepEqual(yeni.uygula(insert(2, 'Uye2', PARTI_LIDER_KONUMU)), { olay: 'liderDegisti', ad: 'Uye2', ben: true });
  assert.equal(adlar(yeni.liste(benKaydi(2, 'Uye2'))), 'Uye2,Lider');
  // geri devir: eski lider (1) yeniden lider olur; kendi kaydı listeye girer
  eski.uygula(insert(1, 'Lider', PARTI_LIDER_KONUMU));
  assert.equal(adlar(eski.liste(benKaydi(1, 'Lider'))), 'Lider,Uye2');
});

test('lider devri sırası sunucuyla aynı: [A,B,C] → C lider olunca [C,B,A]; eski liderin kendisi yeni liderin eski yerine geçer', () => {
  const a = new PartiDurumu(() => 1, () => benKaydi(1, 'A')); a.uygula(insert(2, 'B')); a.uygula(insert(3, 'C'));
  assert.equal(adlar(a.liste(benKaydi(1, 'A'))), 'A,B,C');
  a.uygula(insert(3, 'C', PARTI_LIDER_KONUMU));
  assert.equal(adlar(a.liste(benKaydi(1, 'A'))), 'C,B,A');
  const b = new PartiDurumu(() => 2, () => benKaydi(2, 'B')); b.uygula(insert(1, 'A')); b.uygula(insert(2, 'B')); b.uygula(insert(3, 'C')); b.uygula(insert(3, 'C', PARTI_LIDER_KONUMU));
  assert.equal(adlar(b.liste(benKaydi(2, 'B'))), 'C,B,A'); // her tarafta aynı sıra
  a.uygula(insert(4, 'D')); assert.equal(adlar(a.liste(benKaydi(1, 'A'))), 'C,B,A,D'); // sonradan katılan sona eklenir
});

test('3 kişilik parti, lider tarafı: bir üye çıkınca parti kapanmaz (eskiden lider tarafında liste yanlışlıkla boşalıyordu)', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider'));
  d.uygula(insert(2, 'Uye2')); d.uygula(insert(3, 'Uye3'));
  assert.equal(d.uyeSayisi, 3);
  assert.deepEqual(d.uygula(partiPaketi(new PaketYazici().u8(4).i16(2).baytlar())), { olay: 'ayrildi', ad: 'Uye2', ben: false });
  assert.equal(adlar(d.liste(benKaydi(1, 'Lider'))), 'Lider,Uye3'); assert.equal(d.partide, true);
});

test('2 kişilik parti: son üye çıkınca liste kapanır; kendimiz çıkınca temizlenir', () => {
  const lider = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); lider.uygula(insert(2, 'Uye2'));
  lider.uygula(partiPaketi(new PaketYazici().u8(4).i16(2).baytlar()));
  assert.deepEqual(lider.liste(benKaydi(1, 'Lider')), []); assert.equal(lider.partide, false);
  const uyeD = new PartiDurumu(() => 2, () => benKaydi(2, 'Kendim2')); uyeD.uygula(insert(1, 'Lider')); uyeD.uygula(insert(2, 'Ben'));
  assert.deepEqual(uyeD.uygula(partiPaketi(new PaketYazici().u8(4).i16(2).baytlar())), { olay: 'ayrildi', ad: 'Ben', ben: true });
  assert.equal(uyeD.partide, false); assert.equal(uyeD.uyeSayisi, 0);
});

test('parti dağıldı (PARTY_DELETE): herkes temizlenir; partide değilken gelen dağılma olay üretmez', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); d.uygula(insert(2, 'Uye2'));
  assert.deepEqual(d.uygula(partiPaketi(new PaketYazici().u8(5).baytlar())), { olay: 'dagildi' });
  assert.equal(d.partide, false); assert.equal(d.uyeSayisi, 0);
  assert.deepEqual(d.uygula(partiPaketi(new PaketYazici().u8(5).baytlar())), { olay: null });
});

test('üye canı (PARTY_HPCHANGE) güncellenir; seviye ve sınıf değişimi de', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); d.uygula(insert(2, 'Uye2'));
  d.uygula(partiPaketi(new PaketYazici().u8(6).i16(2).i16(200).i16(60).i16(80).i16(20).baytlar()));
  d.uygula(partiPaketi(new PaketYazici().u8(7).i16(2).u8(9).baytlar()));
  d.uygula(partiPaketi(new PaketYazici().u8(8).i16(2).u16(205).baytlar()));
  const u = d.liste(benKaydi(1, 'Lider')).find((x) => x.id === 2)!;
  assert.deepEqual([u.enCokCan, u.can, u.enCokMana, u.mana, u.seviye, u.sinif], [200, 60, 80, 20, 9, 205]);
});

test('hata: partide değilken parti durumu sıfırlanır; zaten partideyken (parti dolu…) bozulmaz', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); d.davetGonderildi();
  assert.equal(d.uygula(partiPaketi(new PaketYazici().u8(3).i16(-3).baytlar())).olay, 'hata'); assert.equal(d.partide, false);
  d.uygula(insert(2, 'Uye2'));
  d.uygula(partiPaketi(new PaketYazici().u8(3).i16(-1).baytlar())); // parti dolu
  assert.equal(d.partide, true); assert.equal(d.uyeSayisi, 2);
});

test('davet olayı çözülür', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider'));
  assert.deepEqual(d.uygula(partiPaketi(new PaketYazici().u8(2).u16(77).yazi('Lider').baytlar())), { olay: 'davet', kimlik: 77, ad: 'Lider' });
});

test('PARTY_INSERT çözücü: normal üyede lider bayrağı yok, konum 100\'de var (eski gerçek paket testi bozulmaz)', () => {
  const p = insert(5, 'X'); assert.equal(p.tur, 'uye'); if (p.tur === 'uye') assert.equal('lider' in p.uye, false);
  const q = insert(5, 'X', PARTI_LIDER_KONUMU); if (q.tur === 'uye') assert.equal(q.uye.lider, true);
});

test('WIZ_PARTY_HP: can adla güncellenir, tanınmayan ad bir şeyi bozmaz', () => {
  const d = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider')); d.uygula(insert(2, 'Uye2'));
  d.uygula({ tur: 'adlaCan', ad: 'Uye2', enCokCan: 4270, can: 12 }); d.uygula({ tur: 'adlaCan', ad: 'Baskasi', enCokCan: 1, can: 1 });
  assert.deepEqual(d.liste(benKaydi(1, 'Lider')).map((u) => `${u.ad} ${u.can}/${u.enCokCan}`), ['Lider 100/100', 'Uye2 12/4270']);
});

test('geri çağrılacaklar: lidersek öteki üyeler, değilsek boş', () => {
  const lider = new PartiDurumu(() => 1, () => benKaydi(1, 'Lider'));
  assert.deepEqual(lider.geriCagrilacaklar(benKaydi(1, 'Lider')), []);
  lider.uygula(insert(2, 'Bir')); lider.uygula(insert(3, 'Iki'));
  assert.deepEqual(lider.geriCagrilacaklar(benKaydi(1, 'Lider')), ['Bir', 'Iki']);
  const uyeyim = new PartiDurumu(() => 2, () => benKaydi(2, 'Ben'));
  uyeyim.uygula(insert(1, 'Lider')); uyeyim.uygula(insert(2, 'Ben'));
  assert.deepEqual(uyeyim.geriCagrilacaklar(benKaydi(2, 'Ben')), []);
});
