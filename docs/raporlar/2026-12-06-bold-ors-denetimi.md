# Örs (normal yükseltme) denetimi (bold, 2026-12-06)

Kaynak: `GameServer/ItemUpgradeSystem.cpp` (`CUser::ItemUpgrade`), `ExchangeSystemMain.cpp`, `NEW_UPGRADE`, `ITEM_UPGRADE_SETTINGS`, `ITEM`. Veritabanında yalnız `SELECT`.

**Sayılar sunucu eşleştirme mantığının taklidinden geliyor** (üç tablo sunucunun okuma sırasıyla dışa aktarıldı). Yamadan sonraki canlı deneme sonda; açığın kendisi yamasız sunucuda canlıda denenmedi.

**Düzeltme:** ilk sürümde "haritada henüz örs yok" yazmıştım; yanlıştı. Yalnız NPC konum tablosuna bakmıştım. Moradon'da (bölge 21–25) sunucu örsü harita nesnesinden oluşturuyor (`K_OBJECTPOS1098` tür 8, NPC 5001, 338;389; fast buldu). Yani açık, yama kurulana kadar canlıydı; yalnız elle hazırlanan paketle kullanılabiliyordu.

## Sonuç

**Sunucu yamasıyla kapatılması gereken bir kritik açık** var. Dürüst istek yolu sağlam.

## 1. KRİTİK: boş bırakılan sıralarla %100 yükseltme

İstek 10 sıradan oluşuyor; dürüst client 2. sıraya parşömeni koyar. **2. ve 3. sıra boş (0) bırakılıp parşömenler sonraya konursa** (`[eşya, 0, 0, parşömen, parşömen]`):

- `NEW_UPGRADE` taraması parşömene bakmadan eşyanın ilk satırını alıyor (`snItemID[1] > 0 && …` koşulu atlanıyor).
- `ITEM_UPGRADE_SETTINGS` taramasında `0`, "ikinci malzemesi yok" satırlarının hepsiyle eşleşiyor; **son eşleşen satır** kazanıyor. Bunlar %100'lük Reverse / Dispell / Accessory Compound satırları.

| Ölçüm | Değer |
|---|---|
| Normal parşömenle +1 yükselebilen eşya | 17.974 |
| Bu yolla daha yüksek şans bulan | 6.094 |
| Bu yolla **%100** yükselen | 1.615 |
| +1'den başlayıp her adımda %100 ile **+10**'a çıkan | 396 |

Örnek, Giantic Axe +1 → +10: her adımda `[eşya, 0, 0, Blessed Upgrade Scroll, Reverse Scroll]`, %100, 500.000 para (`NEW_UPGRADE` nIndex 84848, 85635, 85162, 85163, 85058, 85636, 85445, 84965, 85120). Dürüst yolda tavan **+8** ve +1'den toplam ihtimal ≈ %0,16.

Gereken parşömenleri `[Scrolls] Charon` satıyor (satış grubu 254000; Luferson, El Morad, Moradon). Paket tarayıcıda elle hazırlanabilir.

## 2. YÜKSEK: aynı yuva tekrar edilebiliyor, Trina bedava

Sunucu yuvaların farklı olmasını istemiyor ve yalnız **2.–8. malzemeyi** tüketiyor. `[eşya, parşömen ×7 (aynı yuva), Trina]` → Trina şansı uygulanıyor (%25→40, %50→70, %55→70), Trina 9. sırada olduğu için **tüketilmiyor**. Parşömenler yığılabilir: yuvada tam 1 parşömen varsa yalnız 1'i gider, fazlaysa her tekrar 1 tane daha götürür.

Aynı kök nedenden: eşyanın kendi yuvası malzeme olarak tekrar yazılırsa başarı sonrası adedi 0'lanmış hayalet eşya kalır (yalnız yapana zarar).

## Önerilen yama (1 ve 2'yi kapatır)

`ItemUpgrade` içinde, çanta doğrulamasından hemen sonra, `nUpgradeType == ITEM_UPGRADE` için **tek biçim** kabul et, gerisini reddet:

- sıra 0: eşya; sıra 1: dört normal parşömenden biri (`379221000`, `379205000`, `379016000`, `379021000`);
- sıra 2: boş ya da o parşömenin Trina'sı (`353000000` düşük, `352900000` orta, `700002000`); sıra 3–9 boş (`id 0`);
- dolu sıraların yuvaları birbirinden farklı ve `pos` 0–27 (şu an `pos = -1` ile var olmayan eşya numarası yazılabiliyor).

`NEW_UPGRADE.nReqItem == sıra 1` kendiliğinden zorunlu olur. 2. aşama (takı, rebirth, element) kendi biçimini ister. Yalnız dört parşömene izin gerekli, çünkü düzgün biçimde bile Reverse (96 eşya), Blessed Elemental (98) ve Elemental (2) %100 ile seviye atlatıyor; bunlar 2. aşamanın konusu.

## Yazılan yama: `araclar/sunucu/yamalar/ors-guvenlik.patch`

- Yalnız yukarıdaki tek biçim kabul ediliyor; Trina üç Trina'dan biri olabilir (uyuşmazsa ayar satırı eşleşmediği için "uymuyor").
- Takı (alt işlem 3) ve rebirth (7) istekleri 2. aşamaya kadar **kapalı**: aynı fonksiyondan geçiyorlar, aynı açık oradan da kullanılabiliyordu (takıda ayrıca üç "aynı takı" aynı yuvayı gösterebiliyordu).
- Örse en çok 10 m (`MAX_OBJECT_RANGE`): pencereyi açan nesne olayının menzili.
- `Rate -> N` sohbet satırı kaldırıldı (müdür kararı). GM'e giden `SuccesRate` yardım satırları duruyor.
- Başarı, yanma, ücret ve tüketim davranışı aynı.
- Geçici tam kopyada `patch --binary -p0` + MSBuild Release x64: hatasız. Kuruldu; canlı sonuçlar sonda.

## 3. Sorulan diğer riskler

| Konu | Durum |
|---|---|
| Aynı anda iki istek | **Güvenli.** Bir bağlantının paketleri sırayla işleniyor (`KOSocket::OnRead` bitmeden yeni okuma açılmıyor); ikincisi değişmiş yuvayı görüp reddedilir. Ayrıca 2 sn bekleme var |
| Para / parşömen | Önce `hasCoins`, işlemden sonra düşüyor; başarıda ve yanmada ikisi de gider. Ret ve önizlemede hiçbir şey gitmez |
| Envanter dolu | **Güvenli:** sonuç aynı yuvaya yazılıyor |
| Giyili eşya | **Güvenli:** yalnız çanta yuvaları okunuyor |
| Pazar, takas, ölü, maden, balık | Reddediliyor; ama `ExchangeSystemProcess` **hiç cevap vermeden** dönüyor |
| Mühürlü, bağlı, kiralık, kopya eşya ve malzeme | Reddediliyor (sonuç 5) |
| Yanlış parşömen | Dürüst biçimde `NEW_UPGRADE` ve ayar satırı eşleşmezse "uymuyor", kayıp yok. `ItemClass` 0 ya da 7 olan eşyada sınıf denetimi hiç yapılmıyor (veri kısıtlıyor) |
| Trina uygun değil | Ayar satırı yoksa "uymuyor", kayıp yok |
| NPC mesafesi | Denetlenmiyordu; yamayla 10 m şartı eklendi |
| Sunucu çökerse | Eşya, para, parşömen bellekte birlikte değişiyor; kayıt öncesi çökmede hepsi birlikte geri döner |
| `UserMaxUpgradeCount` (99) | Sayaç hiç artmıyor; sınır etkisiz |
| Blessing Logos (`890092000`) | Başarısızlıkta eşya numarasını denetimden önce azaltıyor (olmayan eşyaya dönüşebilir). 1. biçim yaması bunu da kapatır; 2. aşamada düzeltilmeli |

## 4. `NEW_UPGRADE` ↔ `ITEM`

220.545 satır; `nIndex` tekrarı yok; parşömenlerin hepsi `ITEM`'de var.

| Bulgu | Sayı | Etki |
|---|---|---|
| Kaynak eşya `ITEM`'de yok | 1.244 satır | Ulaşılamaz, zararsız |
| Sonuç eşya `ITEM`'de yok | 1.158 satır | Başarıda "uymuyor" (kayıp yok), başarısızlıkta yanar |
| …bunlardan dürüst istekle ulaşılan | 88 (eşya, parşömen) çifti | **Hepsi %100**: yanma olmuyor, yalnız "uymuyor" |
| Sonuç = kaynak | 18.156 satır | Dürüst istekte hiçbiri seçilmiyor |
| Ayar satırı eşleşmeyen (eşya, parşömen) | 29.921 | "Uymuyor", kayıp yok |
| Client'ta gösterilemeyen sonuç (normal yol) | 0 / 17.974 | — |

## 5. Zincir (+7 üstü)

Dört normal parşömenle varılan en yüksek seviye:

| Eşya grubu (`ItemType`, `ItemClass`) | Tavan |
|---|---|
| 5, sınıf 0 ve 1 | **+8** |
| 5, sınıf 2 ve 3 | +6 / +7 |
| 5, sınıf 7 | +4 |
| 4 (Unique) | +5 / +6 |

Düşük/orta sınıf silah ve zırhta (örnek Practice Dagger, Mage Leather Gloves) en iyi parşömenle, yanma eşyayı sildiği için toplam ihtimaller:

| Adım | +2 | +3 | +4 | +5 | +6 | +7 | +8 |
|---|---|---|---|---|---|---|---|
| Adım şansı | %100 | %100 | %85 | %70 | %55 | %8 | %6 |
| Trina ile | %100 | %100 | %100 | %80 | %70 | %18 | %8 |
| +1'den toplam | %100 | %100 | %85 | %60 | %33 | %2,6 | %0,16 |
| +1'den toplam, Trina ile | %100 | %100 | %100 | %80 | %56 | %10 | %0,81 |

Kullanıcı kararı gereği +7 üstü ganimette düşmüyor; +8'e yükseltmeyle ulaşılıyor. Ganimet tablolarını bu turda ayrıca taramadım.

## 6. bugger ve ross için

- **İstek** `0x5B`: `u8 2, u8 tür (1 yükselt, 2 önizleme), u16 örs NPC, 10 × (i32 eşya no, i8 çanta yuvası; boş: 0, -1)`.
- **Cevap** `0x5B`: `u8 2, u8 tür, u8 sonuç (0 yandı, 1 başarılı, 2 meşgul, 3 para yok, 4 uymuyor, 5 mühürlü/kiralık), [sonuç 0 ise u8 logos], n × (i32 no, i8 yuva)`. Başarıda ilk kayıttaki numara **yeni** eşyadır.
- Sunucu tüketilen malzeme için ayrı paket **yollamıyor**: client her malzemeden 1 düşmeli, yanan eşyayı silmeli, yeni eşyanın dayanıklılığını tam yapmalı. Para `WIZ_GOLD_CHANGE` ile gelir.
- 2 sn içinde ikinci istek (**önizleme de sayılır**): `0xE9` hata paketi + sonuç 4, tür her zaman 1. "Uymuyor" diye gösterilmemeli.
- Meşgulken cevap gelmez: pencerede zaman aşımı gerek.
- Çevreye: `WIZ_OBJECT_EVENT 0x33`: `u8 8, u8 sonuç, u16 NPC` (örs efekti).
- Duyuru: dört normal parşömende `WIZ_LOGOSSHOUT 0x7D`: `u8 2, u8 5, u8 sonuç, ad (1 bayt uzunluklu), u32 eşya no, i8 rütbe simgesi`. Yalnız `UpgradeNotice` bayraklı eşyada: normal sonuçlarda +5 ve +6'nın üçte biri, **+7 ve +8'in hepsi**. GM'in yükseltmesi duyurulmaz.

## 7. `Rate -> N`

Yamayla kaldırıldı (müdür kararı: Myko hata ayıklama kalıntısı). GM'e giden `SuccesRate` yardım satırları duruyor (müdür kararı: GM aracı).

## 8. Canlı uçtan uca test (yama kurulu, 2026-12-06 01:05): 26 / 26

Geçici `KoOrs` (GM değil), Moradon örsü, istekler doğrudan paketle; sonuçlar yeniden girişte sunucunun envanterinden okundu.

| Deneme | Sonuç |
|---|---|
| Nesne olayıyla örs açma | açılıyor |
| Para yetmiyor | kod 3 |
| Boş 2.–3. sıra (+7, Accessory Compound); tekrarlı yuva + 9. sırada Trina; Trina yerine aynı yuva; Reverse; Accessory Compound; alt 3; alt 7; `pos = -1`; fazladan 6. sıra; parşömen 3. sırada; örsten 31 m | hepsi kod 4, örs efekti yok |
| Bunlardan sonra envanter ve para | birebir aynı |
| Önizleme | kod 1, yeni numara; hiçbir şey harcanmadı |
| +1 → +2, düşük parşömen | kod 1; parşömen −1, para −5.000; sohbette `Rate` yok |
| 2 sn dolmadan ikinci istek | `0xE9` + kod 4; hiçbir şey harcanmadı |
| +5, parşömen + Trina | yandı (şans %70); eşya, parşömen, Trina gitti; para −75.000 |
| +7, orta parşömen | yandı (şans %6 başarı); eşya ve parşömen gitti; para −400.000; duyuru paketi geldi |
| Son envanter ve para | beklenenle birebir; dokunulmayan eşyalar yerinde |

Denenmedi: başkent örsleri (1, 2, 5–8) ve 22–25; Trina ile ya da +7'de **başarılı** sonuç (şans tutmadı); pencere üzerinden oynanış (bugger'da). Geçici karakter silindi.
