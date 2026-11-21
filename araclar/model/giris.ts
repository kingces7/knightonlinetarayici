// Karakter seçim sahnesi (taht salonu) karakterleri: oyunun kendi seçim iskeleti + seçim animasyonları (ChrSelect/*.n3joint, *.n3anim: pre_select = tahtta oturma döngüsü, selected = kalkış)
// + ırkın çıplak parçaları (UPC_DefaultLooks.tbl). Eşleme GameProcCharacterSelect.cpp AddChr()'dan.
//   node model/giris.ts   (araclar/ klasöründen)  -> donusturulmus/web/giris/irk<ırk>_<w|r|m|p>.glb (klipler: sec_bekle, sec_kalk)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';
import { karakterGlb } from './karakterGlb.ts';

/**
 * (ırk, sınıf grubu) → [ChrSelect iskeleti, ChrSelect animasyonu] (kaynak: GameProcCharacterSelect.cpp AddChr).
 * Sınıf grubu: w savaşçı (1,5,6), r hırsız (2,7,8), m büyücü (3,9,10), p rahip (4,11,12). Aynı ırkın sınıfları arasında fark yalnız el/silah kemikleri ve (El Morad erkek) animasyondadır.
 * Bir ırkta olmayan sınıf grubu (ör. Arch Tuarek yalnız savaşçıdır) ırkın tek varyantına eşlenir.
 */
export const GRUPLAR = ['w', 'r', 'm', 'p'] as const;
const AT = 'ChrSelect/upc_ka_at_wa', RF = 'ChrSelect/upc_el_rf_wa', RM = 'ChrSelect/upc_el_rm';
export const SECIM_DOSYALARI: Record<number, Record<string, [string, string]>> = {
  1: { w: [`${AT}.n3joint`, `${AT}.n3anim`] },
  2: { r: ['ChrSelect/upc_ka_tu_rog.n3joint', `${AT}.n3anim`], p: ['ChrSelect/upc_ka_tu_pri.n3joint', `${AT}.n3anim`] },
  3: { m: ['ChrSelect/upc_ka_wt_ma.n3joint', `${AT}.n3anim`] },
  4: { p: ['ChrSelect/upc_el_rf_pri.n3joint', `${RF}.n3anim`] },
  11: { w: ['ChrSelect/upc_el_ba_wa.n3joint', 'ChrSelect/upc_el_ba_wa.n3anim'] },
  12: { w: [`${RM}_wa.n3joint`, `${RM}_wa.n3anim`], r: [`${RM}_rog.n3joint`, `${RM}_rog.n3anim`], m: [`${RM}_ma.n3joint`, `${RM}_rog.n3anim`], p: [`${RM}_pri.n3joint`, `${RM}_rog.n3anim`] },
  13: { w: [`${RF}.n3joint`, `${RF}.n3anim`], r: ['ChrSelect/upc_el_rf_rog.n3joint', `${RF}.n3anim`], m: ['ChrSelect/upc_el_rf_wiz.n3joint', `${RF}.n3anim`], p: ['ChrSelect/upc_el_rf_pri.n3joint', `${RF}.n3anim`] },
};
/** Irk ve sınıf grubuna uygun varyant (yoksa ırkın ilk varyantı). */
export const varyant = (irk: number, g: string): string => (SECIM_DOSYALARI[irk]?.[g] ? g : Object.keys(SECIM_DOSYALARI[irk] ?? { w: 0 })[0]);
const YUVALAR: (string | null)[] = ['govde', 'bacak', null, 'el', 'ayak', 'bas'];

function main(): number {
  const od = new OyunDosyalari();
  const satirlar = tbldenOku(od.oku('Data/UPC_DefaultLooks.tbl'), 'windows-1252').satirlar;
  const hedef = path.join(CIKTI_DIZINI, 'web', 'giris'); fs.mkdirSync(hedef, { recursive: true });
  for (const irkStr of Object.keys(SECIM_DOSYALARI)) {
    const irk = Number(irkStr);
    const s = satirlar.find((x) => Number(x[0]) === irk); if (!s) { console.log(`! ırk ${irk} tabloda yok`); continue; }
    const parcalar = [4, 5, 6, 7, 8, 9].map((i) => { const p = String(s[i]); if (od.var(p) || !p) return p; return p.replace(/_(face|hair).n3cpart$/i, (_, k: string) => `_${k}${k.toLowerCase() === 'face' ? '01' : '00'}.n3cpart`); });
    const etiketler = YUVALAR.map((y) => (y ? `${y}_ciplak` : null));
    for (const g of GRUPLAR) {
      const [joint, anim] = SECIM_DOSYALARI[irk][varyant(irk, g)];
      if (!od.var(joint) || !od.var(anim)) { console.log(`! ırk ${irk}/${g}: ${joint} / ${anim} yok`); continue; }
      const { glb, rapor } = karakterGlb(od, { ad: `secim${irk}${g}`, iskelet: joint, animasyon: anim, parcalar, etiketler });
      fs.writeFileSync(path.join(hedef, `irk${irk}_${g}.glb`), glb);
      if (g === 'w') console.log(`irk${irk}: ${rapor.kemik} kemik, klipler ${rapor.animasyonlar.join(',')}, ${(rapor.boyut / 1024).toFixed(0)} KB (+ sınıf grupları ${Object.keys(SECIM_DOSYALARI[irk]).join('')})`);
    }
  }
  od.kapat();
  return 0;
}
try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); }
