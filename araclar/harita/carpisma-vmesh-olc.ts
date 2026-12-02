// Ölçüm (fast): Moradon .opd nesnelerinin .n3vmesh çarpışma ağları dünyaya çevrilince .opd çarpışma yüzleri ve sunucu .smd ile ne kadar örtüşüyor. Dosya yazmaz.
//   node harita/carpisma-vmesh-olc.ts [harita=14th_oldmoradon]
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdOku, opdYuzleri, shapeOku, type Shape } from '../model/n3.ts';
import { vmeshUcgenleri } from './vmesh.ts';
import { yuzleriAl } from './carpisma-analiz.ts';

type V = [number, number, number];

export function don(q: [number, number, number, number], v: V): V {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}

/** `a` içindeki üçgenlerden kaçının `b`'de (köşe köşe, tol içinde) karşılığı var; ayrıca eşleşmeyenlerin dizini. */
export function ortusen(a: Float32Array, b: Float32Array, tol: number): { say: number; eslesmeyen: number[] } {
  const H = 1;
  const hucre = (x: number) => Math.floor(x / H);
  const dizin = new Map<string, number[]>();
  const merkez = (f: Float32Array, t: number): V => [0, 1, 2].map((e) => (f[t * 9 + e] + f[t * 9 + 3 + e] + f[t * 9 + 6 + e]) / 3) as V;
  for (let t = 0; t < b.length / 9; t++) {
    const m = merkez(b, t), k = `${hucre(m[0])},${hucre(m[1])},${hucre(m[2])}`;
    (dizin.get(k) ?? dizin.set(k, []).get(k)!).push(t);
  }
  const yakin = (p: number, f: Float32Array, q: number, g: Float32Array) => Math.hypot(f[p] - g[q], f[p + 1] - g[q + 1], f[p + 2] - g[q + 2]) <= tol;
  let say = 0; const eslesmeyen: number[] = [];
  for (let t = 0; t < a.length / 9; t++) {
    const m = merkez(a, t), cx = hucre(m[0]), cy = hucre(m[1]), cz = hucre(m[2]);
    let bulundu = false;
    for (let dx = -1; dx <= 1 && !bulundu; dx++) for (let dy = -1; dy <= 1 && !bulundu; dy++) for (let dz = -1; dz <= 1 && !bulundu; dz++) {
      for (const u of dizin.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
        let tamam = true;
        for (let i = 0; i < 3 && tamam; i++) { let var_ = false; for (let j = 0; j < 3 && !var_; j++) var_ = yakin(t * 9 + i * 3, a, u * 9 + j * 3, b); tamam = var_; }
        if (tamam) { bulundu = true; break; }
      }
    }
    if (bulundu) say++; else eslesmeyen.push(t);
  }
  return { say, eslesmeyen };
}

if (process.argv[1]?.endsWith('carpisma-vmesh-olc.ts')) {
  const harita = process.argv[2] ?? '14th_oldmoradon';
  const od = new OyunDosyalari();
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const sh = new Map<string, Shape>();
  let n3shapeSayisi = 0, carpismaAdliShape = 0, tirmanmaAdliShape = 0;
  for (const y of od.listele('.n3shape')) {
    const s = shapeOku(od.oku(y)); n3shapeSayisi++;
    if (s.carpismaAdi) carpismaAdliShape++;
    if (s.tirmanmaAdi) tirmanmaAdliShape++;
    if (s.carpismaAdi || !sh.has(s.ad.toLowerCase())) sh.set(s.ad.toLowerCase(), s);
  }
  console.log(`[paket] .n3vmesh=${od.listele('.n3vmesh').length}, .n3shape=${n3shapeSayisi} (çarpışma adlı ${carpismaAdliShape}, tırmanma adlı ${tirmanmaAdliShape})`);

  const opdCarpismaAdli = opd.nesneler.filter((n) => n.carpismaAdi).length, opdTirmanmaAdli = opd.nesneler.filter((n) => n.tirmanmaAdi).length;
  const turler = new Set(opd.nesneler.map((n) => n.ad.toLowerCase()));
  console.log(`[${harita}.opd] nesne=${opd.nesneler.length} (atlanan ${opd.atlanan}), tür=${turler.size}; nesne kaydındaki çarpışma adı=${opdCarpismaAdli}, tırmanma adı=${opdTirmanmaAdli}`);

  const W: number[] = []; let vmeshliNesne = 0, vmeshliTur = new Set<string>(), okunamayan = 0, tirmanmaTur = 0;
  for (const n of opd.nesneler) {
    const s = sh.get(n.ad.toLowerCase());
    if (s?.tirmanmaAdi) tirmanmaTur++;
    if (!s?.carpismaAdi || !od.var(s.carpismaAdi)) { if (s?.carpismaAdi) okunamayan++; continue; }
    const f = vmeshUcgenleri(od.oku(s.carpismaAdi));
    vmeshliNesne++; vmeshliTur.add(n.ad.toLowerCase());
    for (let i = 0; i < f.length; i += 3) {
      const v = don(n.donus, [f[i] * n.olcek[0], f[i + 1] * n.olcek[1], f[i + 2] * n.olcek[2]]);
      W.push(v[0] + n.konum[0], v[1] + n.konum[1], v[2] + n.konum[2]);
    }
  }
  const Wf = new Float32Array(W), O = opdYuzleri(od.oku(`Zones/${harita}.opd`)), S = yuzleriAl(harita, 'smd');
  console.log(`[vmesh→dünya] vmeşli nesne=${vmeshliNesne} (tür ${vmeshliTur.size}), okunamayan vmesh=${okunamayan}, tırmanma adı olan nesne=${tirmanmaTur}, üçgen W=${Wf.length / 9}`);
  console.log(`[yüzler] opd O=${O.length / 9}, smd S=${S.length / 9}`);
  for (const tol of [0.05, 0.5]) {
    const wo = ortusen(Wf, O, tol), ws = ortusen(Wf, S, tol), ow = ortusen(O, Wf, tol), os = ortusen(O, S, tol), so = ortusen(S, O, tol);
    const p = (a: number, b: number) => `${a}/${b} (%${((100 * a) / Math.max(b, 1)).toFixed(1)})`;
    console.log(`[tol ${tol} m] W∈O ${p(wo.say, Wf.length / 9)} | W∈S ${p(ws.say, Wf.length / 9)} | O∈W ${p(ow.say, O.length / 9)} | O∈S ${p(os.say, O.length / 9)} | S∈O ${p(so.say, S.length / 9)}`);
  }
}
