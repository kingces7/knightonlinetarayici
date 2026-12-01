// Harita nesnelerini (.opd) tek bir .glb dosyasına çevirir.
// Her nesne bir düğüm (konum/dönüş/ölçek), parçaları alt düğüm (konum = parça pivotu).
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdOku, pmeshOku } from '../model/n3.ts';
import { GlbYazici } from '../model/gltf.ts';
import { dokuPng } from '../model/dokuYardim.ts';

/**
 * Haritaya sonradan eklenen görünür nesneler (orijinalde yalnız görünmez çarpışma duvarı olan yerler için). `ornek`: aynı .opd'deki bir nesnenin adı; ilk örneği
 * kopyalanır, konum/dönüş/ölçek değiştirilir (konum = Knight Online x, y (yer), z; dönüş = kuaterniyon x,y,z,w).
 */
export interface EkNesne { ornek: string; konum: [number, number, number]; donus: [number, number, number, number]; olcek: [number, number, number] }
export const EK_NESNELER: Record<string, EkNesne[]> = {
  // (346,458): orijinal .opd'de z≈458'de x 296-378 boyunca yüksekliği sonsuz görünmez çarpışma duvarı vardır; görünür duvarlar arasındaki 340-351 aralığı (rampanın girişi) görünür bir şey kapatmıyordu.
  // Moradon'un kendi çit nesnesi (obj_mora_fence, ~10 m) aralığa konur: duvar artık gerçek bir engel olarak görünür.
  '14th_oldmoradon': [{ ornek: 'obj_mora_fence', konum: [345.6, 13.3, 457.6], donus: [0, 0.7071, 0, 0.7071], olcek: [0.38, 0.38, 0.38] }],
};

export interface NesneRaporu { animli: number; nesne: number; atlanan: number; model: number; eksikModel: number; doku: number; sifreliDoku: number; boyut: number }

/** Haritanın kullanılabilir nesneleri (düzenleyici için). */
export type NesneKutuphanesi = { ad: string; kimlik: string | number }[]

export function nesneKutuphanesiniCikart(od: OyunDosyalari, harita: string): NesneKutuphanesi {
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const ekNesneBaslangic = opd.nesneler.length;
  for (const ek of EK_NESNELER[harita] ?? []) {
    const kaynak = opd.nesneler.find((n) => n.ad === ek.ornek);
    if (!kaynak) continue;
    opd.nesneler.push({ ...structuredClone(kaynak), konum: ek.konum, donus: ek.donus, olcek: ek.olcek });
  }
  return opd.nesneler.map((n, i) => ({
    ad: n.ad,
    kimlik: i < ekNesneBaslangic ? i : `ek_${i - ekNesneBaslangic}`,
  }));
}

/** Animasyonlu dokular (ateş, duman, ışınlanma işareti…): parçada birden çok doku ve fps varsa kareler `anim/<ad>.png` olarak ayrıca yazılır, düğüme `extras.anim` eklenir. */
export function nesneleriDisaAktar(od: OyunDosyalari, harita: string): { glb: Buffer; rapor: NesneRaporu; kareler: Map<string, Buffer> } {
  const kareler = new Map<string, Buffer>();
  let animli = 0;
  const opd = opdOku(od.oku(`Zones/${harita}.opd`));
  const g = new GlbYazici();
  const malzemeler = new Map<string, number>();
  const meshler = new Map<string, number | null>();
  let eksikModel = 0, sifreliDoku = 0;

  const malzemeAl = (doku: string, ayri = false): number => {
    const k = doku.toLowerCase() + (ayri ? '|anim' : '');
    let m = malzemeler.get(k);
    if (m === undefined) {
      const d = dokuPng(od, doku);
      if (d?.sifreli) sifreliDoku++;
      m = g.malzeme(doku, d?.png ?? null, d?.alfa ?? 'OPAQUE', d ? d.alfa !== 'OPAQUE' : false);
      malzemeler.set(k, m);
    }
    return m;
  };

  const meshAl = (yol: string, doku: string, ayri = false): number | null => {
    const k = `${yol.toLowerCase()}|${doku.toLowerCase()}${ayri ? '|anim' : ''}`;
    if (meshler.has(k)) return meshler.get(k)!;
    let sonuc: number | null = null;
    try {
      const m = pmeshOku(od.oku(yol));
      if (m.indeks.length) sonuc = g.mesh(yol, [{ konum: m.konum, normal: m.normal, uv: m.uv, indeks: m.indeks, malzeme: malzemeAl(doku, ayri) }]);
    } catch { eksikModel++; }
    meshler.set(k, sonuc);
    return sonuc;
  };

  const ekNesneBaslangic = opd.nesneler.length;
  for (const ek of EK_NESNELER[harita] ?? []) {
    const kaynak = opd.nesneler.find((n) => n.ad === ek.ornek);
    if (!kaynak) continue;
    opd.nesneler.push({ ...structuredClone(kaynak), konum: ek.konum, donus: ek.donus, olcek: ek.olcek });
  }
  for (let nisne = 0; nisne < opd.nesneler.length; nisne++) {
    const n = opd.nesneler[nisne];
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
          if (!kareler.has(ad)) { const png = dokuPng(od, dk); if (png) kareler.set(ad, png.png); }
          if (kareler.has(ad)) adlar.push(ad);
        }
        if (adlar.length > 1) { ekstra = { anim: { fps: p.fps, kareler: adlar } }; animli++; }
      }
      cocuklar.push(g.dugum({ mesh: mi, konum: p.pivot, ekstra }));
    }
    if (cocuklar.length) {
      const kimlik = nisne < ekNesneBaslangic ? nisne : `ek_${nisne - ekNesneBaslangic}`;
      g.dugum({ ad: n.ad, konum: n.konum, donus: n.donus, olcek: n.olcek, cocuklar, ekstra: { id: kimlik } }, true);
    }
  }
  const glb = g.glb();
  return {
    glb,
    kareler,
    rapor: {
      animli,
      nesne: opd.nesneler.length, atlanan: opd.atlanan, model: [...meshler.values()].filter((x) => x !== null).length,
      eksikModel, doku: malzemeler.size, sifreliDoku, boyut: glb.length,
    },
  };
}
