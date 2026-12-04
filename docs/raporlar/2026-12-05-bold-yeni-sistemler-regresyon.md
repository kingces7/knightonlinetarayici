## Görev: yeni sistemlerin uçtan uca regresyonu (bold, 2026-12-05)

Gerçek sunucu, iki GM olmayan geçici karakter (`KoBoldGA` lv30, `KoBoldGB`); seviye ve Coin GM komutuyla verildi. Karakterler ve test mektubu silindi, `KoBoldKlan` dağıtıldı, klan üye sayıları doğru.

### Sonuç: istenen akışların hepsi çalışıyor
| Sistem | Doğrulanan | Sonuç |
|---|---|---|
| Klan | otomatik klandan ayrılma, kurma (500.000 Coin), pencere, davet ret/kabul, atma, dağıtma | geçti |
| Mektup | gönderme (1.000 Coin), alıcıda zarf, liste, okuma, silme | geçti, Türkçe harf hariç (bulgu 1) |
| Parti panosu | kayıt, diğer oyuncunun görmesi, panodan davet → parti, kaydı silme | geçti |
| F9 kamera | 4 görünüm sırayla, seçim saklanıyor | geçti |
| Mağaza sekmeleri | Weapon Merchant: Tümü/Silah/Zırh süzme, süzülmüş listeden alış | geçti |
| Skill bekleme | Sprint: beklemede basış sessiz; buff bitince yeniden atılıyor | geçti (not 6) |

### Bulgular (sahip: bugger)
1. **Mektupta `ğ ı ş` → `g i s`.** Gönderilen `çğışöü`, `MAIL_BOX.strMessage`'da `çgisöü`. Yordam parametreleri `nvarchar`, sistem kod sayfası 1254; harfler sunucunun veritabanına yazarkenki dönüşümünde kayboluyor (büyük olasılıkla `DBAgent` parametreyi `varchar` bağlıyor; doğrulanmadı). Sohbette aynı sorun var mı bakılmadı.
2. **Klana katılan oyuncu "Successfully joined the clan." iletisini iki kez görüyor.** Sunucu paketi iki kez yolluyor (`ReqKnightsJoin`: bölgeye yayın + doğrudan). Öneri: `main.ts` `klanSunucudan` — `klanim.no === p.klanNo` ise iletiyi yazma.
3. **Daveti reddeden oyuncuda da "The user has declined." kutusu açılıyor.** Sunucu ret sonucunu iki tarafa yolluyor (`KnightsJoinReq`). Öneri: kendi reddettiğimiz davetin 11 cevabını yok say.
4. **Klan sonucu "O K" kutusu Enter ile kapanmıyor** (`main.ts` `klanIletisi`; açık kalınca klan penceresindeki düğmeleri örtüyor).
5. **Sohbete `/town` yazınca "Özel mesaj için: /ad mesaj" çıkıyor;** Town yalnız Command (H) penceresinden çalışıyor. Yeni bozulma değil, eksik komut.
6. Not: Sprint beklemesi bitip buff sürerken basınca "Sprint failed" (sunucu reddi); orijinal davranış gibi görünüyor.

### Doğrulanmadı
Klan yardımcı atama/devir (protokol commit'inde doğrulanmış), mektupta ekli eşya, mağazada satış, parti panosunda lider "üye arıyorum" kaydı.

Değiştirilen dosyalar: yalnız bu rapor. Ölçüm betikleri oturumun geçici klasöründe.
