// Eski Moradon (old_moradon.smd) ışınlanma kapılarının İngilizce adları. Sunucu adı .smd'den Korece gönderir;
// client menüde bu listeyi kullanır, araclar/harita/cli.ts de sunucu.json'u bununla İngilizceye çevirir.
export const KAPI_ADLARI: Record<number, string> = {
  2111: 'Luferson Castle', 2121: 'El Morad Castle', 2114: 'Luna Valley Entrance', 2124: 'Luna Valley Entrance',
  2113: 'Ronark Land', 2123: 'Ronark Land', 2115: 'Delos', 2125: 'Delos',
};

/** Bizim eklediğimiz kapıların Türkçe duyuruları (.smd'ye yalnız ASCII yazılabilir). */
export const KAPI_DUYURULARI: Record<number, string> = {
  3211: "Delos'a geri dönersin. Ücretsiz.", // Desperation Abyss çıkışı (araclar/harita/abyss-cikis-kapisi.ts)
};
