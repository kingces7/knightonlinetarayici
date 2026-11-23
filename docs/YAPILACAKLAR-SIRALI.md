# Sıralı yapılacaklar — kolaydan zora (2026-11-21)
Kaynak: ekip genel test turu (Ross, Fast), komple veri taraması, kullanıcı notları. Eski ayrıntılı liste: `YAPILACAKLAR.md`. Bugger'ın oyun sistemleri test raporu gelince eklenecek.
Atama: M=müdür, R=Ross (arayüz), F=Fast (harita), B=Bugger (oyun sistemi/veri), H=hata-tarayici.

## Seviye 1 — Kolay (saatler)
| # | İş | Kim |
|---|---|---|
| 1 | Giriş/taht müziği düzeltmesi kulakla doğrulama + commit | M (kullanıcı dinler) |
| 2 | Tarama aracına MAKE_ITEM_GROUP_RANDOM ekle (yanlış alarm) | H |
| 3 | ITEM: 3 NULL + 3 kopya satır sil; NBSP/boşluk temizliği (940); Türkçe harfli 25 ad | B (yedekli SQL) |
| 4 | Bozuk "�" metinleri: QUEST_MENU_US 10, QUEST_TALK_US 58 | B |
| 5 | Scout Chief (44479) ve Hemes konuşmaları İngilizce | R/B |
| 6 | 6 yerleşik canavarın geçersiz iMagic'i (Zone 92/31) | B |
| 7 | Karus oyuncusuna "El Morad Castle" kapısı görünmesi: orijinale göre ulusa süz | F |
| 8 | Türkçe eşya adları ("Drop Scroll (5 Adet)") İngilizceye | R |
| 9 | Test karakterleri temizliği (KoTestK/L/M ve 5 kotest* karakter) | B (çevrimiçi yokken) |
| 10 | Eslant tek harita/iki smd: karar | Kullanıcı |
| 11 | Aksesuar/Rare/Magic adlarındaki "(+N)" eki: karar | Kullanıcı |

## Seviye 2 — Orta (yarım gün–1 gün)
| # | İş | Kim |
|---|---|---|
| 12 | Moradon (bölge 21) hedefli kapıların harita dışı koordinatları (817,530 vb.) | F + B |
| 13 | Derin suda doğan slot/NPC (freezone_new 32, dungeon_a 12, Burns Log, Saw blade) | F |
| 14 | 346,458 için görünür çit (nesneler.glb ek nesne) | F |
| 15 | NEW_UPGRADE: sonucu olmayan 413 yükseltme satırı (sil/ekle) | B (karar: kullanıcı) |
| 16 | ITEM_EXCHANGE olmayan eşyalı 622 satır, çıkışsız 111; Hapa/Moira 14 görev satırı | B |
| 17 | 19 eşyanın client Item_Org_us karşılığı yok (War wing, Pus Beginner Box…) | B |
| 18 | Karakter silme (Delete) paketi; tahtta Delete işlevsel | B + R |
| 19 | Davet penceresi (tarayıcı confirm yerine özel pencere), parti pencere düğmeleri görsel tıklama testi | R |
| 20 | Karakter seçim: giyili eşyalar ve silah olmadan tutarlı; admin/kingces gerçek hesapla göz kontrolü | Kullanıcı |
| 21 | Yay temel saldırısı (R) kararı ve uygulaması | B (karar: kullanıcı) |
| 22 | Diğer haritalarda çarpışma düzeltmesi: Luferson/Karus (%55), Eslant, Freezone, Bifrost | F (örnek koordinat: kullanıcı) |

## Seviye 3 — Zor (günler)
| # | İş | Kim |
|---|---|---|
| 23 | Trade (takas), Merchant (pazar), Clan sunucu protokolü | B |
| 24 | Seeking party panosu içeriği (kullanıcı ile konuşulacak) | M + R + B |
| 25 | Skill görsel efektleri (.fxb çözücü; 706 skill, 121 efekt) | F/format-cozucu |
| 26 | 77 bölgenin canlı giriş testi ve haritasız bölgeler (71/109/112, 65/67/88) | F |
| 27 | Sınıf-skill sistemi: 10 üstü skill, skill puanı, buff simgeleri | B + R |
| 28 | NPC görev/Lua sistemi (WIZ_NPC_EVENT, Lua görevleri) | B |
| 29 | Telif durumu değerlendirmesi (Mgame/OpenKO) — yayına çıkmadan | Kullanıcı |
