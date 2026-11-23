# Genel test turu — ross (arayüz), 2026-11-21

Yöntem: headless Edge (CDP) + Playwright, adreste `?sessiz`; sunucu testleri yalnız `kotest` hesabıyla (karakter KoTestK). Ekran görüntüleri: `docs/raporlar/ross-test-turu/`. Betikler: `client/scripts/rossTur*.mjs`. Hiçbir şey düzeltilmedi.

## Sonuç tablosu
| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 1 | Login: orijinal yerleşim, 16:9 / dar / geniş / 4:3 | GEÇTİ (4:3 sahne ortalanır, kenarlar siyah) | t1_giris_16x9/dar/genis/kare.png |
| 1 | Login: hata iletisi, sunucu listesi, Enter, Esc, boş alan uyarısı | GEÇTİ ("Wrong ID or password.", liste açılır, Esc geri döner) | t1_sunucu.png, t1_giris_hata.png |
| 1 | Login: **Tab** ID → Password | **KALDI** (hata 1) | betik çıktısı odakTab = BODY |
| 1 | Login: tam ekran | GÖZLE (headless'ta denenemez; `requestFullscreen` var) | — |
| 2 | Taht salonu: Delete sağda, bilgi bloğu, Back/Exit/◀▶ | GEÇTİ (Create/Delete alt alta: boş tahtta Create+Delete) | t2_taht_*.png, bos_taht.png |
| 2 | Taht salonu farklı çözünürlük | GEÇTİ, dar pencerede arayüz küçük (hata 5) | t2_taht_dar.png |
| 3 | Envanter I, Skill K, Harita M (mini harita sabit), Friend/Character U, Command H (Tab/oklar/sarı çerçeve), Yama N (Türkçe), HUD, chat | GEÇTİ | t3_*.png, t3_sohbet*.png |
| 3 | P kısayolu parti penceresini açmıyor | GEÇTİ | betik: partiAcildi=false |
| 3 | Parti penceresi gerçek partiyle / harita zoom dışı NPC | GÖZLE (2 hesap/zoom elle) | — |
| 4 | İpucu: beyaz, mor (+N), sarı Rare, mavi Magic, sarı Unique, yeşil bonus, stack parantezsiz | GEÇTİ | t4_esya.png |
| 4 | Hera takıları: mavi, açıklamasız, yalnız bonus + fiyat | GEÇTİ | t4_esya.png |
| 4 | **Amon/EXP-DC-War Flash açıklaması** (devnotes 21) | **KALDI** (hata 2) | t4_esya.png |
| 5 | Mağaza (Amon), depo (Neria), diyaloglar | GEÇTİ | t5_amon_pencere.png, t5_inn_pencere.png |
| 5 | Tamir modu: çekiç imleci, Esc ile çıkış, NPC'ye tıklayınca kapanma | GEÇTİ | betik tamir/tamirEsc/tamirNpcSonrasi |
| 5 | Gerçek tamir (sağ tık, ücret) | TEST EDİLEMEDİ (kotest karakterinde eşya/coin yok) | — |
| 6 | Tarayıcı kilidi: F12, sağ tık, Ctrl+U, Ctrl+Shift+I, Ctrl+S; sohbet kutusunda da | GEÇTİ | tarayiciKilidiTesti + betik kilit |
| 7 | Korece/bozuk karakter (I, K, M, U, H, HUD) | GEÇTİ (ASCII dışı yalnız ✕ simgesi) | betik çıktısı; yama notları Türkçe harf içerir (istenen) |
| 8 | Kısayol çakışması | GEÇTİ (I K M N H U L C T E O S Z Q B R W A D Tab Esc Enter Home End PgUp/Dn F10 + Shift+M ses: aynı tuşa iki işlev yok) | kod taraması |
| 9 | Yazı tipi/taşma/kırpma | GEÇTİ, gözle (hata 3-5 hariç) | t3_*.png |
| 10 | Konsol hata/uyarı | GEÇTİ (sayfa hatası yok; tek seferlik 404 yeniden üretilemedi, büyük olasılıkla favicon) | betik konsol |

## Bulunan hatalar (önem sırasıyla)
1. **Eşya açıklamalarında ham işaret yazısı (devnotes 21).** EXP/DC/War Flash (+ toplam 373 eşya açıklaması) ipucuda `<font color=@#f4a460@><b>Relogta silinmez. <font color=@#00e5ee@><b>Relog will not erase it.` diye düz metin çıkıyor; renk uygulanmıyor. Tekrar: Amon [Scrolls] → bir flash üstüne gel. Ek: açıklamanın ilk yarısı Türkçe ("Relogta silinmez."), oyun içeriği İngilizce olmalı. Tahmini dosya: `client/src/arayuz/esyaBilgisi.ts` (aciklama satırı; `@#..@` ve `<font>`/`<b>` ayrıştırılmalı) ve veri tablosu/üretici.
2. **Login'de Tab, ID'den Password'e geçmiyor** (odak sayfa gövdesine düşüyor; orijinalde FocusCircular). Neden: resmî UIF'te Edit_PW, Edit_ID'den önce geliyor (DOM sırası). Tekrar: giriş ekranı → ID yaz → Tab. Dosya: `client/src/arayuz/girisEkrani.ts` (`kutuKoy`: Tab'ı yakalayıp öbür kutuya odak ver).
3. **Hera/Hesta diyalog metni** ikisinde de "A great blacksmith like me is hard to find…" (aksesuar/zırh tüccarı için uygunsuz görünüyor). GÖZLE; veri: `donusturulmus/web/oyun/diyalog.json` konuşma no eşlemesi.
4. **Aksesuar ve Rare/Magic adlarında "(+N)" eki**: "Pearl Earring(+2)", "Hero Sword(+1)" (mavi/sarı). Devnotes 17/18 "yükseltilemez" diyor; ad sonekinin görünmesi karışıklık yaratabilir. GÖZLE/karar gerekir.
5. **Dar pencerede taht salonu arayüzü çok küçük** (700×900: düğmeler minik). 16:9/4:3'te sorun yok. Dosya: `secimEkrani.ts` (uiKatman ölçeği yüksekliğe göre).
6. **Test karakterleri silinemedi:** KoTestK/L/M `kotest` hesabında duruyor. `test-karakter-sil.sql` "Cevrimici oyuncu var" diye iptal etti (çevrimiçi oyuncu başka bir oturum olabilir). Oyuncu çıkınca: `powershell -File araclar/sunucu/sql-calistir.ps1 -Dosya araclar/sunucu/test-karakter-sil.sql`.

## Gözle/elle kontrol gerekenler
Tam ekran; parti penceresi gerçek 2 oyunculu parti; harita zoom'da dışarıda kalan NPC noktaları (daha önce yapıldı, bu turda ölçülmedi); gerçek tamir ücreti; Trade/Merchant/Clan (protokol yok: "not available yet"); 3 tahtlı taht sahnesi (bugger'ın işi, ayrı doğrulanmadı).
