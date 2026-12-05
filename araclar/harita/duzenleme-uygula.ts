// Harita düzenleyicisinin NPC/canavar kayıtlarını (harita-duzenlemeleri/<harita>.json: npc[], canavar[]) sunucu veritabanına (K_NPCPOS1098), nesne düzenlemelerinin
// çarpışmasını (nesneler: değişen/silinen/eklenen) client carpisma.bin'ine uygular (carpisma-uygula.ts; üretim fast'in carpisma-uret.ts'i). Sunucu .smd'sinde
// yalnız yürünebilirlik ızgarası değişir (karo-guncelle.ts; canavarlar taşınan binanın içinden yürümesin). Sunucu çarpışma üçgenlerini kullanmadığından onlar yazılmaz. Çarpışma: --dene/--sina yalnız üretir, doğrular ve yüz farkını gösterir; --uygula .bak alıp yazar ve dosyaya
// `carpisma` işareti koyar (aynı nesne düzenlemesi ikinci kez uygulanmaz; nesne düzenlemeleri görüntü için dosyada kalır; nesneler.glb değişmez).
// Kullanım (PowerShell'den; sqlcmd gerekir):  node araclar/harita/duzenleme-uygula.ts <harita> [--dene | --sina | --uygula] [--bolge <no>] [--dosya <yol>]
//   ÖNEMLİ: --uygula'dan ÖNCE her zaman --sina çalıştırın. --dene ön kontrolü özgün veritabanına göre yapar; işlemler sırayla uygulandığı için birbirine bağlı işlemleri (A'yı B'nin yerine taşıyıp B'yi işlemek gibi) yalnız --sina yakalar.
//   --dene     (varsayılan) HİÇBİR ŞEY YAZMAZ: şemayı denetler, bölgeyi bulur, sid'leri ve her işlemin eşleşen satır sayısını (tam 1 olmalı) / şablon satırını raporlar, SQL'i dosyaya yazar.
//   --sina     SQL'i gerçekten çalıştırır ama sonunda ROLLBACK yapar (veritabanı değişmez); yedek tablosu dahil her şey geri alınır. Kurallara uyulup uyulmadığını sunucuda sınar.
//   --uygula   SQL'i COMMIT eder (önce K_NPCPOS1098_YEDEK_<tarih+saat> yedeği). COMMIT'ten HEMEN sonra (dışa aktarımdan önce) uygulanan kayıtlar harita-duzenlemeleri/uygulanan/ altına arşivlenir,
//              dosyadan çıkarılır ve dosyadaki uygulamaNo bir artırılır (açık eski editör sekmesi bundan sonra NPC/canavar kaydedemez, uç nokta 409 verir); sonra npc.json/canavar.json yeniden dışa aktarılır.
//              Dışa aktarım başarısız olursa hata verilir ama kayıtlar dosyaya GERİ KONMAZ (çift uygulamayı önlemek için); dışa aktarımı elle çalıştırın.
//   --bolge N  Sunucu bölgesi (ZoneID). Haritanın .smd adı ZONE_INFO1098'de tek bölgeye denk geliyorsa gerekmez; birden çok bölgeye denk geliyorsa dosyadaki "bolge" alanı, --bolge ya da o yoksa
//              npc.json'un dışa aktarıldığı bölge (editörün gördüğü veri) kullanılır. Verilen bölgenin ZONE_INFO1098'deki .smd adı bu haritanınkiyle aynı değilse araç durur.
//              GameServer'ı YENİDEN BAŞLATMAZ: yeni yerleşim ancak yeniden başlatınca yüklenir (Map Editor'deki "Oyuna uygula" bunu client/vite.uygula.ts ile yapar).
// Güvenlik: şema denetimi düzenleyici ve uç noktayla AYNI kod (client/src/duzenleyici/duzenlemeDenetle.ts); bölge numarası haritanın sunucu.json'undaki .smd adından ZONE_INFO1098'den bulunur
// (bulunamazsa ya da birden çok eşleşirse durur); sid'ler K_NPC / K_MONSTER'da bulunmalı; her UPDATE/DELETE tam 1 satırı etkilemeli (değilse işlem geri alınır); sayısal değerlerin hepsi tam sayıdır (şema zorlar). Düzenleme dosyasındaki npcTaban/canavarTaban, haritanın şimdiki npc.json/canavar.json'uyla uyuşmuyorsa araç durur (editör eski veriyle düzenlemiş).
// Ad / boy değişiklikleri (turler[]): K_MONSTER (strName, sSize) ya da K_NPC.strName; konum satırındaki adla görünen NPC'lerde (10000-29999) K_NPCPOS1098.strName de. Bütün haritaları etkiler;
// önce K_MONSTER_YEDEK_… / K_NPC_YEDEK_… alınır, veritabanındaki ad/boy düzenleyicinin gördüğünden farklıysa durur.
// Aynı sSid tür tablosunda birden çok satırdaysa durur: sunucu ilk okuduğunu yükler (ORDER BY yok), ada göre eşleşen satır kullanılmayan olabilir.
// Test için KE_VERITABANI ortam değişkeni veritabanı adını değiştirir (varsayılan LILITH_MYKO).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { duzenlemeDenetle, haritaGenisligi, type CanavarDuzenlemesi, type NpcDuzenlemesi, type TurDuzenlemesi } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';
import { KOK, sqlCalistir } from '../../botlar/ortak.ts';
import { canavarTabani, npcTabani, tabanEsit } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';
import { carpismaDurumu, carpismaHazirla, carpismaYaz, isaretYaz, uygulananlariCikar, type CarpismaPlani } from './carpisma-uygula.ts';
import { carpismaKaynagi, carpismaUret, glbUyumsuzlugu, sunucuSmdAdi } from './carpisma-uret.ts';
import { izgaraDisiAyni, izgaraGuncellenebilir, karoGuncelle, karoYaz, yedekleYaz } from './karo-guncelle.ts';
import { npcUyarilari } from './npc-saldiri.ts';
import { smdOku } from './smd.ts';

const VT = process.env.KE_VERITABANI ?? 'LILITH_MYKO';
const sqlCal = (sql: string) => sqlCalistir(sql, VT);
const dur = (m: string, kod = 2): never => { console.error(`HATA: ${m}`); process.exit(kod); };
const tam = (v: unknown, ad: string): number => { if (!Number.isInteger(v)) dur(`${ad} tam sayı değil: ${String(v)}`); return v as number; };

// ---------------------------------------------------------------- argümanlar ve dosya
const arg = process.argv.slice(2);
const harita = arg.find((a, i) => !a.startsWith('--') && arg[i - 1] !== '--dosya' && arg[i - 1] !== '--bolge') ?? dur('Kullanım: node araclar/harita/duzenleme-uygula.ts <harita> [--dene | --sina | --uygula] [--dosya <yol>]');
if (!/^[a-z0-9_]+$/.test(harita)) dur(`Geçersiz harita adı: ${harita}`);
const mod: 'dene' | 'sina' | 'uygula' = arg.includes('--uygula') ? 'uygula' : arg.includes('--sina') ? 'sina' : 'dene';
if (!/^[A-Za-z0-9_]+$/.test(VT)) dur(`Geçersiz KE_VERITABANI: ${VT}`);
const bolgeArg = arg.includes('--bolge') ? Number(arg[arg.indexOf('--bolge') + 1]) : undefined;
if (bolgeArg !== undefined && !Number.isInteger(bolgeArg)) dur('--bolge bir tam sayı olmalı');
const haritaKlasoru = path.join(KOK, 'donusturulmus', 'web', 'harita', harita);
if (!fs.existsSync(haritaKlasoru)) dur(`Harita klasörü yok: ${haritaKlasoru}`);
const dosyaAdi = arg.includes('--dosya') ? path.resolve(arg[arg.indexOf('--dosya') + 1] ?? '') : path.join(KOK, 'harita-duzenlemeleri', `${harita}.json`);
if (!fs.existsSync(dosyaAdi)) dur(`Düzenleme dosyası yok: ${dosyaAdi}`);
const oku = (f: string): unknown => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

const genislik = haritaGenisligi(oku(path.join(haritaKlasoru, 'arazi.json')) as { boyut: number; birim: number });
let duzenleme;
try { duzenleme = duzenlemeDenetle(oku(dosyaAdi), harita, genislik); } catch (e) { dur(`Düzenleme dosyası geçersiz: ${(e as Error).message}`); }
const npcler = duzenleme!.npc, canavarlar = duzenleme!.canavar, turler = duzenleme!.turler ?? [];
const kaynak = (oku(path.join(haritaKlasoru, 'sunucu.json')) as { kaynak?: string }).kaynak ?? '';
if (!/^[A-Za-z0-9_.]+$/.test(kaynak)) dur(`sunucu.json kaynak (.smd adı) okunamadı: "${kaynak}"`);

// ---------------------------------------------------------------- nesne çarpışması: önce üret ve doğrula (yazma, veritabanı işi başarılı olduktan sonra)
const carpismaBin = path.join(haritaKlasoru, 'carpisma.bin');
let carpismaPlani: CarpismaPlani | null = null;
const carpismaIsi = carpismaDurumu(duzenleme!, carpismaBin);
if (carpismaIsi === 'uygulanmis') console.log(`Çarpışma: bu nesne düzenlemesi zaten uygulanmış (uygulama no ${duzenleme!.carpisma!.uygulamaNo}); carpisma.bin'e dokunulmayacak.`);
if (carpismaIsi === 'yok') console.log('Nesne düzenlemesi yok: çarpışma ve sunucu yürünebilirlik ızgarası değişmez.');
if (carpismaIsi !== 'yok') {
  const n = duzenleme!.nesneler;
  if (sunucuSmdAdi(harita).toLowerCase() !== kaynak.toLowerCase()) dur(`Üreticinin sunucu dosyası (${sunucuSmdAdi(harita)}) ile sunucu.json'daki (${kaynak}) farklı`);
  if (n.degisti.length + n.silindi.length + n.eklendi.length) { // kimlikler kaymışsa yanlış nesnenin duvarı taşınır: glb bağı ZORUNLU
    const neden = duzenleme!.kokOzeti === undefined || duzenleme!.kokSayisi === undefined ? 'dosyada kokSayisi/kokOzeti yok' : glbUyumsuzlugu(harita, duzenleme!);
    if (neden) dur(`Veri değişti: ${neden}. Düzenleyicide yeniden kaydedin.`);
  }
}
if (carpismaIsi === 'gerekli') {
  const n = duzenleme!.nesneler;
  console.log('Çarpışma hesaplanıyor (ilk hesap ~20 sn)…');
  try { carpismaPlani = carpismaHazirla(duzenleme!, carpismaUret, carpismaBin); }
  catch (e) { dur(`Çarpışma üretilemedi, hiçbir şey yazılmadı: ${(e as Error).message}`, 1); }
  const [once, sonra] = carpismaPlani!.yuz;
  console.log(`Çarpışma: ${n.degisti.length} değişen, ${n.silindi.length} silinen, ${n.eklendi.length} eklenen nesne; client yüz ${once} → ${sonra} (${sonra >= once ? '+' : ''}${sonra - once})`);
  console.log(`  ${mod === 'uygula' ? 'Yazılacak' : `--${mod}: yazılmayacak, değişecek olan`} dosya: ${carpismaPlani!.degisecek ? carpismaBin : 'yok (içerik aynı)'}`);
  for (const u of carpismaPlani!.uyarilar) console.log(`  uyarı: ${u}`);
}
// ---------------------------------------------------------------- sunucu yürünebilirlik ızgarası (.smd MapTile): önce hesapla ve göster, --uygula'da yaz
const calisanSmd = path.join(process.env.KE_CALISAN_HARITA_DIZINI ?? path.join(KOK, 'oyun-dosyalari', 'derleme', 'calistir', 'Map'), kaynak);
let karoPlani: { bayt: Buffer; degisecek: boolean } | null = null;
if (carpismaIsi !== 'yok') {
  try {
    const k = carpismaKaynagi(harita), r = carpismaUret(harita, duzenleme!.nesneler);
    const yerler = sqlCal(`SET NOCOUNT ON; SELECT p.LeftX, p.TopZ FROM K_NPCPOS1098 p JOIN ZONE_INFO1098 z ON z.ZoneNo = p.ZoneID WHERE LOWER(z.strZoneSmdName) = LOWER('${kaynak}') AND z.Status = 1;`).map((x) => x.split('|').map(Number) as [number, number]);
    const guncellenir = izgaraGuncellenebilir(k.s.karoOlay, k.s.boyut, k.s.birim, yerler);
    if (!guncellenir) console.log(`Sunucu yürünebilirlik ızgarası (${kaynak}): bu haritanın ızgara düzeni farklı; dokunulmayacak.`);
    const g = karoGuncelle(k.s.karoOlay, k.s.boyut, k.s.birim, smdOku(r.smd).yuzler, guncellenir ? (r.parcalar ?? []) : []);
    const canli = fs.readFileSync(calisanSmd);
    if (!izgaraDisiAyni(k.smdBayt, canli)) throw new Error(`${calisanSmd} özgün dosyadan yürünebilirlik ızgarası dışında da farklı; üzerine yazılmadı`);
    const bayt = karoYaz(k.smdBayt, g.karo), canliKaro = smdOku(canli).karoOlay;
    let acilacak = 0, kapanacak = 0;
    for (let i = 0; i < g.karo.length; i++) if (g.karo[i] !== canliKaro[i]) { if (g.karo[i] === 0) kapanacak++; else acilacak++; }
    karoPlani = { bayt, degisecek: !bayt.equals(canli) };
    console.log(`Sunucu yürünebilirlik ızgarası (${kaynak}): özgüne göre ${g.acilan.length} karo açık, ${g.kapanan.length} karo kapalı hâle gelir; çalışan dosyaya göre ${acilacak} açılacak, ${kapanacak} kapanacak${karoPlani.degisecek ? '' : ' (zaten güncel)'}.`);
    if (g.kapanan.length) {
      const kapali = new Set(g.kapanan);
      const icinde = yerler.filter(([x, z]) => kapali.has(Math.floor(x / k.s.birim) * k.s.boyut + Math.floor(z / k.s.birim)));
      if (icinde.length) console.log(`  uyarı: ${icinde.length} NPC/canavar yeri yeni kapanan karoda (${icinde.slice(0, 5).map(([x, z]) => `${x},${z}`).join(' · ')}); oradaki canavar düz yürüyemez, yerini düzenleyicide kaydırın.`);
    }
  } catch (e) { dur(`Sunucu ızgarası hesaplanamadı, hiçbir şey yazılmadı: ${(e as Error).message}`, 1); }
}
/** Yedekler ve yalnız ızgarası değişmiş .smd'yi yazar; GameServer yeniden başlatılınca geçerli olur. */
function karoUygula(): boolean {
  if (!karoPlani?.degisecek) return true;
  try {
    const yedekYolu = yedekleYaz(calisanSmd, karoPlani.bayt, path.join(KOK, 'oyun-dosyalari', 'yedek', 'harita'));
    console.log(`Sunucu ızgarası yazıldı: ${calisanSmd} (yedek: ${yedekYolu}). GameServer yeniden başlatılınca geçerli olur.`);
    return true;
  } catch (e) {
    console.error(`HATA: sunucu ızgarası yazılamadı: ${(e as Error).message}. --uygula'yı yeniden çalıştırmak güvenlidir.`);
    return false;
  }
}
/** Yedekle, yaz, işaretle. Hata olursa false; --uygula'yı yeniden çalıştırmak güvenlidir (üretim özgün dosyalardan). */
function carpismaUygula(): boolean {
  if (!karoUygula()) return false;
  if (!carpismaPlani) return true;
  try {
    const isaret = carpismaYaz(carpismaPlani, carpismaBin, duzenleme!.carpisma);
    isaretYaz(dosyaAdi, isaret);
    console.log(`Çarpışma uygulandı (no ${isaret.uygulamaNo}; yedek: carpisma.bin.bak). Açık oyun sayfasında F5 ile görünür.`);
    return true;
  } catch (e) {
    console.error(`HATA: çarpışma yazılamadı: ${(e as Error).message}. --uygula'yı yeniden çalıştırmak güvenlidir.`);
    return false;
  }
}

if (!npcler.length && !canavarlar.length && !turler.length) { console.log('Uygulanacak NPC/canavar işlemi yok.'); process.exit(mod === 'uygula' && !carpismaUygula() ? 1 : 0); }
for (const [ad, liste] of [['npc', npcler], ['canavar', canavarlar]] as const) {
  const k = liste.filter((x) => x.kayit !== undefined).map((x) => x.kayit); if (new Set(k).size !== k.length) dur(`${ad}: aynı kayıt (sıra numarası) birden çok işlemde geçiyor`);
}

// Çift uygulama koruması: dosyanın uygulamaNo'su, bu harita için arşivlenmiş en yüksek uygulamaNo'dan küçükse dosya daha önce uygulanmış bir sürümden eskidir (ör. elle geri konmuş eski kopya)
const arsivKlasoru = path.join(path.dirname(dosyaAdi), 'uygulanan');
const enYuksekArsivNo = fs.existsSync(arsivKlasoru) ? Math.max(0, ...fs.readdirSync(arsivKlasoru).filter((f) => f.startsWith(`${harita}-`) && f.endsWith('.json')).map((f) => Number((oku(path.join(arsivKlasoru, f)) as { uygulamaNo?: number }).uygulamaNo ?? 0))) : 0;
if ((duzenleme!.uygulamaNo ?? 0) < enYuksekArsivNo) dur(`Dosyanın uygulamaNo'su (${duzenleme!.uygulamaNo ?? 0}), bu harita için arşivlenmiş uygulamaNo'dan (${enYuksekArsivNo}) eski: bu düzenleme zaten uygulanmış olabilir. Düzenleyiciyi yenileyip yeniden düzenleyin.`);

// ---------------------------------------------------------------- bölge numarası (ZoneID)
const adaylar = sqlCal(`SET NOCOUNT ON; SELECT ZoneNo FROM ZONE_INFO1098 WHERE LOWER(strZoneSmdName) = LOWER('${kaynak}') AND Status = 1;`).map(Number);
const istenen = [bolgeArg, duzenleme!.bolge].filter((v): v is number => v !== undefined);
if (new Set(istenen).size > 1) dur(`--bolge (${bolgeArg}) ile dosyadaki bolge (${duzenleme!.bolge}) farklı`);
let Z: number;
if (istenen.length) { // açıkça belirtilen bölge: ZONE_INFO1098'deki .smd'si bu haritanınkiyle AYNI olmalı
  Z = tam(istenen[0], 'bolge');
  const smd = sqlCal(`SET NOCOUNT ON; SELECT strZoneSmdName FROM ZONE_INFO1098 WHERE ZoneNo = ${Z};`)[0];
  if (!smd) dur(`Bölge ${Z} ZONE_INFO1098'de yok`);
  if (smd.toLowerCase() !== kaynak.toLowerCase()) dur(`Bölge ${Z}'nin .smd'si "${smd}", bu haritanınki "${kaynak}": farklı harita, durduruldu`);
} else {
  if (adaylar.length === 0) dur(`"${kaynak}" için ZONE_INFO1098'de Status=1 bölge bulunamadı`);
  // aynı haritayı birden çok bölge kullanıyorsa (karus2004: 1,5,6): editörün gördüğü veri hangi bölgeden dışa aktarıldıysa o
  const aktarilan = Number(/bolge (\d+)$/.exec((oku(path.join(haritaKlasoru, 'npc.json')) as { kaynak?: string }).kaynak ?? '')?.[1]);
  if (adaylar.length > 1 && !adaylar.includes(aktarilan)) dur(`"${kaynak}" birden çok bölgeye denk geliyor (${adaylar.join(', ')}): düzenlemenin hangi bölgeye gideceğini --bolge <no> ya da dosyadaki "bolge" alanıyla belirtin`);
  Z = adaylar.length > 1 ? aktarilan : adaylar[0];
}

// ---------------------------------------------------------------- önceki dışa aktarım güncel mi? (editörün gördüğü veri = veritabanı)
const npcDosyasi = (oku(path.join(haritaKlasoru, 'npc.json')) as { npc: { sid: number; x: number; z: number; yon: number }[] }).npc;
const canavarDosyasi = (oku(path.join(haritaKlasoru, 'canavar.json')) as { yerlesim: { sid: number; x: number; z: number; alan: number; adet: number; dogus: number }[] }).yerlesim;
const bayat = (ad: string, k: number | undefined, eski: Record<string, number> | undefined, mevcut: Record<string, number> | undefined) => {
  if (k === undefined || !eski || !mevcut || Object.keys(eski).some((a) => eski[a] !== mevcut[a])) dur(`${ad} #${k}: düzenleyicinin özgün değerleri (eski) haritanın dışa aktarılmış verisiyle uyuşmuyor (veri değişmiş); düzenleyiciyi yenileyip tekrar düzenleyin`);
};
for (const n of npcler) if (n.islem !== 'ekle') bayat('NPC', n.kayit, n.eski, npcDosyasi[n.kayit!]);
for (const c of canavarlar) if (c.islem !== 'ekle') bayat('Canavar', c.kayit, c.eski, canavarDosyasi[c.kayit!]);
// Taban: düzenleyicinin düzenleme yaptığı andaki npc.json/canavar.json ile şimdikinin aynı olması gerekir ('ekle' kayıtları için eski değer denetimi olmadığından özellikle önemli)
if (npcler.length && !tabanEsit(duzenleme!.npcTaban, npcTabani(npcDosyasi as unknown as Record<string, unknown>[]))) dur('Veri değişti: dosyadaki npcTaban, haritanın şimdiki npc.json verisiyle uyuşmuyor ya da yok. Düzenleyiciyi yenileyip düzenlemeyi yeniden yapın.');
if (canavarlar.length && !tabanEsit(duzenleme!.canavarTaban, canavarTabani(canavarDosyasi as unknown as Record<string, unknown>[]))) dur('Veri değişti: dosyadaki canavarTaban, haritanın şimdiki canavar.json verisiyle uyuşmuyor ya da yok. Düzenleyiciyi yenileyip düzenlemeyi yeniden yapın.');

// ---------------------------------------------------------------- SQL parçaları (bütün değerler tam sayı)
const NPC_SATIRI = 'ActType >= 100'; // NPC kaydı (npc.json dışa aktarımıyla aynı kural); aynı numaralı canavar satırıyla (ör. 501) karışmasın
const npcEsles = (sid: number, e: { x: number; z: number; yon: number }) => `ZoneID=${Z} AND NpcID=${tam(sid, 'sid')} AND ${NPC_SATIRI} AND LeftX=${tam(e.x, 'x')} AND TopZ=${tam(e.z, 'z')} AND byDirection=${tam(e.yon, 'yon')}`;
const canEsles = (sid: number, e: { x: number; z: number; alan: number; adet: number; dogus: number }) =>
  `ZoneID=${Z} AND NpcID=${tam(sid, 'sid')} AND ActType<100 AND LeftX=${tam(e.x, 'x')} AND TopZ=${tam(e.z, 'z')} AND iRange=${tam(e.alan, 'alan')} AND NumNPC=${tam(e.adet, 'adet')} AND RegTime=${tam(e.dogus, 'dogus')}`;
/** Yeni satırın kopyalanacağı şablon: aynı sid'in satırı (önce bu bölgedekini), yoksa bu bölgede aynı byActType'lı bir satır. NPC'de o da yoksa (ör. Moradon'a "Guard")
 *  bu bölgedeki sıradan, yerinde duran bir NPC satırı (en yaygın doğma süreli). */
const sablonDuran = () => `(SELECT TOP 1 MIN(p.ID) FROM K_NPCPOS1098 p WHERE p.ZoneID=${Z} AND p.ActType=100 AND p.RegenType=0 AND p.DotCnt=0 AND p.Room=0 AND p.DungeonFamily=0 AND p.SpecialType=0 AND p.TrapNumber=0 GROUP BY p.RegTime ORDER BY COUNT(*) DESC, p.RegTime)`;
const sablonNpc = (sid: number) => `ISNULL((SELECT TOP 1 p.ID FROM K_NPCPOS1098 p WHERE p.NpcID=${sid} AND p.${NPC_SATIRI} ORDER BY CASE WHEN p.ZoneID=${Z} THEN 0 ELSE 1 END, p.ID), ISNULL((SELECT TOP 1 p.ID FROM K_NPCPOS1098 p JOIN K_NPC n ON n.sSid=p.NpcID WHERE p.ZoneID=${Z} AND p.${NPC_SATIRI} AND n.byActType=(SELECT byActType FROM K_NPC WHERE sSid=${sid}) ORDER BY p.ID), ${sablonDuran()}))`;
const sablonCan = (sid: number) => `ISNULL((SELECT TOP 1 p.ID FROM K_NPCPOS1098 p WHERE p.NpcID=${sid} AND p.ActType<100 ORDER BY CASE WHEN p.ZoneID=${Z} THEN 0 ELSE 1 END, p.ID), (SELECT TOP 1 p.ID FROM K_NPCPOS1098 p JOIN K_MONSTER m ON m.sSid=p.NpcID WHERE p.ZoneID=${Z} AND p.ActType<100 AND m.byActType=(SELECT byActType FROM K_MONSTER WHERE sSid=${sid}) ORDER BY p.ID))`;

interface Is { no: number; tur: 'npc' | 'canavar' | 'ad-boy'; sid: number; varMi: 'npc' | 'canavar'; ozet: string; sorgu: string; beklenen: 'tek-satir' | 'sablon' | 'en-az-bir' }
const isler: Is[] = [];
npcler.forEach((n: NpcDuzenlemesi) => {
  const e = n.eski;
  const ozet = n.islem === 'ekle' ? `NPC ekle sid ${n.sid} (${n.x},${n.z}) yön ${n.yon}` : n.islem === 'tasi' ? `NPC taşı sid ${n.sid} (${e!.x},${e!.z},${e!.yon}) → (${n.x},${n.z},${n.yon})` : `NPC sil sid ${n.sid} (${e!.x},${e!.z})`;
  isler.push({ no: isler.length + 1, tur: 'npc', sid: n.sid, varMi: 'npc', ozet, beklenen: n.islem === 'ekle' ? 'sablon' : 'tek-satir', sorgu: n.islem === 'ekle' ? sablonNpc(n.sid) : `(SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ${npcEsles(n.sid, e!)})` });
});
canavarlar.forEach((c: CanavarDuzenlemesi) => {
  const e = c.eski;
  const yon = c.yon === undefined ? '' : ` yön ${c.yon}`;
  const ozet = c.islem === 'ekle' ? `Canavar ekle sid ${c.sid} (${c.x},${c.z}) alan ${c.alan} adet ${c.adet} doğma ${c.dogus}` : c.islem === 'degistir' ? `Canavar değiştir sid ${c.sid} (${e!.x},${e!.z}) → (${c.x},${c.z}) alan ${c.alan} adet ${c.adet} doğma ${c.dogus}` : `Canavar sil sid ${c.sid} (${e!.x},${e!.z})`;
  isler.push({ no: isler.length + 1, tur: 'canavar', sid: c.sid, varMi: 'canavar', ozet: ozet + yon, beklenen: c.islem === 'ekle' ? 'sablon' : 'tek-satir', sorgu: c.islem === 'ekle' ? sablonCan(c.sid) : `(SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ${canEsles(c.sid, e!)})` });
});
// Ad / boy (tür) işlemleri konum işlemlerinden SONRA: eklenen satır eski adla kopyalanır, sonra bu adım onu da yeniden adlandırır.
const yazi = (s: string) => `N'${s.replace(/'/g, "''")}'`;
const adKonumda = (t: TurDuzenlemesi) => t.tur === 'npc' && t.sid >= 10000 && t.sid < 30000 && t.sid !== 29990; // npc-disa-aktar.ps1 ile aynı kural
const turKosulu = (t: TurDuzenlemesi) => `sSid=${tam(t.sid, 'sid')} AND strName=${yazi(t.eski.ad)}${t.boyut === undefined ? '' : ` AND sSize=${tam(t.eski.boyut, 'eski.boyut')}`}`;
const konumAdKosulu = (t: TurDuzenlemesi) => `NpcID=${tam(t.sid, 'sid')} AND ${NPC_SATIRI} AND strName=${yazi(t.eski.ad)}`;
const turTablosu = (t: TurDuzenlemesi) => (t.tur === 'npc' ? 'K_NPC' : 'K_MONSTER');
const turIsleri = new Map<number, TurDuzenlemesi>();
for (const t of turler) {
  const no = isler.length + 1;
  const ozet = `${t.tur === 'npc' ? 'NPC' : 'Canavar'} türü sid ${t.sid} "${t.eski.ad}":${t.ad === undefined ? '' : ` ad → "${t.ad}"`}${t.boyut === undefined ? '' : ` boy %${t.eski.boyut} → %${t.boyut}`} (bütün haritalar)`;
  turIsleri.set(no, t);
  isler.push({ no, tur: 'ad-boy', sid: t.sid, varMi: t.tur, ozet, beklenen: adKonumda(t) ? 'en-az-bir' : 'tek-satir',
    sorgu: `(SELECT COUNT(*) FROM ${turTablosu(t)} WHERE ${turKosulu(t)})${adKonumda(t) ? ` + (SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ${konumAdKosulu(t)})` : ''}` });
}

// ---------------------------------------------------------------- 1) salt okunur çözümleme (her modda)
const liste = (tur: 'npc' | 'canavar') => { const s = [...new Set(isler.filter((x) => x.varMi === tur).map((x) => tam(x.sid, 'sid')))]; return s.length ? s.join(',') : '-1'; };
const cozum = sqlCal(`SET NOCOUNT ON;
SELECT 'bolge_satir', COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID=${Z};
SELECT 'npc_sid', sSid FROM K_NPC WHERE sSid IN (${liste('npc')});
SELECT 'canavar_sid', sSid FROM K_MONSTER WHERE sSid IN (${liste('canavar')});
SELECT 'cift', 'npc', sSid, COUNT(*) FROM K_NPC WHERE sSid IN (${liste('npc')}) GROUP BY sSid HAVING COUNT(*) > 1;
SELECT 'cift', 'canavar', sSid, COUNT(*) FROM K_MONSTER WHERE sSid IN (${liste('canavar')}) GROUP BY sSid HAVING COUNT(*) > 1;
${isler.map((i) => `SELECT 'islem', ${i.no}, ${i.sorgu};`).join('\n')}`);
const satirlar = cozum.map((s) => s.split('|'));
const bolgeSatir = Number(satirlar.find((s) => s[0] === 'bolge_satir')?.[1] ?? 0);
const varOlan = (t: string) => new Set(satirlar.filter((s) => s[0] === t).map((s) => Number(s[1])));
const npcVar = varOlan('npc_sid'), canVar = varOlan('canavar_sid');
let sorun = 0;
console.log(`Harita ${harita}: bölge ${Z} (${kaynak}), K_NPCPOS1098'de ${bolgeSatir} satır; mod: ${mod}; ${isler.length} işlem`);
if (!bolgeSatir) dur(`Bölge ${Z} için K_NPCPOS1098'de hiç satır yok; yanlış bölge olabilir`);
for (const i of isler) {
  const sonuc = Number(satirlar.find((s) => s[0] === 'islem' && Number(s[1]) === i.no)?.[2] ?? NaN);
  const nedenler: string[] = [];
  if (!(i.varMi === 'npc' ? npcVar : canVar).has(i.sid)) nedenler.push(`sid ${i.sid} ${i.varMi === 'npc' ? 'K_NPC' : 'K_MONSTER'}'da yok`);
  if (i.beklenen === 'tek-satir' && sonuc !== 1) nedenler.push(sonuc === 0 ? 'eşleşen satır yok (veri değişmiş)' : `${sonuc} satır eşleşti (belirsiz; tam 1 olmalı)`);
  if (i.beklenen === 'sablon' && !(sonuc > 0)) nedenler.push('kopyalanacak şablon satır bulunamadı');
  const cift = i.tur === 'ad-boy' ? satirlar.find((s) => s[0] === 'cift' && s[1] === i.varMi && Number(s[2]) === i.sid) : undefined;
  if (cift) nedenler.push(`sid ${i.sid} ${i.varMi === 'npc' ? 'K_NPC' : 'K_MONSTER'}'da ${cift[3]} satır: sunucunun hangisini yüklediği belli değil, ad/boy değiştirilemez (önce veritabanı düzeltilmeli; editörde bu değişikliği geri alın)`);
  if (i.beklenen === 'en-az-bir' && !(sonuc > 0)) nedenler.push('eski adla eşleşen satır yok (veri değişmiş)');
  if (nedenler.length) sorun++;
  console.log(`  #${i.no} ${i.ozet}: ${nedenler.length ? `✗ ${nedenler.join('; ')}` : i.beklenen === 'tek-satir' ? '✓ 1 satır eşleşti' : i.beklenen === 'en-az-bir' ? `✓ ${sonuc} satır eşleşti` : `✓ şablon satır ID ${sonuc}`}`);
}
for (const u of npcUyarilari(npcler, Z, (s) => sqlCal(`SET NOCOUNT ON; ${s}`).map((x) => x.split('|')))) console.log(`  uyarı: ${u}`);

// ---------------------------------------------------------------- 2) SQL üretimi
const tarih = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, ''); // yyyymmddHHmmss (UTC): aynı gün ikinci uygulama kendi yedeğini alır
const yedek = `K_NPCPOS1098_YEDEK_${tarih}`;
const turYedekleri = [...new Set(turler.map(turTablosu))].map((tablo) => ({ tablo, ad: `${tablo}_YEDEK_${tarih}` }));
const hataSql = (kod: number, m: string) => `THROW ${50000 + kod}, N'${m.replace(/'/g, "''")}', 1;`;
/** İşlemden sonra eklenen/değişen satırın değerlerini döndürür (şablondan kopyalanan sütunlar dahil): rapor ve doğrulama için. */
const satirGoster = (no: number, kosul: string) => `SELECT 'satir', ${no}, ID, NpcID, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, Room FROM K_NPCPOS1098 WHERE ${kosul};`;
function islemSql(i: Is): string {
  const ust = `-- islem ${i.no}: ${i.ozet.replace(/[\r\n]/g, ' ')}`;
  if (i.tur === 'ad-boy') {
    const t = turIsleri.get(i.no)!;
    const yeni = [t.ad === undefined ? '' : `strName=${yazi(t.ad)}`, t.boyut === undefined ? '' : `sSize=${tam(t.boyut, 'boyut')}`].filter(Boolean).join(', ');
    const konumda = adKonumda(t) && t.ad !== undefined;
    return `${ust}\nSET @n = 0;\n${konumda ? `UPDATE K_NPCPOS1098 SET strName=${yazi(t.ad!)} WHERE ${konumAdKosulu(t)};\nSET @n = @@ROWCOUNT;\n` : ''}`
      + `UPDATE ${turTablosu(t)} SET ${yeni} WHERE ${turKosulu(t)};\nSET @n = @n + @@ROWCOUNT;\n`
      + `IF @n ${konumda ? '< 1' : '<> 1'} ${hataSql(i.no, `islem ${i.no}: ad/boy icin eslesen satir sayisi beklenen degil`)}\n`
      + `SELECT 'tur', ${i.no}, @n, strName, sSize FROM ${turTablosu(t)} WHERE sSid=${t.sid};`;
  }
  if (i.tur === 'npc') {
    const n = npcler[i.no - 1], e = n.eski!;
    if (n.islem === 'ekle') {
      return `${ust}\nSET @sablon = ${sablonNpc(n.sid)};\nIF @sablon IS NULL ${hataSql(i.no, `islem ${i.no}: sablon satir bulunamadi`)}\n`
        + `INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)\n`
        + `SELECT ${Z}, ${n.sid}, (SELECT strName FROM K_NPC WHERE sSid=${n.sid}), s.mon_summon, s.mon_savepos, s.ActType, s.RegenType, s.DungeonFamily, s.SpecialType, s.TrapNumber, ${n.x}, ${n.z}, 1, 0, s.RegTime, ${n.yon}, s.DotCnt, s.path, s.Room FROM K_NPCPOS1098 s WHERE s.ID=@sablon;\n`
        + `IF @@ROWCOUNT <> 1 ${hataSql(i.no + 100, `islem ${i.no}: INSERT 1 satir eklemedi`)}\n${satirGoster(i.no, 'ID=SCOPE_IDENTITY()')}`;
    }
    const kosul = npcEsles(n.sid, e);
    return `${ust}\nSELECT @n = COUNT(*), @id = MIN(ID) FROM K_NPCPOS1098 WHERE ${kosul};\nIF @n <> 1 ${hataSql(i.no, `islem ${i.no}: eslesen satir sayisi 1 degil`)}\n`
      + (n.islem === 'tasi' ? `UPDATE K_NPCPOS1098 SET LeftX=${n.x}, TopZ=${n.z}, byDirection=${n.yon} WHERE ID=@id;` : `DELETE FROM K_NPCPOS1098 WHERE ID=@id;`)
      + `\nIF @@ROWCOUNT <> 1 ${hataSql(i.no + 100, `islem ${i.no}: etkilenen satir sayisi 1 degil`)}${n.islem === 'sil' ? '' : `\n${satirGoster(i.no, 'ID=@id')}`}`;
  }
  const c = canavarlar[i.no - 1 - npcler.length], e = c.eski!;
  if (c.islem === 'ekle') {
    return `${ust}\nSET @sablon = ${sablonCan(c.sid)};\nIF @sablon IS NULL ${hataSql(i.no, `islem ${i.no}: sablon satir bulunamadi`)}\n`
      + `INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)\n`
      + `SELECT ${Z}, ${c.sid}, (SELECT strName FROM K_MONSTER WHERE sSid=${c.sid}), s.mon_summon, s.mon_savepos, s.ActType, s.RegenType, s.DungeonFamily, s.SpecialType, s.TrapNumber, ${c.x}, ${c.z}, ${c.adet}, ${c.alan}, ${c.dogus}, ${c.yon ?? 's.byDirection'}, s.DotCnt, s.path, s.Room FROM K_NPCPOS1098 s WHERE s.ID=@sablon;\n`
      + `IF @@ROWCOUNT <> 1 ${hataSql(i.no + 100, `islem ${i.no}: INSERT 1 satir eklemedi`)}\n${satirGoster(i.no, 'ID=SCOPE_IDENTITY()')}`;
  }
  return `${ust}\nSELECT @n = COUNT(*), @id = MIN(ID) FROM K_NPCPOS1098 WHERE ${canEsles(c.sid, e)};\nIF @n <> 1 ${hataSql(i.no, `islem ${i.no}: eslesen satir sayisi 1 degil`)}\n`
    + (c.islem === 'degistir' ? `UPDATE K_NPCPOS1098 SET LeftX=${c.x}, TopZ=${c.z}, NumNPC=${c.adet}, iRange=${c.alan}, RegTime=${c.dogus}${c.yon === undefined ? '' : `, byDirection=${c.yon}`} WHERE ID=@id;` : `DELETE FROM K_NPCPOS1098 WHERE ID=@id;`)
    + `\nIF @@ROWCOUNT <> 1 ${hataSql(i.no + 100, `islem ${i.no}: etkilenen satir sayisi 1 degil`)}${c.islem === 'sil' ? '' : `\n${satirGoster(i.no, 'ID=@id')}`}`;
}
const satirFarki = [...npcler, ...canavarlar].filter((x) => x.islem === 'ekle').length - [...npcler, ...canavarlar].filter((x) => x.islem === 'sil').length;
const sql = (bitis: 'COMMIT' | 'ROLLBACK') => `-- Harita düzenlemesi: ${harita} (bölge ${Z}), ${new Date().toISOString()}; yedek tablosu: ${yedek}; geri alma: yedekten K_NPCPOS1098'i bölge ${Z} için yeniden yükleyin (ID sütunu dahil).
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF OBJECT_ID('${yedek}') IS NULL SELECT * INTO ${yedek} FROM K_NPCPOS1098;
${turYedekleri.map((y) => `IF OBJECT_ID('${y.ad}') IS NULL SELECT * INTO ${y.ad} FROM ${y.tablo};`).join('\n')}
DECLARE @n int, @id int, @sablon int, @once int = (SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID=${Z});
SELECT 'once', @once;
${isler.map(islemSql).join('\n')}
IF (SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID=${Z}) <> @once + (${satirFarki}) ${hataSql(999, 'bolgedeki satir sayisi beklenenle (once + ekle - sil) tutmadi')}
SELECT 'sonra', COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID=${Z};
${bitis};
`;
const sqlKlasoru = path.join(KOK, 'donusturulmus', 'duzenleme-sql'); fs.mkdirSync(sqlKlasoru, { recursive: true });
const sqlYolu = path.join(sqlKlasoru, `${harita}-${tarih}-${mod}.sql`);
fs.writeFileSync(sqlYolu, sql(mod === 'uygula' ? 'COMMIT' : 'ROLLBACK'), 'utf8');
console.log(`SQL: ${sqlYolu}`);
if (sorun) { console.error(`\n${sorun} işlemde sorun var; hiçbir şey yazılmadı.`); process.exit(1); }
if (mod === 'dene') { console.log('\nKuru çalıştırma tamam: hiçbir şey yazılmadı. Sunucuda denemek için --sina, kalıcı uygulamak için --uygula.'); process.exit(0); }

// ---------------------------------------------------------------- 3) çalıştırma (--sina: ROLLBACK, --uygula: COMMIT)
if (mod === 'uygula') { // COMMIT'ten hemen önce: ilk okumadan beri (çarpışma hesabı ~20 sn) NPC/canavar kayıtları değiştiyse uygulama
  const g = duzenlemeDenetle(oku(dosyaAdi), harita, genislik);
  if (JSON.stringify([g.npc, g.canavar, g.turler ?? [], g.uygulamaNo]) !== JSON.stringify([npcler, canavarlar, turler, duzenleme!.uygulamaNo])) dur('Düzenleme dosyasının NPC/canavar bölümü araç çalışırken değişti; hiçbir şey yazılmadı, yeniden çalıştırın.', 1);
}
let cikti: string[];
try { cikti = sqlCal(fs.readFileSync(sqlYolu, 'utf8')); } catch (e) { dur(`SQL çalışmadı, işlem geri alındı: ${(e as Error).message}`, 1); }
const sayi = (t: string) => cikti!.map((s) => s.split('|')).find((s) => s[0] === t)?.[1];
for (const s of cikti!.map((l) => l.split('|')).filter((p) => p[0] === 'satir')) console.log(`  #${s[1]} satır ID ${s[2]}: sid ${s[3]}, ActType ${s[4]}, RegenType ${s[5]}, DungeonFamily ${s[6]}, SpecialType ${s[7]}, TrapNumber ${s[8]}, konum (${s[9]},${s[10]}), NumNPC ${s[11]}, iRange ${s[12]}, RegTime ${s[13]}, yön ${s[14]}, Room ${s[15]}`);
for (const s of cikti!.map((l) => l.split('|')).filter((p) => p[0] === 'tur')) console.log(`  #${s[1]} ad/boy: ${s[2]} satır güncellendi; tür kaydı şimdi "${s[3]}", boy %${s[4]}`);
console.log(`\nBölge ${Z} satır sayısı: önce ${sayi('once')}, işlemden sonra ${sayi('sonra')}${mod === 'sina' ? ' (ROLLBACK yapıldı: veritabanı DEĞİŞMEDİ)' : ''}`);
if (mod === 'sina') {
  const simdi = sqlCal(`SET NOCOUNT ON; SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID=${Z}; SELECT CASE WHEN ${[yedek, ...turYedekleri.map((y) => y.ad)].map((y) => `OBJECT_ID('${y}') IS NULL`).join(' AND ')} THEN 'yedek-yok' ELSE 'YEDEK-KALDI' END;`);
  console.log(`Doğrulama: bölge ${Z} şimdi ${simdi[0]} satır (başlangıç ${bolgeSatir}), ${simdi[1]}`);
  process.exit(Number(simdi[0]) === bolgeSatir && simdi[1] === 'yedek-yok' ? 0 : 1);
}

// --uygula: önce (COMMIT'ten HEMEN sonra) kayıtları arşivle ve dosyadan çıkar, sonra dışa aktarımı yenile. Dışa aktarım başarısız olsa bile kayıtlar dosyaya GERİ KONMAZ (çift uygulamayı önlemek için).
console.log(`Uygulandı (yedek: ${[yedek, ...turYedekleri.map((y) => y.ad)].join(', ')}). Kayıtlar arşivleniyor ve düzenleme dosyasından çıkarılıyor…`);
const yeniNo = (duzenleme!.uygulamaNo ?? 0) + 1;
try {
  fs.mkdirSync(arsivKlasoru, { recursive: true });
  fs.writeFileSync(path.join(arsivKlasoru, `${harita}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify({ harita, bolge: Z, yedekTablo: yedek, turYedekleri: turYedekleri.map((y) => y.ad), uygulamaNo: yeniNo, uygulanan: { npc: npcler, canavar: canavarlar, turler } }, null, 2), 'utf8');
  fs.copyFileSync(dosyaAdi, `${dosyaAdi}.bak`);
  uygulananlariCikar(dosyaAdi, harita, genislik, { npc: npcler, canavar: canavarlar, turler }, yeniNo); // uygulamaNo: açık eski editör sekmeleri artık NPC/canavar kaydedemez (uç nokta 409)
} catch (e) {
  console.error(`
VERİTABANI DEĞİŞTİ (COMMIT yapıldı, yedek: ${yedek}) ama kayıtlar dosyadan çıkarılamadı: ${(e as Error).message}
TEKRAR --uygula ÇALIŞTIRMAYIN (kayıtları ikinci kez ekler). Elle: ${dosyaAdi} içindeki "npc" ve "canavar" dizilerini boşaltın, "turler" alanını silin ve "uygulamaNo" değerini ${yeniNo} yapın; sonra dışa aktarımı çalıştırın.`);
  process.exit(1);
}
console.log(`Düzenleme dosyasındaki npc/canavar kayıtları temizlendi (arşiv: ${arsivKlasoru}); uygulamaNo ${yeniNo}.`);
const carpismaTamam = carpismaUygula(); // isaretYaz dosyayı yeniden okur: yukarıda yazılan npc/canavar korunur
console.log('Dışa aktarım yenileniyor…');
let aktarimTamam = true;
const aktar = (betik: string, ...p: string[]) => {
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(KOK, 'araclar', 'sunucu', betik), ...p, '-Veritabani', VT], { encoding: 'utf8', windowsHide: true });
  console.log(`  ${betik}: ${r.status === 0 ? (r.stdout ?? '').trim().split(/\r?\n/).pop() : `HATA (${r.status}) ${(r.stderr ?? '').trim().slice(0, 300)}`}`);
  if (r.status !== 0) aktarimTamam = false;
};
for (const betik of ['npc-disa-aktar.ps1', 'canavar-disa-aktar.ps1']) aktar(betik, '-Bolge', String(Z), '-Harita', harita);
if (canavarlar.length || turler.some((t) => t.tur === 'canavar')) aktar('oyuncu-disa-aktar.ps1'); // yeni canavar türü oyuncu.json'da yoksa client onu hiç çizmez; ad/boy da oradan okunur
// adı değişen NPC başka haritalarda da duruyorsa onların npc.json'u da yenilenir (dost NPC adı oradan okunur)
const adiDegisen = turler.filter((t) => t.tur === 'npc').map((t) => t.sid);
if (adiDegisen.length) {
  for (const m of fs.readdirSync(path.dirname(haritaKlasoru))) {
    const f = path.join(path.dirname(haritaKlasoru), m, 'npc.json');
    if (m === harita || !fs.existsSync(f)) continue;
    const j = oku(f) as { kaynak?: string; npc?: { sid: number }[]; ek?: { sid: number }[] };
    const b = /bolge (\d+)$/.exec(j.kaynak ?? '')?.[1];
    if (b && [...(j.npc ?? []), ...(j.ek ?? [])].some((n) => adiDegisen.includes(n.sid))) aktar('npc-disa-aktar.ps1', '-Bolge', b, '-Harita', m);
  }
  const degisenDosyasi = path.join(KOK, 'harita-duzenlemeleri', 'adi-degisen-npc.json'); // editör listesi bu NPC'lerde client tablosu yerine veritabanı adını gösterir
  fs.writeFileSync(degisenDosyasi, JSON.stringify([...new Set([...(fs.existsSync(degisenDosyasi) ? (oku(degisenDosyasi) as number[]) : []), ...adiDegisen])].sort((a, b) => a - b)));
}
// editörün tür listeleri: ad, boy ve "kaç doğuşta" sayıları
const turListesi = spawnSync(process.execPath, ['harita/duzenleyici-verisi.ts'], { cwd: path.join(KOK, 'araclar'), env: { ...process.env, KE_SQL_VERITABANI: VT }, encoding: 'utf8', windowsHide: true });
console.log(`  duzenleyici-verisi.ts: ${turListesi.status === 0 ? turListesi.stdout.trim() : `uyarı: editör tür listesi yenilenemedi: ${(turListesi.stderr ?? '').trim().slice(0, 300)}`}`);
// eklenen NPC/canavarın modeli yoksa üret (yoksa oyunda görünmez)
const eklenen = (l: { islem: string; sid: number }[]) => l.filter((x) => x.islem === 'ekle').map((x) => tam(x.sid, 'sid')).join(',') || '-1';
const glbYok = (m: number) => !fs.existsSync(path.join(KOK, 'donusturulmus', 'web', 'karakter', `${m}.glb`));
const eksikModel = sqlCal(`SET NOCOUNT ON; SELECT sPid FROM K_NPC WHERE sSid IN (${eklenen(npcler)}) UNION SELECT sPid FROM K_MONSTER WHERE sSid IN (${eklenen(canavarlar)});`).map(Number).filter(glbYok);
if (eksikModel.length) {
  spawnSync(process.execPath, ['model/cli.ts', ...eksikModel.map(String)], { cwd: path.join(KOK, 'araclar'), windowsHide: true });
  for (const m of eksikModel) console.log(glbYok(m) ? `  uyarı: model ${m} üretilemedi; o NPC/canavar oyunda görünmez.` : `  model ${m}.glb üretildi.`);
}
if (!aktarimTamam) {
  console.error(`\nDışa aktarım BAŞARISIZ. Veritabanı değişti ve kayıtlar dosyadan çıkarıldı (geri konmadı). Dışa aktarımı elle çalıştırın:`);
  console.error(`  powershell -File araclar\\sunucu\\npc-disa-aktar.ps1 -Bolge ${Z} -Harita ${harita}`);
  console.error(`  powershell -File araclar\\sunucu\\canavar-disa-aktar.ps1 -Bolge ${Z} -Harita ${harita}`);
  process.exit(1);
}
console.log('Tamam. Açık düzenleyici sayfalarını yenileyin. GameServer yeniden başlatılınca yeni yerleşim yüklenir.');
if (!carpismaTamam) process.exit(1);
