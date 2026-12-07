# Canavar döngüsü: 50 bot + oyuncu yükü (fast, 2026-12-07)

## Sonuç
- Canavar sayısı ve doğuş süresi **seviye 5-80 arasında yeterli**. Bütün kayıtlar yeniden doğuyor (RegenType 0), deneyim vermeyen kayıt yok.
- Üç darlık var, ikisi bot beyninden:
  1. **Bot beyninde alt seviye sınırı yok** (bugger). Botlar seviyesi ne olursa olsun en yakın canavarı kesiyor: ortalama seviye 15 iken öldürmelerin yarıdan çoğu seviye 1-4 canavardı. Yeni başlayan oyuncuya canavar kalmaz.
  2. **Botlar harita değiştiremiyor** (aşama 3 yapılmadı). Moradon'da seviye 30-34'e uygun yalnız 15 canavar var (Orc Watcher); 30 üstünde bot kasamaz. Luferson/El Morad 20 seviyede açılıyor.
  3. **Seviye 1-4:** 35 canavar, rahat taşıdığı kişi yaklaşık 17. 50 bot aynı anda başlarsa ilk dakikalarda bekleme olur. Kısa sürer: seviye 1'den 5'e toplam 91 deneyim, yani kişi başı yaklaşık 8 canavar.

## Güncelleme: bot düzeltmesinden sonraki koşu (2026-12-07, 50 bot, ~7 dk)
bugger 1. ve 2. maddeyi yaptı: alt sınır (bot seviyesi - 5), "hedef-yok" olayı, 23. seviyede kaleye geçiş.
- 15 sn'lik doğuş **bu koşuda zaten geçerliydi** (SQL 18:55, sunucu 18:57, koşu 19:01; commit 6d13c54). Bu bölümün ilk hâlindeki "kapasite 75, %90 doluluk" yanlıştı.
- Seviye 1-4 öldürmesi dakikada 66-73; 15 sn ile kapasite yaklaşık 110, yani %60-66 doluluk.
- Buna rağmen 43 "boş nokta" olayının 41'i ilk 3 dakikada (bot seviyesi 1-4) oldu, sonra neredeyse sıfırlandı. Neden toplam sayı değil, botların aynı noktalara yığılması gibi görünüyor (tahmin; konum dağılımı ayrıca ölçülmedi).
- 17-23 arası botlar yalnız Moradon'da (kalelerde en düşük canavar 24). Moradon bu aralıkta yaklaşık 55 kişi taşır (130 canavar): yeter ama bütün botlar aynı anda oradaysa sınırda. Bu seviyeye ulaşan koşu henüz yok.

## Güncelleme 2: 2 saatlik koşu (2026-12-07 19:55-21:57, 50 bot)
**Sonuç: Moradon'da canavar tükenmesi yok; veri değişikliği gerekmiyor. Kaleler ve üst haritalar hâlâ ölçülmedi.**

| Saat | Orta seviye | Öldürme/dk (hepsi) | "Hedef yok" olayı |
|---|---|---|---|
| 19:55-20:15 | 6-7 | 120-170 | 255 (çoğu "av alanı yok") |
| 20:15-20:35 | 7-8 | 110-120 | 5.383 (5.073'ü "yol yok") |
| 20:35-21:57 | 8 → 17 | 125-250 | **3** ("nokta boş") |

- 20:35 öncesindeki yığılma tükenme değil, botun hedefe yol bulamaması. Zamanı 20:41'de kaydedilen "bot takılma düzeltmesi" ile örtüşüyor (neden-sonuç ayrıca doğrulanmadı).
- 17-23 seviye için duyulan "Moradon sınırda kalır" kaygısı görülmedi: botların çoğu 13-24 seviyeyken 80 dakikada 3 boş nokta.
- Bot başına öldürme artık dakikada 4-5 (eskiden 2,3 varsayılmıştı). Aşağıdaki tablonun "Taşır (kişi)" sütunu yaklaşık **yarısı** olarak okunmalı.
- Kaleye yalnız 2 bot geçti (21:53 Luferson, 21:55 El Morad; seviye 23-25) ve koşu 21:57'de bitti. En yüksek seviye 25.

## Güncelleme 3: El Morad'da boşta duran botlar (2026-12-08)
**Sonuç: canavar eksik değil, botun yürüme hatası. Veri değişikliği önerilmiyor.**
- 10 bot kale girişinin yanındaki 52 hücrelik kapalı bir cepte (1566-1572, 431-446) duruyordu; doğuş noktalarının hepsi dışarıda. "Cepten çık" kurtarması 50 hücreden küçük alanı cep saydığı için çalışmıyor.
- Cebe giriş nedeni: `botlar/dunya.ts` yol kontrolü (`duzGorus`) çizgiyi 1 m aralıkla örnekliyor, duvar hücresinin köşesinden geçiyor; duvar itmesi botu içeri atıyor. Karus'ta da aynı sekme var, cepler küçük olduğu için kurtuluyor.
- Öneri (bugger): (1) `duzGorus` çizginin iki yanını 0,7 m payla da kontrol etsin, (2) `ACIK_HUCRE` 50 → 3000. Benzetimde ikisiyle El Morad 75/75, Karus 31/31 yürüyüş hedefe vardı (şimdi 45/75 ve 18/31).
- Denge (seviye 24-40 uygun canavar): El Morad 40-195, Luferson 40-255; El Morad yaklaşık %80'i, 25 bot için yeterli. Tek dar yer iki ulusta da seviye 23: yalnız 20 canavar (seviye 24). İstenirse botlar kaleye 25'te geçer.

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
3. **Veri (uygulandı, 2026-12-07):** Moradon seviye 1-4 doğuş süresi 20-30 sn → 15 sn: `araclar/sunucu/canavar-baslangic-dogus-2026-12-07.sql` (7 kayıt, yedekli). Taşıdığı kişi 17 → 24. Yukarıdaki "35 canavar, 17 kişi" tablosu değişiklikten önceki durumdur.
4. Yeni grup eklemeyi şimdilik önermiyorum. 1. maddeden sonraki koşuda hâlâ tükenme görülürse başlangıç çevresine 5'li iki grup eklenir.

## Not (karar gerekebilir)
- Luferson'da 5'ten az doğan iki tür var: attila (2) ve Centaur captain (1). "Haritada 5'ten az canavar olmaz" kuralına uymuyor; dokunulmadı.
- Luferson'daki Hyde ve Antares (45 ve 50 seviye, 5'er tane) 32000 sn'de (yaklaşık 9 saat) doğuyor; El Morad'da böyle kayıt yok. Boss sayılıyorsa sorun değil.
