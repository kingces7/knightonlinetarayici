// Ganimet düzenleyicisi: denetimler + veritabanında yaz/geri al turu (sahada olmayan, düşüşü ve zarı olmayan bir canavarda; sonunda satır kalmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { ayar, canavarListesi, canavarOku, dususKaydet, esyaAra, esyaUyarilari, geriAl, gecmisOku, yuvaDenetle, zarDenetle, zarKaydet, zarNormal, type Yuva } from './ganimet-duzenle.ts';

const bos = (): Yuva[] => Array.from({ length: 12 }, () => ({ no: 0, oran: 0 }));
const var_ = () => true, yok = () => false;

test('denetim: yalnız tam sayılar, sınırlar ve var olan eşyalar kabul edilir', () => {
  const liste = bos(); liste[0] = { no: 379016000, oran: 500 };
  assert.deepEqual(yuvaDenetle(liste, null, var_, var_), liste);
  const bozuk = (y: unknown) => { const l: unknown[] = bos(); l[0] = y; return () => yuvaDenetle(l, null, var_, var_); };
  assert.throws(bozuk({ no: '1; DROP TABLE ITEM', oran: 1 }));
  assert.throws(bozuk({ no: 379016000, oran: 10001 }));
  assert.throws(bozuk({ no: 379016000, oran: 1.5 }));
  assert.throws(bozuk({ no: 0, oran: 5 }));
  assert.throws(() => yuvaDenetle(liste, null, yok, yok));
  assert.deepEqual(yuvaDenetle(liste, liste, yok, yok), liste, 'veritabanında zaten duran değer değişmiyorsa engellenmez');
  assert.throws(() => yuvaDenetle(liste.slice(1), null, var_, var_));
  const z = { sira: 1, esik: 50, oran: 2500, esyalar: [180110008, 0, 0, 0, 0, 0, 0, 0] };
  assert.deepEqual(zarDenetle([z], var_), [z]);
  assert.deepEqual(zarDenetle([{ ...z, sira: 2 }, z], var_).map((x) => x.sira), [1, 2], 'sira düzenine konur');
  assert.deepEqual(zarDenetle([], var_), [], 'boş liste = zar yok');
  assert.throws(() => zarDenetle([{ ...z, esik: 0 }], var_));
  assert.throws(() => zarDenetle([{ ...z, esyalar: Array(8).fill(0) }], var_));
  assert.throws(() => zarDenetle([z, z], var_), /yineleniyor/);
  assert.throws(() => zarDenetle([{ ...z, sira: 0 }], var_));
  assert.throws(() => zarDenetle(Array.from({ length: 9 }, (_, i) => ({ ...z, sira: i + 1 })), var_), /en çok 8/);
  assert.throws(() => zarDenetle(z, var_), 'tek nesne kabul edilmez');
  assert.throws(() => zarDenetle([z], yok));
  assert.deepEqual(zarNormal({ esik: 5, oran: 100, esyalar: z.esyalar }), [{ sira: 1, esik: 5, oran: 100, esyalar: z.esyalar }], 'eski geçmiş kaydı');
  assert.deepEqual(zarNormal(null), []);
});

test('uyarılar: beyaz eşya ve +6 üstü', () => {
  assert.equal(esyaUyarilari(110610000, 'Stiletto', 11, 0).length, 1);
  assert.equal(esyaUyarilari(110610008, 'Stiletto(+8)', 11, 5).length, 1);
  assert.equal(esyaUyarilari(110610006, 'Stiletto(+6)', 11, 5).length, 0);
  assert.equal(esyaUyarilari(379016000, 'Upgrade Scroll', 98, 0).length, 0);
});

let sql = true;
try { sqlSorgu('SELECT 1'); } catch { sql = false; }

test('veritabanı: kaydet, bayat kayıt reddi, geri al', { skip: !sql && 'SQL Server yok' }, () => {
  const gercek = ayar.gecmis;
  ayar.gecmis = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ganimet-')), 'gecmis.jsonl');
  const sahadaki = new Set(canavarListesi().filter((c) => c.saha.length).map((c) => c.sid));
  const aday = sqlSorgu('SELECT m.sSid FROM K_MONSTER m WHERE m.sItem > 0 AND NOT EXISTS (SELECT 1 FROM K_MONSTER_ITEM i WHERE i.sIndex = m.sItem) AND NOT EXISTS (SELECT 1 FROM ZAR_DUSUSU z WHERE z.sSid = m.sSid) AND (SELECT COUNT(*) FROM K_MONSTER o WHERE o.sItem = m.sItem) = 1 ORDER BY m.sSid DESC')
    .map((r) => Number(r[0])).find((s) => !sahadaki.has(s));
  assert.ok(aday, 'uygun deneme canavarı yok');
  const { sid, sIndex } = canavarOku(aday);
  try {
    assert.ok(esyaAra('stiletto', 8, false).sonuc.some((e) => e.no === 110610008));
    const liste = bos(); liste[0] = { no: 379016000, oran: 100 };
    const k1 = dususKaydet(sid, null, liste)!;
    assert.deepEqual(canavarOku(sid).yuvalar, liste);
    assert.throws(() => dususKaydet(sid, null, liste), { kod: 409 });
    assert.equal(dususKaydet(sid, liste, liste), null, 'değişiklik yoksa yazılmaz');
    const zar = { sira: 1, esik: 5, oran: 2500, esyalar: [110610008, 0, 0, 0, 0, 0, 0, 0] };
    const zar2 = { sira: 2, esik: 20, oran: 10000, esyalar: [379016000, 0, 0, 0, 0, 0, 0, 0] };
    const k2 = zarKaydet(sid, [], [zar])!;
    assert.deepEqual(canavarOku(sid).zarlar, [zar]);
    assert.throws(() => zarKaydet(sid, [], [zar2]), { kod: 409 });
    const k2b = zarKaydet(sid, [zar], [zar, zar2])!;
    assert.deepEqual(canavarOku(sid).zarlar, [zar, zar2]);
    geriAl(k2b.no);
    assert.deepEqual(canavarOku(sid).zarlar, [zar]);
    // tek zarlı dönemden kalan geçmiş kaydı (once/sonra tek nesne ya da null) hâlâ geri alınabilir
    const { sira: _, ...eskiZar } = zar;
    fs.appendFileSync(ayar.gecmis, JSON.stringify({ ...k2, no: 'eski-1', once: null, sonra: eskiZar }) + '\n');
    geriAl('eski-1');
    assert.deepEqual(canavarOku(sid).zarlar, []);
    geriAl(k1.no);
    assert.equal(canavarOku(sid).yuvalar, null);
    assert.throws(() => geriAl(k1.no), { kod: 409 });
    assert.equal(gecmisOku().length, 7);

    // aynı sIndex'li iki FARKLI satır: geri alma ikisini de kendi eski içeriğine döndürür
    const sutun = 'sIndex, iItem01, sPersent01';
    sqlSorgu(`INSERT INTO K_MONSTER_ITEM (${sutun}) VALUES (${sIndex}, 379016000, 100); INSERT INTO K_MONSTER_ITEM (${sutun}) VALUES (${sIndex}, 389016000, 200)`);
    const oku = () => sqlSorgu(`SELECT iItem01, sPersent01 FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex} ORDER BY iItem01`).map((r) => r.join(' '));
    const once = canavarOku(sid);
    assert.equal(once.satir, 2);
    const yeni = once.yuvalar!.map((y, i) => (i === 0 ? { no: 379016000, oran: 900 } : { no: y.no, oran: y.oran }));
    const k3 = dususKaydet(sid, once.yuvalar, yeni)!;
    assert.deepEqual(oku(), ['379016000 900', '379016000 900']);
    geriAl(k3.no);
    assert.deepEqual(oku(), ['379016000 100', '389016000 200']);
  } finally {
    sqlSorgu(`DELETE FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}; DELETE FROM ZAR_DUSUSU WHERE sSid = ${sid}`);
    fs.rmSync(path.dirname(ayar.gecmis), { recursive: true, force: true });
    ayar.gecmis = gercek;
  }
});
