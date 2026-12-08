// Priest, warrior kılıç ve sopalarını takabilir; warrior balta ve mızrakları (Raptor dahil) takamaz (kullanıcı kararı 2026-12-08; seviye/stat şartı aynen).
// Sunucudaki karşılığı: ItemHandler.cpp KePriestSilahi (yama araclar/sunucu/yamalar/priest-silah.patch): ikisi birlikte değişir.

/** `esyaSinifi`: ITEM.Class (1/5/6 warrior); `tur`: ITEM.Kind (21/22 kılıç, 41/42 sopa); `sinif`: karakter sınıf kodu. */
export function priestSilahi(esyaSinifi: number, tur: number, sinif: number): boolean {
  return [4, 11, 12].includes(sinif % 100) && [1, 5, 6].includes(esyaSinifi) && [21, 22, 41, 42].includes(tur);
}
