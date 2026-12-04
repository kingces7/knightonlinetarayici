// Mağaza fiyat denetimi: client'ın gösterdiği/denetlediği fiyat = sunucunun tahsil ettiği fiyat mı?
//   npm run magaza-fiyat   (önce: npm run magaza ; npm run esya-ek)   Uyuşmayan varsa çıkış kodu 1.
// Sunucu (NPCHandler.cpp ItemTrade): alış = ITEM.BuyPrice × adet (Moradon/Delos'ta ± tarife; Luferson/El Morad'da kral vergisi 0), satış = BuyPrice / 6 (SellNpcPrice/tam fiyat bayrağı varsa o).
// Orijinal client (UIImageTooltipDlg): alış = tablo fiyatı × Item_Ext çarpanı, satış = alış / 6 (en az 1). Veritabanı bu formülle birebir (+N çarpanı 2, 3, 4…).
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { sqlSorgu } from '../tarama/sql.ts';

const GM_GRUBU = 999000; // GM Market: GM için ücretsiz, fiyat denetimi anlamsız
function main(): number {
  const web = path.join(CIKTI_DIZINI, 'web');
  const mag = JSON.parse(fs.readFileSync(path.join(web, 'magaza', 'magaza.json'), 'utf8')) as { esyalar: Record<string, { fiyat: number }> };
  const { deger = {}, fiyat = {} } = JSON.parse(fs.readFileSync(path.join(web, 'esya', 'ek.json'), 'utf8')) as { deger?: Record<string, number[]>; fiyat?: Record<string, number> };
  const fiyatlar = new Map(sqlSorgu('SELECT Num, BuyPrice FROM ITEM WHERE Num IS NOT NULL').map((r) => [Number(r[0]), Number(r[1])]));
  const sutun = Array.from({ length: 24 }, (_, i) => `Item${i + 1}`).join(',');
  let toplam = 0, uyusmaz = 0, istemcideYok = 0, sunucudaYok = 0; const ornek: string[] = [];
  for (const satir of sqlSorgu(`SELECT iSellingGroup, ${sutun} FROM ITEM_SELLTABLE`)) {
    const grup = Number(satir[0]); if (grup === GM_GRUBU) continue;
    for (const h of satir.slice(1)) {
      const no = Number(h); if (!no) continue; toplam++;
      const sunucu = fiyatlar.get(no), m = mag.esyalar[String(no)];
      if (sunucu === undefined) { sunucudaYok++; continue; }
      if (!m) { istemcideYok++; continue; } // grup hiçbir NPC'de yoksa client'a hiç yazılmaz (magaza-disa-aktar.ps1)
      const istemci = fiyat[String(no)] ?? deger[String(no)]?.[9] ?? m.fiyat; // client ipucu: esyaDegeriUygula ek.json fiyatını üstüne yazar
      if (istemci !== sunucu) { uyusmaz++; if (ornek.length < 10) ornek.push(`grup ${grup} eşya ${no}: client ${istemci}, sunucu ${sunucu}`); }
    }
  }
  console.log(`${toplam} mağaza eşyası (GM Market hariç): fiyat uyuşmayan ${uyusmaz}, client dosyasında olmayan (NPC'siz grup) ${istemcideYok}, sunucu ITEM'inde olmayan ${sunucudaYok}`);
  for (const o of ornek) console.log('  ' + o);
  return uyusmaz > 0 ? 1 : 0;
}
if (process.argv[1]?.endsWith('magaza-fiyat-dogrula.ts')) { try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); } }
