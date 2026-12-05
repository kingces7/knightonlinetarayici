import { test } from 'node:test';
import assert from 'node:assert/strict';
import { birKez } from '../../client/src/oyun/birKez.ts';

test('eşzamanlı çağrılar tek yüklemeyi paylaşır; hata olursa sonraki çağrı yeniden dener', async () => {
  let cagri = 0, hata = true;
  const yukle = birKez(async () => { cagri++; if (hata) throw new Error('indirilemedi'); });
  await Promise.all([yukle(), yukle()]); // hata çağırana gitmez
  assert.equal(cagri, 1);
  hata = false;
  await Promise.all([yukle(), yukle()]);
  await yukle();
  assert.equal(cagri, 2);
});
