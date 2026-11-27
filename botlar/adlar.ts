// Oyuncu adı gibi duran, çeşitli ve benzersiz karakter/hesap adları üretir (bot olduğu anlaşılmasın).
// Kurallar (kaynakta doğrulandı):
//  - Sunucu: ad boş olamaz, en çok 20 bayt (GameServer CharacterSelectionHandler.cpp NewCharToAgent, MAX_ID_SIZE 20).
//  - Veritabanı CREATE_NEW_CHAR → dbo.IsValidCharacters: yalnız İngilizce harf, rakam, ':' ve '_' (Türkçe harf yok).
//  - Bizim client (kopru/protokol/olustur.ts karakterDenetle): 4–20 harf/rakam/_. Biz yalnız harf+rakam, 4–16 kullanırız.
//  - Hesap adı: ACCOUNT_LOGIN en çok 20 bayt.
// Adlarda "bot" geçmez; GM/admin çağrışımı yapan ad üretilmez.

export type Cinsiyet = 'e' | 'k' | 'n'; // erkek, kadın, nötr

/** Tekrarlanabilir rastgele sayı (testler için); `Math.random` yerine geçer. */
export type Rastgele = () => number;
export function tohumluRastgele(tohum: number): Rastgele {
  let s = tohum >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 0x100000000; };
}
const sec = <T>(r: Rastgele, l: readonly T[]): T => l[Math.floor(r() * l.length)];

// Türk oyuncu adları ve sözcükleri (Türkçe harfsiz yazım: KO adları yalnız ASCII kabul eder)
const ERKEK = ['Emre', 'Burak', 'Kaan', 'Mert', 'Efe', 'Berk', 'Arda', 'Cagan', 'Batur', 'Tolga', 'Kerem', 'Onur', 'Baran', 'Koray', 'Serkan', 'Volkan', 'Tayfun', 'Umut', 'Alper', 'Oguz', 'Selim', 'Hakan', 'Melih', 'Furkan', 'Yigit', 'Kemal', 'Cem', 'Taner', 'Ilker', 'Sarp', 'Doruk', 'Egemen', 'Bora', 'Utku', 'Anil', 'Ozan', 'Erdem', 'Mirac', 'Tugra', 'Eymen'] as const;
const KADIN = ['Selin', 'Defne', 'Ece', 'Asena', 'Tugce', 'Ilgin', 'Yaren', 'Ceren', 'Melis', 'Irem', 'Damla', 'Buse', 'Ezgi', 'Gizem', 'Nehir', 'Elif', 'Zeynep', 'Aylin', 'Sila', 'Derya', 'Pelin', 'Esra', 'Merve', 'Beren', 'Duru', 'Lara', 'Naz', 'Tuana', 'Azra', 'Ebru'] as const;
const NOTR_TR = ['Bozkurt', 'Kartal', 'Ruzgar', 'Demir', 'Simsek', 'Firtina', 'Yildiz', 'Kurt', 'Atmaca', 'Sahin', 'Doga', 'Deniz', 'Ates', 'Kaya', 'Tufan', 'Bulut', 'Ayaz', 'Toprak', 'Yaman', 'Efsane', 'Gece', 'Kasirga', 'Pars', 'Alaz'] as const;
const ON_EK_TR = ['Kara', 'Deli', 'Asil', 'Sessiz', 'Yalniz', 'Gok', 'Ak', 'Demir', 'Kizil', 'Gece', 'Son', 'Ulu'] as const;
// Fantastik heceler (yabancı oyuncu adı havası)
const HECE_BAS = ['Kael', 'Dra', 'Vor', 'Zan', 'Mor', 'Thal', 'Eld', 'Ryn', 'Ser', 'Lu', 'Kar', 'Ar', 'Bel', 'Cyr', 'Fen', 'Gal', 'Hel', 'Ith', 'Jor', 'Lor', 'Mal', 'Nar', 'Or', 'Quel', 'Sar', 'Tor', 'Ul', 'Val', 'Xar', 'Zor', 'Aer', 'Bra', 'Kor', 'Vel'] as const;
const HECE_ORTA = ['', '', '', 'a', 'e', 'i', 'o', 'ra', 'ri', 'an', 'el', 'or'] as const;
const HECE_SON_E = ['thar', 'ion', 'dor', 'rak', 'gar', 'mir', 'ren', 'vok', 'nus', 'dan', 'ros', 'mus', 'gorn', 'eth', 'rin', 'zul'] as const;
const HECE_SON_K = ['wyn', 'iel', 'ra', 'lis', 'ssa', 'na', 'ria', 'enne', 'ith', 'lyn', 'mira', 'eya'] as const;
// Oyuncu etiketi parçaları
const ETIKET = ['Dark', 'Shadow', 'Night', 'Ice', 'Fire', 'Blade', 'Storm', 'Wolf', 'Ghost', 'Venom', 'Rage', 'Silent', 'Mystic', 'Hunter', 'Hard', 'Crazy', 'Lone', 'Iron', 'Frost', 'Blood', 'Soul', 'Sky', 'Moon', 'Sun'] as const;
const ETIKET_K = ['Queen', 'Angel', 'Lady', 'Rose', 'Star', 'Moon'] as const;
const PLAKA = ['01', '06', '07', '16', '21', '27', '33', '34', '35', '41', '42', '55', '61', '63', '06', '34', '35'] as const;

/** Adda olmaması gereken parçalar (küçük harfle aranır). */
const YASAK = ['bot', 'gm', 'admin', 'test', 'npc', 'sysop', 'kotest', 'odin', 'ptah', 'nuwa', 'ogun', 'varuna', 'tangaroa', 'amaterasu', 'pachamama', 'kingces'];

export function adUygunMu(ad: string): boolean {
  if (!/^[A-Za-z0-9]{4,16}$/.test(ad)) return false;
  if (!/^[A-Za-z]/.test(ad)) return false;
  const k = ad.toLowerCase();
  return !YASAK.some((y) => k.includes(y));
}

export function hesapUygunMu(h: string): boolean {
  return /^[a-z][a-z0-9]{3,19}$/.test(h) && !YASAK.some((y) => h.includes(y));
}

/** Tek bir aday ad üretir; `cinsiyet` ırka uygun ad seçmek içindir (Human Female / Puri Tuarek kadın). */
export function adAdayi(r: Rastgele, cinsiyet: Cinsiyet): string {
  const kadin = cinsiyet === 'k', erkek = cinsiyet === 'e';
  const kisi = () => (kadin ? sec(r, KADIN) : erkek ? sec(r, ERKEK) : sec(r, r() < 0.5 ? ERKEK : KADIN));
  const stil = r();
  if (stil < 0.22) { // fantastik: Kaelthar, Lumira
    return sec(r, HECE_BAS) + sec(r, HECE_ORTA) + sec(r, kadin ? HECE_SON_K : erkek ? HECE_SON_E : (r() < 0.5 ? HECE_SON_E : HECE_SON_K));
  }
  if (stil < 0.40) { // Türk adı + plaka / yıl: Emre34, Selin07
    return kisi() + (r() < 0.75 ? sec(r, PLAKA) : String(1985 + Math.floor(r() * 22)));
  }
  if (stil < 0.55) { // önek + söz/ad: KaraKartal, DeliMelih
    return sec(r, ON_EK_TR) + (r() < 0.6 ? sec(r, NOTR_TR) : kisi());
  }
  if (stil < 0.70) { // etiket + etiket / etiket + ad: ShadowWolf, DarkEmre, IceQueen
    if (kadin && r() < 0.5) return sec(r, ETIKET) + sec(r, ETIKET_K);
    return sec(r, ETIKET) + (r() < 0.5 ? sec(r, ETIKET) : kisi());
  }
  if (stil < 0.80) { // xAdx, xXAdXx tarzı
    const ic = r() < 0.5 ? kisi() : sec(r, NOTR_TR);
    return r() < 0.6 ? `x${ic}x` : `X${ic}${sec(r, ['X', 'x', 'TR', 'Pk'] as const)}`;
  }
  if (stil < 0.90) { // sözcük + Pk/TR/Kng: KurtPk, EfsaneTR
    return sec(r, NOTR_TR) + sec(r, ['Pk', 'TR', 'Han', 'Bey', 'Can', 'Kng', 'Lord', '1', '7'] as const);
  }
  // sade ad, bazen harf tekrarı: Melihh, Asenaa
  const a = kisi();
  return r() < 0.5 ? a + a.slice(-1) : a;
}

/**
 * Benzersiz ad üretir. `dolu`: kullanılmış adlar (küçük harf; mevcut USERDATA/TB_USER/CBot adları ve bu çalıştırmada üretilenler).
 * Üretilen ad `dolu`'ya eklenir.
 */
export function benzersizAd(r: Rastgele, cinsiyet: Cinsiyet, dolu: Set<string>): string {
  for (let i = 0; i < 500; i++) {
    const a = adAdayi(r, cinsiyet);
    if (adUygunMu(a) && !dolu.has(a.toLowerCase())) { dolu.add(a.toLowerCase()); return a; }
  }
  throw new Error('Benzersiz ad üretilemedi (500 deneme)');
}

/** Hesap adı: oyuncuların çoğu karakter adından farklı, küçük harfli hesap adı kullanır (ör. "kartal1987", "melis_34" değil: '_' yok). */
export function benzersizHesap(r: Rastgele, karakter: string, dolu: Set<string>): string {
  const kok = karakter.replace(/[^A-Za-z]/g, '').toLowerCase().slice(0, 12) || 'oyuncu';
  for (let i = 0; i < 500; i++) {
    const ek = r() < 0.5 ? String(10 + Math.floor(r() * 90)) : String(1980 + Math.floor(r() * 27));
    const h = r() < 0.15 ? sec(r, ['the', 'mr', 'my', 'iam'] as const) + kok + ek : kok + ek;
    if (hesapUygunMu(h) && !dolu.has(h)) { dolu.add(h); return h; }
  }
  throw new Error('Benzersiz hesap adı üretilemedi');
}

/** Güçlü rastgele şifre (yalnız harf+rakam: SQL'e ve pakete güvenle girer; ACCOUNT_LOGIN en çok 28 bayt). */
export function sifreUret(uzunluk: number, rastgeleTamsayi: (n: number) => number): string {
  const k = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < uzunluk; i++) s += k[rastgeleTamsayi(k.length)];
  return s;
}
