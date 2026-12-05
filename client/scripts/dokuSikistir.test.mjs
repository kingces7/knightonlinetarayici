// node --test scripts/dokuSikistir.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { glbOku, glbYaz, sikistir } from './dokuSikistir.mjs';

const view = (byteOffset, byteLength) => ({ buffer: 0, byteOffset, byteLength });
const ornek = () => glbYaz({
  asset: { version: '2.0' },
  bufferViews: [view(0, 8), view(8, 8), view(16, 6)], // resim, aynı resim, geometri
  images: [{ bufferView: 0, mimeType: 'image/png' }, { bufferView: 1, mimeType: 'image/png' }],
  textures: [{ source: 0 }, { source: 1 }],
  accessors: [{ bufferView: 2 }],
  buffers: [{ byteLength: 24 }],
}, Buffer.from('PNGPNGPPPNGPNGPPgeomet\0\0'));

test('doku sıkıştırma: tekrar tek kopya, WebP bağlanır, geometri aynı; ikinci çalıştırma değiştirmez', async () => {
  let cagri = 0;
  const kodla = async () => { cagri++; return Buffer.from('webp'); };
  const bir = await sikistir(ornek(), kodla);
  const { json, bin } = glbOku(bir);
  assert.equal(cagri, 1);
  assert.deepEqual(json.images, [{ bufferView: 0, mimeType: 'image/webp' }]);
  assert.deepEqual(json.textures.map((t) => t.extensions.EXT_texture_webp.source), [0, 0]);
  assert.deepEqual(json.extensionsRequired, ['EXT_texture_webp']);
  const g = json.bufferViews[json.accessors[0].bufferView];
  assert.equal(bin.toString('utf8', g.byteOffset, g.byteOffset + g.byteLength), 'geomet');
  assert.deepEqual(await sikistir(bir, kodla), bir);
  assert.equal(cagri, 1);
});

test('doku sıkıştırma: saydam (kodlanmayan) resim PNG kalır', async () => {
  const { json } = glbOku(await sikistir(ornek(), async () => null));
  assert.equal(json.images[0].mimeType, 'image/png');
  assert.deepEqual(json.textures, [{ source: 0 }, { source: 0 }]);
  assert.equal(json.extensionsUsed, undefined);
});

test('doku sıkıştırma: kodlayıcı yoksa yalnız tekrar teke iner (kayıpsız); tekrar yoksa dosya aynen döner', async () => {
  const bir = await sikistir(ornek(), null);
  const { json, bin } = glbOku(bir);
  assert.deepEqual(json.images, [{ bufferView: 0, mimeType: 'image/png' }]);
  const r = json.bufferViews[0];
  assert.equal(bin.toString('utf8', r.byteOffset, r.byteOffset + r.byteLength), 'PNGPNGPP');
  assert.equal(await sikistir(bir, null), bir);
});
