// Map Editor "Oyuna uygula" uç noktası (yalnız Vite GELİŞTİRME sunucusunda; güvenlik kuralları: vite.yerel.ts).
//   GET  /__uygula/<harita>  -> { npc, canavar, tur (ad/boy), duvar, uyarilar, oyundakiler, mesgul }  (kayıtlı düzenlemede bekleyenler, oyunculara saldıracak NPC uyarıları, oyundaki karakterler)
//   POST /__uygula/<harita>  -> { tamam, ozet, kayit }  araclar/harita/duzenleme-uygula.ts (--sina, sonra --uygula); veritabanı ya da sunucu ızgarası değiştiyse GameServer yeniden başlatılır
// Aynı anda tek uygulama. Veritabanı işi, yedek ve "ya hep ya hiç" kuralı araçtadır; burada yalnız sırayla çalıştırılır.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { duzenlemeDenetle, haritaGenisligi } from './src/duzenleyici/duzenlemeDenetle';
import { yerelJsonUcu } from './vite.yerel';

const hata = (m: string, kod: number) => Object.assign(new Error(m), { kod });

/** Harita ve eşya uygulamaları ortak: aynı anda ikisi sunucuyu yeniden başlatmasın. */
export const kilit = { mesgul: false };

export function calistir(dosya: string, arg: string[], cwd: string): Promise<{ tamam: boolean; cikti: string }> {
  return new Promise((coz) => execFile(dosya, arg, { cwd, windowsHide: true, maxBuffer: 16 * 1024 * 1024, timeout: 5 * 60_000 },
    (h, so, se) => coz({ tamam: !h, cikti: `${so}${se}${h && !so && !se ? h.message : ''}`.trim() })));
}

let takasSira: Promise<unknown> = Promise.resolve();
/** Düzenleyici yazdıktan sonra: takasa açılan eşyalar (KE_TAKAS_ACIK) yeniden hesaplanır; sunucu +reloaddrops ile okur. */
export function takasListesiYenile(kok: string): void {
  // shortcut: yanıt beklenmez (~4 sn); hata yalnız geliştirme sunucusu penceresinde görünür, sonraki kayıt ya da sunucu açılışı yeniden dener.
  takasSira = takasSira.then(async () => {
    const r = await calistir(process.execPath, [path.join('oyun', 'takas-listesi.ts')], path.join(kok, 'araclar'));
    if (!r.tamam) console.warn(`Takas listesi yenilenemedi: ${r.cikti}`);
  });
}

export async function yenidenBaslat(kok: string): Promise<{ tamam: boolean; cikti: string }> {
  const ps = (betik: string) => calistir('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(kok, 'kopru', betik)], kok);
  const dur = await ps('myko-durdur.ps1');
  if (!dur.tamam) return dur;
  const basla = await ps('myko-baslat.ps1');
  const tamam = basla.tamam && /dinlenen portlar: 15001, 15100/.test(basla.cikti);
  // betik çıktısı yalnız hata olursa gösterilir (BOM'suz betiklerin Türkçe iletileri PowerShell 5.1'de bozuk gelir)
  return { tamam, cikti: tamam ? 'Oyun sunucusu yeniden başlatıldı (15001 ve 15100 dinliyor).' : `${dur.cikti}\n${basla.cikti}` };
}

export function uygulaUcNoktasi(kok: string): Plugin {
  // Veri modülleri istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
  const modul = <T>(...p: string[]): Promise<T> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, ...p)).href) as Promise<T>;

  /** Kayıtlı düzenlemede oyuna henüz uygulanmamış olanlar. */
  async function bekleyen(harita: string) {
    const klasor = path.join(kok, 'donusturulmus', 'web', 'harita', harita);
    if (!/^[a-z0-9_]+$/.test(harita) || !fs.existsSync(path.join(klasor, 'arazi.json'))) throw hata('Bilinmeyen harita', 400);
    const dosya = path.join(kok, 'harita-duzenlemeleri', `${harita}.json`);
    if (!fs.existsSync(dosya)) return { npc: 0, canavar: 0, tur: 0, duvar: false, uyarilar: [] as string[] };
    const oku = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
    const d = duzenlemeDenetle(oku(dosya), harita, haritaGenisligi(oku(path.join(klasor, 'arazi.json'))));
    const c = await modul<typeof import('../araclar/harita/carpisma-uygula.ts')>('araclar', 'harita', 'carpisma-uygula.ts');
    let uyarilar: string[] = [];
    if (d.npc.length) {
      // bölge, araçtaki gibi: dosyadaki "bolge", yoksa editörün verisinin dışa aktarıldığı bölge
      const bolge = d.bolge ?? Number(/bolge (\d+)$/.exec(oku(path.join(klasor, 'npc.json')).kaynak ?? '')?.[1]);
      const s = await modul<typeof import('../araclar/harita/npc-saldiri.ts')>('araclar', 'harita', 'npc-saldiri.ts');
      uyarilar = s.npcUyarilari(d.npc, bolge, await sorgu());
    }
    return { npc: d.npc.length, canavar: d.canavar.length, tur: d.turler?.length ?? 0, duvar: c.carpismaDurumu(d, path.join(klasor, 'carpisma.bin')) === 'gerekli', uyarilar };
  }

  const sorgu = async () => (await modul<typeof import('../araclar/tarama/sql.ts')>('araclar', 'tarama', 'sql.ts')).sqlSorgu;
  const oyundakiler = async (): Promise<string[]> => (await sorgu())('SELECT strCharID FROM CURRENTUSER').map((s) => s[0].trim());

  async function uygula(harita: string) {
    const b = await bekleyen(harita);
    if (!b.npc && !b.canavar && !b.tur && !b.duvar) throw hata('Bu haritada oyuna uygulanacak bekleyen değişiklik yok.', 409);
    const kayit: string[] = [];
    const arac = (mod: '--sina' | '--uygula') => calistir(process.execPath, [path.join(kok, 'araclar', 'harita', 'duzenleme-uygula.ts'), harita, mod], kok);
    const sonuc = (tamam: boolean, ozet: string) => ({ tamam, ozet, kayit: kayit.join('\n') });
    const sina = await arac('--sina');
    // geçen sınamanın çıktısı gösterilmez: uygulamayla aynı satırlar olduğundan işlemler iki kez yapılmış gibi görünüyordu
    kayit.push(sina.tamam ? 'Önce sınandı (hiçbir şey yazmadan): sorun yok.' : `----- Sınama (hiçbir şey yazılmaz) -----\n${sina.cikti}`);
    if (!sina.tamam) return sonuc(false, 'Sınama başarısız: oyuna hiçbir şey yazılmadı.');
    const u = await arac('--uygula');
    kayit.push('----- Uygulama -----', u.cikti);
    // aracın kendi iletileri: COMMIT'ten sonra "Uygulandı (yedek: …)", sunucu ızgarası yazılınca "Sunucu ızgarası yazıldı"
    const sunucuDegisti = /^Uygulandı \(yedek|^Sunucu ızgarası yazıldı/m.test(u.cikti);
    if (!sunucuDegisti) return sonuc(u.tamam, u.tamam ? 'Uygulandı. Oyun sayfasını yenile (F5); sunucuda değişen bir şey olmadığı için yeniden başlatılmadı.' : 'Uygulanamadı.');
    const r = await yenidenBaslat(kok);
    kayit.push('----- Oyun sunucusu -----', r.cikti);
    if (!r.tamam) return sonuc(false, 'Değişiklik yazıldı ama oyun sunucusu açılamadı. Müdür\'e bu kaydı ilet.');
    return sonuc(u.tamam, u.tamam ? 'Uygulandı ve oyun sunucusu yeniden başlatıldı. Oyuna tekrar giriş yap.' : 'Veritabanı yazıldı ve sunucu yeniden başlatıldı, ama sonraki adımlardan biri hata verdi (aşağıdaki kayda bak).');
  }

  return {
    name: 'ke-uygula',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__uygula', async (yol) => {
        const harita = yol.slice(1);
        return { ...(await bekleyen(harita)), oyundakiler: await oyundakiler(), mesgul: kilit.mesgul };
      }, async (yol) => {
        if (kilit.mesgul) throw hata('Şu an başka bir uygulama sürüyor; bitmesini bekle.', 409);
        kilit.mesgul = true;
        try { return await uygula(yol.slice(1)); } finally { kilit.mesgul = false; }
      });
    },
  };
}
