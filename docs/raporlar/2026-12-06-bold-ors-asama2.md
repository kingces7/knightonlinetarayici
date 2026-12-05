# Örs 2. aşama ön denetimi: bugger'ın istek biçimi önerisi (bold, 2026-12-06)

Takı, Reverse, element ve dispel için. Sayılar `ItemUpgrade` eşleştirmesinin taklidinden; veritabanında yalnız `SELECT`. **Canlıda denenmedi** (bu yollar sunucuda kapalı).

## Kullanıcı kararları (2026-12-06) ve yazılan yama

Reverse şimdilik kapalı; element olduğu gibi (Blessed Elemental, unique eşyayı +0 → +1 taşımak için); takı yalnız +0 → +1; rebirth eşyaları yükseltilemez. Aşağıdaki öneri bölümleri karardan öncesine aittir.

`araclar/sunucu/yamalar/ors-asama2.patch` (`ors-guvenlik` üstüne):

| İstek | Kabul edilen tek biçim |
|---|---|
| alt 2, normal | `[eşya, 379221000/379205000/379016000/379021000, boş ya da Trina]` |
| alt 2, element / dispel | `[eşya, parşömen]`: 379020000, 379025000, 379214000, 379229000; 379034000, 379035000, 379138000–379141000, 379215000–379220000, 379230000–379235000 |
| alt 3, takı | `[x, x, x, 379159000, boş ya da 354000000]`, x `byGrade` 0 |

Kalan sıralar boş, yuvalar ayrı. Reverse, alt 7 ve `ItemType` 11/12 eşyalar reddedilir. **Not:** rebirth eşyalarda bugün eşleşen tek işlem dispeldi (6 parşömen, 150'şer eşya); karar gereği o da kapandı. Takıda +0 → +1 yalnız `Accessory Compound` ile var (77 takı): %70, yüzük Trina'sıyla %100, **100.000.000 para**.

Geçici tam kopyada `patch --binary -p0` + MSBuild Release x64 hatasız. Kurulunca canlı test gerekiyor.

## Karar gerektiren: Reverse'e en düşük seviye şartı

Reverse her satırda %100 (500.000 para + parşömen; `[Scrolls] Charon` satıyor). Eşyayı yeniden doğuş sürümüne çeviriyor.

| Kaynak seviye | Hasarı/zırhı olan dönüşüm | %10'dan fazla güçlenen | En büyük artış |
|---|---|---|---|
| **+1** | 127 | **127** | **%43** (Mirage Dagger +1: 61 → 87) |
| +4 | 4 | 1 | %34 |
| +7 | 735 | 0 | %2 |
| +8 | 726 | 0 | %6 |
| +9 | 694 | 0 | %9 |
| +10 | 537 | 9 | %14 |

+7 ve üstünde dönüşüm güç olarak eşit; +1'den bedelsize yakın bir sıçrama. **Öneri:** sunucu Reverse'ü yalnız `byGrade >= 7` eşyada kabul etsin. Karar kullanıcının; karar gelene kadar Reverse kapalı kalsın.

## Onaylanan biçimler

| Yol | Biçim | Bulgu |
|---|---|---|
| Takı (alt 3) | `[x, x, x, 379159000..379164000, 0 ya da 354000000]`, 354000000 yalnız 379159000 ile; kalan boş; yuvalar ayrı; sıra zorunlu | 246 eşleşme, hepsi takı (tür 91–95); %70 ya da %100; yanabilen tuzak yok |
| Element, dispel (alt 2) | `[eşya, parşömen, 0]`; kalan boş | Hepsi %100; seviye değişmiyor (aşağıdaki istisna); tuzak yok |
| Trina | mevcut kural yeter | |
| Alt 7 | kapalı kalsın | |

Takıda başarısızlık üç takının üçünü de götürüyor (ilki yanıyor, diğer ikisi tüketiliyor). Alt 3 cevabında yanma sonucunda **logos baytı yok**.

## bugger'ın "aynı türde seviye atlatan reddedilsin" kuralı

Gerek yok. Reverse'te seviye atlayan satırların hepsi tür de değiştiriyor (5→11, 4→12), kural onları yakalamaz. Yakaladığı tek grup Blessed Elemental ile `<selfname>` kahraman silahlarının +0 → +1 olan 100 satırı; bunlar normal parşömenle hiç yükselmiyor.

## Veri notu

`Panic` (145912437–439, +0) Reverse ile Large Breaker +1 / +5 / **+11** oluyor. Bu üç eşya ve `<selfname>` Adaga kaynağı ganimet gruplarında ve satıcıda yok (görev ve takas tabloları taranmadı). Önerilen `byGrade >= 7` şartı bunları da kapatır.

Yalnız %100 adımlarla ve önerilen biçimlerle +1 bir eşyadan en fazla +3'e çıkılıyor; sonsuz döngü yok.

## Canlı uçtan uca test (yama kurulu, 2026-12-06 01:40): 25 / 25

Geçici `KoOrs` (GM değil), Moradon örsü, istekler doğrudan paketle; sonuçlar yeniden girişte sunucudan okundu.

| Deneme | Sonuç |
|---|---|
| Reverse; alt 7; rebirth eşyada dispel; element + fazladan sıra; Reduce; takıda yanlış parşömen, aynı yuva, +7 kolye, alt 2 ile, fazladan sıra; eski boş sıra açığı | hepsi kod 4; sonrasında envanter ve para birebir aynı |
| Element → dispel (Mythril Staff +3) | ikisi de kod 1, beklenen numaralar |
| Blessed Elemental, `<selfname>` mızrak +0 → +1 | kod 1 |
| Takı +0 → +1, yüzük Trina'lı ve Trina'sız | ikisi de kod 1; ilk yuvada +1, diğer iki takı ve Trina gitti; 2 × 100.000.000 para |
| Normal +1 → +2 | kod 1 |
| Son para, parşömenler, dokunulmayan eşyalar | birebir beklenen |

Takının yanma yolu bu turda çıkmadı (şans tuttu); bugger kendi canlı denemesinde gördü (logos baytı yok). Geçici karakter silindi.

**Kullanıcı kararları (2026-12-06):** rebirth eşyada hiçbir örs işlemi yok (dispel kapalı kalıyor); takı ücreti 100M şimdilik aynı.
