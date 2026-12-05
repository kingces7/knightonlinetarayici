# Örs 2. aşama ön denetimi: bugger'ın istek biçimi önerisi (bold, 2026-12-06)

Takı, Reverse, element ve dispel için. Sayılar `ItemUpgrade` eşleştirmesinin taklidinden; veritabanında yalnız `SELECT`. **Canlıda denenmedi** (bu yollar sunucuda kapalı).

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
