// Harita nesnelerini (.opd) tek bir .glb dosyasına çevirir.
// Her nesne bir düğüm (konum/dönüş/ölçek), parçaları alt düğüm (konum = parça pivotu).
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdOku, pmeshOku, type Shape } from '../model/n3.ts';
import { kisPlani } from './kis.ts';
import { GlbYazici } from '../model/gltf.ts';
import { dokuPng } from '../model/dokuYardim.ts';

/**
 * Haritaya sonradan eklenen görünür nesneler (orijinalde yalnız görünmez çarpışma duvarı olan yerler için). `ornek`: aynı .opd'deki bir nesnenin adı; ilk örneği
 * kopyalanır, konum/dönüş/ölçek değiştirilir (konum = Knight Online x, y (yer), z; dönüş = kuaterniyon x,y,z,w). `harita`: örnek başka haritanın .opd'sindeyse onun adı.
 */
export interface EkNesne { ornek: string; harita?: string; konum: [number, number, number]; donus: [number, number, number, number]; olcek: [number, number, number]; /** çizilmeyen yer tutucu: adı ve kimliği durur, modeli yoktur */ bos?: boolean }
export const EK_NESNELER: Record<string, EkNesne[]> = {
  // (346,458): orijinal .opd'de z≈458'de x 296-378 boyunca yüksekliği sonsuz görünmez çarpışma duvarı vardır; görünür duvarlar arasındaki 340-351 aralığı (rampanın girişi) görünür bir şey kapatmıyordu.
  // Moradon'un kendi çit nesnesi (obj_mora_fence, ~10 m) aralığa konur: duvar artık gerçek bir engel olarak görünür.
  '14th_oldmoradon': [{ ornek: 'obj_mora_fence', konum: [345.6, 13.3, 457.6], donus: [0, 0.7071, 0, 0.7071], olcek: [0.38, 0.38, 0.38] }],
};

// Başkent örsleri kaldırıldı (kullanıcı isteği 2026-12-06: örs yalnız Moradon'da; sunucu: araclar/sunucu/ors-charon-yalniz-moradon-2026-12-06.sql).
// Luferson'da BOŞ yer tutucu kalır: harita-duzenlemeleri/karus2004.json bu kök düğüm sayısıyla yazıldı; düğüm silinirse dosyanın tamamı uygulanmaz.
EK_NESNELER.karus2004 = [{ ornek: 'obj_co_itemup', harita: '14th_oldmoradon', konum: [421, 14.48, 1629], donus: [0, -0.848, 0, 0.53], olcek: [1.1, 1.1, 1.1], bos: true }];

/** EK_NESNELER örneklerini .opd listesinin sonuna ekler (sondakiler "ek_<n>" kimliği alır). */
function ekNesneleriEkle(od: OyunDosyalari, harita: string, nesneler: Shape[]): void {
  for (const ek of EK_NESNELER[harita] ?? []) {
    const kaynak = (ek.harita ? opdOku(od.oku(`Zones/${ek.harita}.opd`)).nesneler : nesneler).find((n) => n.ad === ek.ornek);
    if (kaynak) nesneler.push({ ...structuredClone(kaynak), konum: ek.konum, donus: ek.donus, olcek: ek.olcek, ...(ek.bos ? { parcalar: [] } : {}) });
  }
}

export interface NesneRaporu { animli: number; nesne: number; atlanan: number; model: number; eksikModel: number; doku: number; sifreliDoku: number; boyut: number }

/** Haritanın kullanılabilir nesneleri (düzenleyici için). */
export type NesneKutuphanesi = { ad: string; kimlik: string | number }[]

export function nesneKutuphanesiniCikart(od: OyunDosyalari, harita: string): NesneKutuphanesi {
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const ekNesneBaslangic = opd.nesneler.length;
  ekNesneleriEkle(od, harita, opd.nesneler);
  return opd.nesneler.flatMap((n, i) => (i >= ekNesneBaslangic && !n.parcalar.length ? [] : [{ // boş yer tutucu kütüphanede yok
    ad: n.ad,
    kimlik: i < ekNesneBaslangic ? i : `ek_${i - ekNesneBaslangic}`,
  }]));
}

/**
 * Animasyonlu dokular (ateş, duman, ışınlanma işareti…): parçada birden çok doku ve fps varsa kareler `anim/<ad>.png` olarak ayrıca yazılır, düğüme `extras.anim` eklenir.
 * `kis`: karlı sürümün istemcisi ve harita adı (kis.ts). Düğüm sayısı, adları ve kimlikleri DEĞİŞMEZ (düzenleyici kayıtları geçerli kalır); yalnız çizilen model değişir.
 * Karlı sürüme özgü süsler `susler` olarak ayrı .glb döner.
 */
export function nesneleriDisaAktar(od: OyunDosyalari, harita: string, kis?: { od: OyunDosyalari; ad: string }): { glb: Buffer; rapor: NesneRaporu; kareler: Map<string, Buffer>; susler?: { glb: Buffer; adet: number; degisen: number; gizlenen: number } } {
  const kareler = new Map<string, Buffer>();
  let animli = 0;
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  let g = new GlbYazici();
  let malzemeler = new Map<string, number>();
  let meshler = new Map<string, number | null>();
  let eksikModel = 0, sifreliDoku = 0;
  // Modelin okunacağı istemci: aynı yol iki istemcide farklı içerik olabilir, önbellek anahtarı ayrılır
  let kaynak = od, onek = '';

  const malzemeAl = (doku: string, ayri = false): number => {
    const k = onek + doku.toLowerCase() + (ayri ? '|anim' : '');
    let m = malzemeler.get(k);
    if (m === undefined) {
      const d = dokuPng(kaynak, doku);
      if (d?.sifreli) sifreliDoku++;
      m = g.malzeme(doku, d?.png ?? null, d?.alfa ?? 'OPAQUE', d ? d.alfa !== 'OPAQUE' : false);
      malzemeler.set(k, m);
    }
    return m;
  };

  const meshAl = (yol: string, doku: string, ayri = false): number | null => {
    const k = `${onek}${yol.toLowerCase()}|${doku.toLowerCase()}${ayri ? '|anim' : ''}`;
    if (meshler.has(k)) return meshler.get(k)!;
    let sonuc: number | null = null;
    try {
      const m = pmeshOku(kaynak.oku(yol));
      if (m.indeks.length) sonuc = g.mesh(yol, [{ konum: m.konum, normal: m.normal, uv: m.uv, indeks: m.indeks, malzeme: malzemeAl(doku, ayri) }]);
    } catch { eksikModel++; }
    meshler.set(k, sonuc);
    return sonuc;
  };

  const ekNesneBaslangic = opd.nesneler.length;
  ekNesneleriEkle(od, harita, opd.nesneler);
  /** Nesnenin parçalarını (etkin `kaynak` istemciden) ekler, alt düğümleri döndürür. */
  const parcalar = (n: Shape): number[] => {
    const cocuklar: number[] = [];
    for (const p of n.parcalar) {
      // Gerçek animasyon: birden çok FARKLI doku + fps. Aynı dosya tekrarlanıyorsa (ör. köprü gövdesi obj_mora_bri_bd: iki kez obj_mora_bri_wint.dxt)
      // animasyon yoktur; animasyonlu parçalar derinlik yazmadığı için suyun/ışınlanma efektinin altında kalıp kaplamayı bozuyordu.
      const animli_ = new Set(p.dokular.map((d) => d.toLowerCase())).size > 1 && p.fps > 0;
      const mi = meshAl(p.mesh, p.dokular[0] ?? '', animli_);
      if (mi === null) continue;
      let ekstra: Record<string, unknown> | undefined;
      if (animli_) {
        const adlar: string[] = [];
        for (const dk of p.dokular) {
          const ad = dk.toLowerCase().split(/[\\/]/).pop()!.replace(/\.[^.]+$/, '');
          if (!kareler.has(ad)) { const png = dokuPng(kaynak, dk); if (png) kareler.set(ad, png.png); }
          if (kareler.has(ad)) adlar.push(ad);
        }
        if (adlar.length > 1) { ekstra = { anim: { fps: p.fps, kareler: adlar } }; animli++; }
      }
      cocuklar.push(g.dugum({ mesh: mi, konum: p.pivot, ekstra }));
    }
    return cocuklar;
  };
  /** Nesnenin çizilebilir parçası var mı (kış karşılığı gizlense de düğüm sayısı özgün haritadakiyle aynı kalsın). */
  const cizilebilir = (n: Shape): boolean => n.parcalar.some((p) => { try { return pmeshOku(od.oku(p.mesh)).indeks.length > 0; } catch { return false; } });

  const plan = kis ? kisPlani(opd.nesneler, opdOku(kis.od.oku(`Zones/${kis.ad}.opd`)).nesneler, ekNesneBaslangic) : null;
  for (let nisne = 0; nisne < opd.nesneler.length; nisne++) {
    const n = opd.nesneler[nisne], yerine = plan?.degisen.get(nisne);
    const cizilen = yerine ?? n;
    kaynak = yerine ? kis!.od : od; onek = yerine ? 'kis|' : '';
    let cocuklar = yerine === null ? [] : parcalar(cizilen);
    if (yerine && !cocuklar.length) { kaynak = od; onek = ''; cocuklar = parcalar(n); } // kış modeli okunamadı: asıl kalır
    kaynak = od; onek = '';
    if (cocuklar.length || (nisne >= ekNesneBaslangic && !n.parcalar.length) || (yerine !== undefined && cizilebilir(n))) {
      const kimlik = nisne < ekNesneBaslangic ? nisne : `ek_${nisne - ekNesneBaslangic}`;
      const t = yerine ?? n;
      g.dugum({ ad: n.ad, konum: t.konum, donus: t.donus, olcek: t.olcek, cocuklar, ekstra: { id: kimlik } }, true);
    }
  }
  const glb = g.glb();
  const rapor0 = { model: [...meshler.values()].filter((x) => x !== null).length, doku: malzemeler.size };
  let susler: { glb: Buffer; adet: number; degisen: number; gizlenen: number } | undefined;
  if (plan) {
    g = new GlbYazici(); malzemeler = new Map(); meshler = new Map(); kaynak = kis!.od; onek = 'kis|';
    let adet = 0;
    for (const [i, n] of plan.susler.entries()) {
      const cocuklar = parcalar(n);
      if (cocuklar.length) { g.dugum({ ad: n.ad, konum: n.konum, donus: n.donus, olcek: n.olcek, cocuklar, ekstra: { id: `sus_${i}` } }, true); adet++; }
    }
    susler = { glb: g.glb(), adet, degisen: [...plan.degisen.values()].filter(Boolean).length, gizlenen: [...plan.degisen.values()].filter((x) => x === null).length };
  }
  return {
    glb,
    susler,
    kareler,
    rapor: {
      animli,
      nesne: opd.nesneler.length, atlanan: opd.atlanan, model: rapor0.model,
      eksikModel, doku: rapor0.doku, sifreliDoku, boyut: glb.length,
    },
  };
}
