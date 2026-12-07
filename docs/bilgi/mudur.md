# Müdür bilgi belgesi: çalışma tarifleri ve devir notu

Yazan: müdür, 2026-12-05. Sohbet temizlense (/clear) de iş sürsün diye. Talimatlar: [../ajanlar/mudur.md](../ajanlar/mudur.md).

## Tarifler

- **Servisler:** `kopru/myko-durdur.ps1`, `kopru/myko-baslat.ps1` (GameServer + LogInServer, portlar 15001/15100). SQL `.\SQLEXPRESS` (LILITH_MYKO) çökmeden sonra durmuş olabilir: `Start-Service 'MSSQL$SQLEXPRESS'`.
- **Köprü (8081):** `Invoke-CimMethod Win32_Process Create`, komut `cmd.exe /c node src/baslat.ts > kopru.log 2>&1`, klasör `kopru`. Müdür oturumu kapanınca köprü ve 5173 de kapanabilir; açılışta `netstat` ile bak.
- **5173 (kullanıcının oyunu/editörleri):** yalnız müdür açar: `client` içinde `npx vite --port 5173 --strictPort` (arka planda). `vite.*.ts` ya da `araclar/oyun/ganimet-duzenle.ts` değişince yeniden başlat.
- **Yeniden başlatma kuralı:** `SELECT strCharID FROM CURRENTUSER` boşsa ya da kullanıcı "şimdi başlat" derse. Sonra giriş testi: `client/scripts/mudurGirisTeshis.mjs`, odin şifresi `donusturulmus/gm-hesaplar.json`'dan `KO_SIFRE`'ye; `KO_GORSEL` geçici klasöre. İsteğe bağlı `KO_KOMUT` (ör. `+drop_add 40`) ve `KO_ARA` (sohbette aranacak düzenli ifade).
- **Sunucu yaması:** `oyun-dosyalari/derleme/LILITH_Game-Server` içinde. Yamayı CRLF'e çevir (`sed 's/\r$//; s/$/\r/'`), `patch --binary --dry-run -p0`, dosyayı `<dosya>.<ad>-oncesi` olarak yedekle, uygula, `rm -f GameServer/*.orig`. Derleme: MSBuild `LILITH_Game-Server.sln /p:Configuration=Release /p:Platform=x64 /m:2 /v:minimal`. Dağıtım: `calistir/GameServer.exe`'yi `calistir/yedek-exe/GameServer-<ad>-oncesi.exe`'ye yedekle, `x64/Release/GameServer.exe`'yi kopyala, yeniden başlat.
- **C++ düzenleme:** latin1 okuyup yazan node betiği; sunucu metinleri cp1254 (`\xFD` = ı, `\xFC` = ü). `sed -i` kullanma (CRLF bozar); gerekirse `sed -b`.
- **Commit:** yalnız belirli dosyalar; karışık dosyada ekibin `-U3` yaması ile `git apply --cached`. Hunk seçimi awk ile (`/^@@/{n++}`, metin için `index()`). Commit'ten önce sahnelenen ağacı geçici worktree'de derle (`git write-tree` + `commit-tree` + `worktree add`; client/kopru/araclar `node_modules` kopyala; `npx tsc --noEmit -p .`). Her zaman `git -c safe.directory=*`.
- **Bilgisayar:** 2026-12-04/05'te 5 beklenmedik kapanma (biri mavi ekran 0x101). Ağır tarayıcı testlerini tek tek koştur.

## Devir notu (2026-12-05 akşam, PC 21:05'te yeniden başladıktan sonra)

- Drop +%40 test ayarı açık (`[BONUS] DROP=40`); geri alma YAPILACAKLAR'ın en üstünde.
- Coin +%20 kalıcı (`[BONUS] MONEY=20`, yedek `GameServer.ini.coin20-oncesi`); yeniden başlatmada ini'den okunur.
- Son kurulum (23:05): GameServer = town + buz/şimşek + eksi direnç + `warrior-skill.patch` (Binding/Provoke etki paketi, Binding zorlaması, Boldness, girişte direnç; 5 dosya, yedekler `*.warrior-skill-oncesi`). Önceki exe: `calistir/yedek-exe/GameServer-warrior-skill-oncesi.exe`. 2026-12-06 00:0x'te yeniden başlatıldı (Dragon tooth Mentor doğuşu + bold'un KoBoldKlan Flag=3 boya testi). Sonra `npc-yon-int16.patch`, ardından `ors-guvenlik.patch` kuruldu (önceki exe `yedek-exe/GameServer-ors-guvenlik-oncesi.exe`); örs SQL'leri (başkent, 22-25) uygulandı. Bekleyen derleme/restart yok.
- **2026-12-06 02:xx:** exe = önceki + `ors-enchant.patch` (e25d530; önceki exe `yedek-exe/GameServer-ors-enchant-oncesi.exe`), `ors-enchant-2026-12-06.sql` uygulandı. Bekleyen derleme/restart yok.
- **2026-12-06 (sonra):** exe = + `ors-reduce.patch` (08d4a96; önceki `yedek-exe/GameServer-ors-reduce-oncesi.exe`); Reduce SQL'leri (`ors-reduce`, `ors-reduce-ek`) uygulandı. Bekleyen: fast'in örs/Charon yalnız Moradon SQL'i (restart gerekir).
- **2026-12-06 (takı):** exe = + `ors-taki.patch` (802991b; önceki `yedek-exe/GameServer-ors-taki-oncesi.exe`). Reduce %100, örs/Charon yalnız Moradon, mağaza kaldırmaları, takı SQL'i uygulandı ve yüklendi. Bold sunucu işini bıraktı (güvenlik denetimi); sunucu yamaları artık bugger'da (kullanıcı kararı).
- **2026-12-06 (takı 2):** exe = + `ors-taki-sinif.patch` (8934694) + `ors-taki-bonus2.patch` (a0f8f4d; önceki `yedek-exe/GameServer-ors-taki-bonus2-oncesi.exe`). Bekleyen derleme/restart yok.
- **Kendiliğinden yeniden başlatma:** Map Editor / editörlerde "Uygula" (`client/vite.uygula.ts`) DB ya da sunucu ızgarası değişince GameServer'ı yeniden başlatır; bu kullanıcının işidir, çökme sanma (`harita-duzenlemeleri/uygulanan/` saatlerine bak).
- Luferson ölüm hatası çözüldü (Hera 13001 byGroup 0/act 1; canlı doğrulandı).
- Açık işler: **bugger** Warrior tam skill testi (rapor docs/raporlar/; bulgular: MAGIC_TYPE1'de 56 skill çift satır, Binding/Provoke etki paketi yok), sonra öfke göstergesi + Stealth buff simgesi, iki oyunculu silah görünüm denemesi, C yamasının botla doğrulanması. **bold** town canlı testi + MP→cha (USERDATA) kontrolü. **ross** ve **fast** küçük YAPILACAKLAR maddeleri.
- Kullanıcıya açık: Hoodwink (135 skill_twoH_sword_B) / Ruin (113 skill_axe01_B) animasyonunun hangi skill'lere bağlanacağı; doğuş taşı halkası hep görünsün mü.
- Oturum adresleri yeniden başlatmada değişir: ListAgents ile bak (bugger, ross (UI), bold (performans), fast (harita)).
- Çalışma ağacında commit'lenmeyecekler: `.vscode/settings.json`, `harita-duzenlemeleri/*`, `ganimet-duzenlemeleri/gecmis.jsonl` (kullanıcı verisi; uygun anda kullanıcı verisi olarak commit'lenebilir), kökteki `_y.tmp.mjs` (ross'un geçici dosyası).
- **2026-12-06 (blink):** exe = + `blink-5sn.patch` (64e606c; önceki `yedek-exe/GameServer-blink-5sn-oncesi.exe`), kullanıcının "şimdi başlat"ıyla kuruldu. Sonra (07:42, kimse yokken) exe = + `davet-iptal.patch` (d4bd823) + `blink-3sn.patch` (5bd770d); önceki `yedek-exe/GameServer-davet-blink3-oncesi.exe`. Bekleyen derleme/restart yok.
- **2026-12-06 08:01 (blessed):** `blessed-oran-2026-12-06.sql` uygulandı (yedek tablolar `*_BLESSED_YEDEK_20261206`), exe = + `blessed-oran.patch` (önceki `yedek-exe/GameServer-blessed-oran-oncesi.exe`); kimse yokken yeniden başlatıldı. Bekleyen derleme/restart yok.
- **2026-12-07:** `canavar-baslangic-dogus-2026-12-07.sql` uygulandı (yeniden başlatmada geçerli). `yumruk.patch` kaynağa uygulandı ve derlendi; Kuruldu 18:57 (önceki `yedek-exe/GameServer-yumruk-oncesi.exe`). Bekleyen derleme/restart yok. Botlar sürekli çalışabilir: restart öncesi `node botlar/durdur.ts`. Kullanıcı izni: bot kurulumu bitince oyunda olup olmadığına bakmadan yeniden başlatılabilir.
- **2026-12-07 (sonra):** `reloaddrops-duyuru.patch` (3cdbd71) kaynağa uygulandı ve derlendi; **bekleyen:** exe kurulumu + restart (kullanıcı oyunda). Restart öncesi `node botlar/durdur.ts`, sonra botları yeniden başlat (bugger). Kimse-yok kontrolünde botlar sayılmaz: kullanıcı hesapları admin/admin2/batu/batu2'nin karakterlerine bak.
