import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beceriEfektiPaketi, beceriIstegi, beceriPaketi, bitenBuffTuru, beklemeSonu, hizCarpaniHesapla, manaDegisti, partiHedefi, silahEngeli, tip9BitisTuru, yenidenAtisAraligi, BECERI_KOMUTU } from './beceri.ts';

test('silah şartı: silahsız ya da yalnız kalkanla silah isteyen skill kullanılamaz; uygun silahla kullanılır', () => {
  const KALKAN = 60;
  for (const sart of ['yakin', 'grup:1', 'grup:7', 'grup:11', 'ikiTek', 'ciftElli']) for (const sol of [0, KALKAN]) assert.ok(silahEngeli(sart, 0, sol), `${sart} boş el`);
  assert.equal(silahEngeli('yakin', 21, KALKAN), null); assert.equal(silahEngeli('yakin', 181, 0), null); assert.ok(silahEngeli('yakin', 70, 0), 'yay yakın dövüş silahı değil');
  assert.equal(silahEngeli('yakin', 110, 0), null, 'sağ elde asa sayılır'); assert.ok(silahEngeli('yakin', 0, 110), 'sol elde asa sayılmaz');
  assert.equal(silahEngeli('grup:1', 0, 11), null, 'hançer sol elde de sayılır'); assert.ok(silahEngeli('grup:1', 110, 0), 'asa (110) hançer grubu değil');
  assert.equal(silahEngeli('grup:7', 0, 70), null); assert.equal(silahEngeli('grup:7', 0, 71), null); assert.equal(silahEngeli('grup:11', 110, 0), null);
  // Myko sunucusu kuralı: tek elli silah + boş el/kalkan ikiTek'e yeter; hançer/yay/asa olmaz
  assert.equal(silahEngeli('ikiTek', 21, 31), null); assert.equal(silahEngeli('ikiTek', 21, KALKAN), null); assert.equal(silahEngeli('ikiTek', 21, 0), null); assert.equal(silahEngeli('ikiTek', 22, 0), null);
  assert.ok(silahEngeli('ikiTek', 21, 11), 'sol elde hançer'); assert.ok(silahEngeli('ikiTek', 70, 0), 'yay');
  assert.equal(silahEngeli('ciftElli', 22, 0), null); assert.equal(silahEngeli('ciftElli', 21, 0), null); assert.ok(silahEngeli('ciftElli', 21, KALKAN), 'sol el dolu'); assert.ok(silahEngeli('ciftElli', 41, 0), 'gürz (club) sayılmaz');
  assert.equal(silahEngeli('yok', 0, 0), null); assert.equal(silahEngeli(undefined, 0, 0), null);
});

const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

test('skill isteği: komut, skill no, kullanan, hedef + 7 veri (toplam 21 bayt)', () => {
  const b = beceriIstegi(BECERI_KOMUTU.ETKI, 201001, 1, 8211);
  assert.equal(b.length, 1 + 4 + 2 + 2 + 14);
  assert.deepEqual([...b.slice(0, 9)], [3, 0x29, 0x11, 3, 0, 1, 0, 0x13, 0x20]);
});

test('sunucunun gerçek skill cevabı (myko-beceri.json): Stroke etkisi ve ret', () => {
  const etki = beceriPaketi(bayt('0329110300010013200000000000000000000000000000'));
  assert.deepEqual([etki.komut, etki.no, etki.kullanan, etki.hedef], [3, 201001, 1, 8211]);
  const ret = beceriPaketi(bayt('0429110300010013200000000000009aff000000000000'));
  assert.equal(ret.komut, BECERI_KOMUTU.BASARISIZ); assert.equal(ret.veri[3], -102); // ret kodu veri[3]: -102 = combo bitti (bekleme dolmadan ikinci kullanım)
  assert.equal(beceriPaketi(bayt('042a1103000100010000000000000099ff000000000000')).veri[3], -103); // Sprint reddi (-103)
});

test('mana: 18 00 16 00 = azami 24, mana 22', () => assert.deepEqual(manaDegisti(bayt('18001600')), { enCok: 24, mana: 22 }));

test('aynı skill’i yeniden atma süresi sunucuyla aynı', () => {
  const stroke = { tip: 1, moral: 7, yenidenKullanim: 15 };
  assert.equal(yenidenAtisAraligi(201001, stroke, 201).toFixed(2), '1.53'); // savaşçı: ×102
  assert.equal(yenidenAtisAraligi(104001, stroke, 104).toFixed(2), '1.53'); // rahip: ×102
  assert.equal(yenidenAtisAraligi(102001, stroke, 102).toFixed(2), '1.35'); // hırsız: ×90
  assert.equal(yenidenAtisAraligi(103002, { tip: 3, moral: 7, hazirlik: 15, yenidenKullanim: 43 }, 103).toFixed(2), '3.87');
  assert.equal(yenidenAtisAraligi(105515, { tip: 1, moral: 7, yenidenKullanim: 5 }, 106), 0.65); // tür beklemesi RC'den uzun
  assert.equal(yenidenAtisAraligi(102003, { tip: 2, moral: 7, hazirlik: 13, yenidenKullanim: 0 }, 102), 0); // ok: bekleme yok
  assert.equal(yenidenAtisAraligi(101002, { tip: 4, moral: 1, yenidenKullanim: 60 }, 101).toFixed(2), '5.40');
});

test('parti hedefli skill: seçili üye, yoksa parti penceresindeki üye; güçlendirme kendine düşer, diğerleri başka üye ister', () => {
  const uyeler = [1, 7, 9]; // ben 1
  assert.equal(partiHedefi(4, 1, uyeler, null, null), 1);
  assert.equal(partiHedefi(4, 1, uyeler, 55, 7), 55, 'güçlendirmede seçili yabancıya da gider (sunucu denetler)');
  assert.equal(partiHedefi(4, 1, uyeler, null, 7), 7);
  assert.equal(partiHedefi(8, 1, uyeler, 55, 7), 7, 'descent yabancıya gitmez');
  assert.equal(partiHedefi(8, 1, uyeler, 9, 7), 9);
  assert.equal(partiHedefi(3, 1, uyeler, 1, 1), null, 'kendine sacrifice yok');
  assert.equal(partiHedefi(8, 1, uyeler, null, 55), null, 'partiden çıkmış üye sayılmaz');
});

test('biten buff paketi: 2 baytlık [5][tür]; skill paketi sayılmaz', () => {
  assert.equal(bitenBuffTuru(new Uint8Array([5, 6])), 6);
  assert.equal(bitenBuffTuru(new Uint8Array([5, 200])), 200);
  assert.equal(bitenBuffTuru(beceriIstegi(BECERI_KOMUTU.ETKI, 111615, 1, 2)), null);
  assert.equal(bitenBuffTuru(new Uint8Array([3, 6])), null);
});

test('gizlenme ve göz skill\'lerinin bitiş türü: 91 / 92, diğerleri simgesiz', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(tip9BitisTuru), [91, 91, 92, 92, undefined, undefined]);
});

test('hız çarpanı: en hızlı buff geçer, yavaşlatma varsa hızlanmayı ezer', () => {
  assert.equal(hizCarpaniHesapla([]), 1);
  assert.equal(hizCarpaniHesapla([0, 150, 200]), 2);
  assert.equal(hizCarpaniHesapla([150, 65, 40, 0]), 0.4);
});

test('WIZ_EFFECT: oyuncu ve skill numarası', () => {
  assert.deepEqual(beceriEfektiPaketi(new Uint8Array([0x2a, 0x00, 0x30, 0xa1, 0x01, 0x00])), { id: 42, no: 106800 });
});

test('Sprint: etki sürerken skill beklemede; etki bitince (ya da sunucu kaldırınca) kendi beklemesi geçerli', () => {
  const sprint = { no: 101002, bitis: 10, kilit: true };
  assert.equal(beklemeSonu(101002, 5.4, [sprint]), 10);
  assert.equal(beklemeSonu(101002, 5.4, []), 5.4);
  assert.equal(beklemeSonu(101003, undefined, [sprint]), 0); // başka skill etkilenmez
  assert.equal(beklemeSonu(107010, 0, [{ no: 107010, bitis: 600 }]), 0); // kilitsiz buff (Swift: başkasına da atılır)
});
