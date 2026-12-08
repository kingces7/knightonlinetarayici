// Botlar için ortak ayarlar, türler ve yardımcılar (yollar tek yerden; hesap dosyası; SQL çalıştırma).
// Bot hesapları ve şifreleri YALNIZ `donusturulmus/botlar/hesaplar.json` içinde durur (git dışı). Şifre içeren hiçbir dosya depoya yazılmaz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Depo kökü. */
export const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Dönüştürülmüş veri klasörü (git dışı). `KE_DONUSTURULMUS` ile değiştirilebilir. */
export const DONUSTURULMUS = process.env.KE_DONUSTURULMUS ?? path.join(KOK, 'donusturulmus');
export const BOT_KLASORU = path.join(DONUSTURULMUS, 'botlar');
export const HESAP_DOSYASI = path.join(BOT_KLASORU, 'hesaplar.json');
export const KAYIT_KLASORU = path.join(BOT_KLASORU, 'kayit');
/** Canlı özet: Vite `publicDir` = donusturulmus/web, panel `/botlar/durum.json` okur. */
export const DURUM_DOSYASI = path.join(DONUSTURULMUS, 'web', 'botlar', 'durum.json');
/** Bu dosya varsa çalışan yönetmen botları temizce kapatır (`botlar/durdur.ts` yazar). */
export const DURDUR_DOSYASI = path.join(BOT_KLASORU, 'DURDUR');
export const PID_DOSYASI = path.join(BOT_KLASORU, 'yonetmen.pid');
export const HARITA_KLASORU = path.join(DONUSTURULMUS, 'web', 'harita');

export const GIRIS_SUNUCUSU = { host: process.env.KE_GIRIS_HOST ?? '127.0.0.1', port: Number(process.env.KE_GIRIS_PORT ?? 15100) };
export const OYUN_SUNUCUSU ={ host: process.env.KE_OYUN_HOST ?? '127.0.0.1', port: Number(process.env.KE_OYUN_PORT ?? 15001) };

export type Ulus = 1 | 2;
export type Meslek = 1 | 2 | 3 | 4;
export const ULUS_ADI: Record<Ulus, 'Karus' | 'El Morad'> = { 1: 'Karus', 2: 'El Morad' };
export const MESLEK_ADI: Record<Meslek, 'Warrior' | 'Rogue' | 'Mage' | 'Priest'> = { 1: 'Warrior', 2: 'Rogue', 3: 'Mage', 4: 'Priest' };

/** Kişilik değerleri 0..1 (panel 0,3 / 0,7 eşikleriyle gösterir). */
export interface Kisilik { cesaret: number; merak: number; sosyallik: number; sabir: number; acgozluluk: number }

export interface BotHesabi {
  /** Kalıcı kimlik (b01..b50); yalnız kayıt/telemetri içindir, oyunda görünmez. */
  id: string;
  hesap: string;
  sifre: string;
  karakter: string;
  ulus: Ulus;
  irk: number;
  meslek: Meslek;
  /** Priest yolu: büyü (int) ya da saldırı (str). Boşsa str. */
  yol?: 'int' | 'str';
  /** Sunucu sınıf kodu (ulus × 100 + meslek). */
  sinif: number;
  statlar: { str: number; sta: number; dex: number; int: number; cha: number };
  kisilik: Kisilik;
  /** Karakter protokolle oluşturuldu ve sunucuda görüldü. */
  olusturuldu?: boolean;
}
export interface HesapDosyasi { surum: 1; uretim: string; botlar: BotHesabi[] }

export function hesaplariOku(): HesapDosyasi {
  if (!fs.existsSync(HESAP_DOSYASI)) throw new Error(`Hesap dosyası yok: ${HESAP_DOSYASI} (önce: node botlar/hesap-uret.ts)`);
  const j = JSON.parse(fs.readFileSync(HESAP_DOSYASI, 'utf8')) as HesapDosyasi;
  if (j.surum !== 1 || !Array.isArray(j.botlar)) throw new Error('Hesap dosyası biçimi tanınmadı');
  return j;
}
export function hesaplariYaz(h: HesapDosyasi): void { dosyaYazAtomik(HESAP_DOSYASI, JSON.stringify(h, null, 2)); }

/**
 * Yarım yazılmış dosya okunmasın diye önce geçici dosyaya yazıp yeniden adlandırır.
 * Windows'ta hedef o an başka süreçte (Vite/panel) açıksa rename EPERM/EBUSY/EACCES verebilir: kısa aralıkla 5 kez yeniden denenir,
 * olmazsa doğrudan yazılır (okuyan taraf bir kez yarım dosya görebilir; panel bir sonraki 2 sn'de düzelir).
 */
export function dosyaYazAtomik(yol: string, icerik: string): void {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  const gecici = `${yol}.${process.pid}.tmp`;
  fs.writeFileSync(gecici, icerik, 'utf8');
  for (let deneme = 0; ; deneme++) {
    try { fs.renameSync(gecici, yol); return; }
    catch (e) {
      const kod = (e as NodeJS.ErrnoException).code;
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(kod ?? '')) { fs.rmSync(gecici, { force: true }); throw e; }
      if (deneme >= 5) {
        try { fs.writeFileSync(yol, icerik, 'utf8'); return; } // hedef okunuyor ama yazılabilir: doğrudan yaz
        finally { fs.rmSync(gecici, { force: true }); } // hedef tamamen kilitliyse hata yukarı gider (çağıran sınırlı yazar), geçici dosya kalmaz
      }
      const son = Date.now() + 20 * (deneme + 1); while (Date.now() < son) { /* kısa bekleme (eşzamanlı yazım) */ }
    }
  }
}

/** Aynı anahtarlı hatayı dakikada en çok `sinir` kez yazar; fazlasını sayar ve dakika dolunca özetler (50 bot × 8 Hz hata yağmurunu önler). */
const hataSayaci = new Map<string, { pencere: number; yazilan: number; atlanan: number }>();
export function hataYaz(anahtar: string, mesaj: string, sinir = 3): void {
  const simdi = Date.now(), s = hataSayaci.get(anahtar);
  if (!s || simdi - s.pencere >= 60000) {
    if (s?.atlanan) console.error(`[${anahtar}] son 1 dk'da ${s.atlanan} benzer hata daha yazılmadı`);
    hataSayaci.set(anahtar, { pencere: simdi, yazilan: 1, atlanan: 0 }); console.error(mesaj); return;
  }
  if (s.yazilan < sinir) { s.yazilan++; console.error(mesaj); } else s.atlanan++;
}

export const bekle = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const saat = () => new Date().toLocaleTimeString('tr-TR');

/**
 * SQL'i geçici dosyaya (işletim sisteminin TEMP klasörü) yazar, `sqlcmd` ile LILITH_MYKO'da çalıştırır ve dosyayı HER DURUMDA siler.
 * Not: Git Bash'ten başlatılan node içinden sqlcmd bağlanamıyor (Named Pipes); betikleri PowerShell'den çalıştırın.
 * Çıktı: `|` ile ayrılmış satırlar (başlıksız).
 */
export function sqlCalistir(sql: string, veritabani = 'LILITH_MYKO'): string[] {
  const dosya = path.join(os.tmpdir(), `ke-bot-${process.pid}-${crypto.randomBytes(6).toString('hex')}.sql`);
  try {
    fs.writeFileSync(dosya, sql, 'utf8');
    const r = spawnSync('sqlcmd', ['-S', '.\\SQLEXPRESS', '-d', veritabani, '-E', '-b', '-W', '-h', '-1', '-s', '|', '-f', '65001', '-i', dosya], { encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 }); // eşya tablosu ~5 MB
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error(`sqlcmd hata (${r.status}): ${(r.stdout + r.stderr).trim().slice(0, 800)}`);
    return r.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 0);
  } finally {
    try { fs.rmSync(dosya, { force: true }); } catch { /* geçici dosya zaten yok */ }
  }
}

/** Kullanıcının kendi hesapları: botlar bunların karakterlerine özel davranır, otopilot yalnız bunlarda çalışır. */
export const KULLANICI_HESAPLARI = "'admin', 'admin2', 'batu', 'batu2'";
/** Kullanıcının karakter adları (küçük harfle). */
export function kullaniciKarakterleri(): string[] {
  return sqlCalistir(`SET NOCOUNT ON; SELECT x.ad FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1), (a.strCharID2), (a.strCharID3), (a.strCharID4)) x(ad) WHERE a.strAccountID IN (${KULLANICI_HESAPLARI}) AND x.ad <> '';`).map((ad) => ad.toLowerCase());
}

/** SQL metin sabiti: yalnız [A-Za-z0-9_] kabul edilir (adlar ve şifreler bu kümeden üretilir); başka karakter varsa hata. */
export function sqlMetin(s: string): string {
  if (!/^[A-Za-z0-9_]+$/.test(s)) throw new Error(`SQL'e güvensiz değer: ${JSON.stringify(s.slice(0, 30))}`);
  return `'${s}'`;
}
