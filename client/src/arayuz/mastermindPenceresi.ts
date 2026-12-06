// Mastermind NPC penceresi (usta olma; kullanıcı kararı): ekranın ortasında (2026-12-06), envanter boyunda. Çerçeve, kapatma topuzu ve yuvalar
// envanterin kendi dokusundan. Eşyalar iki yanda (2|2, kalanı altta ortada; 5'ten fazlaysa 3|3) + "Wake Up".
// Yuva yalnız görseldir: eşya çantadan taşınmaz, sunucu Wake Up'ta alır.
import { UiPencere, karusMu, sprite, type Kutu, type PencereVeri, type Sade } from './orijinal';
import { kosulAl, ustaAnahtari, ustaSayisi } from '../oyun/ustaKosulu';
import { esyaTablo, tumEsyalariYukle, type EsyaTanimi } from '../oyun/veri';
import { MESLEK_YAZISI } from './ustalikPanosu';

type Canta = Parameters<typeof ustaSayisi>[0];
export interface MastermindKancalari { uyandir: () => void; kapat: () => void; ipucu: (el: HTMLElement, e: EsyaTanimi) => void }

/** Envanter penceresinin görünen eni ve boyu (re_el_inventory, kapatma topuzu dahil). */
export const MASTERMIND_EN = 364, MASTERMIND_BOY = 572;
const EN = MASTERMIND_EN, BOY = MASTERMIND_BOY;

// ---- doku parçaları: dokudaki piksel dikdörtgeni → penceredeki kutu
const DOKULAR = { 'by_mykoinv.dxt': { w: 1366, h: 768 }, 'by_myko.dxt': { w: 1366, h: 768 }, 'ui_el_skill02.dxt': { w: 512, h: 512 }, 'ui_ka_skill02.dxt': { w: 512, h: 512 } };
/**
 * Ulusa göre parçalar: envanterin Karus çerçevesi aynı atlasta sağa kayık (kay), yuva karesi ve kapatma topuzu ayrı yerde;
 * Wake Up düğmesi ulusun skill sekmesi düğmesidir (*_skill btn_public; normal, basılı, üzerinde, pasif). Yazı renkleri ulusun pencerelerinden.
 */
const ULUS = {
  el: {
    kay: [0, 0], sag: 0, yuva: [27, 58, 72, 104] as Kutu, topuz: [1289, 256, 1343, 295] as Kutu, kapatKutu: [335, 16, 356, 37] as Kutu,
    kapat: [[566, 531, 587, 552], [587, 529, 608, 550], [610, 531, 631, 552], [566, 531, 587, 552]] as Kutu[],
    d: 'ui_el_skill02.dxt', durumlar: [[102, 301, 172, 330], [102, 271, 172, 300], [102, 331, 172, 360], [102, 271, 172, 300]] as Kutu[], renk: 0xfffffcee,
    baslik: 0xffffe9a8, sinif: 0xffe0b030, seviye: 0xfff4ecd2, ipucu: 0xffb9ab84, adet: '#ffe9a8',
  },
  ka: {
    kay: [183, -2], sag: 1, yuva: [209, 65, 255, 111] as Kutu, topuz: [1288, 171, 1342, 210] as Kutu, kapatKutu: [334, 15, 355, 36] as Kutu,
    kapat: [[630, 256, 651, 277], [651, 256, 672, 277], [672, 256, 693, 277], [630, 256, 651, 277]] as Kutu[],
    d: 'ui_ka_skill02.dxt', durumlar: [[266, 2, 336, 32], [337, 2, 407, 32], [194, 2, 264, 32], [337, 2, 407, 32]] as Kutu[], renk: 0xff000000,
    baslik: 0xffffffff, sinif: 0xffc0c0c0, seviye: 0xffebebeb, ipucu: 0xff9a9a9a, adet: '#ffffff',
  },
} as const;
const ulus = () => ULUS[karusMu() ? 'ka' : 'el'];
const resim = (d: keyof typeof DOKULAR, k: Kutu, [x0, y0, x1, y1]: Kutu, r?: number, ters = false): Sade => {
  const { w, h } = DOKULAR[d];
  return { t: 4, k, r, d, uv: [x0 / w, (ters ? y1 : y0) / h, x1 / w, (ters ? y0 : y1) / h] };
};
const yazi = (id: string, k: Kutu, boy: number, renk: number, kalin = false, tekSatir = true): Sade =>
  ({ t: 6, id, k, st: 0x800000 | 0x4000000 | (tekSatir ? 0x100000 : 0), y: { b: boy, c: renk, f: kalin ? 1 : 0, s: '', font: 'Verdana' } });
const dugme = (id: string, k: Kutu, d: keyof typeof DOKULAR, durumlar: Kutu[], ...ek: Sade[]): Sade => ({ t: 1, id, k, c: [...durumlar.map((p, r) => resim(d, k, p, r)), ...ek] });

/** Envanterin çift bronz çerçevesi, dokuz parça: köşeler olduğu gibi, kenarlar uzatılır; alt taraf üstün aynası. */
function cerceve(ust: number, en: number = EN, boy: number = BOY): Sade[] {
  const { kay: [dx, dy], sag } = ulus(); // sag: Karus ızgarası sağ kenar dilimine taşıyor
  const K = 16, p = (k: Kutu, [a, b, c, d]: Kutu, ters = false) => resim('by_mykoinv.dxt', k, [a + dx, b + dy, c + dx, d + dy], undefined, ters);
  return [
    p([K, ust + K, en - K, boy - K], [28, 30, 156, 55]),
    p([K, ust, en - K, ust + K], [24, 8, 160, 24]), p([K, boy - K, en - K, boy], [24, 8, 160, 24], true),
    p([0, ust + K, K, boy - K], [8, 24, 24, 224]), p([en - K, ust + K, en, boy - K], [160 + sag, 24, 176 + sag, 224]),
    p([0, ust, K, ust + K], [8, 8, 24, 24]), p([en - K, ust, en, ust + K], [160 + sag, 8, 176 + sag, 24]),
    p([0, boy - K, K, boy], [8, 8, 24, 24], true), p([en - K, boy - K, en, boy], [160 + sag, 8, 176 + sag, 24], true),
  ];
}
const cizgi = (y: number): Sade => { const [dx, dy] = ulus().kay; return resim('by_mykoinv.dxt', [18, y, EN - 18, y + 3], [24 + dx, 15 + dy, 160 + dx, 18 + dy]); };

/** Aynı süslü çerçeve ve kapatma topuzu (btn_close), istenen boyda: orijinal karşılığı olmayan pencereler için. Çerçevenin üstü y=38'de. */
export function cerceveVerisi(en: number, boy: number): PencereVeri {
  const u = ulus(), kay = en - EN, [x0, y0, x1, y1] = u.kapatKutu;
  return {
    ad: 'cerceve', dokular: DOKULAR, kok: {
      t: 0, k: [0, 0, en, boy], c: [
        ...cerceve(38, en, boy), resim('by_mykoinv.dxt', [en - 54, 0, en, 39], u.topuz),
        dugme('btn_close', [x0 + kay, y0, x1 + kay, y1], 'by_myko.dxt', [...u.kapat]),
      ],
    },
  };
}

/** Ulusun pencere yazı renkleri (CSS) ve taş düğme yazısının rengi. */
export function ulusRenkleri(): { baslik: string; ipucu: string; dugme: string } {
  const u = ulus(), css = (c: number) => `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
  return { baslik: css(u.baslik), ipucu: css(u.ipucu), dugme: css(u.renk) };
}

/** Ulusun taş düğmesi (skill sekmesi düğmesi; Wake Up ile aynı resimler). `pasif`: soluk görünür; tıklama yine gelir (neden olmadığını çağıran söyler). */
export function tasDugme(metin: string, en: number, boy: number, tikla: () => void, pasif = false): HTMLDivElement {
  const u = ulus(), [normal, basili, uzerinde, soluk] = u.durumlar, b = document.createElement('div');
  const goster = ([x0, y0, x1, y1]: Kutu) => sprite(b, u.d.replace('.dxt', ''), [x0 / 512, y0 / 512, x1 / 512, y1 / 512], en, boy);
  Object.assign(b.style, { width: `${en}px`, height: `${boy}px`, lineHeight: `${boy}px`, flex: 'none', textAlign: 'center', fontWeight: '700', color: ulusRenkleri().dugme, cursor: pasif ? 'default' : 'pointer' });
  b.textContent = metin; goster(pasif ? soluk : normal); b.addEventListener('click', tikla);
  if (pasif) { b.style.opacity = '.6'; return b; }
  b.addEventListener('pointerenter', () => goster(uzerinde)); b.addEventListener('pointerleave', () => goster(normal));
  b.addEventListener('pointerdown', () => goster(basili)); b.addEventListener('pointerup', () => goster(uzerinde));
  return b;
}

/** Yuva merkezleri: ilk 2×yan eşya iki sütuna (sol, sağ, sol…), kalanı altta. Dönen: [x merkezi, üst]. */
export function yuvaYerleri(adet: number): [number, number][] {
  const yan = adet <= 5 ? 2 : 3, sutunda = Math.min(adet, 2 * yan), kalan = adet - sutunda;
  const satir = Math.ceil(sutunda / 2) + (kalan > 0 ? 1 : 0), BLOK = 76, ALAN_UST = 152, ALAN = 304; // 4 satırda (7-8 eşya) da üst üste binmez
  const aralik = Math.min(106, ALAN / satir), ilk = ALAN_UST + (ALAN - ((satir - 1) * aralik + BLOK)) / 2;
  return Array.from({ length: adet }, (_, i) => {
    const altta = i >= sutunda;
    const x = altta ? (kalan === 1 ? EN / 2 : i === sutunda ? 91 : EN - 91) : i % 2 ? EN - 91 : 91;
    return [x, Math.round(ilk + (altta ? satir - 1 : Math.floor(i / 2)) * aralik)];
  });
}

function pencereVerisi(yerler: [number, number][]): PencereVeri {
  const u = ulus();
  const yuvalar = yerler.map(([x, y], i): Sade => ({
    t: 0, id: `yuva_${i}`, k: [x - 85, y, x + 85, y + 76], c: [
      resim('by_mykoinv.dxt', [x - 25, y, x + 25, y + 51], u.yuva), // envanterin yuva karesi
      { t: 9, id: `simge_${i}`, k: [x - 22, y + 3, x + 22, y + 48] },
      yazi(`ad_${i}`, [x - 85, y + 51, x + 85, y + 63], 9, 0xffffffff),
      yazi(`adet_${i}`, [x - 85, y + 63, x + 85, y + 76], 9, u.baslik, true),
    ],
  }));
  const uyanKutu: Kutu = [112, 504, 252, 536];
  return {
    ad: 'mastermind', dokular: DOKULAR, kok: {
      t: 0, k: [0, 0, EN, BOY], c: [
        ...cerceve(38),
        resim('by_mykoinv.dxt', [310, 0, EN, 39], u.topuz), // envanterin kapatma topuzu
        dugme('btn_close', u.kapatKutu, 'by_myko.dxt', [...u.kapat]),
        yazi('baslik', [20, 56, EN - 20, 76], 13, u.baslik, true),
        yazi('sinif', [30, 82, EN - 30, 114], 10, u.sinif, false, false),
        yazi('seviye', [20, 120, EN - 20, 136], 10, u.seviye),
        cizgi(146), ...yuvalar, cizgi(458),
        yazi('ipucu', [20, 472, EN - 20, 488], 9, u.ipucu),
        dugme('btn_wake', uyanKutu, u.d, [...u.durumlar],
          yazi('uyan', uyanKutu, 11, u.renk, true)),
      ],
    },
  };
}

export class MastermindPenceresi {
  readonly el = document.createElement('div');
  /** Ekrandaki sağ kenar: envanter bunun sağında kalır. */
  readonly sag: number;
  private p: UiPencere | null = null;
  private yuvalar: { satir: HTMLElement; simge: HTMLElement; no: number; adet: number; ad: string; dolu: boolean }[] = [];

  /** `sol`, `ust`: ekrandaki sol üst köşe (üst kenar envanterle aynı), `olcek`: envanterin ölçeği (boylar eşit olsun). */
  constructor(kok: HTMLElement, olcek: number, sol: number, ust: number, npcAdi: string, sinif: number, private k: MastermindKancalari) {
    this.el.className = 'ke-mm';
    this.sag = sol + EN * olcek;
    this.el.style.left = `${sol}px`;
    this.el.style.top = `${ust}px`;
    kok.appendChild(this.el);
    void this.kur(olcek, npcAdi, sinif);
  }

  private async kur(olcek: number, npcAdi: string, sinif: number): Promise<void> {
    const m = sinif % 100, anahtar = m <= 4 ? sinif : ustaAnahtari(sinif); // terfisiz sınıf da şartları görür
    const [kosul] = await Promise.all([kosulAl(anahtar), tumEsyalariYukle()]);
    if (!this.el.isConnected) return; // yüklenirken kapatıldı
    const istenen = (kosul?.esyalar ?? []).slice(0, 8); // shortcut: 8 yuva sığar (veride en çok 5)
    const p = (this.p = UiPencere.kur(pencereVerisi(yuvaYerleri(istenen.length))));
    p.metin('baslik', npcAdi);
    p.metin('sinif', MESLEK_YAZISI[(anahtar % 100) - 1] ?? '');
    p.metin('seviye', kosul ? `Required Level : ${kosul.seviye}` : '');
    p.metin('ipucu', kosul ? 'Eşyaları sürükle, Wake Up\'a bas.' : 'Eşya listesi henüz hazır değil.');
    p.metin('uyan', 'Wake Up');
    this.yuvalar = istenen.map(({ no, adet }, i) => {
      const satir = p.alan(`yuva_${i}`)!, simge = p.alan(`simge_${i}`)!, e = esyaTablo(no), ad = e?.ad ?? `Item ${no}`;
      satir.style.pointerEvents = 'auto'; // yuvanın altındaki yazıya bırakmak da sayılır
      p.metin(`ad_${i}`, ad);
      if (e) { Object.assign(simge.style, { backgroundImage: `url(${e.simge})`, backgroundSize: '142.22% 142.22%', backgroundPosition: '0 0' }); this.k.ipucu(simge, e); } // simge ölçeği: envanterdeki ESYA_SIMGE
      return { satir, simge, no, adet, ad, dolu: false };
    });
    p.tikla.set('btn_close', () => this.k.kapat());
    p.tikla.set('btn_wake', () => { if (this.hazir) this.k.uyandir(); });
    p.olcekAyarla(olcek);
    p.el.style.left = '0'; p.el.style.top = '0';
    p.el.style.setProperty('--kay', '-140px'); // envanterin tersine soldan kayarak gelir
    p.el.classList.add('kayan', 'kapali');
    this.el.appendChild(p.el);
    void p.el.offsetWidth;
    p.el.classList.remove('kapali');
    this.ciz();
  }

  private get hazir(): boolean { return this.yuvalar.length > 0 && this.yuvalar.every((y) => y.dolu); }

  /** Bırakma hedefi: verilen eleman bir yuvanın içindeyse yuva numarası. */
  yuvaBul(h: Element): number | null { const i = this.yuvalar.findIndex((y) => y.satir.contains(h)); return i < 0 ? null : i; }

  /** Çantadan sürüklenen eşyayı yuvaya oturtur; olmazsa oyuncuya söylenecek neden döner. Sayım sunucununki (ustaSayisi). */
  koy(i: number, canta: Canta, kaynak: number): string | null {
    const y = this.yuvalar[i], e = canta[kaynak]; if (!y) return null;
    if (!e || (e.sunucuNo ?? e.no) !== y.no) return `Bu yuvaya yalnız ${y.ad} konur.`;
    if (ustaSayisi(canta, y.no) < y.adet) {
      if (!e.sayilabilir) return `Çantada ${y.adet} adet ${y.ad} olmalı.`;
      return (e.adet ?? 1) < y.adet ? `Tek yığında en az ${y.adet} adet ${y.ad} gerekli.` : `Küçük ${y.ad} yığını daha önde: büyük yığını onun önüne taşı.`;
    }
    y.dolu = true; this.ciz(); return null;
  }

  /** Her karede: oturtulan eşya çantadan gittiyse (satıldı, yok edildi, azaldı) yuva yine soluklaşır. */
  guncelle(canta: Canta): void {
    let degisti = false;
    for (const y of this.yuvalar) if (y.dolu && ustaSayisi(canta, y.no) < y.adet) { y.dolu = false; degisti = true; }
    if (degisti) this.ciz();
  }

  private ciz(): void {
    this.yuvalar.forEach((y, i) => {
      y.simge.style.opacity = y.dolu ? '1' : '0.4';
      this.p!.metin(`adet_${i}`, `x ${y.adet}${y.dolu ? '  ✓' : ''}`);
      this.p!.alan(`adet_${i}`)!.style.color = y.dolu ? '#7ee06a' : ulus().adet;
    });
    this.p?.dugmePasif('btn_wake', !this.hazir);
    const d = this.p?.alan('btn_wake'); if (d) d.style.filter = this.hazir ? '' : 'grayscale(1) brightness(.65)';
  }

  kapat(): void { this.el.remove(); }
}
