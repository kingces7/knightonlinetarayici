// Eşya adı/açıklamasında Türkçe metin var mı? Oyun içeriği İngilizce olmalı; üretim sonrası tarama ve test bunu kullanır.
// Türkçe harfler ve İngilizcede bulunmayan Türkçe sözcük/ekler aranır (asıl metinler çoğunlukla Türkçe harfsiz yazılmış).
const SOZCUK = /\b(icin|adet|gereklidir|olan|bir|bu|ile|veya|ve|tum|butun|sonra|sadece|adli|bulunan|orjinal|birini|harften|birlikte|gider|saglar|artirir|toplayip|toplar|itemden|itemler\w*|kullan\w*|kapat\w*|acik\w*|acmaz|ciksin|clandakiler|oyundan|islemi|yapicakdir|kordinat|mesafesi|metredir|satin|satilmaktadir|kirdir\w*|kirabil\w*|takarak|halidir|droplarindan|gunluk|saatlik|dakika|\w+(abilirsiniz|ebilirsiniz|maktadir|mektedir)|npc'?s?i?n?(den|de|e))\b/;

// İngilizce kısaltmalar ("you've", "I've") "ve" sözcüğü sanılmasın diye kesme işaretli ekler atılır.
const sade = (a: string): string => a.toLowerCase().replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı|İ|i̇/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/\b(you|i|we|they|should|would|could|who)['’]ve\b/g, '$1');

/** Eşleşen ilk Türkçe iz (yoksa null). */
export function turkceIz(metin: string): string | null {
  const harf = metin.match(/[ÇçĞğİıŞşÖöÜü]/);
  if (harf) return harf[0];
  const s = sade(metin);
  return (s.match(SOZCUK) ?? s.match(/maradon|moradon'da|hemes'te/))?.[0] ?? null;
}
