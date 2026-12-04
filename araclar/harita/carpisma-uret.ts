// Harita düzenlemesine göre çarpışmayı yeniden üretir (fast, adım 2B). Her zaman ORİJİNAL kaynaklardan hesaplar, yani iki kez uygulamak aynı baytları verir.
//   node harita/carpisma-uret.ts <harita> [--dosya <düzenleme.json>]   (varsayılan dosya: harita-duzenlemeleri/<harita>.json)
// Çıktı yalnız donusturulmus/duzenleme-cikti/<harita>/ altına: <sunucu>.smd, carpisma.bin, rapor.json. Sunucu/client dosyalarına dokunmaz.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU, SUNUCU_HARITA_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdOku, opdYuzleri, type Shape } from '../model/n3.ts';
import { gtdOku } from './arazi.ts';
import { vmeshUcgenleri } from './vmesh.ts';
import { carpismaBinYaz, smdOku, smdYaz } from './smd.ts';
import { bosIslem, smdDegistir, yuzDizisiDegistir } from './smd-duzenle.ts';
import type { NesneParcasi } from './karo-guncelle.ts';
import { CARPISMA_OPD, SUNUCU_HARITASI, bariyerleriAc, eslesmeGuvenilir, eslesmeNedeni, yukseklikEslesmesi } from './eslesme.ts';
import { dunyaYuz, matris, sahiplikBul, shapeDizini, yerelYuz } from './carpisma-sahiplik.ts';
import { duzenlemeDenetle, haritaGenisligi, type HaritaDuzenlemesi, type NesneDonusumu } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';

export interface CarpismaCiktisi {
  /** yeni sunucu .smd (tam dosya) */
  smd: Buffer;
  /** yeni client carpisma.bin */
  bin: Buffer;
  yuz: { sunucu: [once: number, sonra: number]; istemci: [once: number, sonra: number] };
  uyarilar: string[];
  /** değişen her nesnenin sunucu yüzleri (eski ve yeni yer); sunucu yürünebilirlik ızgarası için (karo-guncelle.ts) */
  parcalar?: NesneParcasi[];
}

export const sunucuSmdAdi = (harita: string): string => SUNUCU_HARITASI[harita] ?? `${harita}.smd`;

function kaynakYukle(harita: string) {
  if (!/^[a-z0-9_]+$/.test(harita)) throw new Error(`Geçersiz harita adı: ${harita}`);
  const od = new OyunDosyalari();
  try {
    if (!od.var(`Zones/${harita}.opd`) || !od.var(`Zones/${harita}.gtd`)) throw new Error(`Client harita dosyaları yok: ${harita}`);
    const smdYolu = path.join(SUNUCU_HARITA_DIZINI, sunucuSmdAdi(harita));
    if (!fs.existsSync(smdYolu)) throw new Error(`Sunucu haritası bulunamadı: ${sunucuSmdAdi(harita)}`);
    const smdBayt = fs.readFileSync(smdYolu);
    const s = smdOku(smdBayt);
    const e = yukseklikEslesmesi(gtdOku(od.oku(`Zones/${harita}.gtd`)), s);
    if (!eslesmeGuvenilir(e)) throw new Error(`${sunucuSmdAdi(harita)} bu client haritasıyla uyuşmuyor: ${eslesmeNedeni(e)}`);
    const opdBayt = od.oku(`Zones/${harita}.opd`);
    const nesneler: Shape[] = opdOku(opdBayt).nesneler;
    const sh = shapeDizini(od);
    const vmesh = new Map<string, number[][]>(); // tür -> yerel uzay üçgenleri
    for (const ad of new Set(nesneler.map((n) => n.ad))) {
      const yol = sh.get(ad.toLowerCase())?.carpismaAdi;
      if (!yol || !od.var(yol)) continue;
      const f = vmeshUcgenleri(od.oku(yol));
      vmesh.set(ad, Array.from({ length: f.length / 9 }, (_, t) => Array.from(f.subarray(t * 9, t * 9 + 9))));
    }
    return { smdBayt, s, o: opdYuzleri(opdBayt), nesneler, vmesh, sahiplik: sahiplikBul(od, harita, 2, 0.2) };
  } finally { od.kapat(); }
}

const onbellek = new Map<string, ReturnType<typeof kaynakYukle>>();
/** Haritanın orijinal verisi + yüz sahipliği (süreç boyunca bir kez hesaplanır). */
export function carpismaKaynagi(harita: string): ReturnType<typeof kaynakYukle> {
  let k = onbellek.get(harita);
  if (!k) { k = kaynakYukle(harita); onbellek.set(harita, k); }
  return k;
}

function ayniDonusum(n: Shape, d: NesneDonusumu): boolean {
  const ic = n.donus.reduce((t, x, i) => t + x * d.donus[i], 0) / (Math.hypot(...n.donus) * Math.hypot(...d.donus));
  return n.konum.every((x, i) => Math.abs(x - d.konum[i]) < 1e-3) && n.olcek.every((x, i) => Math.abs(x - d.olcek[i]) < 1e-4) && Math.abs(ic) > 1 - 1e-7;
}

/** Hiçbir yere yazmaz. Bilinmeyen kimlik/örnek ya da eksik kaynakta Türkçe iletili Error fırlatır. */
export function carpismaUret(harita: string, nesneler: HaritaDuzenlemesi['nesneler']): CarpismaCiktisi {
  const k = carpismaKaynagi(harita);
  const sIslem = bosIslem(), oIslem = bosIslem();
  const uyarilar = new Set<string>();
  const parcalar: NesneParcasi[] = [];
  const sYuz = (t: number): number[] => Array.from(k.s.yuzler.subarray(t * 9, t * 9 + 9));
  // Sunucu dosyası client yerleşiminden farklı haritalarda (karus2004, eslantzone) nesnenin sunucu duvarı yoktur: yürünebilirlik ızgarası için oyuncunun gördüğü client duvarı kullanılır
  const oYuz = (t: number): number[] => Array.from(k.o.slice(t * 9, t * 9 + 9));

  /** opd sırası; sonradan eklenen görsel nesnede (ek_N) null. */
  const opdSirasi = (id: unknown): number | null => {
    if (typeof id === 'string' && /^ek_\d+$/.test(id)) { uyarilar.add(`${id}: sonradan eklenen görsel nesnenin çarpışması yok`); return null; }
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 0 || id >= k.nesneler.length) throw new Error(`Bilinmeyen nesne kimliği: ${String(id)}`);
    return id;
  };
  const sahipOlunan = (id: number) => {
    const x = k.sahiplik.nesneler[id], ad = k.nesneler[id].ad, sab = k.sahiplik.sablonlar[ad];
    if (!x) { uyarilar.add(`${ad} (#${id}): bu nesneye ait duvar bulunamadı, çarpışma değişmedi`); return { s: [], o: [] }; }
    if (x.kesinlik === 'yaklasik') uyarilar.add(`${ad} (#${id}): duvar sahipliği yaklaşık (tek örnekli tür)`);
    if (sab && (x.s.length < sab.s.length || x.o.length < sab.o.length)) uyarilar.add(`${ad} (#${id}): türün bazı duvar yüzleri bu nesneye verilemedi (belirsiz/eksik); eski yerde duvar kalabilir`);
    return x;
  };

  const silinen = new Set<number>();
  for (const ham of nesneler.silindi) {
    const id = opdSirasi(ham);
    if (id === null) continue;
    silinen.add(id);
    const x = sahipOlunan(id);
    for (const t of x.s) sIslem.silinen.add(t);
    parcalar.push({ eski: x.s.length ? x.s.map(sYuz) : x.o.map(oYuz), yeni: [] });
    for (const t of x.o) oIslem.silinen.add(t);
  }
  for (const d of nesneler.degisti) {
    const id = opdSirasi(d.id);
    if (id === null || silinen.has(id)) continue;
    const n = k.nesneler[id];
    if (ayniDonusum(n, d)) continue;
    const x = sahipOlunan(id);
    // fark dönüşümü (yeni × eski⁻¹): eski yerel uzaya al, yeni dönüşümle dünyaya koy
    const eski = matris(n.konum, n.donus, n.olcek), yeni = matris(d.konum, d.donus, d.olcek);
    for (const t of x.s) sIslem.degisen.set(t, dunyaYuz(yeni, yerelYuz(eski, k.s.yuzler, t)));
    for (const t of x.o) oIslem.degisen.set(t, dunyaYuz(yeni, yerelYuz(eski, k.o, t)));
    parcalar.push(x.s.length ? { eski: x.s.map(sYuz), yeni: x.s.map((t) => sIslem.degisen.get(t)!) } : { eski: x.o.map(oYuz), yeni: x.o.map((t) => oIslem.degisen.get(t)!) });
  }
  for (const e of nesneler.eklendi) {
    const ornekler = k.nesneler.flatMap((n, i) => (n.ad === e.ornek ? [i] : []));
    if (!ornekler.length) throw new Error(`Bilinmeyen örnek adı: ${e.ornek}`);
    const v = k.vmesh.get(e.ornek);
    let { s, o }: { s: number[][]; o: number[][] } = v ? { s: v, o: v } : k.sahiplik.sablonlar[e.ornek] ?? { s: [], o: [] };
    const tek = ornekler.length === 1 ? k.sahiplik.nesneler[ornekler[0]] : undefined;
    if (!v && tek) {
      const n = k.nesneler[ornekler[0]], m = matris(n.konum, n.donus, n.olcek);
      s = tek.s.map((t) => yerelYuz(m, k.s.yuzler, t));
      o = tek.o.map((t) => yerelYuz(m, k.o, t));
      uyarilar.add(`${e.ornek}: duvar şablonu yaklaşık (türün tek örneği)`);
    }
    if (!s.length && !o.length) { uyarilar.add(`${e.ornek}: bu türün çarpışma şablonu yok, eklenen nesne duvarsız`); continue; }
    if (!s.length) { s = o; uyarilar.add(`${e.ornek}: sunucuda şablon yok, sunucu için client şablonu kullanıldı`); }
    if (!o.length) uyarilar.add(`${e.ornek}: client şablonu yok, eklenen nesne tarayıcıda duvarsız`);
    const m = matris(e.konum, e.donus, e.olcek);
    const yeniS = s.map((y) => dunyaYuz(m, y));
    sIslem.eklenen.push(...yeniS);
    parcalar.push({ eski: [], yeni: yeniS });
    for (const y of o) oIslem.eklenen.push(dunyaYuz(m, y));
  }

  const { smd, haritaDisi } = smdDegistir(k.s, sIslem);
  if (haritaDisi) uyarilar.add(`${haritaDisi} duvar yüzü harita sınırı dışında kaldı (sunucuda etkisiz)`);
  // Client çarpışmasının kaynağı cli.ts ile aynı: CARPISMA_OPD haritalarında .opd yüzleri, diğerlerinde sunucu .smd yüzleri
  const opdMi = CARPISMA_OPD.has(harita);
  const once = carpismaBinYaz(opdMi ? bariyerleriAc(harita, k.o) : k.s.yuzler).bin, sonra = carpismaBinYaz(opdMi ? bariyerleriAc(harita, yuzDizisiDegistir(k.o, oIslem).yuzler) : smd.yuzler).bin;
  return {
    smd: smdYaz(smd), bin: sonra,
    yuz: { sunucu: [k.s.yuzler.length / 9, smd.yuzler.length / 9], istemci: [once.length / 36, sonra.length / 36] },
    uyarilar: [...uyarilar],
    parcalar,
  };
}

/** Düzenleme dosyası bu haritanın glb'si için mi yazılmış? (duzenleme.ts duzenlemeUyumsuzlugu'nun dosyadan okuyan eşi) Uyuşmazsa nedeni, yoksa null. */
export function glbUyumsuzlugu(harita: string, d: HaritaDuzenlemesi): string | null {
  if (d.kokSayisi === undefined && d.kokOzeti === undefined) return null;
  const b = fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'nesneler.glb'));
  const json = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as { scene?: number; scenes: { nodes: number[] }[]; nodes: { name?: string; extras?: { id?: unknown } }[] };
  const kokler = json.scenes[json.scene ?? 0].nodes;
  let h = 0x811c9dc5;
  kokler.forEach((ni, i) => {
    const n = json.nodes[ni], id = n.extras?.id;
    for (const ch of `${typeof id === 'number' || typeof id === 'string' ? id : i}|${n.name ?? ''};`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  });
  if (d.kokSayisi !== undefined && d.kokSayisi !== kokler.length) return `glb ${kokler.length} nesneli, dosya ${d.kokSayisi} nesneli glb için yazılmış`;
  if (d.kokOzeti !== undefined && d.kokOzeti !== (h >>> 0).toString(16).padStart(8, '0')) return 'glb nesne kimlikleri/adları dosyanın yazıldığı glb ile aynı değil';
  return null;
}

if (process.argv[1]?.endsWith('carpisma-uret.ts')) {
  try {
    const arg = process.argv.slice(2);
    const harita = arg[0] ?? '';
    if (!/^[a-z0-9_]+$/.test(harita)) throw new Error('Kullanım: node harita/carpisma-uret.ts <harita> [--dosya <düzenleme.json>]');
    const i = arg.indexOf('--dosya');
    const dosya = i >= 0 ? path.resolve(arg[i + 1] ?? '') : path.join(DEPO_KOKU, 'harita-duzenlemeleri', `${harita}.json`);
    let nesneler: HaritaDuzenlemesi['nesneler'] = { degisti: [], silindi: [], eklendi: [] };
    if (fs.existsSync(dosya)) {
      const arazi = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'arazi.json'), 'utf8')) as { boyut: number; birim: number };
      const d = duzenlemeDenetle(JSON.parse(fs.readFileSync(dosya, 'utf8')), harita, haritaGenisligi(arazi));
      const neden = glbUyumsuzlugu(harita, d);
      if (neden) throw new Error(`Düzenleme dosyası uygulanmadı: ${neden}`);
      nesneler = d.nesneler;
    } else if (i >= 0) throw new Error(`Düzenleme dosyası yok: ${dosya}`);
    else console.log('Düzenleme dosyası yok: çıktı orijinalle aynı olacak.');
    const r = carpismaUret(harita, nesneler);
    const klasor = path.join(CIKTI_DIZINI, 'duzenleme-cikti', harita);
    oyunDisindaOlmali(klasor);
    fs.mkdirSync(klasor, { recursive: true });
    fs.writeFileSync(path.join(klasor, sunucuSmdAdi(harita)), r.smd);
    fs.writeFileSync(path.join(klasor, 'carpisma.bin'), r.bin);
    const rapor = { harita, degisti: nesneler.degisti.length, silindi: nesneler.silindi.length, eklendi: nesneler.eklendi.length, yuz: r.yuz, uyarilar: r.uyarilar };
    fs.writeFileSync(path.join(klasor, 'rapor.json'), JSON.stringify(rapor, null, 2) + '\n');
    console.log(rapor);
    console.log(`Yazıldı: ${path.relative(process.cwd(), klasor)} (${sunucuSmdAdi(harita)}, carpisma.bin, rapor.json)`);
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  }
}
