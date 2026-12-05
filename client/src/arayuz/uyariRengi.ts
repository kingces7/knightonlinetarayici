// Information penceresinde uyarı iletilerinin rengi. Kaynak: orijinal istemcinin MsgOutput renkleri (OpenKO WarFare):
// reddetme ve "yapamazsın" iletileri 0xffff3b3b; NPC çok uzaktaysa 0xffff8080; HP yetersizken şehre dönüş ve tamir parası yetmezse 0xffff00ff.
// shortcut: iletiler yazısından tanınır (çağrı yerlerine tek tek tür verilmedi); yeni bir uyarı bu kalıplara uymuyorsa buraya eklenir.

const OZEL: [RegExp, string][] = [
  [/too far away from the NPC/, '#ff8080'], // IDS_ERR_REQUEST_NPC_EVENT_SO_FAR
  [/HP is less than 50%|money for the repair/, '#ff00ff'], // IDS_ERR_GOTO_TOWN_OUT_OF_HP, IDS_REPAIR_LACK_GOLD
];
const UYARI = new RegExp([
  // orijinal İngilizce iletiler
  "cannot|can't|couldn't|not enough|don't have|do not have|failed|\\bis full\\b|too many|did not select|does not match|you need |not in the clan|do not have the authority|there is no |there are no |no target|no remaining|more training|can save every|not available|is only allowed|not a same|already using|not fit to|^required (level|skill point)",
  // bizim Türkçe iletiler
  'amazsın|emezsin|amadı|emedi|amıyor|emiyor|ılamaz|ilemez|ulamaz|ülemez|konamaz|konmaz|gerekiyor|yaklaşmalı|bağlı olmalı|bağlı ol\\b|^Önce |zaten|yetmiyor|yetersiz|\\sdolu\\.|en çok|arasında olmalı|başarısız|reddedildi|kapalı\\.|Sersemledin|Biraz bekle|bekleniyor|ihtiyacı yok|değilsin|hazır değil|henüz hazır|henüz yok|henüz client|oyunda değil|\\syok(?=[.):]|$)|Geçersiz|fiyatını yaz|yalnız .* konabilir',
].join('|'), 'i');

/** Uyarı sayılan iletinin orijinal rengi; uyarı değilse null. */
export function uyariRengi(metin: string): string | null {
  if (metin.includes('etkinliği başlıyor')) return null; // duyuru: sonunda "henüz katılınamıyor" geçse de uyarı değil
  return OZEL.find(([r]) => r.test(metin))?.[1] ?? (UYARI.test(metin) ? '#ff3b3b' : null);
}
