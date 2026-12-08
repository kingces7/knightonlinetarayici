// Bot yönetmeni: botları 5'er 5'er oyun sunucusuna bağlar, her birine bir beyin (durum-makinesi.ts) verir, kopanı yeniden bağlar,
// telemetriyi yazar (telemetri.ts) ve temizce kapanır (Ctrl+C, `node botlar/durdur.ts` ya da --sure dolunca).
//
// Kullanım:  node botlar/yonetmen.ts [--adet <n>] [--sure <sn>] [--grup 5] [--aralik <ms>]
//   --adet: kaç bot (varsayılan hepsi). Hepsinden azsa ulus/sınıf gruplarından sırayla seçilir (1 bot = Karus Warrior, 5 bot = karışık).
//   --sure: bu kadar saniye sonra kendiliğinden kapanır (test için).
import fs from 'node:fs';
import { BotBaglantisi, girisSunucusu, hesapGirisi, oyunaGir } from './baglanti.ts';
import { avNoktalariOku, type AvNoktasi, type AvOrtak } from './av.ts';
import { pazarVerisiOku } from './esya.ts';
import { becerileriOku } from './beceri.ts';
import { BotBeyni, type OrtakHedefler } from './durum-makinesi.ts';
import { Telemetri, type PanelSatiri } from './telemetri.ts';
import { botSec } from './dagilim.ts';
import { DavetDefteri, takimSec, toplanma, type Sosyal } from './parti.ts';
import { BOT_KLASORU, DURDUR_DOSYASI, MESLEK_ADI, PID_DOSYASI, ULUS_ADI, bekle, hesaplariOku, hataYaz, saat, sqlCalistir, type BotHesabi } from './ortak.ts';

function arguman(ad: string, varsayilan: number): number {
  const i = process.argv.indexOf(`--${ad}`);
  const v = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isFinite(v) && v > 0 ? v : varsayilan;
}

interface Yuva { h: BotHesabi; beyin: BotBeyni | null; baglaniyor: boolean; deneme: number; sonrakiDeneme: number; sonDurum: string; sonSatir: PanelSatiri | null }

const ADET = arguman('adet', Infinity), SURE = arguman('sure', 0), GRUP = arguman('grup', 5), ARALIK = arguman('aralik', 4000);

const tumHesaplar = hesaplariOku().botlar.filter((b) => b.olusturuldu);
if (!tumHesaplar.length) { console.error('Oluşturulmuş bot karakteri yok: önce node botlar/karakter-olustur.ts'); process.exit(1); }
const yuvalar: Yuva[] = botSec(tumHesaplar, ADET).map((h) => ({ h, beyin: null, baglaniyor: false, deneme: 0, sonrakiDeneme: 0, sonDurum: 'giris', sonSatir: null }));
const telemetri = new Telemetri();

// partide olmayan botlar aynı canavara gitmesin
const hedefler = new Map<string, Set<string>>();
const ortak: OrtakHedefler = {
  kacBot: (bolge, id) => hedefler.get(`${bolge}:${id}`)?.size ?? 0,
  al: (bolge, id, bot) => { const k = `${bolge}:${id}`; (hedefler.get(k) ?? hedefler.set(k, new Set()).get(k)!).add(bot); },
  birak: (bolge, id, bot) => { const k = `${bolge}:${id}`, s = hedefler.get(k); if (s) { s.delete(bot); if (!s.size) hedefler.delete(k); } },
};

// seviyeye uygun av noktaları ve kimin nerede kastığı
const noktaBotlari = new Map<AvNoktasi, Set<string>>();
const av: AvOrtak = {
  noktalar: avNoktalariOku(),
  doluluk: (n) => noktaBotlari.get(n)?.size ?? 0,
  al: (n, bot) => { (noktaBotlari.get(n) ?? noktaBotlari.set(n, new Set()).get(n)!).add(bot); },
  birak: (n, bot) => { noktaBotlari.get(n)?.delete(bot); },
};
console.log(`[av] ${av.noktalar.length} doğuş noktası`);
const pazar = pazarVerisiOku();
console.log(`[esya] ${pazar.esyalar.size} eşya, ${pazar.saticilar.length} satıcı`);
const beceriler = becerileriOku();
console.log(`[beceri] ${beceriler.length} skill`);

// kullanıcının karakterleri: botlar onlara arada parti daveti yollar ve avlarına dokunmaz (adlar veritabanından, 5 dk'da bir tazelenir)
const KULLANICI_HESAPLARI = "'admin', 'admin2', 'batu', 'batu2'";
let kullaniciAdlari = new Set<string>();
function kullaniciAdlariniOku(): void {
  try {
    const s = sqlCalistir(`SET NOCOUNT ON; SELECT x.ad FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1), (a.strCharID2), (a.strCharID3), (a.strCharID4)) x(ad) WHERE a.strAccountID IN (${KULLANICI_HESAPLARI}) AND x.ad <> '';`);
    kullaniciAdlari = new Set(s.map((ad) => ad.toLowerCase()));
  } catch (e) { hataYaz('kullanici-adlari', `[parti] kullanıcı karakterleri okunamadı, özel koruma çalışmaz: ${(e as Error).message.slice(0, 200)}`); }
}
kullaniciAdlariniOku();
setInterval(kullaniciAdlariniOku, 300_000);
console.log(`[parti] ${kullaniciAdlari.size} kullanıcı karakteri korunuyor`);
const beyinler = (): BotBeyni[] => yuvalar.flatMap((y) => (y.beyin ? [y.beyin] : []));
// korunanlar: kullanıcı karakterleri ve onların partisindeki botlar (botlar tik başına çok sorar; saniyede bir hesaplanır)
let korunanlar = new Set(kullaniciAdlari);
setInterval(() => { korunanlar = new Set([...kullaniciAdlari, ...beyinler().filter((b) => kullaniciAdlari.has(b.izlenenAdi?.toLowerCase() ?? '')).map((b) => b.h.karakter.toLowerCase())]); }, 1000);
// oyundaki kullanıcı karakterleri (partisinde yer olan botlar uzaktan davet yollar)
let cevrimiciKullanicilar: Array<{ ad: string; seviye: number; ulus: number }> = [];
function cevrimiciOku(): void {
  try {
    cevrimiciKullanicilar = sqlCalistir(`SET NOCOUNT ON; SELECT u.strUserID, u.Level, u.Nation FROM CURRENTUSER c JOIN USERDATA u ON u.strUserID = c.strCharID WHERE c.strAccountID IN (${KULLANICI_HESAPLARI});`)
      .map((satir) => { const [ad, seviye, ulus] = satir.split('|'); return { ad: ad.trim(), seviye: Number(seviye), ulus: Number(ulus) }; });
  } catch (e) { cevrimiciKullanicilar = []; hataYaz('cevrimici-kullanici', `[parti] oyundaki kullanıcılar okunamadı, uzaktan davet yok: ${(e as Error).message.slice(0, 200)}`); }
}
cevrimiciOku();
setInterval(cevrimiciOku, 60_000);
const sosyal: Sosyal = {
  cevrimici: () => cevrimiciKullanicilar,
  kullanici: (ad) => kullaniciAdlari.has(ad.toLowerCase()),
  korunan: (ad) => korunanlar.has(ad.toLowerCase()),
  partideki: (ad) => beyinler().some((b) => b.izlenenAdi === ad),
  defter: new DavetDefteri(),
};
// botlar haritanın neresinde olurlarsa olsunlar kendi aralarında parti kurar; her ulusta en çok yarısı partide (kullanıcı davet edecek boş bot bulsun).
// Davetler sırayla gider: partide henüz kimse yokken gelen "hayır" sunucuda partiyi siler, bekleyen öteki davetler boşa düşer.
const DAVET_ARASI = 6000;
/** Botların partisi kurulunca: azınlık çoğunluğun, düşük seviyeli yükseğin yanına ışınlanır. */
function topla(lider: BotBeyni): void {
  if (lider.b.kapandi || !lider.parti.kurucu) return;
  const uyeler = [lider, ...beyinler().filter((b) => b.parti.izlenen === lider.soketNo)];
  const t = toplanma(uyeler.map((b) => ({ b, bolge: b.dunya.bolge, seviye: b.seviye, x: b.x, z: b.z })));
  if (!t) return;
  for (const g of t.gidecekler) g.b.yaninaGit(t.hedef.b.h.karakter);
  console.log(`[parti] ${t.gidecekler.map((g) => g.b.h.karakter).join(', ')} → ${t.hedef.b.h.karakter} yanına`);
}
setInterval(() => {
  const hepsi = beyinler();
  const kalan = (ulus: number) => { const u = hepsi.filter((b) => b.h.ulus === ulus); return Math.floor(u.length / 2) - u.filter((b) => b.parti.partide).length; };
  const takim = takimSec(hepsi.filter((b) => b.partiyeUygun && kalan(b.h.ulus) >= 2).map((b) => ({ b, ulus: b.h.ulus, seviye: b.seviye })));
  if (!takim) return;
  const [lider, ...uyeler] = takim.slice(0, kalan(takim[0].ulus)).map((a) => a.b);
  uyeler.forEach((u, i) => setTimeout(() => {
    if (u.partiyeUygun && !lider.b.kapandi && (lider.parti.kurucu || lider.partiyeUygun)) lider.partiDavet(u.h.karakter, u.soketNo);
  }, i * DAVET_ARASI));
  setTimeout(() => topla(lider), uyeler.length * DAVET_ARASI + 3000);
  console.log(`[parti] ${lider.h.karakter} parti kuruyor: ${uyeler.map((u) => u.h.karakter).join(', ')}`);
}, 20_000);

let kapaniyor = false;

async function baglan(y: Yuva): Promise<void> {
  y.baglaniyor = true; y.deneme++;
  let b: BotBaglantisi | null = null;
  try {
    await girisSunucusu(y.h.hesap, y.h.sifre); // gerçek client gibi: önce giriş sunucusu, sonra oyun sunucusu
    b = new BotBaglantisi(y.h.karakter);
    const ulus = await hesapGirisi(b, y.h.hesap, y.h.sifre);
    if (ulus !== y.h.ulus) throw new Error(`hesabın ulusu ${ulus} (beklenen ${y.h.ulus}); karakter oluşturulmuş mu?`);
    telemetri.olay(y.h.id, y.h.karakter, 'login', { hesapGirisi: true });
    const { benim, sec } = await oyunaGir(b, y.h.hesap, y.h.karakter);
    if (kapaniyor) { b.kapat(); return; }
    const beyin = new BotBeyni(y.h, b, benim, sec.bolge ?? 21, (tur, bilgi) => telemetri.olay(y.h.id, y.h.karakter, tur, bilgi), ortak, av, pazar, beceriler, sosyal);
    beyin.baslat();
    y.beyin = beyin; y.deneme = 0;
    telemetri.olay(y.h.id, y.h.karakter, 'oturum-basladi', { bolge: sec.bolge, x: Math.round(benim.x), z: Math.round(benim.z), seviye: benim.seviye, coin: benim.altin, soket: benim.soketNo });
    console.log(`[${saat()}] + ${y.h.karakter} (${ULUS_ADI[y.h.ulus]} ${MESLEK_ADI[y.h.meslek]}) oyunda: ${beyin.dunya.bolgeAdi} (${Math.round(benim.x)}, ${Math.round(benim.z)}), seviye ${benim.seviye}, can ${benim.can}/${benim.azamiCan}, coin ${benim.altin}`);
  } catch (e) {
    b?.kapat();
    const bekleme = Math.min(120000, 10000 * 2 ** Math.min(4, y.deneme - 1));
    y.sonrakiDeneme = Date.now() + bekleme;
    console.log(`[${saat()}] ! ${y.h.karakter}: giriş başarısız (${(e as Error).message}); ${Math.round(bekleme / 1000)} sn sonra yeniden`);
  } finally { y.baglaniyor = false; }
}

async function baglantiDongusu(): Promise<void> {
  while (!kapaniyor) {
    const simdi = Date.now();
    // kopanları ayıkla
    for (const y of yuvalar) {
      if (y.beyin && y.beyin.b.kapandi) {
        const neden = y.beyin.b.kapanmaNedeni;
        y.sonSatir = y.beyin.panelSatiri(); y.beyin.durdur(); y.sonDurum = 'koptu'; y.beyin = null;
        telemetri.olay(y.h.id, y.h.karakter, 'oturum-bitti', { neden });
        y.sonrakiDeneme = simdi + 8000;
        console.log(`[${saat()}] - ${y.h.karakter} bağlantısı koptu (${neden}); 8 sn sonra yeniden bağlanacak`);
      }
    }
    const grup = yuvalar.filter((y) => !y.beyin && !y.baglaniyor && simdi >= y.sonrakiDeneme).slice(0, GRUP);
    if (grup.length) { await Promise.all(grup.map((y) => baglan(y))); await bekle(ARALIK); }
    else await bekle(1000);
  }
}

function satirlar(): PanelSatiri[] {
  return yuvalar.map((y) => y.beyin ? y.beyin.panelSatiri() : y.sonSatir ? { ...y.sonSatir, durum: y.baglaniyor ? 'giris' : y.sonDurum } : {
    id: y.h.id, adı: y.h.karakter, ırkı: ULUS_ADI[y.h.ulus], sınıfı: MESLEK_ADI[y.h.meslek], seviye: 0, harita: '', x: 0, z: 0,
    durum: y.baglaniyor ? 'giris' : y.sonDurum, can: 0, canMax: 0, kisilik: y.h.kisilik, sonOlay: '', olayZaman: '',
  });
}

async function kapat(neden: string): Promise<void> {
  if (kapaniyor) return;
  kapaniyor = true;
  console.log(`[${saat()}] Yönetmen kapanıyor (${neden})...`);
  for (const y of yuvalar) {
    if (!y.beyin) continue;
    y.beyin.durdur(); y.beyin.b.kapat('yönetmen durdurdu');
    telemetri.olay(y.h.id, y.h.karakter, 'oturum-bitti', { neden: 'yönetmen durdurdu', seviye: y.beyin.seviye, oldurme: y.beyin.oldurme, olum: y.beyin.olum, coin: y.beyin.kazanilanCoin });
    y.sonSatir = y.beyin.panelSatiri(); y.beyin = null; y.sonDurum = 'offline';
  }
  telemetri.bosalt();
  telemetri.durumYaz(satirlar());
  try { fs.rmSync(PID_DOSYASI, { force: true }); fs.rmSync(DURDUR_DOSYASI, { force: true }); } catch { /* yok */ }
  await bekle(500);
  console.log(`[${saat()}] Bütün bot bağlantıları kapatıldı.`);
  process.exit(0);
}

// ---------------------------------------------------------------- başlat
fs.mkdirSync(BOT_KLASORU, { recursive: true });
if (fs.existsSync(PID_DOSYASI)) {
  const eski = Number(fs.readFileSync(PID_DOSYASI, 'utf8'));
  let calisiyor = false;
  try { process.kill(eski, 0); calisiyor = true; } catch { /* süreç yok */ }
  if (calisiyor) { console.error(`Başka bir yönetmen çalışıyor (PID ${eski}). Önce: node botlar/durdur.ts`); process.exit(1); }
}
fs.rmSync(DURDUR_DOSYASI, { force: true });
fs.writeFileSync(PID_DOSYASI, String(process.pid));
process.on('SIGINT', () => void kapat('Ctrl+C'));
process.on('SIGTERM', () => void kapat('SIGTERM'));
process.on('uncaughtException', (e) => { console.error(`[yönetmen] yakalanmamış hata: ${e.stack ?? e}`); });
process.on('unhandledRejection', (e) => { console.error(`[yönetmen] yakalanmamış söz: ${(e as Error)?.stack ?? e}`); });

console.log(`[${saat()}] Yönetmen: ${yuvalar.length} bot (${yuvalar.map((y) => y.h.karakter).join(', ')}), ${GRUP}'er ${GRUP}'er bağlanacak${SURE ? `, ${SURE} sn sonra kapanacak` : ''}. PID ${process.pid}`);
const baslangic = Date.now();
setInterval(() => {
  telemetri.bosalt(); telemetri.durumYaz(satirlar());
  if (fs.existsSync(DURDUR_DOSYASI)) void kapat('durdurma isteği');
  if (SURE && Date.now() - baslangic >= SURE * 1000) void kapat(`${SURE} sn doldu`);
}, 2000);
setInterval(() => { const a = yuvalar.flatMap((y) => (y.beyin ? [y.beyin.anlik()] : [])); telemetri.anlikYaz(a); }, 30000);
setInterval(() => telemetri.cpuOlc(), 15000);
setInterval(() => {
  const aktif = yuvalar.filter((y) => y.beyin);
  const d = new Map<string, number>(); for (const y of aktif) d.set(y.beyin!.durum, (d.get(y.beyin!.durum) ?? 0) + 1);
  const ozet = aktif.map((y) => `${y.h.karakter}:${y.beyin!.durum} L${y.beyin!.seviye} ${y.beyin!.can}/${y.beyin!.canMax} (${Math.round(y.beyin!.x)},${Math.round(y.beyin!.z)}) k${y.beyin!.oldurme} ö${y.beyin!.olum} c${y.beyin!.kazanilanCoin}`);
  console.log(`[${saat()}] ${aktif.length}/${yuvalar.length} bağlı [${[...d].map(([k, v]) => `${k} ${v}`).join(', ')}]${aktif.length <= 10 ? '\n    ' + ozet.join('\n    ') : ''}`);
}, 20000);
void baglantiDongusu();
