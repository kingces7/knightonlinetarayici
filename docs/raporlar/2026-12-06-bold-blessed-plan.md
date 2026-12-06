# Blessed oranları ve kaldırılacak parşömenler: plan (bold + bugger, 2026-12-06)

Kod yazılmadı; veritabanında yalnız `SELECT`. Oranlar: `docs/YAPILACAKLAR.md` "Blessed oranları" kararı.

## Bugünkü durum

- 379021000 orta ve düşük sınıf eşyaya **zaten basılabiliyor** (tarif var, sınıf denetimi izin veriyor).
- 379152000'in hiç tarifi yok ve sunucu onu "ClassScroll" saydığı için sınıf denetiminden dönüyor.
- `ITEM_UPGRADE_SETTINGS`'te sınıf sütunu yok: yüksek ile orta/düşük aynı satırı kullanıyor.
- Tarifler: yüksek, orta/düşük, unique silah/kalkan için +1 → +8 var; unique +0'ın 98/101'inde Blessed Elemental +1 var. Yüksek sınıfta 148 eşyada +6 → +7 tarifi yok (hiçbir parşömenle): bugger'a göre bazı silahlar ve Tentora kalkanları; zırh tam.

## Sunucu (bold)

1. 379152000 = 379021000'in takma adı: tarif ve oran aramasında 379021000, tüketilen kendi parşömeni. `GetScrollType`'ta yüksek sınıf; izin listesine eklenir. Tarif kopyalanmaz.
2. `ITEM_UPGRADE_SETTINGS`'e `keGrup` sütunu; sunucu okuyup süzer. Oranlar tabloda kalır. Üç dosya: `DBAgent.cpp`, `GameDefine.h`, `ItemUpgradeSystem.cpp`.

| keGrup | Eşya |
|---|---|
| 0 | hepsi (yalnız blessed dışı satırlar) |
| 1 | `ItemType` 5, `ItemClass` 1 ya da 2 (orta/düşük) |
| 3 | `ItemType` 5, `ItemClass` 3 (yüksek) |
| 4 | `ItemType` 4 silah / kalkan (unique) |
| 2 | diğerleri: unique takı, `ItemClass` 0 / 7 / 8 (bugünkü oranların kopyası) |

3. Sıra: bugger'ın SQL'i (sütun + satırlar) **sunucu kurulumundan önce**; sütun yoksa yeni sunucu hiçbir oran yükleyemez.

## Veri ve client (bugger)

Blessed ve Trina+blessed satırları gruplu satırlarla **değiştirilir** (eski genel satır kalmaz; sunucu son eşleşeni alıyor); `ors.json` ve pencere aynı gruplamayı yapar.

## Logos, Rebirth Restoration, Upgrade Training

Sunucuda değişiklik gerekmiyor: izin listesinde yoklar. Yalnız GM pazarı satıyor (NPC 29990, satış grubu 999000); ganimet, takas, premium, çanta ve bankada yok (bugger sayımı). Kaldırma bugger'da.

## Kullanıcıya sorulacaklar

1. **Sınıf seviyeyle değişiyor.** 606 orta sınıf eşya ailesi +7'de yüksek sınıfa geçiyor (ör. Bone Axe). Sunucu o anki sınıfa bakarsa bunlar +7 → +8'de yüksek oranını (%2) alır. Böyle mi kalsın? (Öneri: evet; oyunun parşömen sınıf kuralı da o anki sınıfa bakıyor.)
2. **Orta/düşük +7 → +8 blessed:** kararda oran yok. Satır olmasın ("uymuyor") mı, oran mı verilecek?
3. **Trina + blessed:** bugünkü Trina oranları yeni temelin altında kalıyor (yüksek +5 → +6: temel %45, Trina %40). Öneri: yeni temel × bugünkü Trina/temel çarpanı, en çok %100.
4. **Ücret:** +7 → +8 için bugün satır yok (öneri 750.000, +6 → +7 ile aynı). 379152000'in ücreti takma adla 300.000 yerine blessed'inki olur: onay?
5. **Takılar normal pencerede:** statlı takılar bugün normal ve blessed parşömenle +8'e kadar yükseltilebiliyor (ör. Ruby Earring +1 → +2, %100). "Takı yalnız +0 → +1" kararı bunu da kapsıyor mu? Kapsıyorsa sunucu normal pencerede takıyı reddeder.
