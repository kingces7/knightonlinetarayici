## Görev: son güncellemenin (commit 0555218) oyun içi kabul testi (bold, 2026-11-28)

Ortam: Edge `--headless=new --use-angle=d3d11 --mute-audio` (CDP 9471), adreste `?sessiz`, gerçek LogIn/GameServer/köprü/Vite, GM hesabı `varuna` (ana karakter varuna), 50 bot canlı (dokunulmadı). Ekran görüntüleri depo dışında: `C:\Users\batuh\AppData\Local\Temp\claude\c46c7ea249d14d8e\f5e9a0f7-3d4e-4492-9311-b7bd3f32efcb\scratchpad\bold-kabul\`.

### 1. Değiştirilen dosyalar
- `client/scripts/boldKabul*.mjs` (yeni, 22 test betiği; şifre yok, `KO_HESAP`/`KO_SIFRE` ortam değişkeni) — ortak yardımcı `boldKabulOrtak.mjs`, giriş `boldKabulGiris.mjs`, madde betikleri `boldKabul1…7`.
- `docs/raporlar/2026-11-28-bold-kabul-testi.md` (yeni) — bu rapor.
- Oyun/sunucu kodu ve veri DEĞİŞMEDİ. Veritabanı: geçici `KoBoldK` karakteri oluşturuldu, seviyesi 20'ye çıkarıldı (`araclar/performans/test-karakter-seviye-bold.sql`, müdür onaylı 2026-11-23 betiği, yalnız `KoBold%`) ve `test-karakter-sil-bold.sql` ile silindi (ACCOUNT_CHAR yuvası temizlendi: varuna hesabında yalnız `varuna`, bCharNum 1).

### 2. Yapılan işlemler
Madde madde sonuçlar bölüm 4'te. Önemli yöntem notları:
- GM sunucuda her canavarı tek vuruşta öldürür (`Npc.cpp` "GM tek vuruş"), sürekli saldırı ölçülemez. Madde 2-3 için yalnız bu test sayfasında Vite çıktısı yamanarak `WIZ.SALDIRI` ve `WIZ.BECERI` gönderimi engellendi (tarayıcıda, dosya değişmedi); canavar ölmeden client animasyonu ve kovalaması ölçüldü. Client kendi yerel hasar tahminiyle canavarı bir süre sonra "öldürür" (hedef kapanır): ölçüm pencereleri bu yüzden 25 sn ve en çok canlı canavarla yapıldı.
- Kapı geçişi sayfayı yeniler; `?giris=0` + `sunucuyaBaglan` yolu yenilemeden sonra sunucu bağlantısını kaybedip yerel (çevrimdışı) moda düşer ve "kingces" adlı varsayılan yerel karakteri gösterir (sunucuya bağlı değil, gerçek kingces'e dokunulmadı). Kapı geçişleri gerçek giriş ekranı (`?giris=1`) ile denendi.

### 3. Bağımlı olduğu sistemler
Yok değişiklik; test şu sistemlere dayandı: ZONE_INFO/kapı verisi (Ardream, Luferson→Moradon), `Npc.cpp` GM tek vuruş, `esyaAciklama.ts` (flash ipucu), `botlar.html` + `/botlar/durum.json`.

### 4. Test sonuçları

| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 1 | Temel akış (giriş ekranı → taht → Moradon, yürüme, kamera) | GEÇTİ | Giriş ekranı 1,8 sn, taht salonu 6,8 sn, oyuna giriş 4,7 sn. W tuşu 1,5 sn'de z 360→366,8 (anim kos); tekerlek zoom mesafesi 11,5→16,8→7,3; sağ tuş sürükleme kamerayı döndürüyor. `01..06-*.png`, `07-yurume-zoom.png`. Konsolda 1 adet "404" hatası (kaynak adı yakalanamadı, 5173'ten değil; oyunu etkilemiyor) |
| 2 | Devnotes 26: vuruş klibi kesilmesi / bekle'ye dönme / koş-dur titremesi (kılıç ve kılıç+kalkan) | GEÇTİ (engelli saldırı paketiyle; GM'siz doğrulanmadı) | Short Sword (GM Market'ten) + Small Shield (Gargameth'ten) alınıp sağ tıkla giyildi. Kılıç+kalkan 25 sn: 15-16 vuruş klibi, hepsi %94-100'e kadar oynadı, vuruşlar arası `bekle` karesi 0. Yalnız kılıç: aynı (15 vuruş, %97-100). Canavar menzilden çıkınca koşuya geçişte klip yarıda kesilir (kılıç+kalkan 2 kez, kılıç 1 kez) ve koş segmentleri 0,2-2,4 sn (gerçek kovalama): hızlı koş-dur titremesi yok (25 sn'de 2-4 geçiş, önceki hata ~60/sn). Kalkan fark yaratmadı. `21-savas-*.png`, `savas-sonuc*.json` |
| 3 | Devnotes 27: R süren vuruşu / skill'i keser | GEÇTİ | Gerçek 'r' tuşu: vuruş %43'teyken R → aynı karede `bekle`, 1,8 sn'de yeni vuruş yok. Skill (Stroke ve Slash) sürerken (animKilidi 1,2) R → anında `bekle`, kilit 0, saldırı kapalı; ikinci R → saldırı yeniden başlıyor. Buff skill'lerinde (Defense, Sprint) animasyon kilidi zaten yok. `30-R-vurus.png`, `32-skill-R.png` |
| 4 | Ardream/Clan War Ardream/Mini Ardream listede yok | GEÇTİ | Moradon 2 kapı, Luferson 7 kapı (GM ve normal Karus karakter): hiçbirinde Ardream yok (listeler aşağıda). `40-kapi-listesi-0.png` |
| 5 | Luferson → Moradon dönüş kapısı | GEÇTİ | GM: Luferson kapı (447,1617) listesi `Ronark Land, Moradon, Bellua Village, Kalluga Valley, Eslant entrance, Raon Camp`; "Moradon" seçilip Confirm → 3 sn'de Moradon (263,308). Normal Karus KoBoldK (Seviye 20): aynı liste, aynı geçiş, Moradon (260,309). `5b-*.png`, `5c-*.png` |
| 6 | Luferson Flash ipuçları | GEÇTİ | Luferson'daki NPC adı "Lilith [Scrolls]" (435,1644) (Amon El Morad tarafı adı). EXP/DC/War Flash ipucunda ham `<font` yok; metin "Relog will not erase it." cyan renkte okunur, fiyat kırmızı (750.000 / 2.000.000 / 1.250.000). `61-amon-ipucu.png` |
| 7 | Bot paneli | KISMEN | Bot çalışmadığında görünecek "bağlı bot yok" / "veri eski" durumu DENENMEDİ (müdür botları açmıştı, dokunulmadı). Canlı veri: 50/50 bağlı, veri zamanı 0 sn önce, CPU %3,1; `?ornek=1` "ÖRNEK VERİ" şeridiyle çalışıyor; konsol hatası yok. `70-botlar-*.png` |

Kapı listeleri (GM ve normal karakter aynı): Moradon (338,318): El Morad Castle (yalnız GM; Karus karakterde boş), (282,374): Ronark Land, Delos, Luna Valley Entrance, Luferson Castle. Luferson: (378,686) Ronark Land, Raon Camp, Linart Village, Luferson Castle; (1368,1851) Ronark Land, Eslant, Bellua Village, Linart Village; (1709,864) Ronark Land, Raon Camp, Lunar Valley, Kalluga Valley, Bellua Village; (447,1617) yukarıdaki; (987,925) Ronark Land, Luferson Castle, Linart Village, Bellua Village; (914,237) Ronark Land, Linart Village, Bellua Village; (1858,162) Ronark Land, Linart Village. (Ronark Land gri/pasif görünüyor.)

Testte doğrulanmayan: GM'siz gerçek sunucu vuruşuyla sürekli saldırı (kalkan ve kılıçla kullanıcı gözüyle); `tsc`/`npm test` çalıştırılmadı (kabul testi kapsamı dışı).

### 5. Bilinen hatalar / gözlemler
1. **Normal oyuncu Luferson'a giremiyor, seviye 1-19: "You need to be at least level 20 to enter."** Bu kural sunucudan; hata değil, bilgi. Yeni karakter (0 coin, eşyasız) için Luferson kapısı kullanıcıya görünür ama reddediyor; mesaj İngilizce doğru.
2. **Mağaza ipucu fiyatı ≠ gerçek fiyat (Small Shield):** ipucu "Small Shield(+1)  Purchasing Price: 415", sunucu gerçekte 747 Coin aldı (ITEM tablosunda +1 çeşidi BuyPrice 830, %10 indirimle 747; 415 beyaz `Small Shield` kaydındaki yarı fiyat). Bugger (fiyat/mağaza mantığı) / ross (ipucu) bakmalı. Beyaz/mor kuralıyla uyumlu (NPC mor +1 satıyor) ama gösterilen fiyat yanlış.
3. Flash ipuçlarında yalnız "Relog will not erase it." var, ne işe yaradığı yazmıyor (tablo açıklaması buraya kadar; ross/fast için not).
4. **GM'nin seviyesi 1 → 15 oldu** (testte GM tek vuruşu canavar öldürüp XP verdi; `varuna` Seviye 15). Zararsız; ana karaktere dokunmama kuralı gereği not.
5. İlk girişte konsolda kaynağı belirsiz 1 adet 404 (5173 dışı). Takip edilmedi.
6. Kapı geçişinden sonra `?giris=0` yolunda sunucu bağlantısı yok (yalnız test yolu; gerçek giriş ekranında sorun yok).
7. `ZONE_INFO` kapı listesi pencere tek seferde en çok 9 satır gösterir (`isinlanmaPenceresi.ts`); şimdiki en uzun liste 6, sorun yok.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- bugger: madde 2/3 düzeltmeleri (devnotes 26/27) oyunda çalışıyor; kullanıcı gözüyle GM'siz doğrulama hâlâ iyi olur. Fiyat ipucu tutarsızlığı (bölüm 5.2).
- ross: Flash ipucu açıklama metni eksik (5.3).
- müdür: test karakteri silindi, varuna çevrimdışı, Edge (9471) kapatıldı. `varuna` artık Seviye 15 (isterseniz geri alma SQL'i ayrıca verilir; yapılmadı). Betikler commit'e hazır: `client/scripts/boldKabul*.mjs`.
