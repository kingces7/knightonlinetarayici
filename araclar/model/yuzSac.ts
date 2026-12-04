// Irk modellerinin yüzü ve saçı. Orijinal client kuralı (PlayerOther.cpp InitFace/InitHair): UPC_DefaultLooks adı + 2 haneli yüz/saç numarası; oyundaki karakterlerde ikisi de 1.
// Görünüm resmî 1298 client'ından alınır (kullanıcı isteği: eski saç stilleri): Myko yüz/saçları yenilemiş, Karus büyücüye (ırk 3) saç eklemiş. Numarasız upc_ka_wt_face dosyası
// yalnız yüzün alt yarısıdır (kullanılınca kafa görünmüyordu). Gövde, eller, ayaklar, iskelet ve animasyon Myko'dan kalır.
// shortcut: herkes 1 numaralı yüz/saçla çizilir; oluşturma ekranına yüz/saç seçimi eklenirse numara başına parça gerekir.
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { USKO_DIZINI } from '../ortak/yollar.ts';
import { tbldenOku } from '../tbl/tablo.ts';

const KAFA = /upc_[a-z]+_[a-z]+_(face|hair)\d*\./i;

export function irkGorunumu(myko: OyunDosyalari) {
  const eski = new OyunDosyalari(USKO_DIZINI);
  const sec = (yol: string) => (KAFA.test(yol) ? eski : myko);
  /** karakterGlb'ye verilir: yüz/saç parçaları, derileri ve dokuları 1298'den, kalan her şey Myko'dan okunur. */
  const dosyalar = { var: (y: string) => sec(y).var(y), oku: (y: string) => sec(y).oku(y) } as unknown as OyunDosyalari;
  const tablo = (od: OyunDosyalari) => tbldenOku(od.oku('Data/UPC_DefaultLooks.tbl'), 'windows-1252').satirlar;
  const m = tablo(myko), e = tablo(eski);
  const bir = (p: string) => p.replace(/(\.n3cpart)$/i, '01$1');
  /** [gövde, bacak, yüz, eller, ayaklar, saç]; boş yazı = parça yok (1298'de Karus büyücünün saçı yoktur). Irk tabloda yoksa null. */
  const parcalar = (irk: number): string[] | null => {
    const s = m.find((x) => Number(x[0]) === irk), k = e.find((x) => Number(x[0]) === irk);
    return s && k ? [String(s[4]), String(s[5]), bir(String(k[6])), String(s[7]), String(s[8]), bir(String(k[9]))] : null;
  };
  return { dosyalar, parcalar, kapat: () => eski.kapat() };
}
