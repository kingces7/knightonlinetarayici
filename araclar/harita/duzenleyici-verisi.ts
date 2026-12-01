// Düzenleyici için veri JSON'ları: NPC/canavar türleri (bugger çekirdeğine veri)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';
import { varsayilanKodSayfasi } from '../tbl/kodlama.ts';

const od = new OyunDosyalari();
const klasor = path.join(CIKTI_DIZINI, 'duzenleyici');
oyunDisindaOlmali(klasor);
fs.mkdirSync(klasor, { recursive: true });

// NPC türleri (K_NPC: sid, ad, model, tur, seviye) — düzenleyicide konabilir türler
const npcTbl = tbldenOku(od.oku('Data/K_NPC_us.tbl'), varsayilanKodSayfasi('K_NPC_us.tbl'));
const npcTurleri = npcTbl.satirlar
  .map((s) => ({ sid: s[0], ad: s[1] || '', model: s[2], tur: s[3], seviye: s[4] }))
  .filter((x) => x.sid && x.ad && x.model);
fs.writeFileSync(path.join(klasor, 'npc-turleri.json'), JSON.stringify(npcTurleri, null, 2) + '\n');
console.log(`NPC türleri: ${npcTurleri.length} tür`);

// Canavar türleri: K_MONSTER tablosunun tamamı (2.167 kayıt beklenir)
// Fallback: oyuncu.json'dan (eğer tablo okunamazsa)
let canavarTurleri: { sid: number; ad: string; seviye: number; model: number }[] = [];
let tabloKaynagi = '';

try {
  // Denemeler: K_MONSTER_us, Monster_us
  const dosyaAdlari = ['Data/K_MONSTER_us.tbl', 'Data/Monster_us.tbl'];
  for (const dosya of dosyaAdlari) {
    try {
      const mobTbl = tbldenOku(od.oku(dosya), varsayilanKodSayfasi(dosya));
      canavarTurleri = mobTbl.satirlar
        .map((s) => ({ sid: s[0] as number, ad: s[1] as string || '', seviye: s[2] as number, model: s[3] as number }))
        .filter((x) => x.sid && x.ad);
      tabloKaynagi = dosya;
      break;
    } catch {}
  }
} catch (e) {}

if (!canavarTurleri.length) {
  console.warn('K_MONSTER tablosu okunamadı; fallback: oyuncu.json');
  try {
    const oyuncu = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web/oyun/oyuncu.json'), 'utf-8'));
    if (oyuncu.canavar) {
      canavarTurleri = oyuncu.canavar.map((c: { sid: number; ad: string; seviye: number; model: number }) => c);
      tabloKaynagi = 'oyuncu.json (fallback)';
    }
  } catch {}
}

fs.writeFileSync(path.join(klasor, 'canavar-turleri.json'), JSON.stringify(canavarTurleri, null, 2) + '\n');
console.log(`Canavar türleri: ${canavarTurleri.length} tür (${tabloKaynagi})`);

console.log('Yazıldı:');
console.log(`  - ${path.relative('.', path.join(klasor, 'npc-turleri.json'))}`);
console.log(`  - ${path.relative('.', path.join(klasor, 'canavar-turleri.json'))}`);
console.log('Bugger bunu duzenleyici çekirdeğinde kullanabilir.');
