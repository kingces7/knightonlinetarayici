# Blessed oranları: sunucu yaması + SQL hazırlığı (bugger, 2026-12-06)

**Durum: hiçbir şey uygulanmadı; kullanıcı kararları (2026-12-06) işlendi.** Plan: [2026-12-06-bold-blessed-plan.md](2026-12-06-bold-blessed-plan.md). Müdür kuracak (SQL + exe aynı yeniden başlatmada, oyunda kimse yokken).
Hazır dosyalar:
- Sunucu yaması: `araclar/sunucu/yamalar/blessed-oran.patch` (-U3, -p0, `LILITH_Game-Server` kökünden, CRLF; `GameDefine.h`, `DBAgent.cpp`, `ItemUpgradeSystem.cpp`; +54 satır, 11 satır değişti). Temiz kopyaya `patch --binary` ile uygulandı, MSVC (`cl /Zs`, Release tanımları) hatasız. Gerçek kaynağa dokunulmadı.
- SQL: `araclar/sunucu/blessed-oran-2026-12-06.sql` (yedekli, tek işlem, ikinci çalıştırmayı reddeder). **Gerçek tablolara dokunmadan** aynı veriden kopya tablolarda (`*_DENEME`, silindi) denendi: 156 ayar satırı → 185 (kararlardan sonra yeniden denendi), 30 yeni tarif, 379152000 satırı kalmadı, yedek tabloları dolu.

## Sunucu yaması ne yapıyor
1. **379152000 = 379021000'in takma adı.** İzin listesine girdi (`normalParsomen`), `GetScrollType` yüksek sınıf döner (eskiden `ClassScroll`: sınıf denetiminden dönüyordu), tarif ve oran aramasında 379021000 sayılır, **harcanan oyuncunun kendi 379152000'i**. Tarif kopyalanmadı.
2. **Sınıf seviyeyle değişmez** (kullanıcı kararı): eşyanın sınıfı artık +0 ailesinden (`Num - Num % 10`) okunur; hem parşömen-sınıf denetimi hem oran grubu buna bakar. Veride 858 düşük aile +7'de orta, 518 orta aile +7'de yüksek sınıfa geçiyordu.
3. **`keGrup`:** `ITEM_UPGRADE_SETTINGS`'e sütun; sunucu satırı eşyanın grubuyla süzer (0 = hepsi). Grup: 1 = `ItemType` 5 ve ailesi 1 ya da 2; 3 = `ItemType` 5 ve ailesi 3; 4 = `ItemType` 4 ve takı değil (`Kind` 91-94 dışı); 2 = diğerleri. (Plan "ItemType 4 silah/kalkan" diyordu; blessed tarifi olan unique'ler zaten hep silah/kalkan/yay/asa, takılar `Kind` 92-94 ve ailesi 0.)

**Sıra:** SQL ve yeni exe aynı yeniden başlatmada. SQL tek başına çalışırsa eski sunucu yeni satırları gruplamadan okur (son eşleşen kazanır: yanlış oran); yeni exe SQL'siz açılırsa `keGrup` sütunu yoktur ve hiçbir oran yüklenmez. Ayarlar yalnız açılışta (ya da GM tablo yenilemesinde) okunduğu için SQL'i yeniden başlatmadan önce çalıştırmak güvenli.

## Oranlar (SQL'e giren, %)
Kaynak seviye = `ItemGrade` (1 = +1 → +2). Ücret: 25.000 / 35.000 / 75.000 / 240.000 / 240.000 / 750.000 / **750.000 (yeni, müdür)**.

| Grup | +1→2 | +2→3 | +3→4 | +4→5 | +5→6 | +6→7 | +7→8 | Kaynak |
|---|---|---|---|---|---|---|---|---|
| 3 yüksek, Blessed | 100 | 100 | 90 | 70 | 45 | 10 | 2 | kullanıcı |
| 1 orta/düşük, Blessed | 100 | 100 | 100 | 100 | 100 | 80 | 8 | kullanıcı (+7→+8 = orta parşömen %6 + 2 puan) |
| 4 unique silah/kalkan, Blessed | 100 | 100 | 90 | 60 | 40 | 8 | 1,7 | kullanıcı |
| 3 yüksek, Trina + Blessed | 100 | 100 | 100 | 100 | **65** | **50** | **5** | +5, +6, +7 kullanıcı; ilk dördü %100 (ÖNERİ) |
| 1 orta/düşük, Trina + Blessed | – | – | – | – | – | – | – | **kullanıcı: "orta/düşük sınıflarda Trina etkisiz"; satır YOK** (aşağıya bak) |
| 4 unique, Trina + Blessed | 100 | 100 | 100 | 100 | 58 | 40 | 4,25 | ÖNERİ (kullanıcı: "unique ve high classta geçiş yüzdesini arttırsın") |
| 2 diğerleri | bugünkü oranların kopyası (Blessed ve Trina+Blessed) | | | | | | | karar: aynen |

**Trina orta/düşük sınıfta (kullanıcı kararı):** Trina etkisiz olsun ve boşa gitmesin. Sunucu bir yükseltmede yuvadaki **bütün** eşyaları harcar (`ItemUpgradeSystem.cpp`, "Remove all required items"), yani Trina yuvadaysa satır ne derse desin gider. Bu yüzden orta/düşük grupta Trina + Blessed için **hiç oran satırı yok**: sunucu eşleşme bulamaz, "uymuyor" döner ve hiçbir şey (Trina, Blessed, eşya, altın) harcanmaz. Kod değişikliği gerekmedi, yalnız SQL. Oyuncu Trina'yı çıkarıp Blessed'le yükseltir. Trina'nın orta/düşükte normal (Blessed'siz) parşömenlerle kullanımı eskisi gibi kalır.

**ÖNERİ formülü** (yüksek ve unique Trina + Blessed): kullanıcının yüksek sınıf için verdiği Trina oranları (+5 %65, +6 %50, +7 %5); unique için aynı çarpanlar (temel × 65/45, 50/10, 5/2, en çok %100); +1…+4 basamakları %100.

## Tarif verisi
- Orta/düşük ve unique blessed tarifleri tam (eksik görünenler `Burning` gibi numarası seviye taşımayan özel eşyalar).
- **Yüksek ailede (ItemType 5, sınıf 3) +7 → +8 Blessed tarifi eksik: 30 eşya** (Black/Red Chitin zırhları; +8'i var, aynı Kind, sınıf 3). **Kullanıcı: eklensin**; SQL'in 5. bölümü ekliyor.
- Planın "148 eşyada +6 → +7 tarifi yok" bulgusu şöyle çıktı: 32 yüksek eşyanın +7'si rebirth sınıfında (4); rebirth kapalı olduğu için **eklenmedi**. Kalan fark: +7 → +8'de 95 eşyanın +8'i ya farklı Kind ya da rebirth sınıfı; onlar da eklenmedi.

## Kararlar (kullanıcı, 2026-12-06)
1. Trina + Blessed: orta/düşük etkisiz (satır yok, Trina harcanmaz); yüksek ve unique için yukarıdaki oranlar.
2. 379152000 ücreti asıl Blessed gibi (25.000 … 750.000): onay.
3. 30 Chitin +7 → +8 tarifi: eklensin.
4. +7 → +8 ücreti 750.000 (müdür): SQL'de var.

**Yedek notu:** bu sabahki başka işlerden kalan `ITEM_UPGRADE_SETTINGS_YEDEK_20261206` ve `NEW_UPGRADE_YEDEK_20261206` tabloları eski durumdadır (145 ayar, 220.545 tarif; şimdi 156 ve 172.876); aynı adla yedek alınsaydı atlanırdı. Bu SQL'in yedekleri ayrı adla alınır: `ITEM_UPGRADE_SETTINGS_BLESSED_YEDEK_20261206`, `NEW_UPGRADE_BLESSED_YEDEK_20261206` (geri alma bunlardan).

## Sonra (onaydan sonra) yapılacaklar
- **İstemci (bugger):** `kopru/protokol/yukseltme.ts` `orsKurali`'nın sunucuyla aynı davranması: 379152000 `ORS_PARSOMENLERI`'ne girer (test 50 → 51), takma ad, aile sınıfı, `keGrup` süzgeci ve yeni +7 → +8 ücret satırı; `ors.json` üreticisi (`araclar/sunucu/oyuncu-disa-aktar.ps1`) `keGrup` ve aile sınıfını yazar. Sunucu sonucu söylemediği için istemci aynı eşleşmeyi yapmalı.
- **Canlı test (bugger, bot):** GM yetkili geçici karakterle (sunucu GM'ye kullanılan oranı yazıyor): 379152000 yüksek +1 → +2; orta sınıf +6 → +7 (%80) ve +7 → +8 (%8); +7'de sınıf değiştiren bir aile (Bone Axe) için orta parşömenin hâlâ geçerli olduğu; unique +1 → +2; Trina'lı yüksek +5 → +6 (%65); yanma ve parşömenin tüketilmesi.
- **Parşömen kaldırma (Logos, Rebirth Restoration, Upgrade Training):** planda bugger'da; sunucu değişikliği yok.
