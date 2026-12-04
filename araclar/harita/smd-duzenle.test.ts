import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { smdOku, smdYaz, type Smd } from './smd.ts';
import { altHucreler, bosIslem, smdDegistir } from './smd-duzenle.ts';
import { SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';

const yol = path.join(SUNUCU_HARITA_DIZINI, 'old_moradon.smd');
const atla = !fs.existsSync(yol) && 'old_moradon.smd yok';

/** yüz sırası -> yazıldığı "hücre:alt" kümesi */
function uyelik(s: Smd): Map<number, string> {
  const m = new Map<number, string[]>();
  for (const [h, alt] of s.hucreler) alt.forEach((a, i) => { for (let k = 0; k < a.length; k += 3) { const t = a[k] / 3; (m.get(t) ?? m.set(t, []).get(t)!).push(`${h}:${i}`); } });
  return new Map([...m].map(([t, l]) => [t, l.sort().join(' ')]));
}
const beklenen = (s: Smd, f: ArrayLike<number>) => altHucreler(f, s.genislik, s.uzunluk).map((x) => `${x.hucre}:${x.alt}`).sort().join(' ');
const yuz = (s: Smd, t: number) => Buffer.from(s.yuzler.buffer, s.yuzler.byteOffset + t * 36, 36);

test('altHucreler: hücre ve alt hücre anahtarı (x+z*hx, xx*4+zz); harita dışı boş', () => {
  assert.deepEqual(altHucreler([21, 0, 41, 22, 0, 41, 21, 0, 42], 64, 64), [{ hucre: 1 + 2 * 4, alt: 1 * 4 + 2 }]);
  assert.deepEqual(altHucreler([-9, 0, -9, -8, 0, -9, -9, 0, -8], 64, 64), []);
});

test('smdDegistir: boş işlemde dosya bayt bayt aynı', { skip: atla }, () => {
  const b = fs.readFileSync(yol);
  assert.ok(Buffer.compare(smdYaz(smdDegistir(smdOku(b), bosIslem()).smd), b) === 0);
});

test('smdDegistir: sil + taşı + ekle; diğer yüzler ve hücre kayıtları aynen, çıktı tekrar okunur', { skip: atla }, () => {
  const s = smdOku(fs.readFileSync(yol));
  const n = s.yuzler.length / 9, once = uyelik(s);
  const silinen = 100, tasinan = 200;
  const yeni = Array.from(s.yuzler.subarray(tasinan * 9, tasinan * 9 + 9), (x, i) => (i % 3 === 0 ? x + 20 : x));
  const eklenen = [100, 5, 100, 106, 5, 100, 100, 5, 106];
  const { smd, eslem, haritaDisi } = smdDegistir(s, { degisen: new Map([[tasinan, yeni]]), silinen: new Set([silinen]), eklenen: [eklenen] });
  const r = smdOku(smdYaz(smd));
  assert.equal(haritaDisi, 0);
  assert.equal(r.yuzler.length / 9, n); // -1 +1
  assert.equal(eslem[silinen], -1);
  assert.ok(Buffer.compare(r.bas, s.bas) === 0 && Buffer.compare(r.kuyruk, s.kuyruk) === 0);
  const sonra = uyelik(r);
  for (let t = 0; t < n; t++) {
    if (t === silinen || t === tasinan) continue;
    assert.ok(Buffer.compare(yuz(r, eslem[t]), yuz(s, t)) === 0, `yüz ${t} değişmiş`);
    assert.equal(sonra.get(eslem[t]), once.get(t), `yüz ${t} hücre kaydı değişmiş`);
  }
  assert.equal(sonra.get(eslem[tasinan]), beklenen(r, yeni));
  assert.equal(sonra.get(n - 1), beklenen(r, eklenen));
  for (const alt of r.hucreler.values()) for (const a of alt) for (let k = 0; k < a.length; k += 3) assert.ok(a[k] / 3 < n && (k === 0 || a[k] > a[k - 3]), 'indeks aralığı/sırası');
});
