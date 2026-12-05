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

## Uygulanan SQL'den sonra (2026-12-06, salt okuma)

İlk turda 14 silahın 28 zararlı satırı (hasar aralığını siliyordu) tabloda kalmıştı. bugger bunları ve 166 ters satırı da sildi (müdür onayıyla). Doğrulandı: **9.342 satır**, (eşya, parşömen) başına tek, hepsi numara+30, sunucu süzgecinin reddedeceği satır yok. Kaynak eşya: düz ve Blessed 3.206, orta 1.932, düşük 998. Aşağıdaki iki madde bu silmeyle kapandı.

## SQL ve client için (bugger)

- **En düşük / en yüksek hasar:** şartı düşen 14 silahta sonuç rastgele hasar aralığını siliyor (ör. 111210007: 200–400 → sabit 92). Sunucu bunları reddediyor; SQL de silmeli, `ors.json` da göstermemeli. Sunucu `minDamage`/`maxDamage`'ı vuruşta kullanıyor (`Unit.cpp`).
- **İki doğru hedef:** silmeden sonra bu (eşya, parşömen) çiftlerinde iki satır kalabilir. Sunucu `nIndex`'i küçük olanı alıyor; client da aynısını göstermeli ya da SQL birini silmeli.

## Canlı güvenlik testi (yama kurulu, 2026-12-06 02:40): 18 / 18

Geçici `KoOrs` (GM değil), Moradon örsü, doğrudan paket; sonuçlar yeniden girişte sunucudan okundu.

| Deneme | Sonuç |
|---|---|
| Hasar aralıklı silah (Shard +7); rebirth eşya; takı; yüksek sınıf eşyaya düşük ve orta Reduce; +Trina; boş 2.–3. sıra; aynı yuva iki kez; fazladan 6. sıra; alt 3; alt 7; Immune; örsten 31 m | hepsi kod 4; sonrasında envanter ve para birebir aynı |
| Blessed Reduce, Crystal Gloves(+7) | kod 1, Reduce sürümü (numara+30) |
| İkinci Reduce | kod 4 |
| Son durum | yalnız 1 parşömen harcandı, para aynı; yükseltme kaydında tek satır |

İşlevsel deneme (her sınıf, düz Reduce'ta yanma) bugger'da. Test sırasında düz Reduce %50 idi; **kullanıcı sonradan %100 yaptı** (1a8e99a, yeniden başlatmada geçerli). Geçici karakter silindi.
