// Ustalık (seviye 60, Master sekmesi) şartları: Mastermind penceresi ve skill penceresindeki kilitli pano (ross).
//   npm run ustalik  -> donusturulmus/web/oyun/ustalik.json   (belge: docs/bilgi/ustalik.md)
// { "<ulus*100 + meslek>": { seviye, npc, esyalar: [{ no, adet }], para } }   ulus 1 Karus, 2 El Morad; meslek 1 savaşçı, 2 rogue, 3 büyücü, 4 rahip
// Tek kaynak sunucunun çalıştırdığı betik (sunucu/lua/29991_Mastermind.lua): ekranda görünen = sunucunun istediği.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';

export const MASTERMIND_BETIGI = path.join(DEPO_KOKU, 'araclar', 'sunucu', 'lua', '29991_Mastermind.lua');

export interface Ustalik { seviye: number; npc: string; esyalar: { no: number; adet: number }[]; para: number }

/** Betikteki SEVIYE ve ISTENEN satırlarından; iki ulus aynı eşyaları ister. `para` hep 0: Coin istenmiyor, alan pencereyle ortak biçimde kalıyor. */
export function ustalikTablosu(lua: string): Record<string, Ustalik> {
  const sayi = (ad: string): number => {
    const m = lua.match(new RegExp(`^local ${ad} = (\\d+);`, 'm'));
    if (!m) throw new Error(`betikte ${ad} bulunamadı`);
    return Number(m[1]);
  };
  const seviye = sayi('SEVIYE'), sonuc: Record<string, Ustalik> = {};
  for (const [, sinif, liste] of lua.matchAll(/^\s*\[(\d+)\] = \{(.*)\},/gm)) {
    const meslek = (Number(sinif) - 3) / 2; // ilk terfi 5/7/9/11 -> 1/2/3/4
    const esyalar = [...liste.matchAll(/\{(\d+),(\d+)\}/g)].map(([, no, adet]) => ({ no: Number(no), adet: Number(adet) }));
    for (const ulus of [1, 2]) sonuc[ulus * 100 + meslek] = { seviye, npc: 'Mastermind', esyalar, para: 0 };
  }
  const eksik = [101, 102, 103, 104, 201, 202, 203, 204].filter((k) => !sonuc[k]?.esyalar.length);
  if (eksik.length) throw new Error(`ustalık verisi eksik: ${eksik.join()}`);
  return sonuc;
}

function main(): void {
  const tablo = ustalikTablosu(fs.readFileSync(MASTERMIND_BETIGI, 'utf8'));
  const hedef = path.join(CIKTI_DIZINI, 'web', 'oyun', 'ustalik.json');
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  fs.writeFileSync(hedef, JSON.stringify(tablo));
  console.log(`ustalik.json: ${Object.keys(tablo).length} ulus/meslek`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
