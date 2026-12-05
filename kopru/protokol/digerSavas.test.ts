import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saldiriSonucu, SALDIRI_SONUCU } from './savas.ts';
import { beceriPaketi, BECERI_KOMUTU } from './beceri.ts';
import { saldiriYorumu, beceriFazi, beceriDusmana, beceriAnimFazi } from './digerSavas.ts';

const bayt = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

test('başka oyuncunun saldırı yayını: tür, sonuç, saldıran, hedef çözülür (sunucu CUser::Attack: bResult, soket no, hedef, 0)', () => {
  // 01 | 01 (isabet) | saldıran 0x0005 | hedef 0x1fae | 00
  const s = saldiriSonucu(bayt('01010500ae1f00'));
  assert.deepEqual(s, { tur: 1, sonuc: SALDIRI_SONUCU.ISABET, saldiran: 5, hedef: 0x1fae });
  assert.deepEqual(saldiriYorumu(s.sonuc), { iska: false, hedefOldu: false, darbe: true });
});

test('saldırı yorumu: ıska darbe vermez, öldüren vuruş darbe animasyonu yerine ölüm gelir', () => {
  assert.deepEqual(saldiriYorumu(SALDIRI_SONUCU.ISKA), { iska: true, hedefOldu: false, darbe: false });
  for (const k of [SALDIRI_SONUCU.HEDEF_OLDU, SALDIRI_SONUCU.HEDEF_OLDU_TAMAM, SALDIRI_SONUCU.BUYU_HEDEF_OLDU]) {
    assert.deepEqual(saldiriYorumu(k), { iska: false, hedefOldu: true, darbe: false });
  }
});

test('skill fazları: 1 hazırlık, 2 uçuş, 3 etki, 4 ret, 5 buff türü, 6 iptal; bilinmeyen null', () => {
  assert.equal(beceriFazi(BECERI_KOMUTU.HAZIRLAMA), 'hazirlik');
  assert.equal(beceriFazi(BECERI_KOMUTU.UCUS), 'ucus');
  assert.equal(beceriFazi(BECERI_KOMUTU.ETKI), 'etki');
  assert.equal(beceriFazi(BECERI_KOMUTU.BASARISIZ), 'ret');
  assert.equal(beceriFazi(BECERI_KOMUTU.BUFF_TURU), 'tur');
  assert.equal(beceriFazi(BECERI_KOMUTU.IPTAL), 'iptal');
  assert.equal(beceriFazi(0), null); assert.equal(beceriFazi(99), null);
});

test('başka oyuncunun skill yayını (gerçek Myko biçimi): kullanan ve hedef farklıysa düşman skill\'i faza göre yorumlanır', () => {
  // myko-beceri.json'daki Stroke (201001) etki paketi; kullanan 1, hedef 8211
  const p = beceriPaketi(bayt('0329110300010013200000000000000000000000000000'));
  assert.equal(beceriFazi(p.komut), 'etki'); assert.deepEqual([p.no, p.kullanan, p.hedef], [201001, 1, 8211]);
  assert.ok(p.kullanan !== p.hedef);
});

test('skill düşmana mı: yakın dövüş ve okçuluk her zaman, büyü hasarı yalnız moral 7 (düşman)', () => {
  assert.equal(beceriDusmana(1, 0), true); assert.equal(beceriDusmana(2, 0), true);
  assert.equal(beceriDusmana(3, 7), true); assert.equal(beceriDusmana(3, 1), false); // tip 3 + kendine/dosta (ör. iyileştirme) darbe vermez
  assert.equal(beceriDusmana(4, 7), false); // buff
});

test('skill animasyon fazı: okçuluk ve hazırlıklı skill hazırlıkta; anlık yakın dövüş etkide; diğer anlık büyüler animasyonsuz', () => {
  assert.equal(beceriAnimFazi(2, 0), 'hazirlik'); assert.equal(beceriAnimFazi(3, 15), 'hazirlik');
  assert.equal(beceriAnimFazi(1, 0), 'etki'); assert.equal(beceriAnimFazi(7, 0), null); // Binding: anlık tip 7 animasyonsuz
  assert.equal(beceriAnimFazi(3, 0), null); assert.equal(beceriAnimFazi(4, 0), null);
});
