// node --test scripts/oyuncuSunucu.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { sunucuOlustur } from './oyuncuSunucu.mjs';

const al = (port, yol, basliklar = {}) => new Promise((tamam, hata) => http.get({ port, path: yol, headers: basliklar }, (y) => { const p = []; y.on('data', (d) => p.push(d)); y.on('end', () => tamam({ kod: y.statusCode, b: y.headers, govde: Buffer.concat(p) })); }).on('error', hata));

test('sabit sürüm sunucusu: sıkıştırır, ETag ile 304 döner, klasör dışına çıkmaz', async () => {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-sunucu-')), d = path.join(kok, 'acik');
  fs.mkdirSync(d); fs.writeFileSync(path.join(kok, 'gizli.json'), '"gizli"');
  const veri = Buffer.from(JSON.stringify(Array(500).fill('KnightEmpire')));
  fs.writeFileSync(path.join(d, 'a.json'), veri); fs.writeFileSync(path.join(d, 'r.png'), veri);
  const s = sunucuOlustur([d]); await new Promise((r) => s.listen(0, r)); const port = s.address().port;
  try {
    for (const [kabul, ac] of [['br', zlib.brotliDecompressSync], ['gzip', zlib.gunzipSync]]) {
      const y = await al(port, '/a.json', { 'accept-encoding': kabul });
      assert.equal(y.b['content-encoding'], kabul); assert.ok(y.govde.length < veri.length / 5); assert.deepEqual(ac(y.govde), veri);
    }
    const png = await al(port, '/r.png', { 'accept-encoding': 'br' });
    assert.equal(png.b['content-encoding'], undefined); assert.deepEqual(png.govde, veri);
    const ilk = await al(port, '/a.json'); assert.deepEqual(ilk.govde, veri);
    const iki = await al(port, '/a.json', { 'if-none-match': ilk.b.etag }); assert.equal(iki.kod, 304); assert.equal(iki.govde.length, 0);
    fs.writeFileSync(path.join(d, 'a.json'), veri.subarray(1));
    assert.equal((await al(port, '/a.json', { 'if-none-match': ilk.b.etag })).kod, 200, 'değişen dosya yeniden gönderilir');
    for (const yol of ['/..%5cgizli.json', '/%2e%2e/gizli.json', '/yok.json']) assert.equal((await al(port, yol)).kod, 404, yol);
    for (const yol of ['/%', '/%00']) assert.equal((await al(port, yol)).kod, 400, yol);
  } finally { s.close(); fs.rmSync(kok, { recursive: true, force: true }); }
});
