## Görev: zayıf ekran kartı senaryosu — ölçüm ve öneri (bold, 2026-12-05)

### Sonuç (kısa)
- **Zayıf ekran kartında** süreyi belirleyen piksel işi; en pahalı parça **arazi** (gizlenince kare süresi Moradon %62, El Morad %81 düşüyor).
- **Zayıf işlemcide** süreyi belirleyen **çizim çağrıları** (231'in 134'ü harita nesneleri) ve three.js'in sahne dolaşması; çözünürlüğün etkisi yok.
- Kar, gölge katmanı, su ve doku belleği (Moradon ~100 MB, El Morad ~160 MB) darboğaz **değil**.

### Öneriler
| # | Ne | Kazanç (ölçülen) | Süre | Risk | Sahip |
|---|---|---|---|---|---|
| 1 | **"Düşük grafik" ayarı**: çözünürlük %75, kenar yumuşatma (MSAA) kapalı, arazi karo eğik süzmesi 8×→2×, nesne dokuları en çok 4×. Varsayılan değişmez; seçilince sayfa yenilenir (MSAA ancak açılışta kapanır). | Yazılım çiziminde Moradon 518→155 ms (−%70), El Morad 396→111 ms (−%72). Gerçek zayıf kartta kazanç daha küçük olur. | 3–4 sa + arayüz 1–2 sa | Düşük | bugger (`main.ts`), fast (`arazi.ts`, `nesneler.ts`), ross (ayar düğmesi) |
| 2 | **Harita nesnelerinin çizim çağrılarını birleştirmek** (aynı boy dokular tek doku dizisinde). Yalnız zayıf işlemcili bir bilgisayar gerçekten zorlanırsa. | Üst sınır: nesneler gizliyken kare süresi ~%30 kısalıyor (işlemci 6× yavaş); gerçekçi beklenti daha düşük (tahmin, ölçülmedi). | 1–2 gün | Orta (saydam/animasyonlu dokular, görüntü farkı) | fast |

Tek satırlık ara adım (ayar beklemeden herkese): arazi karo süzmesi 8×→4× → yazılım çiziminde −%15/−%17, görüntü farkı çok az.

**Önerilmeyen:** uzak canavar canlandırmasını seyreltmek (üst sınır ~2 ms / 40–60 ms kare), karı azaltmak (≤%5), gölgeyi kapatmak (0), harita parça bölmesini kapatmak (`?hucre=0`: Moradon 231→189 çağrı ama El Morad'da üçgen 91b→272b).

### Ölçümler
Donanım: yalnız RX 7800 XT + Ryzen 5 5600 var; zayıf donanım **taklit edildi**: yazılım çizimi (SwiftShader) ve CDP ile işlemci 6× yavaşlatma. Sunucusuz haritalar, 1280×720.

**Sahne (1920×1080):** Moradon 231 çağrı, 136 bin üçgen (sunuculu oyunda 285–313 çağrı); El Morad 151 çağrı, 91 bin üçgen. Nesneler: 134 / 93 çağrı.

**Ekran kartı (SwiftShader, kare çizim süresine etkisi; temel Moradon ~505 ms, El Morad ~390 ms):**

| Deneme | Moradon | El Morad |
|---|---|---|
| arazi gizli | −%62 | −%81 |
| nesneler gizli | −%36 | −%17 |
| çözünürlük %75 / %50 | −%35 / −%58 | −%28 / −%56 |
| MSAA kapalı | −%29 | −%42 |
| arazi süzme 4× / 2× / 1× | −%15 / −%28 / −%38 | −%17 / −%34 / −%45 |
| nesne süzme 1× | −%12 | −%11 |
| görüş 600→300 m | −%8 | −%23 |
| kar / su / karakterler gizli | ≤%5 | ≤%5 |
| gölge katmanı kapalı (`?golge=0`) | 0 | yok |

Arazi gölgelendiricisi içinde: ikinci karo dokusu −%9…−%18, yön tablosu + üs alma −%8, arazinin en son çizilmesi kazanç yok.

**İşlemci (6× yavaş):** Moradon kare 35–42 ms, El Morad 29–34 ms. Nesneler gizli ~−%30, karakter + canavar gizli ~−%25, çözünürlük etkisiz. Profil (59 ms'lik karede): matris güncelleme ~9 ms, görünürlük ayıklama ~3,5 ms, kar hesabı 1,5 ms, kalanı çizim çağrıları. Bu ölçümler turdan tura ±%30 oynadı.

### Ölçüm tuzağı ve düzeltme gereken şey
- Kare sınırı kapalıyken kareler arası süre ekran kartını **ölçmez**; süre `render` + 1 piksel okuma ile alındı.
- **Önceki raporumdaki 1 FPS düzeltmesi eksik:** `--disable-gpu-vsync` boş sayfada yetiyor, **oyun sayfasında yetmiyor** (~30 sn sonra yine 1 FPS). `--disable-frame-rate-limit` de eklenince 150 sn düşmedi. Öneri: `client/scripts/_bold.mjs` `edgeAc` bayraklarına bu da eklensin (kare hızı raporlayan koşularda sayılar sınırsız olur). Bu görevde kod değiştirmediğim için uygulamadım.

### Doğrulanmadı
Gerçek zayıf donanım (dahili ekran kartı, dizüstü); sunuculu kalabalık sahne; önerilerin görüntü onayı (yalnız Moradon'da bir kare karşılaştırıldı); düşük güçte yükleme süresi.

Değiştirilen dosyalar: yalnız bu rapor. Ölçüm betikleri oturumun geçici klasöründe.
