// Pelerin modelleri: ırka göre pelerin ağı (.n3cplug + .n3mesh → .glb, dokusuz) ve pelerin dokuları (→ .png). Ayrıca klan kolluğu modelleri.
//   npm run pelerin   -> donusturulmus/web/pelerin/<ırk>.glb, pelerin/doku/{c,m}_<no>.png ve pelerin.json  { "<ırk>": { eklem } }
//                     -> donusturulmus/web/kolluk/<ırk>_<derece>.glb ve kolluk.json    { "<ırk>": { eklem } }
//   Kolluk: item/clanaddon_0RR_<derece 1–5>.n3cplug (OpenKO PlayerBase::KnightsInfoSet); eklem ve ölçek dosyadan.
// Biçimler (hex incelemesiyle; kaynak kodda yok):
//   item/cloak_0RR.n3cplug (RR = ırk: 01–04 Karus, 06, 11 Barbarian, 12/13 İnsan erkek/kadın, 14): metin ad, int32 tür, int32 eklem (13), vec3 konum, 4×4 matris, malzeme..., metin .n3mesh yolu
//   item/cloak_0RR.n3mesh: int32 köşeSayısı, köşe × { vec3 konum, vec3 normal, float u, float v } (32 bayt), int32 indeksSayısı, indeks × uint16
//   Dokular: item/cloak_c_<no>.dxt kumaş, item/cloak_m_<no>.dxt kenar süsü. Hangi pelerin kimliğinin hangilerini kullandığı client'ta (dunya/pelerinDoku.ts).
// Pelerin sert bir ağ olarak çizilir (kumaş fiziği yok).
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { Okuyucu, pmeshOku } from '../model/n3.ts';
import { GlbYazici } from '../model/gltf.ts';
import { dokuPng } from '../model/dokuYardim.ts';
import { matrisDordey, plugOku } from './silahlar.ts';

export const PELERIN_IRKLARI = [1, 2, 3, 4, 6, 11, 12, 13, 14];
export const KOLLUK_IRKLARI = [1, 2, 3, 4, 11, 12, 13];

function kolluklar(od: OyunDosyalari): number {
  const hedef = path.join(CIKTI_DIZINI, 'web', 'kolluk');
  fs.mkdirSync(hedef, { recursive: true });
  const bilgi: Record<string, { eklem: number }> = {};
  let tamam = 0;
  for (const irk of KOLLUK_IRKLARI) for (let derece = 1; derece <= 5; derece++) {
    const yol = `item/clanaddon_${String(irk).padStart(3, '0')}_${derece}.n3cplug`;
    if (!od.var(yol)) { console.log(`  ırk ${irk} derece ${derece}: ${yol} yok, atlandı`); continue; }
    const p = plugOku(od.oku(yol));
    const ag = pmeshOku(od.oku(p.mesh.split('\\').join('/')));
    const d = dokuPng(od, p.doku, 256);
    const g = new GlbYazici();
    const mz = g.malzeme(p.doku, d?.png ?? null, d?.alfa ?? 'OPAQUE', d ? d.alfa !== 'OPAQUE' : false);
    const mi = g.mesh(`kolluk_${irk}_${derece}`, [{ konum: ag.konum, normal: ag.normal, uv: ag.uv, indeks: ag.indeks, malzeme: mz }]);
    g.dugum({ ad: `kolluk_${irk}_${derece}`, mesh: mi, konum: p.konum, donus: matrisDordey(p.matris), olcek: p.olcek }, true);
    fs.writeFileSync(path.join(hedef, `${irk}_${derece}.glb`), g.glb());
    bilgi[String(irk)] = { eklem: p.eklem };
    tamam++;
  }
  fs.writeFileSync(path.join(hedef, 'kolluk.json'), JSON.stringify(bilgi));
  console.log(`${tamam} klan kolluğu modeli -> ${hedef}`);
  return tamam;
}

export interface PelerinAgi { konum: Float32Array; normal: Float32Array; uv: Float32Array; indeks: Uint16Array }

export function n3meshOku(b: Buffer): PelerinAgi {
  const n = b.readInt32LE(0);
  if (n < 3 || n > 65535) throw new Error(`n3mesh köşe sayısı geçersiz (${n})`);
  let o = 4;
  const konum = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { konum[i * 3 + k] = b.readFloatLE(o); o += 4; }
    for (let k = 0; k < 3; k++) { normal[i * 3 + k] = b.readFloatLE(o); o += 4; }
    uv[i * 2] = b.readFloatLE(o); uv[i * 2 + 1] = b.readFloatLE(o + 4); o += 8;
  }
  const ic = b.readInt32LE(o); o += 4;
  if (ic < 3 || ic % 3 !== 0 || o + ic * 2 !== b.length) throw new Error(`n3mesh indeksleri dosyayla uyuşmuyor (${ic} indeks, ${b.length - o} bayt kaldı)`);
  const indeks = new Uint16Array(ic);
  for (let i = 0; i < ic; i++) { indeks[i] = b.readUInt16LE(o + i * 2); if (indeks[i] >= n) throw new Error('n3mesh indeksi köşe sayısını aşıyor'); }
  return { konum, normal, uv, indeks };
}

export function pelerinPlugOku(b: Buffer): { eklem: number; konum: [number, number, number]; matris: number[]; mesh: string } {
  const r = new Okuyucu(b);
  r.str(); r.i32();
  const eklem = r.i32(), konum = r.v3();
  const matris: number[] = []; for (let i = 0; i < 16; i++) matris.push(r.f32());
  const mesh = /item[\\/][^\0]*?\.n3mesh/i.exec(b.toString('latin1'))?.[0];
  if (!mesh) throw new Error('pelerin plug\'ında .n3mesh yolu yok');
  return { eklem, konum, matris, mesh };
}

function main(): number {
  const od = new OyunDosyalari();
  const hedef = path.join(CIKTI_DIZINI, 'web', 'pelerin');
  fs.mkdirSync(hedef, { recursive: true });
  const bilgi: Record<string, { eklem: number }> = {};
  const dokuHedef = path.join(hedef, 'doku');
  fs.mkdirSync(dokuHedef, { recursive: true });
  let dokuSayisi = 0;
  for (const yol of od.listele('dxt')) {
    const ad = /item[\\/]cloak_([cm]_\d+)\.dxt$/i.exec(yol)?.[1].toLowerCase();
    const d = ad ? dokuPng(od, yol, 256) : null;
    if (d) { fs.writeFileSync(path.join(dokuHedef, `${ad}.png`), d.png); dokuSayisi++; }
  }
  let tamam = 0;
  for (const irk of PELERIN_IRKLARI) {
    const yol = `item/cloak_${String(irk).padStart(3, '0')}.n3cplug`;
    if (!od.var(yol)) { console.log(`  ırk ${irk}: ${yol} yok, atlandı`); continue; }
    const p = pelerinPlugOku(od.oku(yol));
    const ag = n3meshOku(od.oku(p.mesh.split('\\').join('/')));
    bilgi[String(irk)] = { eklem: p.eklem };
    const g = new GlbYazici();
    const mz = g.malzeme('pelerin', null, 'OPAQUE', true); // pelerin iki yüzlü çizilir; dokuyu client takar
    const mi = g.mesh(`pelerin_${irk}`, [{ konum: ag.konum, normal: ag.normal, uv: ag.uv, indeks: ag.indeks, malzeme: mz }]);
    g.dugum({ ad: `pelerin_${irk}`, mesh: mi, konum: p.konum, donus: matrisDordey(p.matris) }, true);
    fs.writeFileSync(path.join(hedef, `${irk}.glb`), g.glb());
    tamam++;
  }
  fs.writeFileSync(path.join(hedef, 'pelerin.json'), JSON.stringify(bilgi));
  console.log(`${tamam} pelerin modeli, ${dokuSayisi} doku -> ${hedef}`);
  const kolluk = kolluklar(od);
  od.kapat();
  return tamam > 0 && dokuSayisi > 0 && kolluk > 0 ? 0 : 1;
}

if (process.argv[1]?.endsWith('pelerin.ts')) { try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); } }
