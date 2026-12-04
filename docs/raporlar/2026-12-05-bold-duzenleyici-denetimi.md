## Görev: düzenleyicilerin güvenlik ve veri bütünlüğü denetimi (bold, 2026-12-05)

Kapsam: Drop Editor (`/__ganimet`), Exchange Editor (`/__degisim`), Map Editor (`/__duzenleme`), fast'in o andaki **commit edilmemiş** çalışma ağacı. Kod değiştirilmedi.

### Sağlam olanlar (denendi)
- **Başka siteden çağrı kapalı:** yabancı Host, `cross-site`, yabancı/`null` Origin, düz metin ve form gövdesi, 100 KB (harita: 5 MB) üstü reddediliyor; ön uçuş (OPTIONS) CORS izni vermiyor. Sunucu yalnız `localhost` dinliyor.
- **Hatalı değerler:** 53 deneme (eksi, taşma, ondalık, yazı, `null`, olmayan canavar/eşya/grup, SQL parçası) 400/404/409 döndü; tablolar ve geçmiş değişmedi.
- **XSS yok:** düzenleyici sayfalarında ham HTML yazımı yok.
- **Eşzamanlılık (ganimet, takas):** aynı listeye iki sekmeden → biri 200, diğeri 409; aynı anda 4 yeni grup → 4 farklı numara.
- **Geri alma:** düşüş, zar, yeni grup, özgün grup, değişim satırı (silme dahil) eski etkin içeriğine dönüyor; aynı numaralı çoklu satırlar (ör. 2452) kendi içeriklerine dönüyor. Grup geri alınınca aradaki 0 boşlukları sıkışıyor (sunucu 0'ları zaten atlıyor).
- Veritabanı hata verirse geçmiş satırı geri alınıyor.
- Sunucu değişim yaması (`degisim.patch`): okuyarak baktım, kopyalama açığı görmedim.

### Bulgular (önem sırasıyla, sahip: fast)
| # | Önem | Bulgu | Öneri |
|---|---|---|---|
| 1 | Orta | **Map Editor, iki sekme:** nesne kaydında son yazan kazanıyor; ilk sekmenin değişikliği uyarısız siliniyor. İkinci sekme bir kez daha kaydederse `.bak` de eziliyor. NPC/canavar bölümü korunuyor, nesneler korunmuyor. | Dosyaya sürüm numarası; sekmenin okuduğu sürüm diskteki değilse 409 |
| 2 | Orta | **Exchange: net kazançlı döngü kurulabiliyor** (1×A → 2×B ve 1×B → 1×A ikisi de kaydediliyor): oyuncu sınırsız eşya üretir. Tek satırda aynı eşya engelli, iki satırla değil. | Kaydederken döngü denetimi (ya da en azından uyarı) |
| 3 | Orta | **Geçmişte tek bozuk satır** düzenleyiciyi kilitliyor: geçmiş listesi ve geri alma 500, Exchange'de **yeni kayıt da** 500. `gecmis.jsonl` git'te: birleştirme çakışması işareti bunu yapar. | Okunamayan satırı atla ve bildir |
| 4 | Düşük-orta | **Grup adı dosyası yazılamazsa** (salt okunur ya da başka program tutuyorsa) grup veritabanına yazılıyor ama geçmiş satırı siliniyor: geri alınamayan sahipsiz grup; her yeniden deneme yenisini açar. | Önce ad dosyasını yaz, ya da bu durumda geçmişi koru |
| 5 | Düşük-orta | **Geri almada geçmişteki değerler denetlenmeden SQL'e giriyor** (`geriAl`: `k.sIndex`, `k.sid`; takasta `k.kayitNo`). Hazırlanmış bir geçmiş satırı geri alınınca `K_MONSTER` seviyesi değişti (geçici kopyada; takasta 400 dönmesine rağmen sorgu çalıştı). Dosyaya yazabilen biri gerekir; dosya git'te. | Bu üç değeri de `tam()`'dan geçir |
| 6 | Düşük | Düzenleyici SQL'i eşzamanlı: CSV 0,8 sn sürerken oyun sayfası isteği aynı süre bekledi. SQL Server kapalıyken daha uzun kilitlenir (ölçülmedi). | Bilinen kısayol; gerekirse asenkron |
| 7 | Düşük | Exchange, `Countable=1` ve `Kind=255` olan 11 eşyada 9999 adede izin veriyor; sunucu bunları yığılmaz sayıyor, takas hiç gerçekleşemez. | Editörde de yığılmaz say |

Map Editor kaydı olmayan NPC/canavar numarasını denetlemiyor; veritabanına yazan `duzenleme-uygula.ts` denetliyor (kodu okundu, çalıştırılmadı).

### Yaklaşan fiyat düzenleme için
Aynı kalıp: yalnız tam sayı, alt ve üst sınır (şu an en pahalı eşya 200.000.000), sayfanın gördüğü eski değeri karşılaştır, geçmiş + geri al. Sunucuda NPC alışverişinde taşma denetimi var, bazı yollar (`BundleSystem`) `uint32` çarpıyor; üst sınır önemli.

### Yöntem ve sınır
Ayrı test sunucusu (5192) geçici veritabanı kopyasına (`KE_BOLD_TEST`, silindi) ve geçici geçmiş dosyalarına yönlendirildi; Map Editor geçici klasörde (5196). Denetim sonrası `ganimet-duzenlemeleri/`, `harita-duzenlemeleri/` ve gerçek tablolar öncesiyle aynı. Denenmedi: "görünüm yenile" ucu (dönüştürülmüş dosya yazar), iki ayrı Vite sunucusundan aynı anda yazma, tarayıcı arayüzünün kendisi.
