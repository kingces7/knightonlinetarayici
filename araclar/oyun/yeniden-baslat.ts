// Oyun sunucusunu oyuncuların ilerlemesini kaybetmeden yeniden başlatma sırası (client/vite.uygula.ts kullanır).
// Sunucu doğrudan kapatılırsa son kayıttan (10 dk) sonrası gider; bu yüzden önce botlar durdurulur, oyuncular köprüden düşürülür
// ve çevrimiçi listesi boşalana kadar beklenir (sunucu o satırı karakteri kaydettikten SONRA siler).

export interface Adimlar {
  oyundakiler: () => Promise<string[]>;
  /** Çalışan bot yönetmeninin seçenekleri ("--adet 10" ya da boş); çalışmıyorsa null. */
  botlar: () => Promise<string | null>;
  botlariDurdur: () => Promise<void>;
  botlariAc: (secenek: string) => Promise<void>;
  /** Köprüden giren oyuncuları düşürür; köprü yanıt vermiyorsa false. */
  kes: () => Promise<boolean>;
  sunucu: () => Promise<{ tamam: boolean; cikti: string }>;
  bekle: (ms: number) => Promise<unknown>;
}

/** engel: kaydı doğrulanamadığı için sunucunun kapatılmamasına yol açan karakterler (zorla ile yine de kapatılır). */
export async function guvenliYenidenBaslat(a: Adimlar, zorla = false): Promise<{ tamam: boolean; kayit: string[]; engel: string[] }> {
  const kayit: string[] = [];
  const bot = await a.botlar();
  if (bot !== null) { await a.botlariDurdur(); kayit.push('Botlar durduruldu.'); }
  let kalan = await a.oyundakiler();
  if (kalan.length) {
    if (!(await a.kes())) kayit.push('Köprü oyuncuları düşüremedi (kapalı ya da yeniden başlatılmamış).');
    for (let i = 0; i < 30 && kalan.length; i++) { await a.bekle(1000); kalan = await a.oyundakiler(); }
    if (!kalan.length) kayit.push('Oyundaki karakterler çıkarıldı ve kaydedildi.');
  }
  const engel = zorla ? [] : kalan;
  let tamam = false;
  if (engel.length) kayit.push(`Sunucu kapatılmadı; kaydı doğrulanamayan karakter: ${engel.join(', ')}`);
  else {
    const r = await a.sunucu();
    tamam = r.tamam; kayit.push(r.cikti);
  }
  // sunucu ayakta (yeni açıldı ya da hiç kapatılmadı) ise botlar geri gelir
  if (bot !== null && (tamam || engel.length)) { await a.botlariAc(bot); kayit.push('Botlar yeniden açıldı.'); }
  return { tamam, kayit, engel };
}
