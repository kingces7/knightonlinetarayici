// Yüz sahipliği (fast): her harita nesnesinin sunucu .smd (S) ve client .opd (O) çarpışma yüzlerinden hangilerine "sahip" olduğunu bulur.
// Aşamalar (öncelik sırasıyla; önceki aşamanın yüzü sonrakine verilmez):
//   1) vmesh: çarpışma ağı (.n3vmesh) olan türler; dünyaya çevrilen vmesh üçgeni ile yüz kesin eşleşir
//   2) şablon: aynı türün ≥2 örneği varsa, örneklerin kutusuna düşen yüzler yerel uzaya çevrilip oylanır; örneklerin ≥%50'sinde bulunan yüzler türün şablonudur,
//      her örneğe şablon kendi matrisiyle uygulanıp (tol 0,05 m) kesin eşleştirilir. Şablonu boş çıkan tür çarpışmasız sayılır.
//   3) yaklaşık: tek örnekli türlerde görüntü ağının yönlü sınır kutusunun (küçük payla) İÇİNE TAMAMEN düşen yüzler
//   Birden çok nesneye giden yüz "belirsiz"; |y|>1000 bariyer yüzleri ve bozuk .smd yüzleri sahiplik dışıdır.
//   node harita/carpisma-sahiplik.ts [harita=14th_oldmoradon] [şablonPayı=2] [yaklaşıkPayı=min(şablonPayı,0.2)] [--yaz]   (--yaz: donusturulmus/duzenleyici/carpisma/<harita>.json; yoksa yalnız ölçer)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, SUNUCU_HARITA_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdOku, opdYuzleri, pmeshOku, shapeOku, type Shape } from '../model/n3.ts';
import { vmeshUcgenleri } from './vmesh.ts';
import { bozukYuzMu, smdOku } from './smd.ts';
import { SUNUCU_HARITASI } from './eslesme.ts';
import { don } from './carpisma-vmesh-olc.ts';

type V = [number, number, number];
type Q = [number, number, number, number];
type Kesinlik = 'vmesh' | 'sablon' | 'yaklasik';
type Kaynak = 's' | 'o';
const KAYNAKLAR: Kaynak[] = ['s', 'o'];

const BARIYER_ESIGI = 1000;
const TOL = 0.05;

const merkez = (g: ArrayLike<number>, o = 0): V => [0, 1, 2].map((e) => (g[o + e] + g[o + 3 + e] + g[o + 6 + e]) / 3) as V;
/** a ve b üçgenlerinin her köşesi karşı üçgenin bir köşesine `tol` içinde yakın mı (sıra bağımsız). */
function ayniYuz(a: ArrayLike<number>, ao: number, b: ArrayLike<number>, bo: number, tol: number): boolean {
  for (let i = 0; i < 3; i++) {
    let var_ = false;
    for (let j = 0; j < 3 && !var_; j++) var_ = Math.hypot(a[ao + i * 3] - b[bo + j * 3], a[ao + i * 3 + 1] - b[bo + j * 3 + 1], a[ao + i * 3 + 2] - b[bo + j * 3 + 2]) <= tol;
    if (!var_) return false;
  }
  return true;
}

/** Yüzün merkezine göre 1 m'lik hücre dizini; döndürülen işlev, `a`'daki t. yüzle örtüşen bütün yüzleri verir. */
function yuzDizini(f: Float32Array) {
  const dizin = new Map<string, number[]>();
  for (let t = 0; t < f.length / 9; t++) {
    const m = merkez(f, t * 9);
    if (!m.every(Number.isFinite)) continue;
    const k = `${Math.floor(m[0])},${Math.floor(m[1])},${Math.floor(m[2])}`;
    (dizin.get(k) ?? dizin.set(k, []).get(k)!).push(t);
  }
  return (a: ArrayLike<number>, ao: number, tol: number): number[] => {
    const m = merkez(a, ao), cx = Math.floor(m[0]), cy = Math.floor(m[1]), cz = Math.floor(m[2]);
    const bulunan: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const u of dizin.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) if (ayniYuz(a, ao, f, u * 9, tol)) bulunan.push(u);
    }
    return bulunan;
  };
}

interface Kutu {
  /** altHam/ustHam: görüntü ağının yerel sınırı (paysız); dMin/dMax: en büyük payla dünya sınırı (hızlı eleme) */
  id: number; ad: string; konum: V; donus: Q; ters: Q; olcek: V; altHam: V; ustHam: V; dMin: V; dMax: V;
  /** Kutuya (şablon payıyla) tamamen düşen, vmesh'in sahip olmadığı sağlam yüzler */
  aday: { s: number[]; o: number[] };
}

/** sablonS/sablonO: kaynağa özgü şablon yüz sayısı (sunucu ve client çarpışması farklı olabilir); tamS/tamO: o kaynağın şablonunu tam bulan örnek sayısı. */
export interface TurBilgisi { ornek: number; kesinlik: Kesinlik; sablonS: number; sablonO: number; esik: number; tamS: number; tamO: number }

export interface SahiplikSonucu {
  harita: string;
  sayilar: Record<string, number>;
  nesneler: Record<string, { ad: string; kesinlik: Kesinlik; s: number[]; o: number[] }>;
  turler: Record<string, TurBilgisi>;
  /** tür adı -> kaynağa göre yerel uzayda şablon üçgenleri (9 sayı / üçgen; nesne yerel uzayı: dönüş geri alınmış, ölçeğe bölünmüş) */
  sablonlar: Record<string, { s: number[][]; o: number[][] }>;
  belirsiz: { s: number[]; o: number[] };
  sahipsiz: { s: number[]; o: number[] };
  bariyer: { s: number[]; o: number[] };
  bozuk: { s: number[] };
  adlar: string[]; // opd nesne sırasıyla ad (JSON'a yazılmaz)
}

export interface Matris { konum: V; donus: Q; ters: Q; olcek: V }

/** Nesne dönüşümü (konum + birim dörtey + ölçek; sıfıra yakın ölçek bölme için kaydırılır). */
export function matris(konum: V, donus: Q, olcek: V): Matris {
  const u = Math.hypot(...donus) || 1;
  const d = donus.map((x) => x / u) as Q;
  return { konum, donus: d, ters: [-d[0], -d[1], -d[2], d[3]], olcek: olcek.map((x) => (Math.abs(x) < 1e-6 ? 1e-6 : x)) as V };
}

/** Nesnenin yerel uzayında üçgen (9 sayı): ters dönüş, sonra ölçeğe bölme. */
export function yerelYuz(k: Matris, f: ArrayLike<number>, t: number): number[] {
  const r: number[] = [];
  for (let i = 0; i < 3; i++) {
    const o = t * 9 + i * 3;
    const l = don(k.ters, [f[o] - k.konum[0], f[o + 1] - k.konum[1], f[o + 2] - k.konum[2]]);
    r.push(l[0] / k.olcek[0], l[1] / k.olcek[1], l[2] / k.olcek[2]);
  }
  return r;
}

export function dunyaYuz(k: Matris, y: ArrayLike<number>): number[] {
  const r: number[] = [];
  for (let i = 0; i < 3; i++) {
    const w = don(k.donus, [y[i * 3] * k.olcek[0], y[i * 3 + 1] * k.olcek[1], y[i * 3 + 2] * k.olcek[2]]);
    r.push(w[0] + k.konum[0], w[1] + k.konum[1], w[2] + k.konum[2]);
  }
  return r;
}

/** Bir türün örneklerinden, tek kaynakta (S ya da O) oylamayla şablon çıkarır: örneklerin ≥%50'sinde (ve ≥2'sinde) bulunan yerel yüzler. */
function sablonKur(grup: Kutu[], f: Float32Array, ad: Kaynak): { sablon: number[][]; esik: number } {
  const girdiler: { v: number[]; destek: number[] }[] = [];
  const hucre = new Map<string, number[]>();
  const anahtar = (v: number[]) => { const m = merkez(v); return [Math.floor(m[0] / 0.5), Math.floor(m[1] / 0.5), Math.floor(m[2] / 0.5)]; };
  grup.forEach((k, gi) => {
    for (const t of k.aday[ad]) {
      const v = yerelYuz(k, f, t);
      if (!v.every(Number.isFinite)) continue;
      const [cx, cy, cz] = anahtar(v);
      let bulundu: { v: number[]; destek: number[] } | undefined;
      for (let dx = -1; dx <= 1 && !bulundu; dx++) for (let dy = -1; dy <= 1 && !bulundu; dy++) for (let dz = -1; dz <= 1 && !bulundu; dz++) {
        for (const gi2 of hucre.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) if (ayniYuz(v, 0, girdiler[gi2].v, 0, TOL)) { bulundu = girdiler[gi2]; break; }
      }
      if (bulundu) { if (bulundu.destek[bulundu.destek.length - 1] !== gi) bulundu.destek.push(gi); continue; }
      girdiler.push({ v, destek: [gi] });
      const key = `${cx},${cy},${cz}`;
      (hucre.get(key) ?? hucre.set(key, []).get(key)!).push(girdiler.length - 1);
    }
  });
  const esik = Math.max(2, Math.ceil(grup.length / 2));
  return { sablon: girdiler.filter((g) => g.destek.length >= esik).map((g) => g.v), esik };
}

/** .n3shape dizini (küçük harfli ad -> shape; çarpışma ağı adı olan öncelikli). */
export function shapeDizini(od: OyunDosyalari): Map<string, Shape> {
  const sh = new Map<string, Shape>();
  for (const y of od.listele('.n3shape')) {
    const s = shapeOku(od.oku(y));
    if (s.carpismaAdi || !sh.has(s.ad.toLowerCase())) sh.set(s.ad.toLowerCase(), s);
  }
  return sh;
}

/** pay: şablon aşamasının aday kutu payı (m); yaklasikPay: tek örnekli türlerin kutu payı (büyük payda komşu nesne yüzleri karışır, belirsiz artar). */
export function sahiplikBul(od: OyunDosyalari, harita: string, pay: number, yaklasikPay = Math.min(pay, 0.2)): SahiplikSonucu {
  const enBuyukPay = Math.max(pay, yaklasikPay);
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const S = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, SUNUCU_HARITASI[harita] ?? `${harita}.smd`))).yuzler;
  const O = opdYuzleri(od.oku(`Zones/${harita}.opd`));
  const yuzler = { s: S, o: O };
  const nS = S.length / 9, nO = O.length / 9;

  const sh = shapeDizini(od);

  // Yüz sınıfı: 0 = sahiplik adayı, 1 = bariyer, 2 = bozuk (yalnız S)
  const sinif = { s: new Uint8Array(nS), o: new Uint8Array(nO) };
  const barMi = (f: Float32Array, t: number) => { for (const k of [1, 4, 7]) if (Math.abs(f[t * 9 + k]) > BARIYER_ESIGI) return true; return false; };
  for (let t = 0; t < nS; t++) sinif.s[t] = bozukYuzMu(S, t) ? 2 : barMi(S, t) ? 1 : 0;
  for (let t = 0; t < nO; t++) sinif.o[t] = barMi(O, t) ? 1 : 0;

  // Sahip: -1 yok, -2 belirsiz, >=0 nesne kimliği
  const sahip = { s: new Int32Array(nS).fill(-1), o: new Int32Array(nO).fill(-1) };
  const ata = (k: Kaynak, t: number, id: number) => {
    if (sinif[k][t] !== 0) return;
    const m = sahip[k][t];
    sahip[k][t] = m === -1 || m === id ? id : -2;
  };

  // 1) vmesh'li nesneler: kesin eşleşme
  const dizin = { s: yuzDizini(S), o: yuzDizini(O) };
  const kesinlik = new Map<number, Kesinlik>();
  const kutular: Kutu[] = [];
  const pmeshOnbellek = new Map<string, Float32Array | null>();
  let eksikModel = 0;
  opd.nesneler.forEach((n, id) => {
    const s = sh.get(n.ad.toLowerCase());
    if (s?.carpismaAdi && od.var(s.carpismaAdi)) {
      kesinlik.set(id, 'vmesh');
      const f = vmeshUcgenleri(od.oku(s.carpismaAdi));
      const w = new Float32Array(f.length);
      for (let i = 0; i < f.length; i += 3) {
        const v = don(n.donus, [f[i] * n.olcek[0], f[i + 1] * n.olcek[1], f[i + 2] * n.olcek[2]]);
        w[i] = v[0] + n.konum[0]; w[i + 1] = v[1] + n.konum[1]; w[i + 2] = v[2] + n.konum[2];
      }
      for (let t = 0; t < w.length / 9; t++) for (const ad of KAYNAKLAR) for (const u of dizin[ad](w, t * 9, TOL)) ata(ad, u, id);
      return;
    }
    // Görüntü ağının yerel sınır kutusu
    const alt: V = [Infinity, Infinity, Infinity], ust: V = [-Infinity, -Infinity, -Infinity];
    for (const p of n.parcalar) {
      const k = p.mesh.toLowerCase();
      if (!pmeshOnbellek.has(k)) { try { pmeshOnbellek.set(k, pmeshOku(od.oku(p.mesh)).konum); } catch { pmeshOnbellek.set(k, null); eksikModel++; } }
      const kn = pmeshOnbellek.get(k);
      if (!kn) continue;
      for (let i = 0; i < kn.length; i += 3) for (let e = 0; e < 3; e++) {
        const v = kn[i + e] + p.pivot[e];
        if (v < alt[e]) alt[e] = v; if (v > ust[e]) ust[e] = v;
      }
    }
    if (!Number.isFinite(alt[0])) return;
    const ters: Q = [-n.donus[0], -n.donus[1], -n.donus[2], n.donus[3]];
    const olcek = n.olcek.map((x) => (Math.abs(x) < 1e-6 ? 1e-6 : x)) as V;
    const a2 = alt.map((v, e) => v - enBuyukPay / Math.abs(olcek[e])) as V, u2 = ust.map((v, e) => v + enBuyukPay / Math.abs(olcek[e])) as V;
    const dMin: V = [Infinity, Infinity, Infinity], dMax: V = [-Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 8; c++) {
      const l: V = [c & 1 ? u2[0] : a2[0], c & 2 ? u2[1] : a2[1], c & 4 ? u2[2] : a2[2]];
      const w = don(n.donus, [l[0] * olcek[0], l[1] * olcek[1], l[2] * olcek[2]]);
      for (let e = 0; e < 3; e++) { const x = w[e] + n.konum[e]; if (x < dMin[e]) dMin[e] = x; if (x > dMax[e]) dMax[e] = x; }
    }
    kutular.push({ id, ad: n.ad, konum: n.konum, donus: n.donus, ters, olcek, altHam: alt, ustHam: ust, dMin, dMax, aday: { s: [], o: [] } });
  });
  const vmeshSahipli = { s: sahip.s.slice(), o: sahip.o.slice() };

  // Aday yüzler: kutuya tamamen düşen, sağlam, vmesh'in dokunmadığı yüzler
  const icinde = (k: Kutu, f: Float32Array, t: number, p: number): boolean => {
    for (let i = 0; i < 3; i++) {
      const o = t * 9 + i * 3;
      if (f[o] < k.dMin[0] || f[o] > k.dMax[0] || f[o + 1] < k.dMin[1] || f[o + 1] > k.dMax[1] || f[o + 2] < k.dMin[2] || f[o + 2] > k.dMax[2]) return false;
      const l = don(k.ters, [f[o] - k.konum[0], f[o + 1] - k.konum[1], f[o + 2] - k.konum[2]]);
      for (let e = 0; e < 3; e++) {
        const x = l[e] / k.olcek[e], pe = p / Math.abs(k.olcek[e]);
        if (x < k.altHam[e] - pe || x > k.ustHam[e] + pe) return false;
      }
    }
    return true;
  };
  const adayBul = (k: Kutu, ad: Kaynak, p: number): number[] => {
    const f = yuzler[ad], r: number[] = [];
    for (let t = 0; t < f.length / 9; t++) if (sinif[ad][t] === 0 && vmeshSahipli[ad][t] === -1 && icinde(k, f, t, p)) r.push(t);
    return r;
  };
  for (const k of kutular) for (const ad of KAYNAKLAR) k.aday[ad] = adayBul(k, ad, pay);

  // 2) şablon oylaması (≥2 örnekli türler)
  const gruplar = new Map<string, Kutu[]>();
  for (const k of kutular) (gruplar.get(k.ad) ?? gruplar.set(k.ad, []).get(k.ad)!).push(k);
  const turler: Record<string, TurBilgisi> = {};
  const sablonlar: Record<string, { s: number[][]; o: number[][] }> = {};
  const yuvarla = (a: number[][]) => a.map((v) => v.map((x) => Math.round(x * 1e4) / 1e4));
  for (const [ad, grup] of gruplar) {
    if (grup.length < 2) { for (const k of grup) kesinlik.set(k.id, 'yaklasik'); turler[ad] = { ornek: 1, kesinlik: 'yaklasik', sablonS: 0, sablonO: 0, esik: 0, tamS: 0, tamO: 0 }; continue; }
    const sablon = { s: sablonKur(grup, S, 's'), o: sablonKur(grup, O, 'o') };
    const bilgi: TurBilgisi = { ornek: grup.length, kesinlik: 'sablon', sablonS: sablon.s.sablon.length, sablonO: sablon.o.sablon.length, esik: sablon.s.esik, tamS: 0, tamO: 0 };
    turler[ad] = bilgi;
    if (bilgi.sablonS || bilgi.sablonO) sablonlar[ad] = { s: yuvarla(sablon.s.sablon), o: yuvarla(sablon.o.sablon) };
    for (const k of grup) {
      kesinlik.set(k.id, 'sablon');
      for (const kaynak of KAYNAKLAR) {
        let bulunan = 0;
        for (const v of sablon[kaynak].sablon) {
          const es = dizin[kaynak](dunyaYuz(k, v), 0, TOL).filter((u) => sinif[kaynak][u] === 0);
          if (es.length) bulunan++;
          for (const u of es) if (vmeshSahipli[kaynak][u] === -1) ata(kaynak, u, k.id);
        }
        if (bulunan === sablon[kaynak].sablon.length && bulunan > 0) bilgi[kaynak === 's' ? 'tamS' : 'tamO']++;
      }
    }
  }

  // 3) yaklaşık: tek örnekli türler (şablon aşamasında yüz alan/belirsiz yapılan yüzlere dokunulmaz)
  const sablonSonrasi = { s: sahip.s.slice(), o: sahip.o.slice() };
  for (const k of kutular) {
    if (kesinlik.get(k.id) !== 'yaklasik') continue;
    for (const ad of KAYNAKLAR) for (const t of yaklasikPay === pay ? k.aday[ad] : adayBul(k, ad, yaklasikPay)) if (sablonSonrasi[ad][t] === -1) ata(ad, t, k.id);
  }

  const nesneler: SahiplikSonucu['nesneler'] = {};
  const yeni = (id: number) => (nesneler[id] ??= { ad: opd.nesneler[id].ad, kesinlik: kesinlik.get(id)!, s: [], o: [] });
  const belirsiz = { s: [] as number[], o: [] as number[] }, sahipsiz = { s: [] as number[], o: [] as number[] }, bariyer = { s: [] as number[], o: [] as number[] }, bozuk = { s: [] as number[] };
  for (const ad of KAYNAKLAR) {
    for (let t = 0; t < yuzler[ad].length / 9; t++) {
      const c = sinif[ad][t], m = sahip[ad][t];
      if (c === 1) bariyer[ad].push(t);
      else if (c === 2) bozuk.s.push(t);
      else if (m === -2) belirsiz[ad].push(t);
      else if (m === -1) sahipsiz[ad].push(t);
      else yeni(m)[ad].push(t);
    }
  }

  const sayilar: Record<string, number> = {
    nesne: opd.nesneler.length, eksikModel,
    vmeshNesne: [...kesinlik.values()].filter((x) => x === 'vmesh').length,
    sablonNesne: [...kesinlik.values()].filter((x) => x === 'sablon').length,
    yaklasikNesne: [...kesinlik.values()].filter((x) => x === 'yaklasik').length,
    yuzAlanNesne: Object.keys(nesneler).length,
    S_toplam: nS, S_bariyer: bariyer.s.length, S_bozuk: bozuk.s.length, S_vmesh: 0, S_sablon: 0, S_yaklasik: 0, S_belirsiz: belirsiz.s.length, S_sahipsiz: sahipsiz.s.length,
    O_toplam: nO, O_bariyer: bariyer.o.length, O_vmesh: 0, O_sablon: 0, O_yaklasik: 0, O_belirsiz: belirsiz.o.length, O_sahipsiz: sahipsiz.o.length,
  };
  for (const x of Object.values(nesneler)) { sayilar[`S_${x.kesinlik}`] += x.s.length; sayilar[`O_${x.kesinlik}`] += x.o.length; }
  return { harita, sayilar, nesneler, turler, sablonlar, belirsiz, sahipsiz, bariyer, bozuk, adlar: opd.nesneler.map((n) => n.ad) };
}

if (process.argv[1]?.endsWith('carpisma-sahiplik.ts')) {
  const arg = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const harita = arg[0] ?? '14th_oldmoradon', pay = +(arg[1] ?? 2);
  const od = new OyunDosyalari();
  const r = sahiplikBul(od, harita, pay, arg[2] === undefined ? undefined : +arg[2]);
  console.log(`[${harita}] şablon payı=${pay} m, yaklaşık payı=${arg[2] ?? Math.min(pay, 0.2)} m`);
  console.log(r.sayilar);

  const t = Object.entries(r.turler);
  const tek = t.filter(([, b]) => b.kesinlik === 'yaklasik'), coklu = t.filter(([, b]) => b.kesinlik === 'sablon');
  const topla = (a: [string, TurBilgisi][], f: (b: TurBilgisi) => number) => a.reduce((x, [, b]) => x + f(b), 0);
  const oran = (a: number, b: number) => `${a}/${b} (%${((100 * a) / Math.max(b, 1)).toFixed(1)})`;
  console.log(`kutu türleri: tek örnekli (yaklaşık) ${tek.length} tür/${topla(tek, (b) => b.ornek)} nesne | çok örnekli ${coklu.length} tür/${topla(coklu, (b) => b.ornek)} nesne`);
  for (const k of KAYNAKLAR) {
    const sy = (b: TurBilgisi) => (k === 's' ? b.sablonS : b.sablonO), tam = (b: TurBilgisi) => (k === 's' ? b.tamS : b.tamO);
    const dolu = coklu.filter(([, b]) => sy(b) > 0), bos = coklu.filter(([, b]) => sy(b) === 0);
    console.log(`${k.toUpperCase()}: şablonlu ${dolu.length} tür/${topla(dolu, (b) => b.ornek)} nesne (şablon yüzü ${topla(dolu, sy)}), boş şablon (çarpışmasız) ${bos.length} tür/${topla(bos, (b) => b.ornek)} nesne; şablonu TAM bulan örnek ${oran(topla(dolu, tam), topla(dolu, (b) => b.ornek))}`);
    const kotu = dolu.map(([ad, b]) => ({ ad, ornek: b.ornek, sy: sy(b), tam: tam(b) })).filter((b) => b.tam < b.ornek).sort((a, b) => a.tam / a.ornek - b.tam / b.ornek);
    console.log(`  ${k.toUpperCase()} şablonu tam bulunmayan ${kotu.length} tür (örnek, şablon yüzü, tam) ilk 10:`, kotu.slice(0, 10).map((b) => `${b.ad}[${b.ornek}, ${b.sy}, ${b.tam}]`).join(', '));
  }

  if (process.argv.includes('--yaz')) {
    const klasor = path.join(CIKTI_DIZINI, 'duzenleyici', 'carpisma');
    oyunDisindaOlmali(klasor);
    fs.mkdirSync(klasor, { recursive: true });
    const cikti = {
      not: 'Yüz kimlikleri dizin: s = sunucu .smd yüz sırası (smdOku().yuzler, 9 float/üçgen), o = client .opd yüz sırası (opdYuzleri). Nesne kimliği = opd nesne sırası (nesneler.glb extras.id). Eklenen (ek_) nesneler dahil değil. kesinlik: vmesh = çarpışma ağıyla kesin; sablon = tür şablonuyla kesin; yaklasik = yalnız sınır kutusu (tek örnekli tür). sablonlar: tür -> yerel uzay üçgenleri (ölçeğe bölünmüş, dönüşü geri alınmış), boş şablon = çarpışmasız tür.',
      uretim: `araclar/harita/carpisma-sahiplik.ts ${harita} ${pay} ${arg[2] ?? Math.min(pay, 0.2)}`, harita, sablonPayi: pay, yaklasikPayi: +(arg[2] ?? Math.min(pay, 0.2)), sayilar: r.sayilar,
      nesneler: r.nesneler, turler: r.turler, sablonlar: r.sablonlar, belirsiz: r.belirsiz, sahipsiz: r.sahipsiz, bariyer: r.bariyer, bozuk: r.bozuk,
    };
    const dosya = path.join(klasor, `${harita}.json`);
    fs.writeFileSync(dosya, JSON.stringify(cikti) + '\n');
    console.log(`Yazıldı: ${path.relative(process.cwd(), dosya)} (${(fs.statSync(dosya).size / 1024).toFixed(0)} KB)`);
  }
  od.kapat();
}
