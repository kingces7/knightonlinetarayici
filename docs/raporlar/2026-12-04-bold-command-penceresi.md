# Command (H) penceresi envanteri (bold, 2026-12-04)

Kapsam: yalnız envanter, kod değiştirilmedi. Kaynaklar: `client/src/arayuz/oyunArayuzu.ts` (komut listesi), `client/src/main.ts`, `devnotes.md` ("Command Sekmesi için detaylı update"), orijinal `OPENKO SRC - V1299\Client\WarFare` (`UICmdList.cpp`, `GameProcMain.cpp` → `ParseChattingCommand`), Myko sunucu kaynağı (`GameServer`). Davranış, sunucusuz modda headless olarak da denendi (H, oklar, Tab, Enter, Esc).

**Durum:** ✅ çalışıyor · ◐ yalnız arayüz (düğme var, işi yapmıyor ya da yalnız yerelde) · ✗ hiç yok
**Boyut:** S ≤ yarım gün · M 1-2 gün · L birkaç gün (protokol + arayüz). Boyutlar tahmindir.
**Myko:** "var" = sunucuda paket işleyicisi var (davranışı tek tek denenmedi).

## Önce: mevcut hatalar
| # | Hata | Yer | Kanıt |
|---|---|---|---|
| H1 | `PM` ve üst satırda Enter/çift tık (Private, Knights, Guardian Monster, King, GM) sohbete `/private `, `/gm ` … yazıyor; client bunu **o addaki oyuncuya fısıltı** sanıyor ("private is not online") | `oyunArayuzu.ts:1457, 1513-1517`; `main.ts:664` | PM+Enter → sohbet kutusu `/private ` (headless); fısıltı kısmı kod okuması |
| H2 | Knights, Guardian Monster, King, GM seçilince alt listede **Private komutları** görünüyor | `komutAltMenusu` (`:1436`) | headless |
| H3 | Greeting/Provoke yalnız yerel animasyon: sunucuya gitmiyor, başkaları görmüyor; gelen duygu paketi de yok sayılıyor | `main.ts:587`, `sunucuDunyasi.ts:174` (yalnız tür 3) | kod |
| H4 | Block/Allow Trade bayrağı hiçbir yerde okunmuyor | `takasEngelli` | kod |
| H5 | Pencerenin mesajları İngilizce; 30.11 kuralı: bizim yeni metinler Türkçe | `komutAltMenusu` | kod |

## Klavye gezinmesi (devnotes 1-2)
| İstek | Durum |
|---|---|
| H aç, oklarla üst listede gez | ✅ |
| Tab ile alt listeye geç, ↑/↓ ile gez, Enter çalıştır | ✅ |
| Etkin bölgeyi saran sarı çerçeve, Tab ile taşınır | ✅ (çerçeve 82 px → 301 px) |
| Esc kapatır | ✅ |
| Küçük: alt listede ←/→ pencere tarafından tutulmuyor (oyuna gidiyor) | kod okuması |

Devnotes 3-5'teki Trade/Party/Clan sıraları penceredekiyle aynı.

## Öğeler
### Private
| Öğe | Orijinalde ne yapar | Bizde | Paket / Myko | Boyut | Bağımlılık |
|---|---|---|---|---|---|
| PM | Alıcı adını sorar, özel sohbet açar | ◐ **bozuk (H1)** | `WIZ_CHAT_TARGET` 0x35 / var (client'ta destek var) | S | — |
| Town | Şehre ışınlar (ölü/HP<%50 iken olmaz) | ✅ (orijinal yoldan değil: client ışınlanıp hareket paketi yolluyor) | `WIZ_HOME` 0x48 / var | S | `WIZ_WARP` client'ta işleniyor |
| Exit | Oyundan çıkar (orijinal programı kapatır) | ◐ menü açılıyor; "Exit" yalnız "sekmeyi kapatın" diyor | `WIZ_LOGOUT` ya da bağlantıyı kesme / var | S | giriş ekranına dönüş |
| Greeting 1-3 | Selam animasyonu, herkes görür | ◐ (H3) | `WIZ_STATE_CHANGE` 0x29 tür 4, değer 1-3 / var | S | — |
| Provoke 1-3 | Kışkırtma animasyonu, herkes görür | ◐ (H3) | aynı, değer 11-13 / var | S | — |
| Save | Karakteri hemen kaydettirir | ◐ yalnız mesaj | `WIZ_DATASAVE` 0x37 / var | S | — |
| Recommend | Orijinalde tanımlı ama `ParseChattingCommand` işlemiyor | ◐ "not available" | karşılığı bulunamadı | ? | **kullanıcı kararı** |
| Individual_Battle | aynı | ◐ "not available" | karşılığı bulunamadı | ? | **kullanıcı kararı** |

### Trade
| Öğe | Orijinalde | Bizde | Paket / Myko | Boyut | Bağımlılık |
|---|---|---|---|---|---|
| Trade | Seçili oyuncuya takas isteği; iki taraflı takas penceresi (eşya + coin, onay) | ✗ | `WIZ_EXCHANGE` 0x30 / var | L | oyuncu seçme, envanter (var) |
| Block Trade | Gelen takas isteklerini reddeder | ◐ (H4) | client tarafı | S | Trade |
| Allow Trade | Tekrar kabul eder | ◐ (H4) | client tarafı | S | Trade |
| Merchant | Pazar kurma; başkalarının pazarını görme/alma | ✗ | `WIZ_MERCHANT` 0x68 + `MERCHANT_INOUT` 0x69 / var (`MerchantHandler.cpp`, ~1900 satır) | L | envanter; Trade'e bağlı değil |

### Party
| Öğe | Orijinalde | Bizde | Paket / Myko | Boyut | Bağımlılık |
|---|---|---|---|---|---|
| Party | Seçili oyuncuyu davet eder | ✅ | `WIZ_PARTY` 0x2F / var | — | — |
| Quit party | Partiden çıkar | ✅ (lider çıkarsa sunucu partiyi dağıtıyor: kod) | aynı | — | — |
| Seeking party | Parti arama panosuna kayıt | ✗ "Not available yet" | `WIZ_PARTY_BBS` 0x4F / var | M | Party; içerik kullanıcıyla konuşulacak (YAPILACAKLAR) |
| Block party | Davetleri engeller | ✅ (client reddediyor; sayfa yenilenince sıfırlanır) | — | S (kalıcılık) | — |
| Allow party | Davetleri açar | ✅ | — | — | — |

### Clan
| Öğe | Orijinalde | Bizde | Paket / Myko | Boyut | Bağımlılık |
|---|---|---|---|---|---|
| Join clan | Seçili oyuncunun klanına katılma isteği | ✗ | `WIZ_KNIGHTS_PROCESS` 0x3C / var | L (klan altyapısı) | klan durumu, istek/onay penceresi |
| Quit clan | Klandan ayrılır | ✗ | aynı | S (altyapıdan sonra) | Join clan altyapısı |
| Ban from clan | Başkan/asistan üyeyi atar (member atamaz) | ✗ (yalnız uyarı mesajı) | aynı | S (altyapıdan sonra) | rol bilgisi |

Orijinalde ayrıca Command, Clan war, Surrender, Appoint vice chief, Clan chat, Clan battle var; devnotes listesinde yok.

### Knights, Guardian Monster, King, GM
| Sekme | Orijinalde alt öğeler | Bizde | Paket / Myko | Boyut | Not |
|---|---|---|---|---|---|
| Knights | Confederacy, Ban knights, Quit knights, Base, Declaration (klan ittifakı) | ✗ (yanlış liste, H1/H2) | `WIZ_KNIGHTS_PROCESS` / var (`KnightsAllianceHandler.cpp`) | L | Clan'dan sonra |
| Guardian Monster | OpenKO'da işlenen komut bulunamadı | ✗ (yanlış liste) | belirlenemedi | ? | **kullanıcı kararı** |
| King | Kral sistemi (seçim, vergi, etkinlik) | ✗ (yanlış liste) | `WIZ_KING` 0x78 / var (`KingSystem.cpp`, ~1700 satır) | L | **kullanıcı kararı** |
| GM | Visible/Invisible, hava/saat, notice, arrest, sohbet yasağı, summon… (yalnız GM) | ✗ (yanlış liste) | sunucuda `+` sohbet komutları (130: `+item`, `+summonuser`, `+mute`…) | M | yalnız GM'ye görünmeli |

Orijinal Private listesinde Sit/Stand, Walk/Run, Location da var (bizde yok; Sit/Walk C ve T kısayoluyla çalışıyor). Devnotes istemiyor.

## Önerilen uygulama sırası
1. **Hızlı düzeltmeler (S, bugger + ross):** H1, H2 (doğru alt liste; henüz olmayan sekmeler için "yakında"), Greeting/Provoke (gönder + göster), Save, Exit, Town → `WIZ_HOME`, H5 (Türkçe metin).
2. **Trade + Block/Allow Trade** (L).
3. **Clan:** Join/Quit/Ban (L); ittifak (Knights) sonra.
4. **Merchant** (L).
5. **Seeking party** (M; önce kullanıcıyla içerik).
6. **GM menüsü** (M).
7. **Kullanıcı kararı gerekli:** Recommend, Individual_Battle, Guardian Monster, King. "Çalışmayan hiçbir şey kalmasın" isteği için her biri ya yapılmalı ya da listeden kaldırılmalı.

## Doğrulanmadı
Sunucu bağlantılı davranış (test hesabıyla girilmedi); Myko client'ının OpenKO'dan farklı komutları olup olmadığı; boyut tahminleri.
