// Nesne çarpışmasının client'a (carpisma.bin) uygulanması ve düzenleme dosyasına araç tarafının yazdıkları; duzenleme-uygula.ts kullanır.
// Sunucu .smd'sine YAZILMAZ: GameServer çarpışma üçgenlerini yükler ama hiç sorgulamaz (docs/duzenleyici.md, "Çarpışma kararı").
// Üretim fast'in carpisma-uret.ts'inde; burada: gerekli mi → üret → bağımsız doğrula → yedekle → yaz → işaretle. Üretici HER ZAMAN özgün dosyalardan
// hesaplar, bu yüzden aynı düzenlemeyi tekrar uygulamak aynı baytları verir; "uygulandı" işareti (dosyanın `carpisma` alanı) boşuna yazmayı önler.
import fs from 'node:fs';
import crypto from 'node:crypto';
import type { CarpismaCiktisi } from './carpisma-uret.ts';
import { duzenlemeDenetle, type CarpismaIsareti, type HaritaDuzenlemesi } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';

export type CarpismaUretici = (harita: string, nesneler: HaritaDuzenlemesi['nesneler']) => CarpismaCiktisi;
export interface CarpismaPlani { bin: Buffer; yuz: CarpismaCiktisi['yuz']['istemci']; uyarilar: string[]; ozet: string; degisecek: boolean }

const sha = (v: Buffer | string): string => crypto.createHash('sha256').update(v).digest('hex');
const dosyaSha = (yol: string): string => (fs.existsSync(yol) ? sha(fs.readFileSync(yol)) : '');
const nesneOzeti = (n: HaritaDuzenlemesi['nesneler']): string => sha(JSON.stringify(n));
const BOS_OZET = nesneOzeti({ degisti: [], silindi: [], eklendi: [] });
const jsonOku = (yol: string): unknown => JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^﻿/, ''));

/** 'yok' = hiç nesne düzenlemesi uygulanmamış ve yok; 'uygulanmis' = aynı düzenleme yazılmış ve carpisma.bin o günden beri değişmemiş; yoksa 'gerekli' (geri alınmış düzenlemeler dahil). */
export function carpismaDurumu(d: HaritaDuzenlemesi, bin: string): 'yok' | 'uygulanmis' | 'gerekli' {
  const ozet = nesneOzeti(d.nesneler), i = d.carpisma;
  if (!i) return ozet === BOS_OZET ? 'yok' : 'gerekli';
  return i.ozet === ozet && dosyaSha(bin) === i.istemci ? 'uygulanmis' : 'gerekli';
}

/** Hiçbir şey yazmaz. Üreticiye güvenmeden çıktıyı denetler; bozuksa Error. */
export function carpismaHazirla(d: HaritaDuzenlemesi, uret: CarpismaUretici, bin: string): CarpismaPlani {
  const c = uret(d.harita, d.nesneler);
  if (c.bin.length % 36) throw new Error('üretilen carpisma.bin boyu 36 baytın katı değil');
  const f = new Float32Array(c.bin.buffer.slice(c.bin.byteOffset, c.bin.byteOffset + c.bin.length));
  if (!f.every(Number.isFinite)) throw new Error('üretilen carpisma.bin sonlu olmayan değer içeriyor');
  if (c.yuz.istemci[1] !== c.bin.length / 36) throw new Error('üreticinin yüz sayısı raporu çıktıyla uyuşmuyor');
  return { bin: c.bin, yuz: c.yuz.istemci, uyarilar: c.uyarilar, ozet: nesneOzeti(d.nesneler), degisecek: dosyaSha(bin) !== sha(c.bin) };
}

function atomikYaz(yol: string, veri: Buffer | string): void {
  const gecici = `${yol}.${process.pid}.tmp`;
  try { fs.writeFileSync(gecici, veri); fs.renameSync(gecici, yol); } finally { fs.rmSync(gecici, { force: true }); }
}

/** Değişiyorsa eski dosyayı .bak yapıp yazar; dosyaya konacak işareti döndürür. */
export function carpismaYaz(plan: CarpismaPlani, bin: string, onceki?: CarpismaIsareti): CarpismaIsareti {
  if (plan.degisecek) {
    if (fs.existsSync(bin)) fs.copyFileSync(bin, `${bin}.bak`); // shortcut: tek yedek; özgün hâl her zaman kaynaktan yeniden üretilebilir (boş düzenleme)
    atomikYaz(bin, plan.bin);
  }
  return { uygulamaNo: (onceki?.uygulamaNo ?? 0) + 1, ozet: plan.ozet, istemci: sha(plan.bin) };
}

/** Dosyayı yeniden okuyup yalnız `carpisma` alanını yazar: araç çalışırken editörün kaydettiği içerik korunur. */
export function isaretYaz(dosya: string, isaret: CarpismaIsareti): void {
  atomikYaz(dosya, JSON.stringify({ ...(jsonOku(dosya) as object), carpisma: isaret }, null, 2));
}

/**
 * Veritabanına uygulanan NPC/canavar kayıtlarını dosyadan çıkarır ve uygulamaNo'yu yazar. Dosya YENİDEN okunur: araç çalışırken editörün
 * kaydettiği nesneler ve yeni (uygulanmamış) NPC/canavar kayıtları korunur; yalnız uygulananlarla birebir aynı olanlar atılır.
 */
export function uygulananlariCikar(dosya: string, harita: string, genislik: number, uygulanan: Pick<HaritaDuzenlemesi, 'npc' | 'canavar' | 'turler'>, uygulamaNo: number): void {
  const guncel = duzenlemeDenetle(jsonOku(dosya), harita, genislik);
  const kalan = <T>(hepsi: T[], cikan: T[]): T[] => { const k = new Set(cikan.map((x) => JSON.stringify(x))); return hepsi.filter((x) => !k.has(JSON.stringify(x))); };
  const turler = kalan(guncel.turler ?? [], uygulanan.turler ?? []);
  atomikYaz(dosya, JSON.stringify({ ...guncel, npc: kalan(guncel.npc, uygulanan.npc), canavar: kalan(guncel.canavar, uygulanan.canavar), turler: turler.length ? turler : undefined, uygulamaNo }, null, 2));
}
