# Yükseltme parşömenleri envanteri ve enchant ailesi (bugger, 2026-12-06)

Veritabanında yalnız okuma yapıldı. Hiçbir şey değiştirilmedi.

**Satış:** "Charon" = `[Scrolls]Charon` (Karus, El Morad, Moradon). "GM" = yalnız GM pazarı. **Düşme:** haritada doğan kaç canavarın ganimet listesinde olduğu.

## 1. Envanter

| Parşömen | No | Ne yapar | Bugün | Satış | Düşme |
|---|---|---|---|---|---|
| Upgrade (düşük, orta, yüksek, Blessed) | 379221000, 379205000, 379016000, 379021000 | +seviye artırır | **Açık** | Charon | 016: 146 canavar; 221: 6; 021: 1 |
| Trina'lar | 700002000, 352900000, 353000000, 354000000 | başarı oranı | **Açık** | GM (premium dükkânda da var) | yok |
| Elemental | 379020000, 025000, 214000, 229000 | silaha element | **Açık** | Charon | 020: 118; 025: 15 |
| Dispel (18 çeşit) | 379034000, 035000, 138000–141000, 215000–220000, 230000–235000 | element siler/değiştirir | **Açık** | Charon | 138–141: 19 |
| Accessory Compound | 379159000 | takı yükseltir | **Açık** (yalnız +0 → +1) | Charon | yok |
| **Enchant yüksek, düz** | 379017000 (STR), 026000–029000 (HP, DEX, INT, MAGIC) | zırha stat | **Sunucu tanımıyor**; 017'nin tarifi de yok | Charon | yok |
| **Enchant yüksek, Blessed** | 379022000 (STR), 030000–033000 | zırha stat | **Sunucu kapalı tutuyor** | Charon | 22 |
| **Enchant orta** | 379206000, 208000–211000 | zırha stat | **Sunucu kapalı tutuyor** | Charon | yok |
| **Enchant düşük** | 379222000–226000 | zırha stat | **Kapalı**; 225000'in (INT) tarifi yok | Charon | yok |
| Reduce | 379019000, 024000, 213000, 228000 | giyme şartını düşürür | Sunucu kapalı tutuyor (tarif var) | Charon | 019: 118; 024: 22 |
| Immune | 379018000, 023000, 212000, 227000 | dirence çevirir | **Hiç tarifi yok** | Charon | 018: 118; 023: 22 |
| Accessory Enchant | 379160000–164000 | +0 özel takıya stat | **Bizim kapattığımız** | Charon | yok |
| Reverse | 379256000 | eşyayı rebirth yapar | **Bizim kapattığımız** (kullanıcı kararı) | Charon | yok |
| Reverse Item Strengthen | 379257000 | rebirth eşyayı yükseltir | Oran satırı yok; karar: yükseltilemesin | Charon | yok |
| Rebirth Restoration | 810322000 | rebirth eşyayı geri çevirir | Sunucu tanımıyor, tarif yok | GM | yok |
| Blessed Item Upgrade | 379152000 | +7'ye kadar %100 | Tarif yok (oran satırı var) | GM | 1 |
| Scroll of Upgrade Training | 379255000 | görev parşömeni | Tarif ve oran yok | GM | yok |
| Blessing of Logos | 890092000 | yanmayı önler | Kapalı; sunucu kodunda hata var (bold) | GM | yok |

Ayrıca blessed upgrade, blessed enchant ve blessed elemental parşömenlerinin bir kısmı zar düşüşü ve takas tablolarında da geçiyor. 1299 kaynağında Dreak görevi 379022000 ve 379030000'i malzeme olarak istiyor.

**Dikkat:** Charon bugün kullanılamayan parşömenleri de satıyor (enchant, reduce, immune, takı stat, Reverse, Strengthen). Oyuncu parasını boşa harcayabilir.

## 2. Enchant ailesi

**Ne yapar (tariflerden):**
- Yalnız zırh: kask, pauldron, pads, gauntlet, bot. Düşük sınıfta kalkan da var.
- +seviye ve ad aynı kalır; eşya STR / HP / DEX / INT / MAGIC sürümüne döner.
- Bonus seviyeye göre büyür. STR örneği: +1 → 2, +3 → 4, +5 → 8, +7 → 12, +9 → 19.
- Dirençli sürümdeki eşyada direnç silinir.
- Zaten stat bonusu olan eşya için tarif yok: bir kez enchant edilen eşya başka stata çevrilemez, ikinci kez basılamaz.
- Düz yüksek (026–029) tarifleri Blessed (030–033) ile birebir aynı.

**Orijinal davranış:**
- İstemci açıklaması: düz olanlar "relatively low success rate", Blessed olanlar "higher success rate"; orta "orta sınıf ve altı", düşük "yalnız düşük sınıf".
- OpenKO web sayfası: zırha stat ekler, eşya yok olabilir.
- 1299 sunucusu (`UpgradeHandler.cpp`): normal örs penceresi, sınıfına göre diğer parşömenler gibi. Düz yükseği (017, 026–029) o da tanımıyor.
- Sayısal orijinal oranlar elimizde yok.

**Bizim veride:** `ITEM_UPGRADE_SETTINGS` yalnız `ItemType` 5, her seviye, **%100, 0 para**.

**Açmak için:**
- Pencere: mevcut "Upgrade Item" (`[eşya, parşömen]`, alt 2). Yeni pencere yok.
- bold: izin listesine enchant numaraları; `GetScrollType`'a 379017000 ve 379026000–029000 (yüksek sınıf).
- bugger: `ORS_PARSOMENLERI` ve `ors.json`; istenirse oran ve eksik tarif SQL'i (yedekli, `araclar/sunucu/`).
- ross: değişiklik yok.
- Tablo satırı yalnız oran değişirse ya da eksik iki tarif tamamlanırsa gerekir.

## 3. Plan

1. Kararlar.
2. bold sunucu kuralı + `GetScrollType`; bugger istemci + veri.
3. Canlı deneme (bot + pencereden tıklama), yanma dahil (oran %100'den düşükse).
4. Sonraki aile ayrı planla: Reduce (bazı eşyalarda hasarı da düşürüyor ve `ItemType`'ı değiştiriyor görünüyor; açmadan incelenmeli), sonra Immune (tarif üretmek gerekir).

## 4. Kullanıcıya sorulacaklar

1. **Oran ve ücret:** (a) tablodaki gibi hepsi %100, ücretsiz; (b) Blessed/orta/düşük %100, düz yüksek daha düşük (rakam sizden; başarısızlıkta eşya yanar). Not: (a)'da düz parşömen (240.000) Blessed (1.320.000) ile aynı işi görür, Blessed'in anlamı kalmaz.
2. **Eksik tarifler:** 379017000 (STR, yüksek) ve 379225000 (INT, düşük) diğer enchant tariflerine göre tamamlansın mı? Öneri: evet.
3. **Satıştaki işlevsiz parşömenler:** açılana kadar Charon'dan kaldırılsın mı, olduğu gibi mi kalsın?
