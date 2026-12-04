// Düzenlenen binaların sunucu yürünebilirlik ızgarasına (.smd MapTile, `karoOlay`) yansıtılması (fast).
// Anlam (veriden ve sunucu kodundan ölçüldü): 0 = ENGEL, 1 = açık, >=2 = olay/kapı (dokunulmaz). Sunucudaki `IsMovable` adı yanıltıcıdır: düz yürüyüş 0 karoda reddedilir.
// Orijinal ızgarada bir çarpışma yüzünün bastığı karo 0'dır (old_moradon %99, freezone_b %100 isabet); yeni yerde aynı kural uygulanır.
// Hesap her zaman ORİJİNAL .smd'den yapılır: aynı düzenlemeyi tekrar uygulamak aynı baytları verir.
import fs from 'node:fs';
import path from 'node:path';
import { smdOku } from './smd.ts';
import { kesisir } from './smd-duzenle.ts';

export type Ucgen = ArrayLike<number>;
export interface NesneParcasi { eski: Ucgen[]; yeni: Ucgen[] }
const BARIYER = 1000; // |y| bu değerden büyük yüzler harita sınırı bariyeridir

export function* ucgenler(f: Float32Array): Generator<Ucgen> { for (let o = 0; o + 9 <= f.length; o += 9) yield f.subarray(o, o + 9); }

/** Yüzlerin XZ izdüşümünün değdiği karolar (sıra: x * boyut + z, sunucudaki GetEventID düzeni). */
export function dokunulanKarolar(yuzler: Iterable<Ucgen>, boyut: number, birim: number): Set<number> {
  const s = new Set<number>();
  const sinirla = (v: number) => Math.max(0, Math.min(boyut - 1, Math.floor(v / birim)));
  for (const f of yuzler) {
    if (!Array.from(f).every((v) => Number.isFinite(v) && Math.abs(v) < 1e5) || Math.abs(f[1]) >= BARIYER) continue;
    const p = [[f[0], f[2]], [f[3], f[5]], [f[6], f[8]]];
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    for (let x = sinirla(Math.min(...xs)); x <= sinirla(Math.max(...xs)); x++) for (let z = sinirla(Math.min(...zs)); z <= sinirla(Math.max(...zs)); z++) {
      if (kesisir(p, x * birim, z * birim, (x + 1) * birim, (z + 1) * birim)) s.add(x * boyut + z);
    }
  }
  return s;
}

/** Değilen karolar + onların tamamen çevrelediği iç karolar (bina içi). */
export function ayakIzi(yuzler: Ucgen[], boyut: number, birim: number): Set<number> {
  const d = dokunulanKarolar(yuzler, boyut, birim);
  if (!d.size) return d;
  const xs = [...d].map((i) => Math.floor(i / boyut)), zs = [...d].map((i) => i % boyut);
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, z0 = Math.min(...zs) - 1, z1 = Math.max(...zs) + 1;
  const disarida = new Set<string>(), sira: [number, number][] = [[x0, z0]];
  while (sira.length) { // kutunun kenarından, duvar karolarını geçmeden ulaşılan her yer dışarısıdır
    const [x, z] = sira.pop()!;
    if (x < x0 || x > x1 || z < z0 || z > z1 || disarida.has(`${x},${z}`) || (x >= 0 && z >= 0 && x < boyut && z < boyut && d.has(x * boyut + z))) continue;
    disarida.add(`${x},${z}`);
    sira.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  const s = new Set(d);
  for (let x = x0 + 1; x < x1; x++) for (let z = z0 + 1; z < z1; z++) if (!disarida.has(`${x},${z}`)) s.add(x * boyut + z);
  return s;
}

/**
 * Açılan: taşınan/silinen nesnenin eski ayak izindeki engel karolar, düzenleme sonrası hiçbir yüz değmiyorsa 1 olur.
 * Kapanan: taşınan/eklenen nesnenin yeni yüzlerinin değdiği açık karolar 0 olur. Olay karoları (>=2) değişmez.
 */
export function karoGuncelle(orijinal: Int16Array, boyut: number, birim: number, sonrakiYuzler: Float32Array, parcalar: NesneParcasi[]): { karo: Int16Array; acilan: number[]; kapanan: number[] } {
  const karo = Int16Array.from(orijinal);
  if (parcalar.length) {
    const kalan = dokunulanKarolar(ucgenler(sonrakiYuzler), boyut, birim);
    for (const p of parcalar) for (const i of ayakIzi(p.eski, boyut, birim)) if (orijinal[i] === 0 && !kalan.has(i)) karo[i] = 1;
    for (const p of parcalar) for (const i of dokunulanKarolar(p.yeni, boyut, birim)) if (karo[i] === 1) karo[i] = 0;
  }
  const acilan: number[] = [], kapanan: number[] = [];
  for (let i = 0; i < karo.length; i++) if (karo[i] !== orijinal[i]) (karo[i] === 0 ? kapanan : acilan).push(i);
  return { karo, acilan, kapanan };
}

/**
 * Bazı haritalarda ızgara "1 = açık" düzeninde değildir (1098moradon: tamamı 0; dungeon_b1th: sahadaki canavarlar 0 karoda, sunucu orada A* ile 0'larda yürür).
 * Orada karo açıp kapatmak canavar yolunu bozar: sahadaki yerlerin çoğu 0 karodaysa güncellenmez.
 */
export function izgaraGuncellenebilir(karo: Int16Array, boyut: number, birim: number, yerler: [x: number, z: number][]): boolean {
  if (!karo.includes(1)) return false;
  const kapali = yerler.filter(([x, z]) => karo[Math.floor(x / birim) * boyut + Math.floor(z / birim)] === 0).length;
  return yerler.length < 10 || kapali * 2 < yerler.length;
}

/** .smd içinde ızgaranın başladığı bayt. */
export function karoOfseti(smdBayt: Buffer): number {
  const s = smdOku(smdBayt);
  return smdBayt.length - s.kuyruk.length + 4 + s.nesneOlaylari.length * 24;
}

/** Dosyanın yalnız ızgara bölümünü değiştirir; kalan her bayt aynen kalır. */
export function karoYaz(smdBayt: Buffer, karo: Int16Array): Buffer {
  const o = karoOfseti(smdBayt), c = Buffer.from(smdBayt);
  for (let i = 0; i < karo.length; i++) c.writeInt16LE(karo[i], o + i * 2);
  return c;
}

/** Çalışan sunucu dosyası yalnız ızgarada farklı olabilir; başka bir yerde farklıysa üzerine yazmak o değişikliği silerdi. */
export function izgaraDisiAyni(orijinal: Buffer, calisan: Buffer): boolean {
  if (orijinal.length !== calisan.length) return false;
  const o = karoOfseti(orijinal), son = o + smdOku(orijinal).karoOlay.length * 2;
  return orijinal.subarray(0, o).equals(calisan.subarray(0, o)) && orijinal.subarray(son).equals(calisan.subarray(son));
}

/** Çalışan dosyayı yedek klasörüne kopyalar, sonra yenisini yazar; yedeğin yolunu döndürür. */
export function yedekleYaz(calisan: string, bayt: Buffer, yedekKlasoru: string): string {
  fs.mkdirSync(yedekKlasoru, { recursive: true });
  const yedek = path.join(yedekKlasoru, `${path.basename(calisan)}.${new Date().toISOString().replace(/[:.]/g, '-')}.bak`);
  fs.copyFileSync(calisan, yedek, fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(`${calisan}.tmp`, bayt);
  fs.renameSync(`${calisan}.tmp`, calisan);
  return yedek;
}
