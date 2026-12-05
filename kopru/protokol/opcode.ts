// Opcode sabitleri (kaynak: LILITH_Game-Server/shared/packets.h ve LogInServer/LoginSession.h; docs/protokol.md).
// Yalnızca Aşama 4'te (giriş → karakter seçimi → oyuna giriş) kullanılanlar. Aşama 5'te eklenecek.

/** Login server (port 15100). */
export const LS = {
  SURUM: 0x01,
  INDIRME_BILGISI: 0x02,
  LAUNCHER_PING: 0x03,
  SIFRELEME: 0xf2,
  GIRIS: 0xf3,
  SUNUCU_LISTESI: 0xf5,
  HABER: 0xf6,
} as const;

/** Oyun sunucusu (port 15001). */
export const WIZ = {
  GIRIS: 0x01,
  YENI_KARAKTER: 0x02,
  KARAKTER_SIL: 0x03,
  KARAKTER_SEC: 0x04,
  ULUS_SEC: 0x05,
  HAREKET: 0x06,
  KULLANICI_GIRIS_CIKIS: 0x07,
  /** Sunucu → client (WIZ_USERLOOK_CHANGE): bölgedeki bir oyuncunun giyili yuvası değişti (paketler.ts gorunumDegisti). */
  GORUNUM_DEGISTI: 0x2d,
  NPC_GIRIS_CIKIS: 0x0a,
  /** client → sunucu: NPC'ye tıklandı (0x20). */
  NPC_OLAYI: 0x20,
  /** Diyalog menüsü: sunucu → client konuşma + düğmeler, client → sunucu seçilen düğme (0x55). */
  SECIM_MESAJI: 0x55,
  /** Görev paketleri (0x64): sunucu → client alt tür 1 görev listesi, 2 görev durumu, 7 NPC konuşması; client → sunucu alt tür 3 görevi/menü satırını seç. */
  GOREV: 0x64,
  /** Öldürme/yardım bildirimi (0xC8): sunucu, oyuncu PK bölgesinde bir oyuncuyu öldürünce yollar. */
  OLDURME: 0xc8,
  /** Skill puanı dağıtımı (0x32): client → sunucu `u8 ağaç (5–8)`; sunucu yalnız BAŞARISIZLIKTA `u8 ağaç, u8 mevcut puan` yollar. */
  SKILL_PUANI: 0x32,
  /** Sınıf değişimi/terfi (0x34): alt tür 6 = herkese "kimlik yeni sınıfa geçti". */
  SINIF_DEGISTI: 0x34,
  NPC_HAREKET: 0x0b,
  SALDIRI: 0x08,
  /** Karakterin yönü, iki yönde (0x09): `hareket.ts` donusIstegi / donusPaketi. */
  DONUS: 0x09,
  SOHBET: 0x10,
  SOHBET_HEDEFI: 0x35,
  ESYA_ALIM_SATIM: 0x21,
  STAT_DEGISTI: 0x28,
  DURUM_DEGISTI: 0x29,
  /** Sunucu → client (WIZ_STEALTH): `u8 açık, u16 yarıçap` — Cat's/Lupine Eyes: yarıçaptaki gizli oyuncular görünür. */
  GIZLENME_GORME: 0x60,
  /** Takas (0x30): client ↔ sunucu, alt komutlar komut.ts. */
  TAKAS: 0x30,
  /** Client → sunucu: karakteri kaydet (WIZ_DATASAVE, gövdesiz). */
  KAYDET: 0x37,
  /** Client → sunucu: şehre dön (WIZ_HOME, gövdesiz); sunucu kuralı uygun bulursa ISINLA ile cevaplar. */
  SEHRE_DON: 0x48,
  BANKA: 0x45,
  KUTU_AC: 0x24,
  ESYA_AL: 0x26,
  ESYA_TASI: 0x1f,
  /** Sunucu → bölge: oyuncunun üstünde skill efekti (Boldness; CUser::ShowEffect: u16 oyuncu, u32 skill). */
  EFEKT: 0x6c,
  /** Sunucu → client: klan pelerini değişti (yalnız değiştiren lidere; üyelere WIZ_KNIGHTS_PROCESS alt 36). */
  PELERIN: 0x70,
  ESYA_SIL: 0x3f,
  ESYA_ADEDI: 0x3d,
  /** Sunucu → client: eşyanın dayanıklılığı değişti (u8 yuva: 0-13 giyili, 14+ çanta; u16 dayanıklılık). */
  DAYANIM: 0x38,
  /** Client → sunucu: eşya tamir isteği; cevap ESYA_TAMIR_SONUCU. */
  ESYA_TAMIR: 0x3b,
  /** Sunucu → client: premium durumu (kişisel ve klan). */
  PREMIUM: 0x71,
  PARTI: 0x2f,
  /** Sunucu → client (Myko): parti üyesinin canı, adıyla (parti.ts partiCanYazisi). */
  PARTI_CAN_YAZISI: 0xe8,
  /** "Seeking party" panosu (0x4F, partiPanosu.ts). */
  PARTI_PANOSU: 0x4f,
  BECERI: 0x31,
  MANA_DEGISTI: 0x18,
  OLUM: 0x11,
  YENIDEN_DOGUS: 0x12,
  /** Aynı bölgede ışınlanma (WIZ_WARP 0x1E, sunucu → client: u16 x, u16 z ×10). Sunucu Warp(): Home() (hareket denetimi), GM ışınlaması, Lua. */
  ISINLA: 0x1e,
  /** Bölge değişimi (0x27): alt komut 1 yükleniyor, 2 yüklendi, 3 ışınlanma (sunucu → client: bölge, x, z). */
  BOLGE_DEGISIMI: 0x27,
  /** Örs (eşya yükseltme, yukseltme.ts). */
  ESYA_YUKSELT: 0x5b,
  /** Sunucu → client: sunucu çapında duyuru (WIZ_LOGOSSHOUT); yükseltme duyurusu yukseltme.ts. */
  LOGOS: 0x7d,
  /** Harita nesnesi olayı (0x33): kapı/kolu/ışınlanma kapısı kullanma. */
  NESNE_OLAYI: 0x33,
  /** Işınlanma listesi (0x4B): sunucu → client kapı listesi (alt 1) / sonuç (alt 2); client → sunucu seçim. */
  ISINLANMA_LISTESI: 0x4b,
  CAN_DEGISTI: 0x17,
  DENEYIM_DEGISTI: 0x1a,
  SEVIYE_DEGISTI: 0x1b,
  HEDEF_CAN: 0x22,
  ESYA_DUSTU: 0x23,
  ALTIN_DEGISTI: 0x4a,
  /** National Point değişimi (WIZ_LOYALTY_CHANGE). */
  ULUS_PUANI: 0x2a,
  AGIRLIK_DEGISTI: 0x54,
  KULLANICI_LISTESI: 0x16,
  NPC_LISTESI: 0x1d,
  /** Sunucu → client: bölgedeki NPC kimlik listesi (0x1C); client bilmediklerini NPC_LISTESI (0x1D) ile ister. */
  NPC_BOLGESI: 0x1c,
  /** Sunucu → client: bölge değişimi (0x15: alt komut 0 başla, 1 kullanıcı kimlikleri, 2 bitti); client bilmediklerini KULLANICI_LISTESI (0x16) ile ister. */
  KULLANICI_BOLGESI: 0x15,
  TUM_KARAKTER_BILGISI: 0x0c,
  OYUN_BASLAT: 0x0d,
  BENIM_BILGIM: 0x0e,
  SAAT: 0x13,
  HAVA: 0x14,
  SURUM_KONTROL: 0x2b,
  SIKISTIRILMIS: 0x42,
  /** Sunucu → client: duyurular, bölge kuralları/durumlar, etkinlik bildirimi (duyuru.ts). */
  DUYURU: 0x2e,
  BOLGE_YETENEGI: 0x5e,
  ETKINLIK: 0x5f,
  /** Karşılama mesajı (WIZ_NOTICE_SEND): giriş sırasında okunur (client/src/ag/sunucu.ts). */
  KARSILAMA: 0xc4,
  ARAZI_ETKILERI: 0x83,
  /** Dost listesi (0x49, dost.ts). */
  DOST: 0x49,
  /** Klan işlemleri (klan.ts: yalnız kurma). */
  KLAN: 0x3c,
  /** Alışveriş merkezi (0x6A): alt 6 mektup (mektup.ts). */
  ALISVERIS_MERKEZI: 0x6a,
  /** Satıcı pazarı (pazar.ts). */
  PAZAR: 0x68,
  PAZAR_GIRIS_CIKIS: 0x69,
  /** KnightEmpire: "Traveller" eşya değişimi (degisim.ts). */
  DEGISIM: 0xf1,
  /** Görev (yetki) değişimi: liderlik devri. */
  YETKI: 0x58,
  OZEL_XSAFE: 0xe9,
  /** Girişte bir kez gelen boş paket ve başarım sistemi: bilerek yok sayılır (docs/protokol.md). */
  HIKAYE: 0x81,
  BASARIM: 0x99,
} as const;

/** Giriş sonucu kodları (`LS.GIRIS` cevabı). */
export const GIRIS_SONUCU = {
  BASARILI: 0x01,
  HESAP_YOK: 0x02,
  SIFRE_YANLIS: 0x03,
  YASAKLI: 0x04,
  OYUNDA: 0x05,
  HATA: 0x06,
  SOZLESME: 0x0f,
  OTP: 0x10,
  BASARISIZ: 0xff,
} as const;

/** Köprünün WebSocket kapanış kodu: bu IP'den izin verilenden çok oyun oturumu. Kapanış nedeni sınır sayısıdır (kopru/src/ipSiniri.ts). */
export const KOPRU_KAPANIS_IP_SINIRI = 4001;
