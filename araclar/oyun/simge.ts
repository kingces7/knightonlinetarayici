// Sekme simgesi (favicon): resmî USKO 1298 Launcher.exe içindeki orijinal simge (16 ve 32 px) → donusturulmus/web/favicon.ico.
// Tarayıcı /favicon.ico adresini kendiliğinden ister; dosya yoksa her açılışta 404 yazardı.
//   npm run simge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CIKTI_DIZINI, USKO_DIZINI } from '../ortak/yollar.ts';

export const KAYNAK = path.join(USKO_DIZINI, 'Launcher.exe');

/** Windows .exe (PE) kaynaklarındaki ilk simge grubunu .ico dosyasına çevirir. */
export function exeSimgesi(b: Buffer): Buffer {
  const pe = b.readUInt32LE(0x3c), bolumSayisi = b.readUInt16LE(pe + 6), secmeliBoy = b.readUInt16LE(pe + 20);
  const dizinler = pe + 24 + (b.readUInt16LE(pe + 24) === 0x20b ? 112 : 96);
  const konum = (rva: number): number => {
    for (let i = 0; i < bolumSayisi; i++) {
      const o = pe + 24 + secmeliBoy + i * 40, va = b.readUInt32LE(o + 12);
      if (rva >= va && rva < va + Math.max(b.readUInt32LE(o + 8), b.readUInt32LE(o + 16))) return b.readUInt32LE(o + 20) + rva - va;
    }
    throw new Error('adres hiçbir bölümde değil');
  };
  const kok = konum(b.readUInt32LE(dizinler + 16)); // 3. veri dizini: kaynaklar
  const girisler = (p: number) => { const o = kok + (p & 0x7fffffff); return Array.from({ length: b.readUInt16LE(o + 12) + b.readUInt16LE(o + 14) }, (_, i) => ({ ad: b.readUInt32LE(o + 16 + i * 8), p: b.readUInt32LE(o + 20 + i * 8) })); };
  const veri = (p: number): Buffer => {
    while (p & 0x80000000) p = girisler(p)[0].p; // alt dizinler: ad → dil → veri
    const o = konum(b.readUInt32LE(kok + p));
    return b.subarray(o, o + b.readUInt32LE(kok + p + 4));
  };
  const tur = (no: number) => { const g = girisler(0).find((x) => x.ad === no); if (!g) throw new Error(`kaynak türü yok: ${no}`); return girisler(g.p); };
  const resimler = new Map(tur(3).map((g) => [g.ad, veri(g.p)])); // RT_ICON
  const grup = veri(tur(14)[0].p); // RT_GROUP_ICON
  const ogeler = Array.from({ length: grup.readUInt16LE(4) }, (_, i) => { const o = 6 + i * 14; return { bas: grup.subarray(o, o + 8), resim: resimler.get(grup.readUInt16LE(o + 12))! }; });
  const bas = Buffer.alloc(6 + 16 * ogeler.length);
  bas.writeUInt16LE(1, 2); bas.writeUInt16LE(ogeler.length, 4);
  let yer = bas.length;
  ogeler.forEach((x, i) => { const o = 6 + 16 * i; x.bas.copy(bas, o); bas.writeUInt32LE(x.resim.length, o + 8); bas.writeUInt32LE(yer, o + 12); yer += x.resim.length; });
  return Buffer.concat([bas, ...ogeler.map((x) => x.resim)]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(KAYNAK)) console.log(`sekme simgesi atlandı: ${KAYNAK} yok (KE_USKO_DIZINI)`);
  else {
    const hedef = path.join(CIKTI_DIZINI, 'web');
    fs.mkdirSync(hedef, { recursive: true });
    fs.writeFileSync(path.join(hedef, 'favicon.ico'), exeSimgesi(fs.readFileSync(KAYNAK)));
    console.log(`sekme simgesi -> ${hedef}/favicon.ico`);
  }
}
