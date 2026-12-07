# Canavar döngüsü: 50 bot + oyuncu yükü (fast, 2026-12-07)

## Sonuç
- Canavar sayısı ve doğuş süresi **seviye 5-80 arasında yeterli**. Bütün kayıtlar yeniden doğuyor (RegenType 0), deneyim vermeyen kayıt yok.
- Üç darlık var, ikisi bot beyninden:
  1. **Bot beyninde alt seviye sınırı yok** (bugger). Botlar seviyesi ne olursa olsun en yakın canavarı kesiyor: ortalama seviye 15 iken öldürmelerin yarıdan çoğu seviye 1-4 canavardı. Yeni başlayan oyuncuya canavar kalmaz.
  2. **Botlar harita değiştiremiyor** (aşama 3 yapılmadı). Moradon'da seviye 30-34'e uygun yalnız 15 canavar var (Orc Watcher); 30 üstünde bot kasamaz. Luferson/El Morad 20 seviyede açılıyor.
  3. **Seviye 1-4:** 35 canavar, rahat taşıdığı kişi yaklaşık 17. 50 bot aynı anda başlarsa ilk dakikalarda bekleme olur. Kısa sürer: seviye 1'den 5'e toplam 91 deneyim, yani kişi başı yaklaşık 8 canavar.

## Ölçüm (gerçek koşu, 2026-11-28/29, 50 bot, Moradon)
Kişi başı öldürme: 30-44 aktif botta dakikada 2,3; 45+ botta 1,8. En yoğun 10 dakikada kullanılan kapasite: Worm %87, Blood worm %83, Bandicoot %79; seviye 6-8 canavarlarda %30-45.

## Seviye aralığına göre
"Uygun canavar": oyuncunun yaklaşık 5 altı ile 3 üstü. "Taşır": canavarların en çok yarısı ölüyken, kişi başı dakikada 2,3 öldürmeyle (üst sınır tahmini; yerleşimin dağınıklığı hesaba katılmadı). Üretmek için: `araclar` klasöründe `node tarama/canavar-dongu.ts`.

| Oyuncu | Harita (uygun canavar) | Toplam | Taşır (kişi) |
|---|---|---|---|
| 1-4 | Moradon 35 | 35 | **17** |
| 5-9 | Moradon 95 | 95 | 49 |
| 10-14 | Moradon 150 | 150 | 73 |
| 15-19 | Moradon 185 | 185 | 82 |
| 20-24 | Moradon 130, Luferson 40, El Morad 40 | 210 | 87 |
| 25-29 | Moradon 60, Luferson 201, El Morad 161 | 422 | 164 |
| 30-59 | Luferson, El Morad, 35+ Colony Zone | 400-750 | 150-265 |
| 60-74 | Luferson, El Morad, Colony, Eslant | 375-640 | 130-210 |
| 75-80 | Luferson, El Morad, Colony, Eslant | 274 | 91 |

20 üstünde Luferson ve El Morad ulusa özeldir: bir ulus toplamın yaklaşık yarısını kullanır, yine yeterli.

## Haritalar
| Harita | Giriş seviyesi | Canavar | Canavar seviyesi | Doğuş (sn) |
|---|---|---|---|---|
| Moradon | 1 | 381 | 1-30 (+ boss 68) | 5-30 |
| Luferson | 20 | 1337 | 24-170 | 25-32000 |
| El Morad Castle | 20 | 1154 | 24-120 | 30-60 |
| Colony Zone (PvP) | 35 | 715 | 40-145 | 30-900 |
| Eslant | 60 | 330 | 55-145 | 40-60 |

Abyss, Bifrost ve Krowaz sayılmadı: normal oyuncunun giriş yolu doğrulanmadı (Abyss kapısı 55 seviye isteyen Delos'ta).

## Öneriler
1. **bugger:** `hedefSec`'e alt sınır (ör. canavar seviyesi >= bot seviyesi - 6; uygun yoksa en yakını). Veri değişikliği gerektirmez, asıl darlığı çözer. Ayrıca "hedef bulamadım" telemetri olayı: tükenme doğrudan ölçülür.
2. **bugger:** botlar seviye 25 civarında kendi kalesine geçmeli.
3. **Veri (onay bekliyor):** Moradon seviye 1-4 doğuş süresi 20-30 sn → 15 sn: `araclar/sunucu/canavar-baslangic-dogus-2026-12-07.sql` (7 kayıt, yedekli, GameServer yeniden başlatma ister). Taşıdığı kişi 17 → 24.
4. Yeni grup eklemeyi şimdilik önermiyorum. 1. maddeden sonraki koşuda hâlâ tükenme görülürse başlangıç çevresine 5'li iki grup eklenir.

## Not (karar gerekebilir)
- Luferson'da 5'ten az doğan iki tür var: attila (2) ve Centaur captain (1). "Haritada 5'ten az canavar olmaz" kuralına uymuyor; dokunulmadı.
- Luferson'daki Hyde ve Antares (45 ve 50 seviye, 5'er tane) 32000 sn'de (yaklaşık 9 saat) doğuyor; El Morad'da böyle kayıt yok. Boss sayılıyorsa sorun değil.
