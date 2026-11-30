---
name: project-bekleyen-c-temizligi
description: BEKLEYEN İŞ — VS Code yeniden başlatılınca C:\Users\kingces\.claude ve .claude.json'u E:'ye son kez eşitleyip silmek (kullanıcı C:'de Claude verisi istemiyor)
metadata:
  type: project
---

2026-11-30: Claude verisi `E:\Knight Online Browser Project\claude-veri`'ye kopyalandı, `CLAUDE_CONFIG_DIR` (kullanıcı ortam değişkeni) ayarlandı, hafıza `autoMemoryDirectory` ile depodaki `hafiza/`'ya yönlendirildi. O sırada açık oturumlar hâlâ C:'yi kullandığı için C: kopyası silinmedi.

**Why:** Kullanıcı istedi: "C'deki hafızanın tamamını E'ye aktar. C'den E'ye bir yol olmasın."

**How to apply:** VS Code yeniden başlatıldıktan sonraki ilk müdür oturumunda:
1. Bu oturumun E:'yi kullandığını doğrula: `$env:CLAUDE_CONFIG_DIR` dolu olmalı.
2. Bu arada C:'ye yazılan yeni oturum kayıtlarını aktar: `robocopy C:\Users\kingces\.claude "E:\Knight Online Browser Project\claude-veri" /E /XJ /XO`.
3. Junction'ı kaldır (`rmdir` yalnız bağlantıyı siler): `C:\Users\kingces\.claude\projects\e--Knight-Online-Browser-Project-knightonlinetarayici\memory`.
4. Sil: `C:\Users\kingces\.claude` ve `C:\Users\kingces\.claude.json`.
5. VS Code kapanınca köprü (8081) ve Vite (5173) de kapanır: `kopru: npm run baslat` ve `client: npm run dev` ile yeniden aç; Myko sunucusu (15100/15001) açık değilse `kopru/myko-baslat.ps1`.
6. Boş kalan `knightonlinetarayici\.claude\worktrees\project-agents-names-2c79e9` klasörünü sil (silme sırasında bir süreç açık tutuyordu; içi zaten boş).
7. Bu notu sil ve MEMORY.md'den satırını çıkar.
Doğrulama 1. adımda başarısızsa silme; kullanıcıya bilgisayarı yeniden başlatmasını söyle.
