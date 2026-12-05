# Hareket ve savaş denetimi (bold, 2026-12-05)

Karşılaştırma kaynağı: orijinal istemci (`OPENKO SRC - V1299/Client/WarFare`: `GameProcMain.cpp`, `PlayerMySelf.cpp`) ve Myko sunucu kodu (`AttackHandler.cpp`, `CharacterMovementHandler.cpp`, `ZoneChangeWarpHandler.cpp`). Canlı ölçümler gerçek sunucuda, GM olmayan geçici test karakteriyle yapıldı.

## Düzeltilenler

| # | Önem | Sorun | Düzeltme | Canlı sonuç |
|---|---|---|---|---|
| 1 | **Kritik** | Hançerli hırsız R ile hiç hasar veremiyordu. Client saldırıda "mesafe 10" bildiriyordu, hançerin menzili 5; sunucu sessizce yok sayıyordu. | Bildirilen mesafe = `min(10, silah menzili)` (commit 006820f) | Önce: 10 → 0/3 cevap, 5 → 3/3. Sonra: 9 vuruş, canavar öldü, aralık 1,09 sn |
| 2 | Orta | Yürürken/koşarken arkası dönük bile R vuruşu gidiyordu. Orijinalde hedef önde olmalı (bakış · yön > 0,7). | Aynı şart eklendi (dururken karakter zaten hedefe döner) | Arkası dönük 0, öne bakarken 1 vuruş |
| 3 | Orta | Dururken dönüş sunucuya bildirilmiyordu (`WIZ_ROTATE` iki yönde de yoktu): diğer oyuncular dönüşü görmüyordu. | Gönderme (4 sn'de bir) ve alma eklendi | İkinci hesap yayını aldı, açı farkı 0,004 rad |
| 4 | Düşük | C ile oturunca hedef siliniyordu; Z ile hedef seçmek ayağa kaldırıyordu. | Orijinal gibi: saldırı durur, hedef kalır; saldırı, yürüme ve sahneye sol tık ayağa kaldırır | C'de hedef kaldı, R ayağa kaldırıp saldırdı |

## Açık: düzeltilmesi gereken

- **Saldırı hızı büyüleri etkisiz (Orta; skill sistemi → bugger).** `MAGIC_TYPE4.AttackSpeed` client verisinde var (`tip4.saldiriHizi`) ama hiç kullanılmıyor: Slow (70), Rage scroll (80), Attack Speed Scroll (130), Madness (170) vuruş aralığını değiştirmiyor. Orijinal: aralık = silah gecikmesi / (AttackSpeed/100). Not: sunucu iki R vuruşu arasında en az 0,9 sn ister. Canlı denenmedi (koddan bulundu).

## Kullanıcı kararı gerekenler

1. **Saldırı menzili.** Bizde yaklaşık 5 m; orijinalde (iki karakterin yarıçap ortalaması + silah menzili/10), normal canavarda yaklaşık 2–3 m. Daha önce "çok yaklaşmak gerekiyordu" diye bilerek 5 m yapılmıştı (commit 14ad25f). Orijinale dönülsün mü?
2. **Çift tık / Ctrl + tık ile saldırı.** Orijinalde canavara çift tık: menzildeyse saldırır, değilse yanına yürür. Bizde yok (yalnız R ve skill). Eklensin mi?
3. **"Savaş sırasında oturamazsın" (4 sn).** Orijinal istemcide böyle bir kural yok, bizim eklememiz. Kalsın mı?

## Küçük farklar (düzeltilmedi)

- Orijinalde karşı ulustan oyuncu ve muhafızların içinden geçilemez; bizde geçilir (canavarlardan orijinalde de geçilir).
- Oturma tuşunda orijinaldeki 3 sn sınırı yok.
- Orijinal hedefe 0,5 m kala durur; bizde tıklanan noktaya kadar yürünür.
- Botlar (`botlar/durum-makinesi.ts`) mesafeyi sabit 10 yolluyor. Botların silahı olmadığı için etkisiz; hançer verilirse aynı hata çıkar.

## Doğru bulunanlar

- Koşma 4,5, yürüme 1,5, geri 1,5 m/sn; A/D 60°/sn; hareket paketi 1,5 sn'de bir, 1,5 sn sonraki tahmini konumla; sınıf hız sınırı aşılmıyor.
- Vuruş aralığı = silah gecikmesi (boş el 1 sn, hançer 1,09 sn); 0,9 sn'den hızlı silah veritabanında yok.
- Seçili canavarın canı 2 sn'de bir isteniyor.
- Ölüm penceresi karakterin durumuna bağlı: ölü karakterle girişte de çıkıyor; yeniden doğma çalışıyor.
- Yaylı R, sınıfın okçuluk skill'ini kullanıyor (`docs/protokol.md`).

## Denetlenmeyenler

- Eğim ve duvar çarpışmasının ayrıntısı (duvar uyumsuzluğunda fast çalışıyor).
- PvP canlı deneme (PK bölgesinde iki normal oyuncu gerekir).
- Yüksek gecikmeli (uzak sunucu) bağlantıda konum eşitleme.
