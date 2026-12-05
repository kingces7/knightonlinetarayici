# Reduce parşömenleri incelemesi ve Immune notu (bugger, 2026-12-06)

Yalnız okuma. Veritabanı, sunucu ve istemci değişmedi.

## Sonuç

**Reduce bugünkü tariflerle açılamaz.** Tariflerin çoğunluğu bozuk: eşyaların yarısından fazlasında sunucu yanlış sonucu verir. Doğru satırlar da tabloda duruyor; bozukları silinirse sunucuya yeni mantık gerekmeden çalışır.

## Parşömenler

| Parşömen | No | Hangi eşya | Tarif satırı | Kaynak eşya |
|---|---|---|---|---|
| Blessed Reduce | 379024000 | her sınıf | 20.955 | 4.077 |
| Reduce (düz yüksek) | 379019000 | her sınıf | 20.955 | 4.077 |
| Reduce (orta) | 379213000 | orta ve düşük | 12.548 | 2.349 |
| Reduce (düşük) | 379228000 | düşük | 6.610 | 1.175 |

Oran ve ücret: dördü de `ITEM_UPGRADE_SETTINGS`'te `ItemType` 5, **%100, 0 para**.

## Ne yapması gerekiyor

- İstemci açıklaması: "Lowers the requirement" (giyme şartını düşürür); Elemental, Immune, Enchant ile birlikte kullanılamaz. Düz yüksek için ayrıca "relatively low success rate".
- Veride doğru satır: aynı eşya, yalnız STR / DEX / INT / CHA şartı düşük (çoğunlukla −16 ya da −32). 3.220 doğru satırın hedefi kaynak numara + 30.
- 1098 sunucu verisi elimizde yok. 1299 kaynağı Blessed, orta ve düşük Reduce'u tanıyor, düz yükseği (379019000) tanımıyor.

## Bozukluk

Eşya başına 1–17 farklı hedef yazılmış. Sunucu (`ItemUpgradeSystem.cpp`) **ilk** satırı alır.

| Blessed Reduce, 4.077 eşya | Sayı |
|---|---|
| İlk satır doğru | 1.771 |
| İlk satır bozuk, doğrusu sonraki satırlarda | 1.499 |
| Doğru satır hiç yok | 783 |
| Şartı zaten olmayan / `ITEM`'de olmayan | 24 |

İlk satırı yanlış olanlarda: 1.264 eşyada **hasar düşüyor**, 1.386'sında eşya türü değişiyor (yükseltilebilir → büyülü/nadir; bir daha basılamaz), 144'ünde hiçbir şey değişmiyor ama parşömen gidiyor. Diğer üç parşömende oran benzer.

Örnek: Hepa's Mirage(+5) için ilk satır hasarı 157 → 154 yapıyor, şart aynı kalıyor. Doğru satır (136390035) şartı STR 194 → 162 yapıyor, hasar 157 kalıyor.

Bunun veri hatası olduğu açık: açıklamayla çelişiyor ve sonuçlar eşyayı kötüleştiriyor. Orijinal tabloyla satır satır karşılaştıramadım.

## Doğru sonucun özellikleri

- Pencere: mevcut "Upgrade Item", `[eşya, parşömen]`. Yeni pencere yok. `GetScrollType` dördünü de tanıyor.
- +seviye yükseltmesi sonradan çalışır (2.816 / 2.817).
- İkinci kez Reduce edilemez (doğru ikinci satır yok).
- Reduce'lu eşyaya Enchant ve element çoğunlukla basılamaz (enchant 1.200 → 300, element 768 → 91).

## Plan (onaydan sonra)

1. SQL (bugger, yedekli, `araclar/sunucu/`): dört Reduce parşömeninin "yalnız şart düşüyor" olmayan satırlarını sil; (eşya, parşömen) başına tek doğru satır kalsın. 61.068 satırdan yaklaşık 9.500'ü kalır.
2. bold: izin listesine dört numara (alt 2, `[eşya, parşömen]`, Trina yok).
3. bugger: `ORS_PARSOMENLERI`, `ors.json`, belge, test, canlı deneme.
4. Kurulum ve yeniden başlatma: müdür.

## Kullanıcı kararları

1. **Açılsın mı?** Öneri: evet, yalnız doğru satırlarla. 783 eşyada "does not match" döner.
2. **Düz Reduce oranı:** %100 mü, enchant gibi %50 mi (başarısızlıkta eşya yanar)? Öneri: %50; diğer üçü %100. Ücret 0.
3. **Immune:** aşağıdaki biçimde üretilsin mi, yoksa kapalı mı kalsın?

## Immune notu

- Parşömenler 379018000, 023000, 212000, 227000: **hiç tarif yok**, üretmek gerekir.
- Veride hazır hedef var: kaynak numara + 20 = aynı eşyanın dirençli sürümü (yükseltilebilir türde, diğer değerleri aynı).
- Kapsam: **1.232 zırh/kalkan** (zırh 1.182, kalkan 50). Silah yok. Direnç türü eşyaya göre sabit, oyuncu seçemez.
- İş: tarifleri üreten tek SQL + izin listesi + istemci listesi; enchant işi kadar.

## 1298 karşılaştırması (müdür onayıyla yapıldı)

`JPKO_0.1a.bak` geçici, salt okunur `JPKO_GECICI_20261206` veritabanı olarak açıldı, yalnız Reduce karşılaştırıldı, sonra silindi. `LILITH_MYKO`'ya dokunulmadı.

- 1298'de yalnız düz (379019000) ve Blessed (379024000) Reduce var; orta ve düşük yok.
- Kural: yalnız temel sürüm (+1 … +10, numara sonu 001–010), hedef **numara + 30**. Bizim doğru satırlarımız bu desende (3.270 eşyanın 3.149'u).
- 1298 oranları: düz **%30**, Blessed **%95**, ücret 0. (Kullanıcı kararı: %50 ve %100.)
- **783 eksik eşya 1298'den tamamlanamıyor:** 578'i 1298'de yok, 205'i 1298 kuralının uygulanmadığı sürümler.
- 1298'in geçerli Reduce çiftlerinden bizim `ITEM`'de de bulunan 2.710'unun hepsinde tarifimiz zaten var.

## Silme SQL'i

`araclar/sunucu/ors-reduce-2026-12-06.sql` müdür onayıyla **uygulandı** (2026-12-06). Kalan satırlar:

| Parşömen | Kalan satır (= eşya) |
|---|---|
| 379024000 Blessed | 3.270 |
| 379019000 Düz | 3.270 |
| 379213000 Orta | 1.968 |
| 379228000 Düşük | 1.028 |
| Toplam | 9.536 (önce 61.068) |

### Ek silme (aynı gün, müdür onayıyla uygulandı)

`araclar/sunucu/ors-reduce-ek-2026-12-06.sql`: yukarıdaki süzgeçte iki açık vardı.

- **28 satır** (14 silah: Raptor, Shard, Iron Bow, Iron Impact; düz ve Blessed): sonuç, rastgele hasar aralığını (`minDamage` / `maxDamage`, sunucu vuruşta kullanır) siliyordu. bold buldu.
- **166 satır** (Hero Sword / Mace, Practice Dagger, Sacred / Tentora Shield): ters numaralı çift, giyme şartını sıfıra indiriyordu.

| Parşömen | Son durum |
|---|---|
| 379024000 Blessed | 3.206 |
| 379019000 Düz | 3.206 |
| 379213000 Orta | 1.932 |
| 379228000 Düşük | 998 |
| Toplam | 9.342, hepsi numara + 30 |

Sunucunun sınıf kuralı (`ItemClass` 4 ve 8) yüzünden düz ve Blessed'de 3.206 eşyanın 116'sına basılamaz (çoğu "Hepa's" silahı, Durandal, Salamander Staff); istemci 3.090 gösterir.
