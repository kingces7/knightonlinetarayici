# Enchant parşömenleri: sunucu izin bloğu (bold, 2026-12-06)

Yama: `araclar/sunucu/yamalar/ors-enchant.patch` (`ors-asama2` üstüne, yalnız `ItemUpgradeSystem.cpp`, CRLF, `-U3`). Geçici tam kopyada `patch --binary -p0` + MSBuild Release x64 hatasız. **Canlıda denenmedi.**

## Ne değişiyor

- İstek: alt 2, `[eşya, enchant parşömeni]`, kalan sıralar boş (Trina yok).
- Parşömenler: düz yüksek 379017000, 379026000–029000; Blessed yüksek 379022000, 379030000–033000; orta 379206000, 379208000–211000; düşük 379222000–226000.
- `GetScrollType`: 379017000 ve 379026000–029000 yüksek sınıf (önceden hiç tanınmıyordu).
- Şartlar: zırh (`Kind` 210/220/230/240) ve kalkan (60), her sınıfta; hangisine hangi parşömenin basılacağını `NEW_UPGRADE` tarifi belirliyor; eşyada stat bonusu yok (ikinci kez basılamaz). Rebirth eşya, takı yolu ve Reverse eskisi gibi kapalı.

## %50 nereden: tablodan

Sunucuya oran kodu yazılmadı; `ITEM_UPGRADE_SETTINGS.SuccessRate` kullanılıyor. **Gerekli SQL (bugger'dan istendi):** `SuccessRate = 5000`, `ReqItemID1 IN (379017000, 379026000, 379027000, 379028000, 379029000)`, `ReqItemID2 = 0`. Şu an hepsi %100, ücret 0. Eksik 379017000 (STR, yüksek) ve 379225000 (INT, düşük) tarifleri de bugger'ın SQL'inde (kullanıcı kararı: tamamlanacak). SQL ve yama birlikte kurulacak. Yanma mevcut kodda var. **SQL uygulanmadan yama kurulursa düz yüksek parşömenler %100 basar.**

## Veri denetimi (salt okuma)

47.335 enchant tarifi: sonuçlar aynı seviye, aynı tür (5), hepsinde stat bonusu var, `ITEM`'de eksik yok. Kaynakların hiçbirinde önceden stat bonusu yok; takı ve rebirth için tarif yok.

| Bulgu | Etki |
|---|---|
| Orta HP (379208000) parşömeninin 8 kalkan tarifi var | 7'si çalışır. `Plate Shield(+7)` (171510007) yüksek sınıf olduğu için sunucunun eski sınıf kuralı orta parşömeni reddediyor (değiştirilmedi) |
| 379017000 ve 379225000 için bugün tarif yok | bugger'ın SQL'i gelene kadar "uymuyor" döner, kayıp olmaz |

## Sırada

SQL + yama kurulunca canlı deneme: her sınıftan bir basım, düz yüksekte yanma, ikinci basım reddi, takı/silah reddi.

## Canlı güvenlik testi (yama + SQL kurulu, 2026-12-06 02:19)

Geçici `KoOrs` (GM değil), Moradon örsü, doğrudan paket.

| Deneme | Sonuç |
|---|---|
| Silaha, takıya, rebirth zırha enchant; alt 3 ve alt 7 ile; boş 2.–3. sıra; Trina eklenmiş; aynı yuva iki kez; fazladan 6. sıra; zırha Reverse; örsten 31 m | hepsi kod 4; sonrasında envanter ve para birebir aynı |
| İlk basım (Leather Pads +1, düşük STR) | kod 1 |
| İkinci basım: HP, aynı parşömen, Blessed yüksek | hepsi kod 4 |
| Son durum | yalnız 1 parşömen harcandı, para aynı, diğer eşyalar yerinde |

Betik 19 kontrolün 17'sini "geçti", 2'sini "kaldı" saydı: o iki istekte cevap kod 4'tü ama aynı anda başka bir oyuncunun örs efekti paketi geldi (`admin` o sırada örsteydi; `LILITH_LOG.UPGRADE` 02:18:48 ve 02:18:55). Yükseltme kaydında `KoOrs` için yalnız tek başarılı basım var. İşlevsel deneme (başarı, düz yüksekte yanma) bugger'da. Geçici karakter silindi.
