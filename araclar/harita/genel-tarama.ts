// Geliştirme aracı (fast): bütün bölge haritalarında başlangıç/şehir noktalarını, kapı varış noktalarını, canavar slotlarını ve NPC konumlarını
// client'ın gerçek çarpışma koduyla (client/src/dunya/carpisma.ts) ve arazi/su verisiyle denetler. Veri değiştirmez, yalnız okur.
// Hazırlık: powershell -File harita\yerlesim-disa-aktar.ps1 (donusturulmus/tablolar/yerlesim-tum.json) ve harita/bolge-tara.ts (bolgeler.json).
//   node harita/genel-tarama.ts [<rapor.json>]
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { Carpisma } from '../../client/src/dunya/carpisma.ts';

const WEB = path.join(CIKTI_DIZINI, 'web', 'harita');
const oku = <T>(y: string): T | null => { try { return JSON.parse(fs.readFileSync(y, 'utf8').replace(/^﻿/, '')) as T; } catch { return null; } };

interface Bolge { ad: string; bolgeAdi: string; durum: string; baslangic?: [number, number]; baslangicElmorad?: [number, number] }
interface Kapi { id: number; ad: string; duyuru: string; bolge: number; x: number; z: number; ucret: number }
interface Yer { zone: number; sid: number; ad: string; act: number; x: number; z: number; adet: number; alan: number; mon: boolean; npc: boolean; model: number | null }

class Harita {
  boyut = 0; birim = 4; yukseklik: Float32Array; carp: Carpisma | null = null; hasCarp: boolean;
  su: { x: number[]; z: number[]; y: number[]; ind: number[] }[] = [];
  suHucre = new Map<number, [number, number][]>(); // hücre → [parça, üçgen]
  ad: string;
  constructor(ad: string) {
    this.ad = ad;
    const d = path.join(WEB, ad);
    const a = oku<{ boyut: number; birim: number }>(path.join(d, 'arazi.json'))!;
    this.boyut = a.boyut; this.birim = a.birim;
    const b = fs.readFileSync(path.join(d, 'arazi.bin'));
    this.yukseklik = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + a.boyut * a.boyut * 4));
    this.hasCarp = fs.existsSync(path.join(d, 'carpisma.bin')) && fs.statSync(path.join(d, 'carpisma.bin')).size > 0;
    if (this.hasCarp) { const c = fs.readFileSync(path.join(d, 'carpisma.bin')); this.carp = new Carpisma(new Float32Array(c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength)), this.genislik); }
    const su = oku<{ nehirler: { ind: number[]; k: number[][] }[] }>(path.join(d, 'su.json'));
    for (const [pi, n] of (su?.nehirler ?? []).entries()) {
      this.su.push({ x: n.k.map((k) => k[0]), y: n.k.map((k) => k[1]), z: n.k.map((k) => k[2]), ind: n.ind });
      for (let t = 0; t < n.ind.length; t += 3) {
        const xs = [0, 1, 2].map((i) => n.k[n.ind[t + i]][0]), zs = [0, 1, 2].map((i) => n.k[n.ind[t + i]][2]);
        for (let hx = Math.floor(Math.min(...xs) / 8); hx <= Math.floor(Math.max(...xs) / 8); hx++) for (let hz = Math.floor(Math.min(...zs) / 8); hz <= Math.floor(Math.max(...zs) / 8); hz++) {
          const k = hx * 4096 + hz; const l = this.suHucre.get(k); if (l) l.push([pi, t]); else this.suHucre.set(k, [[pi, t]]);
        }
      }
    }
  }
  get genislik(): number { return (this.boyut - 1) * this.birim; }
  arazi(x: number, z: number): number {
    const n = this.boyut, b = this.birim;
    const fx = Math.min(Math.max(x / b, 0), n - 1.001), fz = Math.min(Math.max(z / b, 0), n - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    const h = (i: number, j: number) => this.yukseklik[i * n + j];
    if (ax + az <= 1) return h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ax + (h(ix, iz + 1) - h(ix, iz)) * az;
    return h(ix + 1, iz + 1) + (h(ix, iz + 1) - h(ix + 1, iz + 1)) * (1 - ax) + (h(ix + 1, iz) - h(ix + 1, iz + 1)) * (1 - az);
  }
  /** (x,z)'deki su yüzeyi yüksekliği (yoksa null). */
  suY(x: number, z: number): number | null {
    let en: number | null = null;
    for (const [pi, t] of this.suHucre.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? []) {
      const p = this.su[pi]; const i = [p.ind[t], p.ind[t + 1], p.ind[t + 2]];
      const [x0, x1, x2] = i.map((k) => p.x[k]), [z0, z1, z2] = i.map((k) => p.z[k]);
      const d1 = (x - x2) * (z1 - z2) - (x1 - x2) * (z - z2), d2 = (x - x0) * (z2 - z0) - (x2 - x0) * (z - z0), d3 = (x - x1) * (z0 - z1) - (x0 - x1) * (z - z1);
      if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) continue;
      const y = (p.y[i[0]] + p.y[i[1]] + p.y[i[2]]) / 3; if (en === null || y > en) en = y;
    }
    return en;
  }
  /** Bir noktayı denetler; sorun yoksa null, varsa kısa neden. */
  denetle(x: number, z: number): string | null {
    if (!(x >= 0 && z >= 0 && x < this.genislik && z < this.genislik)) return 'harita dışı';
    const t = this.arazi(x, z);
    let y = t;
    if (this.carp) {
      // Çarpışma verisi yalnız nesneleri içerir (açık arazi = yükseklik haritası): nesne zemini arazinin ±1,5 m çevresindeyse onu kullan.
      const f = this.carp.zemin(x, z, t + 1.5);
      if (f !== null && f > t - 0.5) y = f;
      const [nx, nz] = this.carp.duvarlardanIt(x, z, y, 0.4);
      if (Math.hypot(nx - x, nz - z) > 0.3) return `duvar/nesne içinde (${Math.hypot(nx - x, nz - z).toFixed(1)} m itildi)`;
    }
    const s = this.suY(x, z);
    if (s !== null && s - y > 0.4) return `suda (derinlik ${(s - y).toFixed(1)} m)`;
    return null;
  }
}

const bolgeler = oku<Record<string, Bolge>>(path.join(WEB, 'bolgeler.json'))!;
const yerlesim = oku<Yer[]>(path.join(CIKTI_DIZINI, 'tablolar', 'yerlesim-tum.json'));
if (!yerlesim) throw new Error('yerlesim-tum.json yok: önce harita/yerlesim-disa-aktar.ps1');
const haritalar = new Map<string, Harita>();
const al = (ad: string): Harita => { let h = haritalar.get(ad); if (!h) haritalar.set(ad, h = new Harita(ad)); return h; };

// Elle verilen şehir/başlangıç noktaları (client/src/oyun/haritalar.ts ELLE)
const ELLE_NOKTA: [string, string, number, number][] = [
  ['moradon', 'başlangıç', 815, 440], ['14th_oldmoradon', 'başlangıç', 264, 302], ['14th_oldmoradon', 'şehir', 304, 341],
  ['karus2004', 'başlangıç', 441, 1625], ['karus2004', 'şehir', 433, 1629], ['elmo2004', 'başlangıç', 1595, 412], ['elmo2004', 'şehir', 1600, 412],
];

const rapor = {
  noktalar: [] as { harita: string; bolge: number; tur: string; x: number; z: number; sorun: string }[],
  kapilar: [] as { harita: string; kapi: number; ad: string; hedefBolge: number; hedefHarita: string | null; x: number; z: number; sorun: string }[],
  canavar: [] as { harita: string; bolge: number; sid: number; ad: string; x: number; z: number; alan: number; adet: number; act: number; merkez: string | null; kotuOrani: number; olu: string | null }[],
  npc: [] as { harita: string; bolge: number; sid: number; ad: string; x: number; z: number; sorun: string }[],
  ozet: {} as Record<string, unknown>,
};

const bolgeHarita = (no: number): string | null => bolgeler[String(no)]?.ad ?? null;
const sayac: Record<string, { nokta: number; noktaKotu: number; kapi: number; kapiKotu: number; slot: number; slotKotu: number; olu: number; npc: number; npcKotu: number; canavar: number; canavarKotu: number }> = {};
const s = (ad: string) => sayac[ad] ??= { nokta: 0, noktaKotu: 0, kapi: 0, kapiKotu: 0, slot: 0, slotKotu: 0, olu: 0, npc: 0, npcKotu: 0, canavar: 0, canavarKotu: 0 };

// (2) başlangıç / şehir
for (const [no, b] of Object.entries(bolgeler)) {
  for (const [tur, p] of [['başlangıç (Karus)', b.baslangic], ['başlangıç (El Morad)', b.baslangicElmorad]] as const) {
    if (!p) continue; const h = al(b.ad); const sorun = h.denetle(p[0], p[1]); s(b.ad).nokta++;
    if (sorun) { s(b.ad).noktaKotu++; rapor.noktalar.push({ harita: b.ad, bolge: +no, tur, x: p[0], z: p[1], sorun }); }
  }
}
for (const [ad, tur, x, z] of ELLE_NOKTA) { const sorun = al(ad).denetle(x, z); s(ad).nokta++; if (sorun) { s(ad).noktaKotu++; rapor.noktalar.push({ harita: ad, bolge: 0, tur: tur + ' (elle)', x, z, sorun }); } }

// (3) kapı varış noktaları (+ ışınlanma listesi dili)
const eskiKapi = new Set<string>();
for (const ad of new Set(Object.values(bolgeler).map((b) => b.ad))) {
  const sv = oku<{ kapilar: Kapi[] }>(path.join(WEB, ad, 'sunucu.json'));
  for (const k of sv?.kapilar ?? []) {
    const hed = bolgeHarita(k.bolge); const anahtar = `${ad}|${k.id}`; if (eskiKapi.has(anahtar)) continue; eskiKapi.add(anahtar);
    let sorun = '';
    if (!hed) sorun = `hedef bölge ${k.bolge} için client haritası yok`;
    else if (!(k.x === 0 && k.z === 0)) sorun = al(hed).denetle(k.x, k.z) ?? '';
    if (/[^\x20-\x7E]/.test(k.ad + k.duyuru)) sorun += (sorun ? '; ' : '') + 'ad/duyuruda ASCII dışı karakter';
    s(ad).kapi++;
    if (sorun) { s(ad).kapiKotu++; rapor.kapilar.push({ harita: ad, kapi: k.id, ad: k.ad, hedefBolge: k.bolge, hedefHarita: hed, x: k.x, z: k.z, sorun }); }
  }
}

// (6) canavar slotları ve (8) NPC'ler — bölge başına, ama aynı harita+nokta tekrarı bir kez
const goruldu = new Set<string>();
for (const y of yerlesim) {
  const ad = bolgeHarita(y.zone); if (!ad) continue;
  const h = al(ad); const sab = y.act >= 100 || (y.npc && !y.mon);
  const anahtar = `${ad}|${y.sid}|${y.x}|${y.z}|${y.alan}`; if (goruldu.has(anahtar)) continue; goruldu.add(anahtar);
  if (!sab) {
    s(ad).slot++; s(ad).canavar += y.adet;
    const merkez = h.denetle(y.x, y.z);
    let kotu = 0, n = 0; const r = Math.max(y.alan, 1);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (const f of [0.5, 1]) { n++; if (h.denetle(y.x + Math.cos(a) * r * f, y.z + Math.sin(a) * r * f)) kotu++; } }
    const olu = !y.mon ? (y.npc ? 'K_MONSTER’da yok (K_NPC’de var)' : 'K_MONSTER ve K_NPC’de yok') : null;
    if (merkez || kotu / n > 0.5 || olu) {
      if (merkez || kotu / n > 0.5) s(ad).slotKotu++; if (olu) s(ad).olu++; if (merkez) s(ad).canavarKotu += y.adet;
      rapor.canavar.push({ harita: ad, bolge: y.zone, sid: y.sid, ad: y.ad, x: y.x, z: y.z, alan: y.alan, adet: y.adet, act: y.act, merkez, kotuOrani: Math.round(kotu / n * 100), olu });
    }
  } else {
    s(ad).npc++;
    const sorun = h.denetle(y.x, y.z) ?? '';
    if (sorun) { s(ad).npcKotu++; rapor.npc.push({ harita: ad, bolge: y.zone, sid: y.sid, ad: y.ad, x: y.x, z: y.z, sorun }); }
  }
}
rapor.ozet = sayac;
const cikti = process.argv[2] ?? path.join(CIKTI_DIZINI, 'tablolar', 'genel-tarama.json');
fs.writeFileSync(cikti, JSON.stringify(rapor, null, 1));
console.log('harita'.padEnd(26), 'nokta  kapı  slot(kötü/ölü)  canavar(kötü)  npc(kötü)  carp');
for (const [ad, c] of Object.entries(sayac).sort()) console.log(ad.padEnd(26), `${c.noktaKotu}/${c.nokta}`.padEnd(6), `${c.kapiKotu}/${c.kapi}`.padEnd(5), `${c.slotKotu}/${c.slot}/${c.olu}`.padEnd(14), `${c.canavarKotu}/${c.canavar}`.padEnd(14), `${c.npcKotu}/${c.npc}`.padEnd(10), haritalar.get(ad)?.hasCarp ? 'var' : 'YOK');
console.log(`\nYazıldı: ${cikti}`);
