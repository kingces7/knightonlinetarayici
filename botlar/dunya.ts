// Botların harita bilgisi: hangi bölge hangi harita, zemin yüksekliği, çarpışma (duvar) ve yürünebilirlik ızgarası, yol bulma.
// - Çarpışma: client'ın kendi `Carpisma` sınıfı (client/src/dunya/carpisma.ts; sunucu .smd üçgenleri) — bot, oyuncu client'ı ile AYNI duvar kurallarına uyar.
// - Yol bulma: fast'in modülü (botlar/harita: `yolBul`, `yurunebilirMi`, `HaritaBilgisi`). Izgarayı burada doğru ölçekle kurarız:
//   fast'in `haritaBilgisiYukle`'si arazi `birim`ini (4 m) ve `x*N+z` dizilimini dikkate almıyor (bkz. rapor), bu yüzden onun ızgara kurucusu kullanılmaz.
// - Harita meta verisi (kapılar, başlangıç): fast'in `haritaBilgisiAc` (donusturulmus/botlar/harita-<ad>.json).
import fs from 'node:fs';
import path from 'node:path';
import { Carpisma } from '../client/src/dunya/carpisma.ts';
import { yolBul, yurunebilirMi, haritaBilgisiAc, type HaritaBilgisi, type HaritaBilgisiAPI, type Vec2 } from './harita/index.ts';
import { BOT_KLASORU, HARITA_KLASORU } from './ortak.ts';

/** Yürünebilirlik ızgarasının hücresi (m). */
export const IZGARA = 2;
/** Duvara bu kadar yaklaşan hücre yürünemez sayılır (m): bot gövdesi yarıçapı ~0,5 m + pay. */
const DUVAR_PAYI = 0.9;
/** Haritanın kenarından bu kadar içeride kalınır (m). */
const KENAR = 6;

interface BolgeKaydi { ad: string; bolgeAdi: string; durum: string; baslangic?: [number, number]; baslangicElmorad?: [number, number] }

export class Dunya {
  readonly bolge: number;
  readonly ad: string;
  readonly bolgeAdi: string;
  readonly genislik: number;
  readonly izgara: HaritaBilgisi;
  readonly meta: HaritaBilgisiAPI | null;
  /** Hücre → bağlı bileşen numarası (0 = yürünemez). Aynı bileşendeki iki nokta arasında yol vardır. */
  readonly bilesen: Int32Array;
  readonly #carpisma: Carpisma | null;
  readonly #yukseklik: Float32Array;
  readonly #n: number;
  readonly #birim: number;

  private constructor(bolge: number, kayit: BolgeKaydi, klasor: string) {
    this.bolge = bolge; this.ad = kayit.ad; this.bolgeAdi = kayit.bolgeAdi;
    const bilgi = JSON.parse(fs.readFileSync(path.join(klasor, 'arazi.json'), 'utf8')) as { boyut: number; birim: number };
    this.#n = bilgi.boyut; this.#birim = bilgi.birim;
    this.genislik = (bilgi.boyut - 1) * bilgi.birim;
    const ham = fs.readFileSync(path.join(klasor, 'arazi.bin'));
    this.#yukseklik = new Float32Array(ham.buffer.slice(ham.byteOffset, ham.byteOffset + bilgi.boyut * bilgi.boyut * 4));
    const cYolu = path.join(klasor, 'carpisma.bin');
    if (fs.existsSync(cYolu)) {
      const c = fs.readFileSync(cYolu);
      this.#carpisma = c.byteLength % 36 === 0 ? new Carpisma(new Float32Array(c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength)), this.genislik) : null;
    } else this.#carpisma = null;
    this.meta = haritaBilgisiAc(path.join(BOT_KLASORU, `harita-${kayit.ad}.json`), path.join(HARITA_KLASORU, 'bolgeler.json'));
    this.izgara = this.#izgaraKur();
    this.bilesen = this.#bilesenleriBul();
  }

  static #onbellek = new Map<number, Dunya>();
  /** Bölge numarasından (ör. 21 Moradon) haritayı yükler; aynı bölge bir kez yüklenir (50 bot paylaşır). */
  static yukle(bolge: number): Dunya {
    const var_ = Dunya.#onbellek.get(bolge);
    if (var_) return var_;
    const bolgeler = JSON.parse(fs.readFileSync(path.join(HARITA_KLASORU, 'bolgeler.json'), 'utf8')) as Record<string, BolgeKaydi>;
    const kayit = bolgeler[String(bolge)];
    if (!kayit) throw new Error(`Bölge ${bolge} için harita yok (bolgeler.json)`);
    const klasor = path.join(HARITA_KLASORU, kayit.ad);
    if (!fs.existsSync(path.join(klasor, 'arazi.bin'))) throw new Error(`Harita dosyası yok: ${klasor}`);
    const d = new Dunya(bolge, kayit, klasor);
    Dunya.#onbellek.set(bolge, d);
    return d;
  }

  /** Arazi yüksekliği (client Arazi.yukseklikAl ile aynı üçgen ara değeri; dizilim x*N+z). */
  araziY(x: number, z: number): number {
    const n = this.#n, b = this.#birim;
    const fx = Math.min(Math.max(x / b, 0), n - 1.001), fz = Math.min(Math.max(z / b, 0), n - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    const h = (i: number, j: number) => this.#yukseklik[i * n + j];
    if (ax + az <= 1) return h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ax + (h(ix, iz + 1) - h(ix, iz)) * az;
    return h(ix + 1, iz + 1) + (h(ix, iz + 1) - h(ix + 1, iz + 1)) * (1 - ax) + (h(ix + 1, iz) - h(ix + 1, iz + 1)) * (1 - az);
  }

  /** Ayak yüksekliği: arazi ya da üstündeki yürünebilir zemin (köprü, kat), `oncekiY`'nin en çok 1 m üstüne kadar. */
  zeminY(x: number, z: number, oncekiY?: number): number {
    const a = this.araziY(x, z);
    const ust = (oncekiY ?? a) + 1.0;
    const z2 = this.#carpisma?.zemin(x, z, ust) ?? null;
    return z2 !== null && z2 > a ? z2 : a;
  }

  /** (x,z)'den (hx,hz)'ye en çok `adim` metre ilerler; duvarlardan itilir ve harita içinde kalır. Yeni konumu döndürür. */
  ilerle(x: number, z: number, y: number, hx: number, hz: number, adim: number): { x: number; z: number; y: number } {
    const dx = hx - x, dz = hz - z, d = Math.hypot(dx, dz);
    let nx = d <= adim ? hx : x + (dx / d) * adim, nz = d <= adim ? hz : z + (dz / d) * adim;
    if (this.#carpisma) [nx, nz] = this.#carpisma.duvarlardanIt(nx, nz, y, 0.5);
    nx = Math.min(Math.max(nx, KENAR), this.genislik - KENAR); nz = Math.min(Math.max(nz, KENAR), this.genislik - KENAR);
    return { x: nx, z: nz, y: this.zeminY(nx, nz, y) };
  }

  hucre(x: number, z: number): Vec2 { return { x: Math.floor(x / IZGARA), z: Math.floor(z / IZGARA) }; }
  merkez(h: Vec2): { x: number; z: number } { return { x: h.x * IZGARA + IZGARA / 2, z: h.z * IZGARA + IZGARA / 2 }; }
  yurunebilir(x: number, z: number): boolean { const h = this.hucre(x, z); return yurunebilirMi(this.izgara, h.x, h.z); }
  bilesenNo(x: number, z: number): number {
    const h = this.hucre(x, z), b = this.izgara.boyut;
    return h.x < 0 || h.z < 0 || h.x >= b || h.z >= b ? 0 : this.bilesen[h.z * b + h.x];
  }

  /** Bu noktaya en yakın yürünebilir hücrenin merkezi (en çok `yaricap` m içinde); yoksa null. */
  enYakinYurunebilir(x: number, z: number, yaricap = 12): { x: number; z: number } | null {
    const h = this.hucre(x, z), r = Math.ceil(yaricap / IZGARA);
    let en: { x: number; z: number } | null = null, enD = Infinity;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (!yurunebilirMi(this.izgara, h.x + dx, h.z + dz)) continue;
      const d = dx * dx + dz * dz;
      if (d < enD) { enD = d; en = this.merkez({ x: h.x + dx, z: h.z + dz }); }
    }
    return en;
  }

  /** İki nokta arasında düz çizgi boyunca bütün hücreler yürünebilir mi? */
  duzGorus(ax: number, az: number, bx: number, bz: number): boolean {
    const d = Math.hypot(bx - ax, bz - az), adim = Math.max(1, Math.ceil(d / (IZGARA * 0.5)));
    for (let i = 0; i <= adim; i++) if (!this.yurunebilir(ax + ((bx - ax) * i) / adim, az + ((bz - az) * i) / adim)) return false;
    return true;
  }

  /**
   * (ax,az) → (bx,bz) yolu (metre cinsinden ara noktalar, başlangıç hariç). Ulaşılamıyorsa null.
   * Önce düz görüş denenir; olmazsa fast'in `yolBul`'u (A*) ızgarada çalıştırılır, yol "ip çekme" ile kısaltılır.
   */
  yol(ax: number, az: number, bx: number, bz: number): Array<{ x: number; z: number }> | null {
    if (this.duzGorus(ax, az, bx, bz)) return [{ x: bx, z: bz }];
    const b1 = this.bilesenNo(ax, az), b2 = this.bilesenNo(bx, bz);
    if (!b1 || b1 !== b2) return null; // farklı bileşen: A* bütün haritayı tarardı
    const ham = yolBul(this.izgara, this.hucre(ax, az), this.hucre(bx, bz));
    if (ham.length < 2) return null;
    const noktalar = ham.map((h) => this.merkez(h));
    noktalar[noktalar.length - 1] = { x: bx, z: bz };
    // ip çekme: görüş varsa aradaki noktaları atla
    const sonuc: Array<{ x: number; z: number }> = [];
    let cx = ax, cz = az, i = 0;
    while (i < noktalar.length) {
      let j = noktalar.length - 1;
      while (j > i && !this.duzGorus(cx, cz, noktalar[j].x, noktalar[j].z)) j--;
      sonuc.push(noktalar[j]); cx = noktalar[j].x; cz = noktalar[j].z; i = j + 1;
    }
    return sonuc;
  }

  #izgaraKur(): HaritaBilgisi {
    const boyut = Math.floor(this.genislik / IZGARA);
    const alan = new Uint8Array(boyut * boyut), yuk = new Float32Array(boyut * boyut);
    for (let gz = 0; gz < boyut; gz++) for (let gx = 0; gx < boyut; gx++) {
      const x = gx * IZGARA + IZGARA / 2, z = gz * IZGARA + IZGARA / 2, i = gz * boyut + gx;
      const y = this.zeminY(x, z);
      yuk[i] = y;
      if (x < KENAR || z < KENAR || x > this.genislik - KENAR || z > this.genislik - KENAR) continue;
      if (this.#carpisma) {
        const [px, pz] = this.#carpisma.duvarlardanIt(x, z, y, DUVAR_PAYI);
        if (Math.hypot(px - x, pz - z) > 0.05) continue; // duvara yakın
      }
      alan[i] = 1;
    }
    return { ad: this.ad, boyut, hucreM: IZGARA, genislik: this.genislik, calisanAlanlar: alan, yukseklik: yuk };
  }

  #bilesenleriBul(): Int32Array {
    const { boyut, calisanAlanlar } = this.izgara;
    const no = new Int32Array(boyut * boyut);
    let say = 0;
    const yigin: number[] = [];
    for (let i = 0; i < no.length; i++) {
      if (!calisanAlanlar[i] || no[i]) continue;
      say++; no[i] = say; yigin.push(i);
      while (yigin.length) {
        const c = yigin.pop()!, cx = c % boyut, cz = (c - cx) / boyut;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, nz = cz + dz;
          if (nx < 0 || nz < 0 || nx >= boyut || nz >= boyut) continue;
          const j = nz * boyut + nx;
          if (calisanAlanlar[j] && !no[j]) { no[j] = say; yigin.push(j); }
        }
      }
    }
    return no;
  }
}
