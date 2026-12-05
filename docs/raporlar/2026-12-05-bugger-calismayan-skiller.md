# Çalışmayan ya da eksik skill'ler: envanter (bugger, 2026-12-05)

Soru: "Oyuna etkisi olmayan skill'leri koymak ne kadar masraflı olur?"
Kod ve veri değiştirilmedi. Süreler kaba tahmindir (Claude çalışma süresi).

## Önce bilinmesi gereken üç şey

1. **Blade of hate (ikisi) ve Blade of Hell görev kilitli.** Normal oyuncu bunları kullanamaz; hasar ayarı GM test karakteriyle ölçülmüştü.
2. **Berserk Echo oyuncuya kapalı.** Skill 75. seviyede; tarayıcı 70 üstünü göstermiyor ve kullandırmıyor.
3. **Büyücünün buz ve şimşek büyüleri başka oyuncuya karşı ekranda görünmüyor.** Hasar işliyor ama sunucu vuruş mesajını (paket) göndermiyor.

## Özet

Karus skill penceresinde 328 skill var (El Morad'da da 328). Aşağıdaki sayılar tek ulus içindir; bir skill iki satırda geçebilir.

| Sınıf | Ne gerekiyor | Skill sayısı | Süre |
|---|---|---|---|
| A | Yalnız veri değişikliği (sunucu kapanmadan yenilenir) | 15 | ~1,5 saat |
| B | Yalnız tarayıcı oyununda kod | 30 | ~9–11 saat |
| C | Sunucu kodu yaması + yeniden başlatma | 23 (+4 şüpheli) | ~2–3 saat |
| D | Skill açma mekaniğine bağlı (görev kilidi) | 18 | mekanik tasarlanınca belli olur |

A + B + C toplamı: yaklaşık **13–16 saat**.

## A: yalnız veri (`+reloadmagics`)

**Uygulandı (2026-12-05):** `araclar/sunucu/buz-sansi-ve-elmorad-esitleme-2026-12-05.sql`. Şans: tekli 1000 (%10), alan 700 (%7); El Morad = Karus. Pain killer ve Outrage kullanıcı kararıyla aynen kaldı. Botla doğrulanan: 206740 (-500 MP, +250 HP) ve 110603 yavaşlatması (10. atışta tuttu). Diğer satırlar yalnız veritabanından okundu.

| Konu | Skill'ler | Not |
|---|---|---|
| Yavaşlatma şansı boş: oyuncuya hiç tutmuyor (9) | 103007, 110007, 110603, 110609, 110635, 110645, 110657, 110660, 110671 (buz) | Skill Editor'de "tutma şansı" alanından doldurulabilir |
| Karus ile El Morad verisi farklı (4) | Return to life 106740, Ice burst 110633, Ice comet 110651, Inevitable muderus 106821 | Hangisinin doğru olduğuna karar gerekir |
| Açıklama ile veri çelişiyor (2) | Pain killer 106715 ("100 HP → 200 MP" yazıyor, veride yakın dövüş vuruşu), Outrage 106720 ("10 sn" yazıyor, veride 30 sn) | Karar gerekir |

## B: yalnız tarayıcı oyunu

Aşağıdaki tablo envanter anındaki durumdur. Güncel durum (2026-12-05):

- **Sersemletme: yapıldı.** Şans kullanıcı kararıyla dolduruldu: usta %7, temel/çırak %2 (`araclar/sunucu/sersemletme-sansi-2026-12-05.sql`, 42 skill, iki ulus). Charge ile görünmez tarayıcıda uçtan uca doğrulandı (yürüyemiyor, 3 sn sonra yürüyor); Shock Stun ve temel/çırak skill'leri canlı denenmedi.
- **Gizlenme: yapıldı.** Düşman görünmez ve hedeflenemez; kendin ve ulusun yarı saydam görür; Cat's/Lupine Eyes yarıçaptaki düşmanı gösterir. Lupine'in parti yayılımı canlı denenmedi.
- **2 fazla satır ve ipucu hasar yüzdesi: yapıldı.**
- **Stealth / Hide / göz skill'lerinin sağ üst simgesi: yapıldı (2026-12-06).** Anger Explosion oyundan çıkarıldı (kullanıcı kararı).
- Gözlem (düzeltilmedi): sersemletme ve diğer zayıflatmalarda da "Zehirlendin!" yazıyor, çünkü sunucu bütün düşman debuff'ları için zehir durumu gönderiyor.

| Konu | Sayı | Süre |
|---|---|---|
| Sersemletme (Shock Stun, şimşek büyüleri) oyuncuyu hiç durdurmuyor. 12 tanesinde ayrıca tutma şansı boş (veri). | 20 | 3–4 saat |
| Gizlenme: Stealth ve Hide sunucuda işliyor ama diğer oyuncular seni görmeye devam ediyor; Cat's Eyes ve Lupine Eyes'ın görünür etkisi yok | 4 | 3–4 saat |
| Anger Explosion öfke göstergesi dolunca çalışır; gösterge ekranda yok | 4 | 2 saat |
| Büyücü penceresinde olmaması gereken 2 satır (190642, 190742; basınca "failed") | 2 | 15 dk |
| Not (sayıya dahil değil): skill ipucundaki hasar yüzdesi eski tablodan geliyor; 226 skill'de veritabanından farklı, Skill Editor değişikliği ipucuna yansımıyor | – | 30 dk |

## C: sunucu yaması

Buz ya da şimşek türü hasar büyüsü bir **oyuncuya** vurduğunda sunucu vuruş mesajını yavaşlatma/sersemletme adımına bırakıyor. O adım tutmazsa ya da büyüde yoksa hiç mesaj gitmiyor. Canavarlara karşı bu kural devreye girmiyor.

- Botla görülen: 23 büyü cevapsız kaldı, 22'sinde hedefin canı düştü.
- 4 şimşek büyüsü (110703, 110709, 110715, 110718) taramada "failed" vermişti; tek tek denemede reddedilmedi, aynı hata (hasar var, mesaj yok). "failed" tarama yan etkisiydi.
- Yama hazır: `araclar/sunucu/yamalar/buz-simsek-vurus-paketi.patch` (kurulduktan sonra canlı doğrulanacak).
- Ekrandaki görüntü ayrıca kontrol edilmedi; tarayıcı vuruş efektini yalnız bu mesajla oynattığı için görünmemesi beklenir.
- Düzeltme, Leg cutting için yapılan yamanın benzeri (`MagicInstance.cpp`, `ExecuteType3`/`ExecuteType4`).

## D: görev kilidi

`MAGIC.Etc` dolu olan skill'i sunucu yalnız o görevi bitirmiş karaktere (ya da GM'ye) açıyor. Görev olmayacağı için bunlar şu an kimseye açılamıyor.

- Warrior: 106570, 106725, 106735, 106760, 106770
- Rogue: 108570, 108670, 108770
- Mage: 110570, 110571, 110670, 110671, 110770, 110771
- Priest: 112570, 112670, 112671, 112770
- (Iron Skin 106670 de kilitli görünüyor ama pasif olduğu için puanla zaten çalışıyor.)

Mekanik gelene kadar açık olsunlar istenirse kilidi kaldırmak veri işidir (~15 dk, yedekle).

**Ayrı konu:** 70. seviye üstü 37 skill (Echo dahil) tarayıcıda bilerek gizli. Açılacaksa ayrıca karar ve test gerekir.

## Sorun sanılıp sorun çıkmayanlar

- 20 pasif skill sunucu kodunda uygulanıyor.
- Terfili Warrior'da 101xxx skill'lerinin reddedilmesi kural gereği; pencerede de gösterilmiyorlar.
- Illusion, Safety, Cure curse, Strength of wolf, Rise, Frenzy, Regeneration artık sunucu tarafından kabul ediliyor (`YAPILACAKLAR.md`'deki "failed" notu eski).

## Nasıl bakıldı, neye bakılmadı

Bakılan: pencere listesi ile veritabanı tabloları karşılaştırıldı; geçici karakterlerle her skill bir kez atıldı (GM yetkili atan, Moradon). "Kabul" yalnız sunucunun reddetmediğini gösterir; **etkinin miktarı ölçülmedi**.

| Sınıf (terfili) | Denenen | Kabul | Cevapsız | Failed |
|---|---|---|---|---|
| Warrior | 63/63 | 48 | 15 | 0 |
| Rogue | 57/57 | 52 | 5 | 0 |
| Mage | 87/87 | 48 | 27 | 12 |
| Priest | 91/94 | 69 | 7 | 15 |

Priest'teki 15 "failed" ve Mage dayanıklılık buff'larındaki 6 "failed", aynı tür buff'ın karakterde üstte kalmasından (test yan etkisi). Temiz karakterde tek tek denenen 5'i kabul edildi (112521, 112621, 112624, 112627, 110606); diğerleri tek tek denenmedi.

Denenmeyen ya da doğrulanmayan:

- Priest'in 3 diriltme skill'i (112733, 112742, 112754: ölü hedef gerekir).
- Greatness (112656) cevapsız kaldı; büyük olasılıkla yine üstte kalan buff, doğrulanmadı.
- Wild advent ve Descent ışınlanması, Binding, Provoke, Sleep Wing/Carpet.
- El Morad canlı denenmedi (verisi A'daki 4 skill dışında aynı).
