// Düzenleme dosyasının biçimi ve denetimi. three KULLANMAZ: hem tarayıcı (duzenleme.ts) hem Vite uç noktası (vite.duzenleme.ts, POST) AYNI denetimi çağırır.
// Biçim ve koordinat sözleşmesi: docs/duzenleyici.md ve duzenleme.ts başı.

/** Nesne kimliği: `.opd` sıra numarası (sayı) ya da EK_NESNELER için "ek_0" gibi yazı. Düzenleyicide eklenen yeni nesneler "e1"… */
export type NesneKimligi = number | string;
export interface NesneDonusumu { konum: [number, number, number]; donus: [number, number, number, number]; olcek: [number, number, number] }

export interface HaritaDuzenlemesi {
  surum: 1;
  harita: string;
  /** Düzenleme yapıldığı andaki glb kök düğüm sayısı (eklenenler hariç): glb yeniden üretilip kimlikler kayarsa uyarı için. */
  kokSayisi?: number;
  /** Aynı glb'nin kök düğüm kimlik+ad özeti (8 onaltılık hane): sayı aynı kalıp kimlikler kayarsa da uyuşmazlık yakalanır. */
  kokOzeti?: string;
  nesneler: {
    degisti: (NesneDonusumu & { id: NesneKimligi })[];
    silindi: NesneKimligi[];
    eklendi: (NesneDonusumu & { yeniId: string; ornek: string })[];
  };
  /** NPC ve canavar bölgeleri (Adım 3, fast): burada olduğu gibi korunur. */
  npc: unknown[];
  canavar: unknown[];
}

export const HARITA_ADI = /^[a-z0-9_]+$/;
const KONUM_SINIRI = 1e6;
const SIFIR = 1e-6;

const sayilar = (a: unknown, n: number): a is number[] => Array.isArray(a) && a.length === n && a.every((x) => typeof x === 'number' && Number.isFinite(x));
const kimlikMi = (x: unknown): x is NesneKimligi => typeof x === 'number' || (typeof x === 'string' && x.length > 0);
const nesneMi = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function donusumDenetle(o: unknown, yer: string): NesneDonusumu {
  if (!nesneMi(o)) throw new Error(`${yer} bir nesne değil`);
  const { konum, donus, olcek } = o;
  if (!sayilar(konum, 3) || konum.some((v) => Math.abs(v) > KONUM_SINIRI)) throw new Error(`${yer}: konum geçersiz`);
  if (!sayilar(donus, 4) || Math.hypot(...donus) < SIFIR) throw new Error(`${yer}: dönme geçersiz (dört sayı, sıfır olamaz)`);
  if (!sayilar(olcek, 3) || olcek.some((v) => Math.abs(v) < SIFIR || Math.abs(v) > KONUM_SINIRI)) throw new Error(`${yer}: ölçek geçersiz (sıfır olamaz)`);
  return { konum: [konum[0], konum[1], konum[2]], donus: [donus[0], donus[1], donus[2], donus[3]], olcek: [olcek[0], olcek[1], olcek[2]] };
}

/** Dosyayı denetler ve YALNIZ bilinen alanlarla temizlenmiş hâlini döndürür; geçersizse nedenini söyleyen bir Error fırlatır. */
export function duzenlemeDenetle(x: unknown, harita: string): HaritaDuzenlemesi {
  if (!nesneMi(x)) throw new Error('dosya bir nesne değil');
  if (x.surum !== 1) throw new Error(`desteklenmeyen sürüm: ${String(x.surum)}`);
  if (x.harita !== harita) throw new Error(`dosya başka bir harita için (${String(x.harita)})`);
  const n = nesneMi(x.nesneler) ? x.nesneler : null;
  if (!n || !Array.isArray(n.degisti) || !Array.isArray(n.silindi) || !Array.isArray(n.eklendi)) throw new Error('nesneler bölümü eksik (degisti, silindi, eklendi dizileri)');
  const degisti = n.degisti.map((c, i) => {
    const yer = `degisti[${i}]`;
    if (!nesneMi(c) || !kimlikMi(c.id)) throw new Error(`${yer}: kimlik geçersiz`);
    return { id: c.id, ...donusumDenetle(c, yer) };
  });
  const silindi = n.silindi.map((id, i) => { if (!kimlikMi(id)) throw new Error(`silindi[${i}]: kimlik geçersiz`); return id; });
  const eklendi = n.eklendi.map((e, i) => {
    const yer = `eklendi[${i}]`;
    if (!nesneMi(e) || typeof e.yeniId !== 'string' || !e.yeniId || typeof e.ornek !== 'string' || !e.ornek) throw new Error(`${yer}: yeniId/ornek geçersiz`);
    return { yeniId: e.yeniId, ornek: e.ornek, ...donusumDenetle(e, yer) };
  });
  if (x.npc !== undefined && !Array.isArray(x.npc)) throw new Error('npc bir dizi olmalı');
  if (x.canavar !== undefined && !Array.isArray(x.canavar)) throw new Error('canavar bir dizi olmalı');
  if (x.kokSayisi !== undefined && !(Number.isInteger(x.kokSayisi) && (x.kokSayisi as number) >= 0)) throw new Error('kokSayisi geçersiz');
  if (x.kokOzeti !== undefined && !(typeof x.kokOzeti === 'string' && /^[0-9a-f]{8}$/.test(x.kokOzeti))) throw new Error('kokOzeti geçersiz');
  return {
    surum: 1, harita, ...(x.kokSayisi !== undefined ? { kokSayisi: x.kokSayisi as number } : {}), ...(x.kokOzeti !== undefined ? { kokOzeti: x.kokOzeti as string } : {}),
    nesneler: { degisti, silindi, eklendi }, npc: (x.npc as unknown[] | undefined) ?? [], canavar: (x.canavar as unknown[] | undefined) ?? [],
  };
}
