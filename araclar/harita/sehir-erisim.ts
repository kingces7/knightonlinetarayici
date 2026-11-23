// Geliştirme aracı (fast): bir şehir/bölge kutusunda başlangıç noktasından yürünebilen alan içinde NPC'ler ve kapılar var mı? İki çarpışma kaynağını (donusturulmus bin ya da verilen .bin) karşılaştırır.
//   node harita/sehir-erisim.ts <harita> <x0> <z0> <bx0> <bz0> <bx1> <bz1> [alternatif.bin]
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { Dunya } from './yuruyus-sim.ts';
import { ulasim, hedefeUlasildi } from './ulasim.ts';
const [harita, x0, z0, a, b, c, e, alt] = process.argv.slice(2);
type Y = { sid: number; ad: string; x: number; z: number; davranis: number };
const npcDosya = path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'npc.json');
let npc: Y[];
if (fs.existsSync(npcDosya)) npc = JSON.parse(fs.readFileSync(npcDosya, 'utf8').replace(/^﻿/, '')).npc;
else { // npc.json yoksa bütün yerleşim (canavar slotları + NPC) bu haritanın bölgelerinden alınır
  const bolgeler = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', 'bolgeler.json'), 'utf8').replace(/^﻿/, '')) as Record<string, { ad: string }>;
  const no = new Set(Object.entries(bolgeler).filter(([, b]) => b.ad === harita).map(([k]) => +k));
  npc = (JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'tablolar', 'yerlesim-tum.json'), 'utf8').replace(/^﻿/, '')) as (Y & { zone: number })[]).filter((q) => no.has(q.zone));
}
const sv = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'sunucu.json'), 'utf8').replace(/^﻿/, '')).nesneOlaylari as { indeks: number; tur: number; x: number; z: number }[];
const kutuda = (x: number, z: number) => x >= +a && x <= +c && z >= +b && z <= +e;
for (const [ad, kaynak] of [['bin', 'bin'], ...(alt ? [['alt', new Float32Array(fs.readFileSync(alt).buffer.slice(0))]] : [])] as [string, 'bin' | Float32Array][]) {
  const d = new Dunya(harita, kaynak instanceof Float32Array ? new Float32Array(Buffer.from(fs.readFileSync(alt!)).buffer.slice(fs.readFileSync(alt!).byteOffset, fs.readFileSync(alt!).byteOffset + fs.readFileSync(alt!).byteLength)) : 'bin');
  const u = ulasim(d, +x0, +z0, [+a, +b, +c, +e], 1);
  const yok: string[] = []; let n = 0;
  for (const p of npc.filter((q) => kutuda(q.x, q.z))) { n++; const y = d.yukseklikAl(p.x, p.z); let ok = false; for (const [px, pz] of u.ulasilan.values()) if (Math.hypot(px - p.x, pz - p.z) < 3) { ok = true; break; } if (!ok) yok.push(`${p.ad}(${p.x},${p.z},y${y.toFixed(0)})`); }
  const kapiYok = sv.filter((q) => q.tur === 5 && kutuda(q.x, q.z)).filter((q) => !hedefeUlasildi(u, q.x, q.z, d.yukseklikAl(q.x, q.z), 3.5)).map((q) => `${q.indeks}(${q.x.toFixed(0)},${q.z.toFixed(0)})`);
  console.log(`${ad}: ulaşılan ${u.hucre} hücre; kutudaki NPC ${n}, ulaşılamayan ${yok.length}: ${yok.slice(0, 12).join(', ')}; ışınlanma kapısı ulaşılamayan: ${kapiYok.join(', ') || '-'}`);
}
