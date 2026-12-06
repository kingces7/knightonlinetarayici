// SQL Server (LILITH_MYKO) sorguları. sqlcmd ile çalışır; ek bağımlılık gerekmez.
// Sunucu/veritabanı adı KE_SQL_SUNUCU ve KE_SQL_VERITABANI ortam değişkenleriyle değiştirilebilir.
import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const AYIRICI = '\x1f';
export const SQL_SUNUCU = process.env.KE_SQL_SUNUCU ?? '.\\SQLEXPRESS';
export const SQL_VERITABANI = process.env.KE_SQL_VERITABANI ?? 'LILITH_MYKO';

const ORTAK = ['-S', SQL_SUNUCU, '-E', '-C', '-b', '-d', SQL_VERITABANI, '-f', '65001', '-h', '-1', '-W', '-s', AYIRICI];
const AZAMI_CIKTI = 512 * 1024 * 1024;
const satirlaraBol = (cikti: string): string[][] => cikti
  .split(/\r?\n/)
  .filter((satir) => satir.length > 0)
  .map((satir) => satir.split(AYIRICI).map((h) => (h === 'NULL' ? '' : h)));
const sqlHatasi = (cikti: string) => new Error(`SQL hatası: ${cikti.trim().slice(0, 400)}`);

/** Sorguyu çalıştırır, satırları hücre dizisi olarak döner. NULL hücreler boş yazıdır. Hata olursa fırlatır. */
export function sqlSorgu(sorgu: string): string[][] {
  const r = spawnSync('sqlcmd', [...ORTAK, '-Q', `SET NOCOUNT ON; ${sorgu}`], { encoding: 'utf8', maxBuffer: AZAMI_CIKTI });
  if (r.error) throw new Error(`sqlcmd çalıştırılamadı: ${r.error.message}`);
  if (r.status !== 0) throw sqlHatasi(`${r.stdout}${r.stderr}`);
  return satirlaraBol(r.stdout);
}

/** sqlSorgu'nun bekletmeyen hâli (geliştirme sunucusu içinden). Uzun betik (komut satırı sınırı) geçici dosyadan verilir; dosyada GO kullanılabilir. */
export async function sqlSorguAsync(sorgu: string): Promise<string[][]> {
  const metin = `SET NOCOUNT ON;\n${sorgu}`;
  const dosya = metin.length > 8000 || /^GO$/m.test(metin) ? path.join(os.tmpdir(), `ke-sql-${process.pid}-${Date.now()}-${Math.floor(Math.random() * 1e6)}.sql`) : '';
  if (dosya) fs.writeFileSync(dosya, metin, 'utf8');
  try {
    return await new Promise((coz, red) => execFile('sqlcmd', [...ORTAK, ...(dosya ? ['-i', dosya] : ['-Q', metin])], { encoding: 'utf8', maxBuffer: AZAMI_CIKTI, windowsHide: true },
      (h, so, se) => (h ? red(typeof h.code === 'number' ? sqlHatasi(`${so}${se}`) : new Error(`sqlcmd çalıştırılamadı: ${h.message}`)) : coz(satirlaraBol(so)))));
  } finally { if (dosya) fs.rmSync(dosya, { force: true }); }
}

/** Tek sayı döndüren sorgu (ör. SELECT COUNT(*) ...). */
export function sqlSayi(sorgu: string): number {
  const satirlar = sqlSorgu(sorgu);
  const n = Number(satirlar[0]?.[0]);
  if (!Number.isFinite(n)) throw new Error(`Sayı beklenirken başka bir şey döndü: ${JSON.stringify(satirlar[0])}`);
  return n;
}

/** Bir "FROM ... WHERE ..." parçası için kayıt sayısı ve örnek satırlar. ornekSutun tek bir yazı ifadesi olmalı. */
export function sayVeOrnekle(from: string, ornekSutun: string, ornekAdedi = 8): { sayi: number; ornekler: string[] } {
  const sayi = sqlSayi(`SELECT COUNT(*) ${from}`);
  const ornekler = sayi > 0 ? sqlSorgu(`SELECT TOP ${ornekAdedi} ${ornekSutun} ${from}`).map((s) => s[0] ?? '') : [];
  return { sayi, ornekler };
}
