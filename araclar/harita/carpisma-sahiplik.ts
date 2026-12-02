// Yüz sahipliği (fast): her harita nesnesinin sunucu .smd (S) ve client .opd (O) çarpışma yüzlerinden hangilerine "sahip" olduğunu bulur.
//   a) çarpışma ağı (.n3vmesh) olan türler: dünyaya çevrilen vmesh üçgeni ile yüz kesin eşleşir
//   b) diğerleri: görüntü ağının yönlü sınır kutusunun (nesnenin kendi dönüşümüyle, küçük payla) İÇİNE TAMAMEN düşen yüzler; birden çok kutuya düşen yüz "belirsiz"
//   |y|>1000 bariyer yüzleri ve bozuk .smd yüzleri sahiplik dışıdır.
//   node harita/carpisma-sahiplik.ts [harita=14th_oldmoradon] [pay=0.2] [--yaz]    (--yaz: donusturulmus/duzenleyici/carpisma/<harita>.json; yoksa yalnız ölçer)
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
type Ters = [number, number, number, number];

const BARIYER_ESIGI = 1000;

/** Yüzün merkezine göre 1 m'lik hücre dizini; `bul` köşeleri `tol` içinde örtüşen bütün yüzleri döndürür. */
function yuzDizini(f: Float32Array) {
  const dizin = new Map<string, number[]>();
  const merkez = (g: Float32Array, t: number): V => [0, 1, 2].map((e) => (g[t * 9 + e] + g[t * 9 + 3 + e] + g[t * 9 + 6 + e]) / 3) as V;
  for (let t = 0; t < f.length / 9; t++) {
    const m = merkez(f, t);
    if (!m.every(Number.isFinite)) continue;
    const k = `${Math.floor(m[0])},${Math.floor(m[1])},${Math.floor(m[2])}`;
    (dizin.get(k) ?? dizin.set(k, []).get(k)!).push(t);
  }
  return (a: Float32Array, t: number, tol: number): number[] => {
    const m = merkez(a, t), cx = Math.floor(m[0]), cy = Math.floor(m[1]), cz = Math.floor(m[2]);
    const bulunan: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const u of dizin.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
        let tamam = true;
        for (let i = 0; i < 3 && tamam; i++) {
          let var_ = false;
          for (let j = 0; j < 3 && !var_; j++) var_ = Math.hypot(a[t * 9 + i * 3] - f[u * 9 + j * 3], a[t * 9 + i * 3 + 1] - f[u * 9 + j * 3 + 1], a[t * 9 + i * 3 + 2] - f[u * 9 + j * 3 + 2]) <= tol;
          tamam = var_;
        }
        if (tamam) bulunan.push(u);
      }
    }
    return bulunan;
  };
}

interface Kutu { id: number; ad: string; konum: V; ters: Ters; olcek: V; alt: V; ust: V; dMin: V; dMax: V }

export interface SahiplikSonucu {
  harita: string;
  sayilar: Record<string, number>;
  nesneler: Record<string, { ad: string; yontem: 'vmesh' | 'kutu'; s: number[]; o: number[] }>;
  belirsiz: { s: number[]; o: number[] };
  sahipsiz: { s: number[]; o: number[] };
  bariyer: { s: number[]; o: number[] };
  bozuk: { s: number[] };
  adlar: string[]; // opd nesne sırasıyla ad (JSON'a yazılmaz)
}

export function sahiplikBul(od: OyunDosyalari, harita: string, pay: number): SahiplikSonucu {
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const S = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, SUNUCU_HARITASI[harita] ?? `${harita}.smd`))).yuzler;
  const O = opdYuzleri(od.oku(`Zones/${harita}.opd`));
  const yuzler = { s: S, o: O };
  const nS = S.length / 9, nO = O.length / 9;

  // .n3shape dizini (ad -> shape; çarpışma adı olan öncelikli)
  const sh = new Map<string, Shape>();
  for (const y of od.listele('.n3shape')) {
    const s = shapeOku(od.oku(y));
    if (s.carpismaAdi || !sh.has(s.ad.toLowerCase())) sh.set(s.ad.toLowerCase(), s);
  }

  // Yüz sınıfı: 0 = sahiplik adayı, 1 = bariyer, 2 = bozuk (yalnız S)
  const sinif = { s: new Uint8Array(nS), o: new Uint8Array(nO) };
  const barMi = (f: Float32Array, t: number) => { for (const k of [1, 4, 7]) if (Math.abs(f[t * 9 + k]) > BARIYER_ESIGI) return true; return false; };
  for (let t = 0; t < nS; t++) sinif.s[t] = bozukYuzMu(S, t) ? 2 : barMi(S, t) ? 1 : 0;
  for (let t = 0; t < nO; t++) sinif.o[t] = barMi(O, t) ? 1 : 0;

  // Sahip: -1 yok, -2 belirsiz, >=0 nesne kimliği
  const sahip = { s: new Int32Array(nS).fill(-1), o: new Int32Array(nO).fill(-1) };
  const ata = (k: 's' | 'o', t: number, id: number) => {
    if (sinif[k][t] !== 0) return;
    const m = sahip[k][t];
    sahip[k][t] = m === -1 || m === id ? id : -2;
  };

  // a) vmesh'li nesneler: kesin eşleşme
  const dizinS = yuzDizini(S), dizinO = yuzDizini(O);
  const vmeshli = new Set<number>();
  const kutular: Kutu[] = [];
  const pmeshOnbellek = new Map<string, Float32Array | null>();
  let eksikModel = 0;
  opd.nesneler.forEach((n, id) => {
    const s = sh.get(n.ad.toLowerCase());
    if (s?.carpismaAdi && od.var(s.carpismaAdi)) {
      vmeshli.add(id);
      const f = vmeshUcgenleri(od.oku(s.carpismaAdi));
      const w = new Float32Array(f.length);
      for (let i = 0; i < f.length; i += 3) {
        const v = don(n.donus, [f[i] * n.olcek[0], f[i + 1] * n.olcek[1], f[i + 2] * n.olcek[2]]);
        w[i] = v[0] + n.konum[0]; w[i + 1] = v[1] + n.konum[1]; w[i + 2] = v[2] + n.konum[2];
      }
      for (let t = 0; t < w.length / 9; t++) {
        for (const u of dizinS(w, t, 0.05)) ata('s', u, id);
        for (const u of dizinO(w, t, 0.05)) ata('o', u, id);
      }
      return;
    }
    // b) görüntü ağının yerel sınır kutusu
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
    const ters: Ters = [-n.donus[0], -n.donus[1], -n.donus[2], n.donus[3]];
    const olcek = n.olcek.map((x) => (Math.abs(x) < 1e-6 ? 1e-6 : x)) as V;
    const a2 = alt.map((v, e) => v - pay / Math.abs(olcek[e])) as V, u2 = ust.map((v, e) => v + pay / Math.abs(olcek[e])) as V;
    // dünya sınır kutusu (hızlı eleme): 8 köşe
    const dMin: V = [Infinity, Infinity, Infinity], dMax: V = [-Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 8; c++) {
      const l: V = [c & 1 ? u2[0] : a2[0], c & 2 ? u2[1] : a2[1], c & 4 ? u2[2] : a2[2]];
      const w = don(n.donus, [l[0] * olcek[0], l[1] * olcek[1], l[2] * olcek[2]]);
      for (let e = 0; e < 3; e++) { const x = w[e] + n.konum[e]; if (x < dMin[e]) dMin[e] = x; if (x > dMax[e]) dMax[e] = x; }
    }
    kutular.push({ id, ad: n.ad, konum: n.konum, ters, olcek, alt: a2, ust: u2, dMin, dMax });
  });

  const icinde = (k: Kutu, f: Float32Array, t: number): boolean => {
    for (let i = 0; i < 3; i++) {
      const o = t * 9 + i * 3;
      if (f[o] < k.dMin[0] || f[o] > k.dMax[0] || f[o + 1] < k.dMin[1] || f[o + 1] > k.dMax[1] || f[o + 2] < k.dMin[2] || f[o + 2] > k.dMax[2]) return false;
      const l = don(k.ters, [f[o] - k.konum[0], f[o + 1] - k.konum[1], f[o + 2] - k.konum[2]]);
      for (let e = 0; e < 3; e++) { const x = l[e] / k.olcek[e]; if (x < k.alt[e] || x > k.ust[e]) return false; }
    }
    return true;
  };
  const vmeshSahipli = { s: sahip.s.slice(), o: sahip.o.slice() };
  for (const k of kutular) {
    for (const ad of ['s', 'o'] as const) {
      const f = yuzler[ad];
      for (let t = 0; t < f.length / 9; t++) {
        if (sinif[ad][t] !== 0 || vmeshSahipli[ad][t] !== -1) continue; // vmesh'in sahip olduğu (ya da belirsiz yaptığı) yüz kutuya verilmez
        if (icinde(k, f, t)) ata(ad, t, k.id);
      }
    }
  }

  const nesneler: SahiplikSonucu['nesneler'] = {};
  const yeni = (id: number) => (nesneler[id] ??= { ad: opd.nesneler[id].ad, yontem: vmeshli.has(id) ? 'vmesh' : 'kutu', s: [], o: [] });
  const belirsiz = { s: [] as number[], o: [] as number[] }, sahipsiz = { s: [] as number[], o: [] as number[] }, bariyer = { s: [] as number[], o: [] as number[] }, bozuk = { s: [] as number[] };
  for (const ad of ['s', 'o'] as const) {
    for (let t = 0; t < yuzler[ad].length / 9; t++) {
      const c = sinif[ad][t], m = sahip[ad][t];
      if (c === 1) bariyer[ad].push(t);
      else if (c === 2) bozuk.s.push(t);
      else if (m === -2) belirsiz[ad].push(t);
      else if (m === -1) sahipsiz[ad].push(t);
      else yeni(m)[ad].push(t);
    }
  }

  const say = (a: number[]) => a.length;
  const sayilar: Record<string, number> = {
    nesne: opd.nesneler.length, vmeshliNesne: vmeshli.size, kutuNesne: kutular.length, eksikModel,
    nesneYuzAlan: Object.keys(nesneler).length,
    vmeshliYuzAlan: Object.values(nesneler).filter((x) => x.yontem === 'vmesh').length,
    kutuYuzAlan: Object.values(nesneler).filter((x) => x.yontem === 'kutu').length,
    S_toplam: nS, S_bariyer: say(bariyer.s), S_bozuk: say(bozuk.s), S_vmeshAtanan: 0, S_kutuAtanan: 0, S_belirsiz: say(belirsiz.s), S_sahipsiz: say(sahipsiz.s),
    O_toplam: nO, O_bariyer: say(bariyer.o), O_vmeshAtanan: 0, O_kutuAtanan: 0, O_belirsiz: say(belirsiz.o), O_sahipsiz: say(sahipsiz.o),
  };
  for (const x of Object.values(nesneler)) {
    sayilar[x.yontem === 'vmesh' ? 'S_vmeshAtanan' : 'S_kutuAtanan'] += x.s.length;
    sayilar[x.yontem === 'vmesh' ? 'O_vmeshAtanan' : 'O_kutuAtanan'] += x.o.length;
  }
  return { harita, sayilar, nesneler, belirsiz, sahipsiz, bariyer, bozuk, adlar: opd.nesneler.map((n) => n.ad) };
}

if (process.argv[1]?.endsWith('carpisma-sahiplik.ts')) {
  const arg = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const harita = arg[0] ?? '14th_oldmoradon', pay = +(arg[1] ?? 0.2);
  const od = new OyunDosyalari();
  const r = sahiplikBul(od, harita, pay);
  console.log(`[${harita}] pay=${pay} m`);
  console.log(r.sayilar);
  const tur = new Map<string, { nesne: number; s: number; o: number }>();
  for (const x of Object.values(r.nesneler)) {
    const t = tur.get(x.ad) ?? { nesne: 0, s: 0, o: 0 };
    t.nesne++; t.s += x.s.length; t.o += x.o.length; tur.set(x.ad, t);
  }
  const ilk = [...tur.entries()].sort((a, b) => b[1].s + b[1].o - (a[1].s + a[1].o)).slice(0, 15);
  console.log('yüz alan en büyük 15 tür (nesne sayısı, S yüz, O yüz):', ilk.map(([a, t]) => `${a}[${t.nesne}]=${t.s}/${t.o}`).join(', '));
  // Tutarlılık: kutu türlerinde aynı türün örnekleri aynı sayıda yüz almalı (yuvarlak varsayım: örnek başına yüz sayısı türün modu)
  for (const k of ['s', 'o'] as const) {
    const turOrnek = new Map<string, number[]>();
    r.adlar.forEach((ad, id) => { if (r.nesneler[id]?.yontem === 'vmesh') return; (turOrnek.get(ad) ?? turOrnek.set(ad, []).get(ad)!).push(r.nesneler[id]?.[k].length ?? 0); });
    let ornek = 0, uyan = 0; const kotu: string[] = [];
    for (const [ad, c] of turOrnek) {
      const say = new Map<number, number>(); for (const x of c) say.set(x, (say.get(x) ?? 0) + 1);
      const mod = [...say.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
      if (mod[0] === 0) continue; // modu 0 olan tür yüz almıyor (görüntü ağı çarpışmasız varsayılır)
      ornek += c.length; uyan += mod[1];
      if (mod[1] < c.length) kotu.push(`${ad}(${mod[1]}/${c.length}, mod ${mod[0]})`);
    }
    console.log(`tutarlılık ${k.toUpperCase()}: yüz alan türlerin örneklerinden ${uyan}/${ornek} türün modu kadar yüz aldı; sapanlar: ${kotu.slice(0, 8).join(', ')}${kotu.length > 8 ? ` …+${kotu.length - 8}` : ''}`);
  }
  if (process.argv.includes('--yaz')) {
    const klasor = path.join(CIKTI_DIZINI, 'duzenleyici', 'carpisma');
    oyunDisindaOlmali(klasor);
    fs.mkdirSync(klasor, { recursive: true });
    const cikti = {
      not: 'Yüz kimlikleri dizin: s = sunucu .smd yüz sırası (smdOku().yuzler, 9 float/üçgen), o = client .opd yüz sırası (opdYuzleri). Nesne kimliği = opd nesne sırası (nesneler.glb extras.id). Eklenen (ek_) nesneler dahil değil.',
      uretim: `araclar/harita/carpisma-sahiplik.ts ${harita} ${pay}`, harita, pay, sayilar: r.sayilar,
      nesneler: r.nesneler, belirsiz: r.belirsiz, sahipsiz: r.sahipsiz, bariyer: r.bariyer, bozuk: r.bozuk,
    };
    const dosya = path.join(klasor, `${harita}.json`);
    fs.writeFileSync(dosya, JSON.stringify(cikti) + '\n');
    console.log(`Yazıldı: ${path.relative(process.cwd(), dosya)} (${(fs.statSync(dosya).size / 1024).toFixed(0)} KB)`);
  }
  od.kapat();
}
