// Ustalık (seviye 60 sınıf yükseltme, ör. 105 → 106) için istenen eşyalar: skill penceresindeki kilitli Master panosu (ross).
//   npm run ustalik  -> donusturulmus/web/oyun/ustalik.json   (belge: docs/bilgi/ustalik.md)
// { "<ulus*100 + meslek>": { seviye, npc, esyalar: [{ no, adet }], para? } }   ulus 1 Karus, 2 El Morad; meslek 1 savaşçı, 2 rogue, 3 büyücü, 4 rahip
// Kaynak: QUEST_HELPER (görev 273: bClass, bNation, bLevel, sNpcId, nExchangeIndex) + ITEM_EXCHANGE.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';

const USTALIK_GOREVI = 273, COIN = 900000000;

export interface Ustalik { seviye: number; npc: string; esyalar: { no: number; adet: number }[]; para?: number }

/** Satır: ulus, meslek, seviye, NPC adı, sonra takasın (istenen no, adet) çiftleri. Boş çift atlanır, Coin `para` olur. */
export function ustalikTablosu(satirlar: string[][]): Record<string, Ustalik> {
  const sonuc: Record<string, Ustalik> = {};
  for (const [ulus, meslek, seviye, npc, ...takas] of satirlar) {
    const anahtar = String(Number(ulus) * 100 + Number(meslek));
    if (sonuc[anahtar]) throw new Error(`${anahtar} için birden çok ustalık görevi`);
    const u: Ustalik = { seviye: Number(seviye), npc, esyalar: [] };
    for (let i = 0; i < takas.length; i += 2) {
      const no = Number(takas[i]), adet = Number(takas[i + 1]);
      if (!no || !adet) continue;
      if (no === COIN) u.para = adet; else u.esyalar.push({ no, adet });
    }
    sonuc[anahtar] = u;
  }
  return sonuc;
}

function main(): void {
  const sutunlar = [1, 2, 3, 4, 5].map((i) => `e.nOriginItemNum${i}, e.nOriginItemCount${i}`).join(', ');
  const tablo = ustalikTablosu(sqlSorgu(`SELECT h.bNation, h.bClass, h.bLevel, RTRIM(n.strName), ${sutunlar}
    FROM (SELECT DISTINCT bNation, bClass, bLevel, sNpcId, nExchangeIndex FROM QUEST_HELPER WHERE sEventDataIndex = ${USTALIK_GOREVI} AND nExchangeIndex > 0) h
    JOIN ITEM_EXCHANGE e ON e.nIndex = h.nExchangeIndex JOIN K_NPC n ON n.sSid = h.sNpcId ORDER BY h.bNation, h.bClass`));
  const eksik = [101, 102, 103, 104, 201, 202, 203, 204].filter((k) => !tablo[k]?.esyalar.length);
  if (eksik.length) throw new Error(`ustalık verisi eksik: ${eksik.join()}`);
  const hedef = path.join(CIKTI_DIZINI, 'web', 'oyun', 'ustalik.json');
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  fs.writeFileSync(hedef, JSON.stringify(tablo));
  console.log(`ustalik.json: ${Object.keys(tablo).length} ulus/meslek`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
