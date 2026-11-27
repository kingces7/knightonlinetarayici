// botlar-perf.ts saf hesapları (CPU yüzdesi, eğim, özet). Çalıştırma: node --test araclar/performans/botlar-perf.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { egimSaat, fpsOzetle, istatistik, surecDegeri, surecOzetle, type Ornek } from './botlar-perf.ts';

test('CPU yüzdesi: 2 sn işlemci süresi / 4 sn gerçek süre = %50 (tek çekirdek ölçeği)', () => {
  const v = surecDegeri({ cpuSn: 10, wsMB: 1, ozelMB: 1, is: 1, tutamak: 1 }, { cpuSn: 12, wsMB: 5, ozelMB: 6, is: 2, tutamak: 3 }, 4)!;
  assert.equal(v.cpuTek, 50); assert.equal(v.wsMB, 5);
  assert.equal(surecDegeri(null, { cpuSn: 12, wsMB: 5, ozelMB: 6, is: 2, tutamak: 3 }, 0)!.cpuTek, null, 'ilk örnekte CPU yok');
  assert.equal(surecDegeri(null, null, 1), null);
});
test('eğim: dakikada 1 MB artış = 60 MB/saat; kısa/az örnekte 0', () => {
  const x = [0, 60, 120, 180, 240], y = [100, 101, 102, 103, 104];
  assert.ok(Math.abs(egimSaat(x, y) - 60) < 1e-9);
  assert.equal(egimSaat([0, 10], [1, 2]), 0);
  assert.equal(egimSaat([0, 10, 20], [1, 2, 3]), 0);
});
test('istatistik ve süreç özeti', () => {
  assert.equal(istatistik([]), undefined);
  const i = istatistik([1, 2, 3, 4, 100])!; assert.equal(i.en, 100); assert.equal(i.ort, 22);
  const ork: Ornek[] = [0, 60, 120, 180].map((sn, k) => ({ sn, botAdedi: 50, baglanti: 52, yon: null, gs: { cpuTek: k ? 10 * k : null, wsMB: 200 + k, ozelMB: 190 + k, is: 40, tutamak: 500 } }));
  const o = surecOzetle(ork, (x) => x.gs, 8)!;
  assert.equal(o.ornek, 4); assert.equal(o.cpuTek!.en, 30); assert.equal(o.wsBasMB, 200); assert.equal(o.wsSonMB, 203);
  assert.ok(Math.abs(o.cpuMakine!.en - 3.75) < 1e-9);
  assert.equal(surecOzetle(ork, (x) => x.yon, 8), null);
});
test('FPS özeti', () => {
  assert.equal(fpsOzetle({ ornekler: [] }), undefined);
  const f = fpsOzetle({ ornekler: [{ fps: 60, p99: 20, yiginMB: 100, gorunenBot: 10 }, { fps: 30, p99: 50, yiginMB: 110, gorunenBot: 30 }] })!;
  assert.equal(f.fpsOrt, 45); assert.equal(f.fpsEnDusuk, 30); assert.equal(f.p99MsEnKotu, 50); assert.equal(f.yiginArtisMB, 10); assert.equal(f.digerOyuncuOrt, 20);
});
