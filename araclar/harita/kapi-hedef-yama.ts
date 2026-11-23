// Sunucu .smd dosyalarındaki ışınlanma kayıtlarından (kapılar) hedefi bölge 21 (Moradon) olup koordinatı 512 m'lik haritanın dışında kalanları
// Moradon kapı varış noktasına (263,300; client haritası 14th_oldmoradon, karus2004 kapısı 111 ile aynı) çevirir. Özgün dosyalar yedeklenir.
//   node harita/kapi-hedef-yama.ts [--uygula] [Map klasörü ...]     (--uygula yoksa yalnız listeler)
// Sunucu .smd'leri açılışta okur: yamadan sonra GameServer yeniden başlatılmalı. Kök neden: bu .smd'ler 1024 m'lik yeni Moradon koordinatlarını (817,530) vb. içerir; bölge 21 artık old_moradon.smd (512 m).
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { smdOku } from './smd.ts';
const HEDEF_BOLGE = 21, HEDEF_X = 263, HEDEF_Z = 300, SINIR = 512;
const uygula = process.argv.includes('--uygula');
const dizinler = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!dizinler.length) dizinler.push(path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Map'), path.join(DEPO_KOKU, 'oyun-dosyalari', 'kaynak', 'LILITH_Game-Server', 'Depo', 'Map'));
const kullanilan = new Set((JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'tablolar', 'bolge-sunucu.json'), 'utf8').replace(/^﻿/, '')) as { bolgeler: { smd: string }[] }).bolgeler.map((b) => b.smd.toLowerCase())); // yalnız ZONE_INFO1098'in gerçekten kullandığı dosyalar
const yedekKok = path.join(DEPO_KOKU, 'oyun-dosyalari', 'yedek', 'kapi-hedef-yama');
let toplam = 0;
for (const dizin of dizinler) for (const f of fs.readdirSync(dizin).filter((x) => x.toLowerCase().endsWith('.smd')).sort()) {
  if (!kullanilan.has(f.toLowerCase())) continue; // sunucunun kullanmadığı kopyalar (karus2004.smd gibi) yamalanmaz
  if (/moradon_0826|^OLD/i.test(f)) continue; // 1024 m Moradon (Kecoon Valley, bölge 18) kendi kayıtları: ayrı konu
  const yol = path.join(dizin, f); const b = fs.readFileSync(yol);
  let s; try { s = smdOku(b); } catch { continue; }
  const yamali = s.kapilar.filter((k) => k.bolge === HEDEF_BOLGE && k.ofset !== undefined && (k.x < 0 || k.z < 0 || k.x >= SINIR || k.z >= SINIR));
  if (!yamali.length) continue;
  for (const k of yamali) { console.log(`${dizin.endsWith('Map') ? path.basename(path.dirname(path.dirname(dizin))) : ''}/${f}: kapı ${k.id} "${k.ad}" (${k.x},${k.z}) → (${HEDEF_X},${HEDEF_Z})`); b.writeFloatLE(HEDEF_X, k.ofset! + 300); b.writeFloatLE(HEDEF_Z, k.ofset! + 308); toplam++; }
  if (uygula) {
    const yedek = path.join(yedekKok, path.relative(DEPO_KOKU, dizin).replace(/[\/:]/g, '_'), f);
    fs.mkdirSync(path.dirname(yedek), { recursive: true }); if (!fs.existsSync(yedek)) fs.copyFileSync(yol, yedek);
    fs.writeFileSync(yol, b);
  }
}
console.log(`${toplam} kayıt ${uygula ? 'yamalandı' : '(yalnız liste; --uygula ile yaz)'}`);
