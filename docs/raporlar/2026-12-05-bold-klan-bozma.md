# Klan bozma: bütün üyelerin klanı kalkıyor mu? (bold, 2026-12-05)

İstek (kullanıcı): klan başkanı klanı bozunca çevrimiçi ve çevrimdışı bütün üyelerin klanı, pelerini ve klan kolluğu kalksın.

## Sonuç

- **Klan kaydı ve klan adı: zaten doğru çalışıyor.** Sunucu, veritabanı ve client'ta kod değişikliği gerekmedi.
- **Pelerin ve kolluk: ekranda kalacak bir şey yok, çünkü tarayıcı client'ı ikisini de henüz hiç çizmiyor.** Yalnız kral pelerinleri (97/98/99) çiziliyor; onlar klana bağlı değil.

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

Temizlik: üç karakter silindi, test hesaplarında yalnız kendi karakterleri kaldı; millet klanı üye sayısı önceki gibi (31). 5192 kapatıldı.

## Kolluk ve klan pelerini (ayrı iş, kullanıcı kararı)

- Orijinal kolluk: derecesi 1–5 olan klanda kola takılan model, `Item\ClanAddOn_<ırk>_<derece>.n3cplug` (OpenKO `Client/WarFare/PlayerBase.cpp` `KnightsInfoSet`). Klan kalkınca aynı işlev derece 0 ile çağrılıp modeli çıkarıyor.
- Myko `Item\item.hdr` içinde 30 model var (ırk 1–4, 11, 12 × derece 1–5).
- Klan pelerini: sunucu pelerin numarasını ve rengini yolluyor, client yalnız okuyor (`karakter.ts` `pelerinTak`).
- Bunlar oyunda **görünsün** isteniyorsa yeni bir çizim işi gerekir; o işte "klan 0 gelince kaldır" da eklenmeli (şu an `klanEtiketi` yalnız adı siliyor).

## Dağıtmanın reddedildiği orijinal durumlar (değiştirilmedi)

- Klan bankasında eşya varsa sunucu reddeder ("Please empty the inventory in your clan bank."). Tarayıcı client'ında klan bankası yok.
- Klan değişikliğine kapalı bölgede lider "ayrıl" derse sunucu hiç cevap vermez.

## Denenmeyenler

İttifaklı klan, kale sahibi klan, kral olan lider.
