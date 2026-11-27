// Çalışan bot yönetmenini temizce durdurur: DURDUR dosyasını yazar, yönetmen 2 sn içinde bütün botların bağlantısını kapatıp çıkar.
// 30 sn içinde çıkmazsa süreç sonlandırılır (bağlantılar işletim sistemi tarafından kapanır).
// Kullanım:  node botlar/durdur.ts
import fs from 'node:fs';
import { DURDUR_DOSYASI, PID_DOSYASI, bekle } from './ortak.ts';

if (!fs.existsSync(PID_DOSYASI)) { console.log('Çalışan bot yönetmeni yok (PID dosyası yok).'); process.exit(0); }
const pid = Number(fs.readFileSync(PID_DOSYASI, 'utf8'));
const yasiyor = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
if (!yasiyor()) { fs.rmSync(PID_DOSYASI, { force: true }); console.log(`Yönetmen (PID ${pid}) zaten kapalı; eski PID dosyası silindi.`); process.exit(0); }
fs.writeFileSync(DURDUR_DOSYASI, new Date().toISOString());
console.log(`Durdurma isteği yazıldı; yönetmen (PID ${pid}) bekleniyor...`);
for (let i = 0; i < 60; i++) {
  await bekle(500);
  if (!yasiyor()) { fs.rmSync(DURDUR_DOSYASI, { force: true }); console.log('Yönetmen temizce kapandı; bütün bot bağlantıları kesildi.'); process.exit(0); }
}
try { process.kill(pid); } catch { /* zaten kapandı */ }
fs.rmSync(DURDUR_DOSYASI, { force: true }); fs.rmSync(PID_DOSYASI, { force: true });
console.log(`Yönetmen 30 sn'de kapanmadı; süreç sonlandırıldı (PID ${pid}).`);
