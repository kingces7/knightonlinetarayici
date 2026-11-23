# Standart görev raporu (bütün ajanlar ve oturumlar)

Her görevin sonunda (iş küçük de olsa) müdüre **bu başlıklarla** rapor verilir. Rapor hem müdüre giden mesajda hem de
uzun işlerde `docs/raporlar/<tarih>-<ajan>-<konu>.md` dosyasında yer alır. Bir başlıkta yazacak bir şey yoksa "Yok" yazılır; başlık atlanmaz.

```
## Görev: <kısa ad> (<ajan>, <tarih>)

### 1. Değiştirilen dosyalar
- `yol/dosya.ts` — ne değişti (1 satır)
- Yeni dosyalar ayrıca "(yeni)" diye işaretlenir. Veritabanı (tablo, satır sayısı, yedek tablosu) ve sunucu kaynağı değişiklikleri de buraya yazılır.

### 2. Yapılan işlemler
- Ne yapıldı ve neden (kök neden varsa kanıtıyla). Ölçüm varsa önce/sonra sayıları.

### 3. Bağımlı olduğu sistemler
- Bu değişikliğin dayandığı ya da etkilediği parçalar: ör. sunucu paketi (WIZ_…), veritabanı tablosu, `ek.json` üretimi, harita çıktısı, başka bir ajanın modülü.
- Çalışması için gereken adım varsa (ör. `npm run esya-ek`, GameServer yeniden başlatma, harita yeniden üretme) açıkça yazılır.

### 4. Test sonuçları
- Çalıştırılan testler ve sonuçları (ör. `npx tsc --noEmit` temiz, `npm test` 77/77, betik adı + sonuç).
- Canlı/oyun içi test: hangi hesap, hangi senaryo, sonuç; ekran görüntüsü yolu.
- Test EDİLMEYEN kısım açıkça "doğrulanmadı" diye yazılır.

### 5. Bilinen hatalar
- Kalan hata, eksik, risk; tekrar adımları ve tahmini dosya. Yoksa "Yok".

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- Ortak dosyalarda yapılan değişiklik (main.ts, oyunArayuzu.ts, veri.ts, girisEkrani.ts, secimEkrani.ts…), değişen arayüz/fonksiyon imzası,
  yeni kural, kullanılan test hesabı/karakteri, temizlenmesi gereken şey, kimin neyi beklediği.
```

Kurallar:
- Kısa ve sade Türkçe; sayı ve dosya yolu ver, yorum değil kanıt yaz.
- Şifre ve kişisel veri rapora yazılmaz.
- Commit atılmaz; rapor müdüre gider, commit kararı müdüründür.
