// Haritaya konan NPC oyunculara kendiliğinden saldırır mı? Sunucu kuralı: Unit.cpp CNpc::isHostileTo + Npc.cpp FindEnemy / CNpc::Live.
// "Oyuna uygula" onay penceresi ve duzenleme-uygula.ts bununla uyarır (2026-12-05: savaş bölgesine konan "Hera" oyuncuları öldürüyordu).
const NOTR = [21, 22, 23, 24, 25, 48]; // Moradon'lar ve Battle Arena: NPC düşman aramaz
const MUHAFIZ = [11, 12, 13]; // muhafızlar yalnız canavar arar
const SALDIRMAZ = [2, 50, 51, 52, 53, 55, 60, 61, 65, 66, 67, 68, 150, 171]; // ağaç, kapı, manivela, artifact, korkuluk

export interface NpcOzelligi { tur: number; grup: number; act: number; arama: number } // K_NPC byType, byGroup, byActType, bySearchRange

/** NPC'nin kendiliğinden saldıracağı uluslar (boş = kimseye). */
export function saldirdigiUluslar(n: NpcOzelligi, bolge: number, dostNpcBolgesi: boolean): string[] {
  if (n.grup === 0 || dostNpcBolgesi || NOTR.includes(bolge)) return [];
  if (MUHAFIZ.includes(n.tur) || SALDIRMAZ.includes(n.tur) || (n.tur === 213 && n.grup === 3)) return [];
  if ([1, 2, 3, 4].includes(n.act) || n.arama <= 0) return []; // pasif: ilk o saldırmaz
  return ['Karus', 'El Morad'].filter((_, i) => n.grup === 3 || n.grup !== i + 1); // grup 3 = herkese düşman; 1/2 = yalnız karşı ulusa
}

/** Eklenen/taşınan NPC'lerden o bölgede oyunculara saldıracak olanlar için Türkçe uyarılar. `sorgu`: salt okunur SQL, satır başına sütun dizisi. */
export function npcUyarilari(islemler: { islem: string; sid: number; x?: number; z?: number }[], bolge: number, sorgu: (sql: string) => string[][]): string[] {
  const konan = islemler.filter((n) => n.islem !== 'sil');
  if (!konan.length) return [];
  if (![bolge, ...konan.map((n) => n.sid)].every(Number.isInteger)) throw new Error('npcUyarilari: bölge ya da sid tam sayı değil');
  const dost = sorgu(`SELECT FriendlyNpc FROM ZONE_INFO1098 WHERE ZoneNo = ${bolge}`)[0]?.[0] === '1';
  const tur = new Map(sorgu(`SELECT sSid, RTRIM(strName), byType, byGroup, byActType, bySearchRange FROM K_NPC WHERE sSid IN (${konan.map((n) => n.sid).join(',')})`)
    .map((r) => [Number(r[0]), { ad: r[1], tur: Number(r[2]), grup: Number(r[3]), act: Number(r[4]), arama: Number(r[5]) }]));
  return konan.flatMap((n) => {
    const o = tur.get(n.sid);
    const kime = o ? saldirdigiUluslar(o, bolge, dost) : [];
    return kime.length ? [`"${o!.ad}" (${n.x},${n.z}) bu bölgede ${kime.join(' ve ')} oyuncularına saldırır.`] : [];
  });
}
