// Kış görünümü: haritanın yerleşimi, çarpışması ve nesne numaraları aynen kalır; zemin kaplaması, bitkiler ve süsler başka bir (karlı) sürümden giydirilir.
// 1098 Moradon (14th_oldmoradon) için kaynak: resmî USKO 1298 `moradon_xmas` (o istemcinin Zones.tbl'si bölge 21 için bu haritayı gösterir). Kullanıcı isteği, 2026-12-04.
import type { Shape } from '../model/n3.ts';

// Yeniden üretim:  npm run harita -- 14th_oldmoradon --gorsel   sonra  npm run gokyuzu -- 14th_oldmoradon BattleZone   (kışın orijinal gökyüzü)
// Yazlık görünüme dönüş:  npm run harita -- 14th_oldmoradon --yazlik --gorsel   sonra  npm run gokyuzu -- 14th_oldmoradon moradon

/** harita -> USKO istemcisindeki karlı sürümünün adı. `--yazlik` ile devre dışı kalır. */
export const KIS_HARITALARI: Record<string, string> = { '14th_oldmoradon': 'moradon_xmas' };

const MEVSIMLIK = /grass|bush|reed|watergr|_ip0|flower|tree|ston|snow|xmas|_br|tr05/i; // kışın görünümü değişen ya da kışa özgü türler
const BITKI = /grass|bush|reed|watergr|_ip0|flower/i; // karşılığı yoksa kar altında görünmeyen yer bitkisi
const YAPI = /castl|wall|potal|gate|house|tent/i; // süs olarak eklenmez (eski yerleşimin duvarları çiftlenmesin)
const YAKIN_M = 1.5;

export interface KisPlani {
  /** asıl nesne sırası -> yerine çizilecek kış nesnesi; null = gizlenir. Listede olmayan değişmez. */
  degisen: Map<number, Shape | null>;
  /** yalnız karlı sürümde olan süs/bitkiler (ayrı dosyaya; numarasız, çarpışmasız) */
  susler: Shape[];
}

const uzaklik = (a: Shape, b: Shape) => Math.hypot(a.konum[0] - b.konum[0], a.konum[2] - b.konum[2]);
const ayniAd = (a: Shape, b: Shape) => a.ad.toLowerCase() === b.ad.toLowerCase();

/** `asil`ın ilk `adet` nesnesi için kış karşılıklarını bulur (sonrakiler bizim eklediklerimizdir, değişmez). */
export function kisPlani(asil: Shape[], kis: Shape[], adet = asil.length): KisPlani {
  const yakin = asil.slice(0, adet).map((n) => kis.filter((m) => uzaklik(n, m) < YAKIN_M).sort((x, y) => uzaklik(n, x) - uzaklik(n, y)));
  // Aynı yerde farklı ad: orijinalde bu yazlık nesne kışın neye dönmüş? (tür başına oy)
  const oylar = new Map<string, Map<string, { n: number; ornek: Shape }>>(), degismeyen = new Map<string, number>();
  asil.slice(0, adet).forEach((n, i) => {
    if (yakin[i].some((m) => ayniAd(n, m))) { degismeyen.set(n.ad, (degismeyen.get(n.ad) ?? 0) + 1); return; }
    const m = yakin[i].find((x) => MEVSIMLIK.test(n.ad) || MEVSIMLIK.test(x.ad));
    if (!m) return;
    const t = oylar.get(n.ad) ?? oylar.set(n.ad, new Map()).get(n.ad)!;
    const o = t.get(m.ad) ?? t.set(m.ad, { n: 0, ornek: m }).get(m.ad)!;
    o.n++;
  });
  const degisen = new Map<number, Shape | null>(), kullanilan = new Set<Shape>();
  asil.slice(0, adet).forEach((n, i) => {
    const ayni = yakin[i].find((m) => ayniAd(n, m) && !kullanilan.has(m));
    if (ayni) { kullanilan.add(ayni); return; }
    if (YAPI.test(n.ad)) return;
    const yerinde = yakin[i].find((m) => !kullanilan.has(m) && !YAPI.test(m.ad) && (MEVSIMLIK.test(n.ad) || MEVSIMLIK.test(m.ad)));
    if (yerinde) { kullanilan.add(yerinde); degisen.set(i, yerinde); return; }
    if (!MEVSIMLIK.test(n.ad)) return;
    const t = oylar.get(n.ad);
    const en = t ? [...t.values()].sort((x, y) => y.n - x.n)[0] : undefined;
    if (en && en.n > (degismeyen.get(n.ad) ?? 0)) degisen.set(i, { ...en.ornek, konum: n.konum, donus: n.donus, olcek: n.olcek });
    else if (BITKI.test(n.ad) && !n.carpismaAdi) degisen.set(i, null); // duvarı olan gizlenmez: görünmez engel kalırdı
  });
  const susler = kis.filter((m) => MEVSIMLIK.test(m.ad) && !YAPI.test(m.ad) && !kullanilan.has(m) && !asil.some((n) => uzaklik(n, m) < YAKIN_M));
  return { degisen, susler };
}
