// Düzenleyici için tür listeleri (bugger çekirdeği okur): donusturulmus/duzenleyici/npc-turleri.json ve canavar-turleri.json
//   npm run duzenleyici-verisi      (SQL Server'da K_NPC ve K_MONSTER okunur; yalnız okuma)
// model = sPid, boyut = sSize (yüzde): oyunda görünen değerler veritabanındakilerdir. NPC listesi ve İngilizce adlar client tablosundan (K_NPC_us.tbl);
// tabloda olmayıp sahada duran NPC'ler (bizim eklediklerimiz: Traveller, GM Market…) veritabanındaki adıyla eklenir.
// dbAd = veritabanındaki ad (oyunda görünen; ad değiştirme bununla eşleşir). Editörden adı değiştirilen NPC'ler (harita-duzenlemeleri/adi-degisen-npc.json) listede de veritabanı adıyla görünür.
// yer / adet = bütün haritalardaki doğuş satırı ve toplam sayı ("bu ad N doğuşta değişir"); adYerleri = konum satırındaki adla görünen NPC'lerde (10000-29999) ad başına satır.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';
import { varsayilanKodSayfasi } from '../tbl/kodlama.ts';
import { sqlSorgu } from '../tarama/sql.ts';

const klasor = path.join(CIKTI_DIZINI, 'duzenleyici');
oyunDisindaOlmali(klasor);

const npcDb = new Map(sqlSorgu('SELECT sSid, sPid, sSize, strName FROM K_NPC').map((r) => [Number(r[0]), { model: Number(r[1]), boyut: Number(r[2]), ad: (r[3] ?? '').trim() }]));
const degisenDosyasi = path.join(DEPO_KOKU, 'harita-duzenlemeleri', 'adi-degisen-npc.json');
const degisen = new Set<number>(fs.existsSync(degisenDosyasi) ? JSON.parse(fs.readFileSync(degisenDosyasi, 'utf8')) : []);
// bütün bölgeler: NPC (ActType>=100) ve canavar (ActType<100) satırları
const sayim = new Map<string, { yer: number; adet: number }>(), adYerleri = new Map<number, Record<string, number>>();
for (const r of sqlSorgu('SELECT CASE WHEN ActType >= 100 THEN 1 ELSE 0 END, NpcID, strName, COUNT(*), SUM(NumNPC) FROM K_NPCPOS1098 GROUP BY CASE WHEN ActType >= 100 THEN 1 ELSE 0 END, NpcID, strName')) {
  const npcMi = r[0] === '1', sid = Number(r[1]), anahtar = `${npcMi ? 'npc' : 'canavar'}:${sid}`;
  const s = sayim.get(anahtar) ?? { yer: 0, adet: 0 }; s.yer += Number(r[3]); s.adet += Number(r[4]); sayim.set(anahtar, s);
  if (npcMi && sid >= 10000 && sid < 30000 && sid !== 29990) { const a = adYerleri.get(sid) ?? {}, ad = (r[2] ?? '').trimEnd(); a[ad] = (a[ad] ?? 0) + Number(r[3]); adYerleri.set(sid, a); }
}
const etki = (tur: 'npc' | 'canavar', sid: number) => sayim.get(`${tur}:${sid}`) ?? { yer: 0, adet: 0 };
const npcTbl = tbldenOku(new OyunDosyalari().oku('Data/K_NPC_us.tbl'), varsayilanKodSayfasi('K_NPC_us.tbl'));
const npcTurleri = npcTbl.satirlar
  .map((s) => {
    const db = npcDb.get(Number(s[0]));
    return { sid: s[0], ad: (degisen.has(Number(s[0])) && db?.ad) || s[1] || '', dbAd: db?.ad, model: db?.model ?? s[2], tur: s[3], seviye: s[4], boyut: db?.boyut, ...etki('npc', Number(s[0])), adYerleri: adYerleri.get(Number(s[0])) };
  })
  .filter((x) => x.sid && x.ad && x.model);

const tabloda = new Set(npcTurleri.map((x) => Number(x.sid)));
for (const r of sqlSorgu('SELECT sSid, strName, sPid, byType, sLevel, sSize FROM K_NPC n WHERE EXISTS (SELECT 1 FROM K_NPCPOS1098 p WHERE p.NpcID = n.sSid AND p.ActType >= 100) ORDER BY sSid')) {
  if (!tabloda.has(Number(r[0]))) npcTurleri.push({ sid: Number(r[0]), ad: r[1].trim(), dbAd: r[1].trim(), model: Number(r[2]), tur: Number(r[3]), seviye: Number(r[4]), boyut: Number(r[5]), ...etki('npc', Number(r[0])), adYerleri: adYerleri.get(Number(r[0])) });
}
if (!npcTurleri.some((x) => Number(x.sid) === 31900 && x.ad === 'Traveller')) throw new Error('Traveller (31900) NPC listesine girmedi; dosyalar yazılmadı');

const canavarTurleri = sqlSorgu('SELECT sSid, strName, sLevel, sPid, sSize FROM K_MONSTER ORDER BY sSid')
  .map((r) => ({ sid: Number(r[0]), ad: r[1].trim(), seviye: Number(r[2]), model: Number(r[3]), boyut: Number(r[4]), ...etki('canavar', Number(r[0])) }));
if (!canavarTurleri.length) throw new Error('K_MONSTER boş döndü; dosyalar yazılmadı');

fs.mkdirSync(klasor, { recursive: true });
fs.writeFileSync(path.join(klasor, 'npc-turleri.json'), JSON.stringify(npcTurleri, null, 2) + '\n');
fs.writeFileSync(path.join(klasor, 'canavar-turleri.json'), JSON.stringify(canavarTurleri, null, 2) + '\n');
console.log(`NPC türleri: ${npcTurleri.length} (veritabanında olmayan ${npcTurleri.filter((x) => x.boyut === undefined).length}) · canavar türleri: ${canavarTurleri.length}`);
