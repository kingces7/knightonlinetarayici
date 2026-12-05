# Reduce parşömenleri: sunucu izin bloğu ve tarif güvencesi (bold, 2026-12-06)

Yama: `araclar/sunucu/yamalar/ors-reduce.patch` (`ors-enchant` üstüne, yalnız `ItemUpgradeSystem.cpp`, CRLF, `-U3`). Geçici tam kopyada `patch --binary -p0` + MSBuild Release x64 hatasız. **Canlıda denenmedi.** %50 ve silme SQL'i bugger'da; birlikte kurulacak.

## Ne değişiyor

- İstek: alt 2, `[eşya, parşömen]` (Trina yok): 379019000, 379024000, 379213000, 379228000. Rebirth eşya, takı yolu, Reverse, Immune kapalı. Hangi eşya olacağını tarif belirliyor; Reduce'lu eşyaya Enchant / element / yükseltme, tarif varsa açık.
- **Güvence: gerekli ve eklendi.** Sunucu, sonucu kaynakla karşılaştırıyor: yalnız giyme şartı (STR, STA, DEX, INT, CHA) düşen satır kabul ediliyor; hasar (en düşük / en yüksek dahil), zırh, tür, bonus, direnç, etki aynı olmalı. Uymayan satır atlanıyor; hiçbiri uymazsa "uymuyor", hiçbir şey harcanmıyor.

## Neden SQL'e güvenmek yetmiyor

Bozuk satır seçilirse zarar kalıcı (hasar düşüyor, eşya türü değişip bir daha basılamıyor). SQL uygulanmasa, geri alınsa ya da tablo yeniden yüklense de güvence korur. `hedef = kaynak + 30` gibi kısa bir kural yetmiyor: 151 bozuk satır geçiyor, 578 doğru satır reddediliyor.

## Süzgecin veride kabul ettikleri

| Parşömen | Kaynak eşya | Doğru satırı olan | İki farklı doğru hedefi olan | Bugün ilk satırı bozuk, süzgeçle doğrusu bulunan |
|---|---|---|---|---|
| 379019000 (düz) | 4.058 | 3.256 | 142 | 1.518 |
| 379024000 (Blessed) | 4.058 | 3.256 | 142 | 1.492 |
| 379213000 (orta) | 2.337 | 1.968 | 100 | 892 |
| 379228000 (düşük) | 1.175 | 1.028 | 28 | 502 |

(Yalnız `ITEM`'de olan kaynaklar.)

## Uygulanan SQL'den sonra kalan (2026-12-06, salt okuma)

bugger'ın `ors-reduce-2026-12-06.sql` betiği uygulanmış: 9.536 satır, düz Reduce %50, çift başına tek satır. Betik `minDamage` / `maxDamage` karşılaştırmadığı için **28 zararlı satır duruyor** (14 silah × düz ve Blessed): Raptor / Exceptional Raptor, Shard / Exceptional Shard, Iron Bow / Exceptional Iron Bow, Iron Impact (+6, +7). `nIndex`: 162944, 185332, 164232, 185008, 161637, 182933, 163029, 184860, 171185, 190657, 174840, 197049, 171632, 190110, 169121, 191371, 170686, 191912, 176805, 200185, 170685, 191911, 171642, 194815, 180698, 200192, 176707, 200663. Yama bunları reddediyor; silinmeleri ve `ors.json`'dan çıkmaları gerek.

## SQL ve client için (bugger)

- **En düşük / en yüksek hasar:** şartı düşen 14 silahta sonuç rastgele hasar aralığını siliyor (ör. 111210007: 200–400 → sabit 92). Sunucu bunları reddediyor; SQL de silmeli, `ors.json` da göstermemeli. Sunucu `minDamage`/`maxDamage`'ı vuruşta kullanıyor (`Unit.cpp`).
- **İki doğru hedef:** silmeden sonra bu (eşya, parşömen) çiftlerinde iki satır kalabilir. Sunucu `nIndex`'i küçük olanı alıyor; client da aynısını göstermeli ya da SQL birini silmeli.
