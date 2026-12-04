## Görev: Kapıyla gidilebilen bölgelerin taraması (fast, 2026-12-04)

Erişim, sunucu verisinden çıkarıldı: kapı nesneleri (K_OBJECTPOS1098 tür 5) + .smd kapı listeleri + geçiş karoları (EVENT). Kapalı bölgeler (72, 73) sayılmadı.

### Durum
| Bölge | Harita | Gidiş → dönüş | Durum |
|---|---|---|---|
| 21 Moradon | 14th_oldmoradon | 1, 2, 30, 71 ↔ | **Hazır** (yürüme 103/103) |
| 1 Luferson | karus2004 | 21, 11, 71 ↔ | **Hazır** (63/63) |
| 2 El Morad | elmo2004 | 21, 71 ↔ | **Hazır** (72/72) |
| 11 Eslant | eslantzone | 1/2 → 11 → (çıkış karosu) 1/2 | **Hazır** (83/83) |
| 30 Delos | war_a | 21 ↔ 30, 30 → 32 | **Hazır (kısmen)**: npc.json üretildi, 8 NPC, 8/8. Kuşatma nesneleri (kale kapısı, kol) çizilmez: kuşatma sistemi yok. NP'si 0 olan giremez. |
| 32 Desperation Abyss | dungeon_b1th | 30 → 32, **çıkış yok** | **Karar gerek**: npc/canavar.json ve 8 canavar modeli üretildi (95/96), mini harita yok. Giren oyuncu kapıyla çıkamıyor (ne kapı ne çıkış karosu var). |
| 61 Napies Gorge | battlezone | 1/2 → 61 | **Savaş sistemi gerek** (yalnız ulus savaşı açıkken girilir); npc.json yok, 4 NPC modeli eksik, dokunulmadı |
| 69 Snow War | battlezone_b | 2 → 69 | **Savaş sistemi gerek** (yalnız kar savaşı); dokunulmadı |
| 71 Colony Zone (Ronark Land) | **harita yok** | 1, 2, 21 ↔ 71 | **Karar gerek**: Myko'daki harita şifreli (`Freezone_b.lilith`); client'ta kapı gri. **Resmî USKO 1298 istemcisindeki `Zones/freezone_b.gtd` sunucu haritasıyla %89,6 uyuşuyor** (Myko'daki freezone_b %50,9). |

### 1. Değiştirilen dosyalar
- `araclar/harita/karo-guncelle.ts`, `duzenleme-uygula.ts`, `karo-guncelle.test.ts` — ızgara düzeni farklı haritada (sahadaki yerlerin çoğu 0 karoda ya da ızgaranın tamamı 0) ızgaraya dokunulmaz.
- Üretilen client verisi (git dışı): `war_a/npc.json, canavar.json`, `dungeon_b1th/npc.json, canavar.json`, `karakter/{810,1101,1201,1637,3000,3100,3400,3500}.glb`.
- Veritabanı ve sunucu dosyası değişikliği: Yok.

### 2. Yapılan işlemler
- Kök neden (koruma): `1098moradon_0826` ızgarasının tamamı 0; `dungeon_b1th`'te sahadaki 125 yerin tümü 0 karoda. Oralarda bina taşıyınca eski yeri "açmak" canavar yol bulmasını bozardı.
- 71 için 1298 `freezone_b.opd`: 3212 nesne okunuyor ama yalnız 98 çarpışma yüzü; çarpışma sunucu .smd yüzlerinden alınmalı. Nesne modellerinin Myko client'ında bulunup bulunmadığı denenmedi.

### 3. Bağımlı olduğu sistemler
- 71 dönüştürülürse: `KE_OYUN_DIZINI` ile 1298 istemcisinden arazi/nesne, `bolgeler.json`, npc/canavar dışa aktarımı, eksik modeller.
- Açık oyun sayfası F5.

### 4. Test sonuçları
- `karo-guncelle.test.ts` 7/7, araclar `tsc` temiz; Moradon `--dene` sonucu değişmedi (17 açılır, 25 kapanır).
- Yürüme yolu: yukarıdaki sayılar (client `carpisma.bin`, giriş noktasından NPC/canavar yerlerine).
- 30 ve 32 tarayıcıda açılıp gözle bakılmadı; sunucuya bağlı oyun testi: doğrulanmadı.

### 5. Bilinen hatalar
- 32'den çıkış yok (özgün sunucu verisi).
- 71 haritası yok.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- `duzenleme-uygula.ts` bugger'ın dosyası: ızgara adımına koruma eklendi.
- Karar bekleyenler: (a) 71 için 1298 istemcisinden dönüştürme, (b) 32'ye çıkış (ör. giriş noktasına Delos'a dönen kapı = sunucu verisi) ya da Delos'taki 32 kapısını kapatmak, (c) 61/69 savaş sistemiyle birlikte.

## Ek: kullanıcı kararlarından sonra (fast, 2026-12-04)
- **32 Desperation Abyss: çıkış kapısı eklendi.** Zindanda dikili taş (49,5, 50) → Delos (478,912). `araclar/harita/abyss-cikis-kapisi.ts`, `araclar/sunucu/abyss-cikis-kapisi-2026-12-04.sql` (yedek `K_OBJECTPOS1098_YEDEK_20261204`), `client/src/oyun/kapiAdlari.ts`. GameServer yeniden başlatılmalı.
- **71 Ronark Land: dönüştürüldü** (`ronark` haritası; arazi/doku/nesne USKO 1298 `freezone_b`, çarpışma ve kapılar `1098freezone_b.smd`). Yeniden üretim: `npm run harita -- ronark`, `npm run gokyuzu -- ronark freezone_71_hdr`, npc/canavar dışa aktarımı (bölge 71), `node harita/bolge-tara.ts`.
  - 3212 nesne, 457 model, 10 NPC, 746 canavar; 4 canavar modeli eklendi (506, 1410, 1606, 9742). Kapılar 71 ↔ 1/2/21 tamam.
  - Yürüme 59/60 (kalan nokta kapının kendisi, 2 m yakınına varılıyor); sunucu duvar yüzlerinin %95ünün 20 m yakınında nesne var.
  - Sınır: düzenleyicide Ronark binalarının çarpışması uygulanamaz (Myko .opd yok). PvP bölgesi, sv 35+, NP > 0.

## Ek 2: Delos "kuşatma nesneleri" (fast) — yukarıdaki açıklama YANLIŞTI
- Kale kapıları çiziliyordu (haritanın sabit nesneleri: obj_war_castlgate/midcastlgate/sandgate); açılıp kapanmaları kuşatma sistemine bağlı.
- Eksik olan 12 satıcı/görevli NPCydi (sid 501-528): npc dışa aktarımı yalnız 10000-29999 numaralarını alıyordu. Artık sunucu kuralı (ActType >= 100). Eklenenler: Moradon +3, Delos +12, zindan +29 (ışınlanma kapıları dahil), Ronark +48 (nöbet kuleleri, anıtlar). 8 model dönüştürüldü.
- Aynı kural duzenleme-uygula.ts (501 hem canavar hem NPC: yanlış satır kopyalanabilirdi) ve tarama/dosyaKontrol.ts içinde. Veritabanı değişmedi.
