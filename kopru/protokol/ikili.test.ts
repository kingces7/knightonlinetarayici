import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

const coz = (b: Uint8Array) => new PaketOkuyucu(Uint8Array.of(b.length, ...b)).yazi(false);
const kodla = (s: string) => new PaketYazici().yazi(s, false).baytlar().slice(1);

test('Türkçe harfler 1254 baytlarıyla gider ve geri gelir', () => {
  const s = 'ğüşıöçİ ĞÜŞÖÇ';
  assert.deepEqual([...kodla(s)], [0xf0, 0xfc, 0xfe, 0xfd, 0xf6, 0xe7, 0xdd, 0x20, 0xd0, 0xdc, 0xde, 0xd6, 0xc7]);
  assert.equal(coz(kodla(s)), s);
});

// Sunucudan gelen her metin (sohbet, adlar, duyurular, mektup, pano, NPC/kapı yazıları) bu çözücüden geçer:
// eski çözücüden (1252) yalnız aşağıdaki 8 bayt farklı olmalı, yani İngilizce metinlerin hiçbiri değişmez.
test('eski çözücüye göre yalnız Türkçe konumlar değişir; her bayt kayıpsız geri yazılır', () => {
  const eski = new TextDecoder('windows-1252');
  const farkli: number[] = [];
  for (let b = 0; b < 256; b++) {
    const k = coz(Uint8Array.of(b));
    assert.deepEqual([...kodla(k)], [b], `bayt ${b}`);
    if (k !== eski.decode(Uint8Array.of(b))) farkli.push(b);
  }
  assert.deepEqual(farkli, [0x8e, 0x9e, 0xd0, 0xdd, 0xde, 0xf0, 0xfd, 0xfe]);
});

test('kod sayfasında olmayan karakter "?" olur ve uzunluk bayt sayısıdır', () => {
  assert.deepEqual([...new PaketYazici().yazi('a€Ð한😀', false).baytlar()], [5, 0x61, 0x80, 0x3f, 0x3f, 0x3f]);
});
