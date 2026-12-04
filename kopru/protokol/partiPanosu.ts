// "Seeking party" panosu (WIZ_PARTY_BBS 0x4F). Kaynak: Myko GameServer/PartyHandler.cpp (CUser::PartyBBS, SendPartyBBSNeeded).
// İstek gövdesi `u8 tür (0 = parti arama; 2 Dungeon Defence, kullanılmıyor), u8 alt komut` ile başlar.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

export const PANO = { KAYDOL: 1, SIL: 2, UYE_ARA: 4, LISTE: 0x0b } as const;

/** Panodaki bir kayıt (sunucu liste cevabının bir satırı). */
export interface PanoKaydi {
  ad: string;
  /** Karakter sınıf kodu (101, 205…); lider kaydında 0 (yerine `arananSiniflar`). */
  sinif: number;
  seviye: number;
  /** Parti lideri üye arıyor (sunucu 3) ya da tek oyuncu parti arıyor (sunucu 2). */
  lider: boolean;
  mesaj: string;
  /** Bölge (zone) numarası. */
  bolge: number;
  uyeSayisi: number;
  /** Lider kaydında aranan sınıflar: 1 Warrior, 2 Rogue, 3 Mage, 4 Priest. */
  arananSiniflar?: number[];
}
export interface PanoListesi {
  /** 0 tabanlı. */
  sayfa: number;
  toplamSayfa: number;
  /** Sunucu sayfası: en çok 21 kayıt (sunucu 22. kaydı sayar ama yollamaz). */
  kayitlar: PanoKaydi[];
}
export interface PanoFiltresi {
  /** Sunucu typefilter: 0 hepsi, 2 tek oyuncular, 3 partiler. */
  durum: 0 | 2 | 3;
  /** 0 hepsi, 1..9 seviye aralığı (sunucu levelFilter). */
  seviye: number;
  /** 0 hepsi, yoksa bölge numarası. */
  bolge: number;
}

const istek = (altKomut: number) => new PaketYazici().u8(0).u8(altKomut);

/** Liste isteği: `u16 sayfa, u8 durum, u8 bölge, u8 seviye` (sunucunun okuma sırası). */
export function panoListeIstegi(sayfa: number, f: PanoFiltresi): Uint8Array {
  return istek(PANO.LISTE).u16(sayfa).u8(f.durum).u8(f.bolge).u8(f.seviye).baytlar();
}
/** Tek oyuncu "parti arıyorum" kaydı (var olan kaydın mesajını günceller): `u8 uzunluklu yazı`. */
export function panoKaydolIstegi(mesaj: string): Uint8Array { return istek(PANO.KAYDOL).yazi(mesaj, false).baytlar(); }
/** Parti lideri "üye arıyorum": `u16 sınıf bitleri (1 Warrior, 2 Rogue, 4 Mage, 8 Priest), u16 sayfa, u16 uzunluklu yazı`. */
export function panoUyeAraIstegi(siniflar: number[], mesaj: string): Uint8Array {
  return istek(PANO.UYE_ARA).u16(siniflar.reduce((b, s) => b | (1 << (s - 1)), 0)).u16(0).yazi(mesaj).baytlar();
}
/** Kaydı sil (tek oyuncu ve lider aynı komut); sunucu cevapta ilk sayfayı yollar. */
export function panoCikIstegi(): Uint8Array { return istek(PANO.SIL).baytlar(); }

/**
 * Liste cevabı: `u8 0, u8 0x0B, u8 1, u16 sayfa, u16 adet, kayıtlar…, [dolgu], u16 sayfa, i32 toplam sayfa`.
 * Kayıt: `u8 ulus, u8 0, yazı(2) ad, u16 sınıf, u16 0, u16 seviye, u8 tür (3 lider, 2 tek), yazı(1) mesaj, u8 bölge, u8 üye sayısı`.
 * Diğer paketler (kaydol/üye ara onayları, Dungeon Defence) için null: sunucu her işlemde listeyi ayrıca yollar.
 */
export function panoListesi(govde: Uint8Array): PanoListesi | null {
  if (govde.length < 13 || govde[0] !== 0 || govde[1] !== PANO.LISTE || govde[2] !== 1) return null;
  const o = new PaketOkuyucu(govde.subarray(3, govde.length - 6));
  const sayfa = o.u16(), adet = o.u16();
  const kayitlar: PanoKaydi[] = [];
  // kayıtlardan sonra dolgu gelebilir; adet 22 iken sunucu 21 kayıt yazar: ikisi de sınırdır
  for (let i = 0; i < adet && o.kalan > 0; i++) {
    o.u8(); o.u8();
    const ad = o.yazi(), sinif = o.u16(); o.u16();
    const seviye = o.u16(), lider = o.u8() === 3, mesaj = o.yazi(false), bolge = o.u8(), uyeSayisi = o.u8();
    kayitlar.push({ ad, sinif: lider ? 0 : sinif, seviye, lider, mesaj, bolge, uyeSayisi, ...(lider ? { arananSiniflar: [1, 2, 3, 4].filter((s) => sinif & (1 << (s - 1))) } : {}) });
  }
  return { sayfa, toplamSayfa: new PaketOkuyucu(govde.subarray(govde.length - 4)).u16(), kayitlar };
}
