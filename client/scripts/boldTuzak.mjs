// bold — teşhis: her karede material.version artıran kodu yakalar (çağrı yığını).
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, process.argv[2] ?? '14th_oldmoradon');
await bekle(3000);
const r = await s.evaluate(async () => {
  const yigin = new Map(); const izlenen = new Set();
  window.ke.sahne.traverse((o) => { if (!o.material) return; for (const m of [o.material].flat()) { if (izlenen.has(m)) continue; izlenen.add(m); let v = m.version; Object.defineProperty(m, 'version', { get: () => v, set: (x) => { v = x; const st = new Error().stack.split('\n').slice(2, 7).map((l) => l.trim().replace(/http:\/\/localhost:5173\//, '').replace(/\?[^:]*/, '')).join(' <- '); const k = `${m.type}(${(o.parent?.name || '')}) :: ${st}`; yigin.set(k, (yigin.get(k) ?? 0) + 1); }, configurable: true }); } });
  await new Promise((res) => { let n = 0; const g = () => (++n < 30 ? requestAnimationFrame(g) : res()); requestAnimationFrame(g); });
  return [...yigin].sort((a, b) => b[1] - a[1]).slice(0, 12);
});
for (const [k, v] of r) console.log(v, k, '\n');
await e.kapat();
