# Arayüz yazı tipi, kalınlık ve boyutu: orijinal ile karşılaştırma (ross, 2026-12-06)

İstek (kullanıcı): oyundaki bütün UI yazıları orijinaldeki font, kalınlık ve boyutta olsun. Bu belge **analizdir**; kod değişmedi. Çözümleme betiği: `client/scripts/rossYaziKutuAnalizi.mjs`. Ekran görüntüleri: `donusturulmus/rapor/ui-20261206/h3/`.

## 1. Kısa sonuç

| | Orijinal | İstemci şimdi | Durum |
|---|---|---|---|
| **Yazı tipi** | `.uif` adı; Myko exe'si "MG Basic" dışındaki her adı Verdana yapar (2026-12-05 exe incelemesi). Kafa üstü adlar MG Basic | Verdana (`stil.css:1,104`), adlar MG Basic | **Uyumlu** |
| **Kalınlık** | `.uif` bayrağı: bit 1 = kalın, bit 2 = italik (`N3UIString.cpp:383`) | `orijinal.ts:230`: `f & 1` kalın, `f & 2` italik | **Uyumlu** (üstüne yazan yerler aşağıda) |
| **Boyut** | `.uif` boyu `b` **nokta** birimidir: `px = b × 96/72 = b × 1,333` (`DFont.cpp:91`: `-MulDiv(b, DPI × ölçek, 72)`, ölçek 1,0) | `orijinal.ts:228`: **`b × 1,15` px** | **%14 küçük.** Bilinçli kısıt: 1,333 ile bazı etiketler kutuya sığmıyor (bölüm 4) |
| Sohbet / Information | `Option.ini [FontState]` `ChatFontSize=10`, `MsgFontSize=10` → 13,33 px | 14 px / 12 px | küçük sapma |
| Eşya ipucu | `ToolTipHeight=12`, `ToolTipBold=1` → 16 px kalın | 16 px kalın (`stil.css:46`) | **Uyumlu** |
| Kafa üstü ad | `IdHeight=12`, `IdBold=0` → 16 px MG Basic; `ClanHeight=12` | 22 px / 18 px, kalın değil | Bilerek büyük (kullanıcı kararı; dokunulmaz) |

Ana bulgu: tek bir sapma çoğu pencereyi etkiliyor: **pencere yazıları `b × 1,15` ile çiziliyor, orijinal `b × 1,333`**. Üstüne, pencere kodlarında **yaklaşık 50 yerde yazı boyutu elle (satır içi) yeniden yazılmış** (`grep` sayımı: 53 satır + `stil.css`'te 32 bildirim); bunların çoğu orijinalden küçük ya da büyük (bölüm 5). Bu yüzden "tek tek karşılaştır" yerine önce merkezî çarpanı ve değişkenleri düzeltip sonra sapma satırlarını eritmek en kısa yol.

## 2. Orijinal kuralların kaynağı

- `OPENKO SRC - V1299/Client/N3Base/N3UIString.cpp:371-383`: `.uif` yazı öğesi `yazı tipi adı, boy (uint32), bayrak (uint32), renk` okur; `SetFont(ad, boy, bayrak & BOLD, bayrak & ITALIC)`.
- `N3Base/DFont.cpp:91-97`: `nHeight = -MulDiv(boy, GetDeviceCaps(LOGPIXELSY) × ölçek, 72)`; `CreateFont(nHeight, … FW_BOLD/FW_NORMAL … ANTIALIASED_QUALITY, ad)`. Negatif yükseklik = em yüksekliği: CSS `font-size` ile aynı anlam. 96 DPI'da `boy × 1,333` px. (Windows ölçekleme %125/%150 ise oyun sanal 96 DPI'da çalışır; bu yüzden 1,333 sabit alınır.)
- `N3UIString.cpp:134-215`: tek satırlık (SINGLELINE) yazı kutuya sığmazsa **sığan harfler gösterilir, kalanı kesilir** (soldan hizalı). Çok satırlı yazı kutu genişliğinde satır kırar. İstemcideki `overflow: hidden` bunun karşılığıdır (piksel kesimi; orijinal harf sınırında keser).
- `KnightEmpire/Option.ini [FontState]`: `ChatFontSize=10`, `MsgFontSize=10`, `IdHeight=12`, `IdBold=0`, `ClanHeight=12`, `ClanBold=0`, `ToolTipHeight=12`, `ToolTipBold=1`.
- Tek gerçek ekran verisi (kullanıcının verdiği ölüm kutusu görüntüsü): `usko_el_messagebox_us` `Text_Message` `b=11` → görüntüde ≈15 px (1,333 × 11 = 14,7). 1,15 ile 12,7 px olurdu: orijinal formül doğrulanıyor.

## 3. Veri: orijinal `.uif` yazıları (18.897 sabit yazı, 998 pencere)

- Yazı tipi adları: Gulim (`굴림`) 6.960, Verdana 3.819, Arial 3.540, Tahoma 508, diğer Korece adlar. Resmî 1298 (`usko_`) 182/183 Arial. Myko exe'si hepsini Verdana'ya çevirir.
- Boylar: 10 (8.281), 9 (3.786), 11 (1.649), 12 (1.179), 8 (759), 14, 16, 20.
- Kalın bayrağı olan yazı: Myko'da %72 (11.454 / 15.910), resmî 1298'de %74.

## 4. Ölçüm: hangi çarpan kutulara uyuyor?

Her sabit yazı için kutu genişliğine tek satırda sığabilecek en büyük `px / b` oranı hesaplandı (Verdana ve Arial ölçüleriyle). Tabloda **"1,15 ya da 1,333 çarpanıyla kutuya sığan yazı yüzdesi"** var (kısa etiketler, n = yazı sayısı).

| Küme | n | 1,15 ile sığan | 1,333 ile sığan | Not |
|---|---|---|---|---|
| Resmî 1298, Arial ölçüsü | 155 | %100 | **%97** | Resmî tasarım Arial + `b × 1,333` ile yapılmış |
| Resmî 1298, Verdana ölçüsü | 155 | %98 | %74 | Verdana, resmî kutulara dar |
| Myko, UIF adı Verdana | 2.317 | %95 | **%77** | Myko'nun kendi Verdana yazıları bile 1/4'ü 1,333'te sığmıyor (yer tutucu metinler dahil) |
| Myko, UIF adı Arial | 2.669 | %94 | %87 | |
| Myko, UIF adı Gulim (Verdana ölçüsü) | 4.425 | %85 | %72 | Gulim için tasarlanmış, Verdana geniş |
| Myko, hepsi (Verdana) | 10.487 | %87 | **%72** | |

Yorum: 1,15, "etiketlerin %5'inden azı taşsın" diye seçilmiş. Orijinal formül (1,333) uygulanırsa Myko pencerelerinde etiketlerin yaklaşık **%28'i kesilir** (orijinal oyunda da, Verdana ile aynı şey olurdu; bu yüzden gerçekte Myko'da kırpılma görülüyor olabilir). Deneyi görmek için: `h3/1-115.png` (şimdiki), `h3/2-133.png` (b × 1,333; "Experience Point", "Defense", "Information" kesilir), `h3/3-beceri-115.png` / `4-beceri-133.png`.

## 5. İstemcideki sapmalar (yer yer)

Boyut sütunu: şimdiki → orijinal (`b` → `b × 1,333`). "?" = o öğenin `.uif` boyu henüz eşlenmedi; adım 2'de otomatik çıkarılacak.

**Genel katmanlar**

| Yer | Şimdi | Orijinal | Not |
|---|---|---|---|
| `orijinal.ts:228` UiPencere çarpanı | `b × 1,15` | `b × 1,333` | Merkezî değişken olacak |
| `stil.css:104` `.ui-yazi` satır yüksekliği | 1,1 | font hücre yüksekliği (≈1,2) | Küçük; birlikte bakılacak |
| `oyunArayuzu.ts:1736` sohbet | 14 px / 18 px | 13,33 px | |
| `oyunArayuzu.ts:1814` Information | 12 px / 15 px | 13,33 px | %10 küçük |
| `stil.css:137-138` `.ui-adet`, `.ui-para` | 12 px | ? | |

**UIF öğelerini elle yeniden boyutlandıranlar (en önemlileri)**

| Yer | Öğe | Şimdi | Orijinal |
|---|---|---|---|
| `oyunArayuzu.ts:2239` | Character: direnç satırları `text_18..23` (Flame Attack…) | 8,6 px | b=9 → 12 px (%28 küçük) |
| `oyunArayuzu.ts:2283` | Skill: `string_list_i` | 11,5 px | b=9 → 12 px |
| `oyunArayuzu.ts:311` | Mail uyarısı "Press L…" | 9 px | b=9 kalın → 12 px |
| `oyunArayuzu.ts:658/666` | Hedef çerçevesi `name` | 17 px, 600 | b=10 kalın → 13,3 px (referans görünüme göre büyük; kullanıcı onayıyla) |
| `oyunArayuzu.ts:2226` | Character satır başlıkları (Hit Point…) | kalın, sarı | b=10 kalın → 13,3 px; renk bizim |
| `magazaPenceresi.ts:59` | `text_title` "Store" | 17 px kalın | b=9 kalın → 12 px (%42 büyük; bilerek) |
| `klanPenceresi.ts:138` | `text_duty`, `text_current_member_count` | 9 px, harf aralığı -0,2 | b=9 → 12 px |
| `alisPazari.ts:177,209` | "Possession…", "Amount to…", liste | 8-9 px, 11 px | b=9 → 12 px |
| `secimEkrani.ts:86` | `text00` (karakter bilgisi) | 13,33 px | b=10 kalın → 13,33 px (boy uyumlu; kalınlık bakılacak) |
| `karakterOlustur.ts:148` | ulus açıklaması | 14 px | b=10 → 13,33 px |
| `davetPenceresi.ts:43,122,142` | Mesaj kutusu `Text_Message`, düğme | 14,5-15 px, düğme 15 px | b=11 kalın → 14,7 px; düğme b=12 kalın → 16 px (ölüm kutusu görüntüsünde kalın görünmüyor: bayrak/kalınlık sorusu) |
| `davetPenceresi.ts:89`, `girisEkrani.ts:231`, `partiPanosu.ts:199`, `mektupPenceresi.ts:138`, `oyunArayuzu.ts:1742` | metin girişleri (`Edit`) | 11-14 px | UIF'te `Edit` yazı boyu (b=10 → 13,33 px) |

**Bizim yaptığımız (orijinalde karşılığı olmayan) yazılar**: `degisimPenceresi.ts` (Eşya Değişimi, 11-16 px), `yamaNotlari.ts` (11 px), `mastermindPenceresi.ts`, `magazaPenceresi.ts:72-91` (tamir/sekme düğmeleri 10-12 px kalın), `girisEkrani.ts:74,199,237` (durum yazıları kalın 12-16 px), `secimEkrani.ts:30-42`, `karakterOlustur.ts:98,126`, `oyunArayuzu.ts:387,1757,1961,2031,2131`. Orijinal değer yok; ortak değişkenlere (aşağıda) bağlanıp tutarlı hale getirilecek.

## 6. Öneri ve sıra (her biri ayrı -U3 yama + test)

1. **Merkezî değişkenler:** `stil.css :root { --yazi-olcek: 1.15 }` (şimdilik aynı değer) ve `UiPencere` bunu okusun; ayrıca `--yazi-sohbet`, `--yazi-bilgi`, `--yazi-ipucu`, `--yazi-ad`. Davranış değişmez; sonraki adımlar tek yerden ayarlanır.
2. **Otomatik karşılaştırma aracı:** açık her pencerede, UIF boyundan (b × çarpan, kalınlık) hesaplanan beklenen değerle gerçek (computed) değeri karşılaştırıp sapma tablosunu üretir (bu belgedeki "?" satırları dolar).
3. **Satır içi sapmaların silinmesi:** UIF öğelerinde elle verilen boyutlar (bölüm 5, ikinci tablo) kaldırılır; yalnız gerçekten sığmayan yerde pencereye özel `shortcut:` notlu istisna kalır.
4. **Sohbet ve Information:** 13,33 px.
5. **Çarpan kararı (kullanıcı):** 1,15 → 1,333 geçişi. Tam orijinal boyut, ama Myko pencerelerinde etiketlerin ~%28'i kesilir (orijinal gibi). Seçenekler: (a) 1,333 ve kesilmeyi kabul; (b) 1,333 ve yalnız sığmayanlara pencere başına küçültme; (c) 1,15'te kal. **Önerim (b)**; ama bunun için kullanıcının orijinal oyundan 2-3 pencerenin ekran görüntüsünü (Character, Inventory, Skill) görmem gerekir: etiketler orijinalde gerçekten kesiliyor mu, hangi boyda?

## Sonuç (2026-12-07, uygulandı)

Kullanıcı (b)'yi seçti. `--yazi-olcek` = 4/3; sığmayan etiket `orijinal.ts sigdir()` ile kendiliğinden küçülür (en çok 0,6 katına). Bölüm 5'teki `.uif` öğelerine elle verilen boyutlar silindi. Ölçüm (68 pencere şablonu, 1.254 sabit yazı): kutuya sığmayan 0, küçültülen 155. Bilerek dokunulmayanlar: kafa üstü adlar, hedef çerçevesi adı (17 px), eşya adedi/Coin yazısı, bizim eklediğimiz (orijinalde olmayan) denetimler. Aşağıdaki sorular ekran görüntüsü beklenmeden kapandı.

## 7. Karar/bilgi bekleyen sorular

- Kullanıcıdan: orijinal oyunda (Myko ya da resmî) Character ve Skill penceresinin ekran görüntüsü (1024x768 ya da 1280x720, Windows ölçeği %100), mümkünse yazılar kalın mı seçilebilsin diye yakın.
- Kalınlık: ölüm/mesaj kutusunda `.uif` kalın (f=1) diyor, ama kutu kodu (`davetPenceresi.ts`, kullanıcının orijinal görüntüsüne göre yazılmıştı) normal ağırlıkta. Exe bazı yazılarda kalınlığı yok sayıyor olabilir; yeni görüntülerle kesinleşecek.
