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

## Devir notu (2026-12-05 06:10)

- Drop +%40 test ayarı açık (`[BONUS] DROP=40`); geri alma YAPILACAKLAR'ın en üstünde.
- Son GameServer restart: ~06:40 (parti-yalniz-ceza yaması dahil). **Restart bekleyen: rdamage 1,0 (DB'de uygulandı; kullanıcı oyundaydı, "şimdi başlat" bekleniyor). Sonra bugger'a "uygulandı" yaz.** **5173 yeniden başlatma bekliyor** (50ea7df: ganimet-duzenle.ts iletisi); kullanıcı editördeyken yapma.
- Ekipte süren işler: **bugger** B4 rdamage 1,0 SQL'i (kullanıcı kararı: R düşüşü tamamen kalksın; uygulama+restart+oyuncu-disa-aktar müdürde), sonra sınıf başına usta koşulu eşyaları JSON'u; **ross** önce sohbet temizliği, Passion, skill slotları (YAPILACAKLAR akşam listesi), sonra skill penceresinde Master sekmesi + sınıfa özel kilitli usta eşya panosu (kullanıcı isteği; skill bar asset'leri; veri bugger'dan); **fast** arazi köşegeni (önce ölçüm); **bold** doğuş taşlarına yeşil halka + portal halkası hitbox denetimi.
- Çalışma ağacında commit'lenmeyecekler: `.vscode/settings.json`, `harita-duzenlemeleri/*` (kullanıcı verisi; uygun anda kullanıcı verisi olarak commit'lenebilir), kökteki `_y.tmp.mjs` (ross'un geçici dosyası).
- `ganimet-duzenlemeleri/gecmis.jsonl`: kullanıcının Drop Editor geçmişi; uygun anda kullanıcı verisi olarak commit'lenebilir.
