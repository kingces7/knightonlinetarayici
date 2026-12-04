/** Sunucu/ağ hataları: orijinal oyunda karşılığı olan orijinal metinle (Texts_us), olmayan Türkçe gösterilir. */
const GIRIS_HATALARI: [RegExp, string][] = [
  [/account not found/i, 'No such registered ID'], [/wrong password/i, 'Invaild Password; please try again. If you still cannot login, you may need to update your password.'], [/banned/i, 'Your account is currently blocked. Please contact customer support.'],
  [/already in the game/i, 'Log in failed. Please try again.'], [/cannot reach the bridge|bad bridge address/i, 'Connection failed.'],
  [/no answer from the server/i, 'Connection failed.'], [/refused the login|login refused|login error/i, 'There is an error in the selected server.'],
  [/no game servers/i, 'Açık oyun sunucusu yok.'], [/not found on this account/i, 'Karakter bu hesapta bulunamadı.'], [/no characters/i, 'Bu hesapta karakter yok.'],
  [/disconnected from server/i, 'Disconnected from server'], [/character selection failed/i, 'cannot select the character.'],
];
export const girisHatasi = (m: string): string => GIRIS_HATALARI.find(([k]) => k.test(m))?.[1] ?? (/[çğışöüİ]/.test(m) ? m : 'Connection failed.');
