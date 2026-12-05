# Giriş arka planı ve yükleme ekranı (fast, 2026-12-05)

## 1) Anlık görünen kadın savaşçı
- **Nereden geliyordu:** giriş sahnesinin arkasına "3B sahne yoksa görünsün" diye konan sabit resim (`donusturulmus/web/arayuz/doku/giris_orijinal_arka.png`). Canavar modeli yüklenene kadar o görünüyordu.
- **Düzeltme:** arka plan düz siyah (`client/src/arayuz/girisEkrani.ts`). Görünmez tarayıcıda canavar bilerek geciktirildi: önce siyah + giriş çubuğu, sonra yalnız canavar; eski resimler hiç istenmiyor.

## Silinen dosyalar (yalnız bizim dönüştürdüklerimiz; orijinal oyun dosyalarına dokunulmadı)
Hepsi `donusturulmus/web/arayuz/doku/` altında:

| Dosya | Boyut | Neydi |
|---|---|---|
| `giris_orijinal_arka.png` | 453 KB | Karus savaşçılı sabit arka plan (görünen resim) |
| `giris_orijinal_el_arka.png` | 435 KB | El Morad karşılığı |
| `orijinal_giris_arka.png` | 453 KB | aynı resmin ara kopyası |
| `lilith.png` | 8.023 KB | Myko'nun kendi giriş arka planı |

**Kazanılan yer: 8,93 MB.**

- `lilith.png`'nin küçük parçalarını Genie ve eşya birleştirme pencereleri de kullanıyor; bu pencereler oyunda henüz yok. Yapılırlarsa `npm run arayuz` dosyayı yeniden üretir.
- `npm run arayuz` ya da `giris-orijinal*.ts` yeniden çalıştırılırsa bu resimler geri gelir (oyun giriş ekranında yine kullanmaz). Kurulum adımlarından `giris-orijinal*.ts` çıkarıldı.

## 2) Yükleme ekranı
- **Önce:** dört afiş sırayla dönüyordu (Karus, El Morad, etkinlik, 1298'in ortak afişi).
- **Şimdi:** yalnız klasik ekran, KnightEmpire client'ının `co_loading_us` penceresi: yarı Orc yarı insan yüzü, "www.nttgame.com / KNIGHT" logosu, yazı ve ilerleme çubuğu. Siyah zeminde, orijinal oyundaki gibi 1024×768 ekrana göre ortada.
- **Neye dayanarak:** client'ın arayüz tablosunda (`UIs_us.tbl`) yükleme penceresi `ui\co_Loading.uif`; aday pencerelerin hepsi çizilip karşılaştırıldı. nttgame, oyunun o dönemki yayıncısı. **Gerçek bir 1098 oyununun ekran görüntüsüyle karşılaştırılamadı** (elimizde yok).
- Sol üstteki sürüm yazısı (`Ver.`) önceki gibi gizli.

## Doğrulama ve kalanlar
- `tsc` temiz; yükleme ve giriş ekranı 1366×768'de görüntülendi, sayfa hatası yok. Gerçek girişle (karakter seçip harita yüklerken) denenmedi.
- "Sabit sürüm" (5180 portu, `dist-oyun`) kullanılıyorsa yeni yükleme ekranı için `client/` içinde `npm run oyuncu-derle` gerekir.
- Artık kullanılmayan `ka_loading` / `el_loading` / etkinlik afişlerinin resimleri silinmedi (istek yalnız giriş arka planlarıydı).
