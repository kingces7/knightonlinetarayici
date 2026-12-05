# Klan bozma: bütün üyelerin klanı kalkıyor mu? (bold, 2026-12-05)

İstek (kullanıcı): klan başkanı klanı bozunca çevrimiçi ve çevrimdışı bütün üyelerin klanı, pelerini ve klan kolluğu kalksın.

## Sonuç

- **Klan kaydı ve klan adı: zaten doğru çalışıyor.** Sunucu, veritabanı ve client'ta kod değişikliği gerekmedi.
- **Pelerin ve kolluk:** ilk turda client ikisini de çizmiyordu; ikinci turda eklendi (aşağıda).

## Zincir (koddan)

1. `KnightsManager.cpp` `KnightsWithdraw`: lider "ayrıl" derse istek dağıtmaya döner.
2. `KNIGHTS_DESTROY` yordamı: `USERDATA.Knights/Fame` ve `USER_KNIGHTDATA.sClanID/Fame` sıfırlanır (çevrimdışılar dahil), `KNIGHTS` satırı silinir.
3. `Knights.cpp` `Disband`: klan sohbetine duyuru; her çevrimiçi üye için `RemoveUser` bölgesine (kendisi dahil) `WIZ_KNIGHTS_PROCESS` görev paketi yollar (klan 0).
4. Client: kendi klanı `main.ts` `klanSunucudan`, başkalarınınki `sunucuDunyasi.ts` `klanEtiketi` ile silinir; ross'un kırmızı klan adı ve yeşil lider çizgisi de kalkar.

## Canlı deneme (görünmez tarayıcı, gerçek sunucu)

Geçici El Morad karakterleri: KoKlanA (lider), KoKlanB (katıldı, sonra çevrimdışı), KoKlanC (çevrimiçi üye); klan KoBoldKlan. `ptah` yerine `varuna` + `tangaroa` kullanıldı: aynı ulustan iki karakter aynı anda oyunda olmalıydı.

| Kontrol | Sonuç |
|---|---|
| Bozmadan önce iki ekranda klan adı ve lider çizgisi | var |
| Bozduktan sonra iki ekranda (kendi ve karşıdaki ad) | klan adı ve çizgi yok |
| Çevrimiçi üyenin sohbeti | `#### the clan KoBoldKlan has disbanded ###` |
| Veritabanı, üç karakter (`USERDATA` ve `USER_KNIGHTDATA`) | klan 0, görev 0 |
| `KNIGHTS` satırı | silindi |
| Çevrimdışı üye sonradan girince | klansız; lider de onu klansız görüyor |
| Sayfa hatası | yok |

Ayrıca salt okuma taraması: silinmiş bir klana bağlı kalmış karakter ya da ittifak kaydı yok.

Temizlik (ilk tur): üç karakter silindi, test hesaplarında yalnız kendi karakterleri kaldı; millet klanı üye sayısı önceki gibi (31). 5192 kapatıldı.

## Kolluk ve klan pelerini (ikinci tur: artık çiziliyor)

Kendi karakterinde ve diğer oyuncularda; klan bozulunca, ayrılınca ya da atılınca hemen kalkıyor. Kral pelerini klana bağlı olmadığı için kalıyor.

| Parça | Kural | Kaynak |
|---|---|---|
| Kolluk | klan derecesi 1–5 → `item/clanaddon_0<ırk>_<derece>.n3cplug`, eklem 10, insan ırklarında ölçek 0,79 | OpenKO `PlayerBase.cpp` `KnightsInfoSet`, model dosyaları |
| Pelerin numarası | desen×100 + renk: kumaş `cloak_c_<renk>`, kenar süsü `cloak_m_<desen>`; 10–18 ve 40–48 dosyaları bir kaydırılmış | `Data/Cloak.tbl` adları dokularla karşılaştırıldı |
| Boya rengi | kumaşın kendi rengi atılıyor; baskın tonu sunucunun R,G,B'si oluyor, açık-koyu ayrıntı kalıyor, kenar süsü boyanmıyor (`pelerinDoku.ts` `boyala`) | **kullanıcı kararı 2026-12-06**; orijinal boyama kodu elde yok |
| Pelerin şekli | ırkın `cloak_0RR` modeli, sert ağ (kumaş fiziği yok) | kral pelerinleriyle aynı |

- **Millet klanındaki herkes 1. derece kolluk takıyor** (kullanıcı kararı: böyle kalsın) ("Human"/"Karus" klanları sunucuda 1. derece). Her yeni karakter bu klana girdiği için yeni karakterler de kolluklu doğuyor.
- Yeni kurulan klan 5. derece, pelerinsiz.
- Üretim: `cd araclar && npm run pelerin` (9 pelerin modeli, 84 doku, 35 kolluk; ~6 MB). **Güncellemeden sonra bir kez çalıştırılmalı.** Eski `donusturulmus/web/pelerin/<ırk>_<kimlik>.glb` dosyaları artık kullanılmıyor.

Canlı deneme (görünmez, KoKlanA + KoKlanB): millet klanında kolluk var → ayrılınca iki ekranda yok → yeni klanda 5. derece → pelerin → ayrılma, atılma, dağıtmada kalkıyor, ötekinin kendi eşyaları duruyor → yeniden girişte yok. Eksik dosya ve sayfa hatası yok. Yedi ırk ayrıca yan yana çizdirildi.

**Pelerin canlıda sunucudan gelmedi:** test klanı terfisiz olduğu için sunucu pelerin satmıyor. Pelerinli "katıldı" paketi tarayıcıya elden verildi; kaldırmalar gerçek sunucu paketleriyle oldu.

Yapılmadı: pelerin satın alma/boyama penceresi, derece değişimi bildirimi, 1–3. sıradaki klanların kolluk parıltısı, envanterdeki karakter önizlemesi. İttifaklı üyenin görünüm paketi client'ta hâlâ desteklenmiyor (önceden de öyleydi).

Gözlem (açıklanamadı): ikinci turun ilk denemesinde iki yeni karakterin millet klanından ayrılma isteği sunucuda işlenmedi (kayıtları değişmedi). Sonraki denemelerde tekrarlamadı; o denemede paketler kaydedilmiyordu.

## Pelerin değişim bildirimi (üçüncü tur)

Sunucu (`KnightCape.cpp`): pelerini değiştiren lidere `WIZ_CAPE 0x70`, klan üyelerine `WIZ_KNIGHTS_PROCESS` alt 36 (`SendUpdate`; terfi ve derece düşmesinde de yollanır). Client ikisini de işliyor: kendi pelerini ve görüşteki aynı klan üyeleri değişir; kral pelerini değişmez. Klan dışındakiler bildirim almıyor, üyeyi yeniden görünce öğreniyor (orijinal sunucu davranışı).

Deneme: paket testleri + görünmez tarayıcıda iki geçici karaktere sunucu biçiminde paket elden verildi (boyalı pelerin takıldı; başka klan, klan 0 ve ret kodu etkisiz; 0xFFFF ile kalktı). Karakterler silindi.

### Gerçek sunucudan boyalı pelerin (2026-12-06)

Test klanı `KNIGHTS.Flag = 3` yapıldı (müdür; yedek `KNIGHTS_YEDEK_BOLDBOYA_20261205`) ve lider `WIZ_CAPE` ile temel pelerini (0) R 200, G 120, B 40'a boyattı.

| Kontrol | Sonuç |
|---|---|
| Lidere gelen | `0x70: 1, ittifak 0, klan, pelerin 0, 200,120,40, 0` ve `0x3C: 36, klan, tür 3, pelerin 0, 200,120,40, 0` |
| Üyeye gelen | yalnız `0x3C/36` |
| İki ekran | ikisinde de boyalı pelerin |
| `KNIGHTS` | `sCape 0`, renk 200/120/40 |
| Üye yeniden girince | kendi rengi (MyInfo) ve liderinki (görünüm paketi) doğru okunuyor |
| Klan dağıtılınca | pelerin ve kolluk iki ekranda kalktı |

**Renk baytları ve iki bildirim doğrulandı; görünüş doğrulanmadı.** Seçilen parlak turuncu ekranda **koyu kahverengi** çıkıyor: temel kumaş koyu gri ve client boyayı kumaşla çarpıyor. Orijinalde daha canlı olması muhtemel, ama orijinal boyama kodu elde yok. Daha canlı istenirse: kumaşı parlaklık haritası gibi kullanıp boyanın parlaklığını korumak (`karakter.ts` `pelerinTak`).

**Düzeltme (kullanıcı kararı 2026-12-06):** boyalı pelerin artık gri kumaşla karışmıyor. Doku ortancası 200/120/40 ölçüldü, malzeme rengi beyaz; yedi ırkta ve oyun içinde turuncu görünüyor. Haç gibi desenler koyu/açık ayrıntı olarak, altın kenar süsü kendi renginde kalıyor. Boyasız pelerinler değişmedi. Her karakterde tek pelerin ağı var (art arda iki renk bildiriminde de). Ekranda görülen ton, sahne ışığı yüzünden dokudan biraz farklıdır.

Not: ilk deneme, Map Editor "Uygula" sunucuyu yeniden başlattığı için yarıda kesildi; ikincisi kesintisiz tamamlandı. Klan dağıtıldı, KoKlanA/B silindi.

## Dağıtmanın reddedildiği orijinal durumlar (değiştirilmedi)

- Klan bankasında eşya varsa sunucu reddeder ("Please empty the inventory in your clan bank."). Tarayıcı client'ında klan bankası yok.
- Klan değişikliğine kapalı bölgede lider "ayrıl" derse sunucu hiç cevap vermez.

## Denenmeyenler

İttifaklı klan, kale sahibi klan, kral olan lider.
