import test from 'node:test';
import assert from 'node:assert/strict';
import { GlbYazici } from './gltf.ts';

test('glb yazıcı: aynı resim bir kez yazılır, malzemeler ayrı kalır', () => {
  const g = new GlbYazici();
  g.malzeme('a', Buffer.from('resim-1')); g.malzeme('b', Buffer.from('resim-1')); g.malzeme('c', Buffer.from('resim-2'));
  assert.equal(g.json.images.length, 2);
  assert.deepEqual(g.json.textures.map((t) => t.source), [0, 0, 1]);
  assert.equal(g.json.materials.length, 3);
});
