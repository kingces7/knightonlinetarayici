/** Sunucu/ağ hata iletilerinin Türkçesi (ag/sunucu.ts iletileri İngilizce). Zaten Türkçe olan ileti aynen geçer. */
const GIRIS_HATALARI: [RegExp, string][] = [
  [/account not found/i, 'Hesap bulunamadı.'], [/wrong password/i, 'Şifre yanlış.'], [/banned/i, 'Bu hesap yasaklanmış.'],
  [/already in the game/i, 'Bu hesap şu anda oyunda. Biraz sonra yeniden dene.'], [/cannot reach the bridge|bad bridge address/i, 'Sunucuya ulaşılamıyor.'],
  [/no answer from the server/i, 'Sunucu cevap vermiyor.'], [/refused the login|login refused|login error/i, 'Sunucu girişi reddetti.'],
  [/no game servers/i, 'Açık oyun sunucusu yok.'], [/not found on this account/i, 'Karakter bu hesapta bulunamadı.'], [/no characters/i, 'Bu hesapta karakter yok.'],
  [/character selection failed/i, 'Karakter seçilemedi.'],
];
export const girisHatasi = (m: string): string => GIRIS_HATALARI.find(([k]) => k.test(m))?.[1] ?? (/[çğışöüİ]/.test(m) ? m : 'Bağlantı kurulamadı.');
