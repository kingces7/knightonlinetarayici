// Map Editor "Oyuna uygula" uç noktası (yalnız Vite GELİŞTİRME sunucusunda; güvenlik kuralları: vite.yerel.ts).
//   GET  /__uygula/<harita>  -> { npc, canavar, tur (ad/boy), duvar, uyarilar, oyundakiler, mesgul }  (kayıtlı düzenlemede bekleyenler, oyunculara saldıracak NPC uyarıları, oyundaki karakterler)
//   POST /__uygula/<harita>  -> { tamam, ozet, kayit }  araclar/harita/duzenleme-uygula.ts (--sina, sonra --uygula); veritabanı ya da sunucu ızgarası değiştiyse GameServer yeniden başlatılır
//   GET  /__oyunda-uygula    -> { haritalar: [bekleyeni olan haritalar], esya (bekleyen sayısı), oyundakiler, botlar, mesgul }
//   POST /__oyunda-uygula { zorla? } -> { tamam, ozet, kayit, engel }  editör çatısının "Oyunda uygula"sı: bekleyen harita ve eşyalar yazılır, sunucu her durumda yeniden başlar.
// Yeniden başlatmada botlar ve oyuncular önce düzgünce çıkarılır (araclar/oyun/yeniden-baslat.ts); engel = çıkarılamayanlar (zorla ile yine de kapatılır).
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

/** Eşya tarafı: vite.esya.ts doldurur (iki dosya birbirini içe aktarmasın). */
export const esyaIsi: { is?: { bekleyen: () => Promise<number>; uygula: () => Promise<{ tamam: boolean; kayit: string }> } } = {};

// Veri modülleri istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
const modul = <T>(kok: string, ...p: string[]): Promise<T> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, ...p)).href) as Promise<T>;
const sorgu = async (kok: string) => (await modul<typeof import('../araclar/tarama/sql.ts')>(kok, 'araclar', 'tarama', 'sql.ts')).sqlSorgu;
const oyundakiler = async (kok: string): Promise<string[]> => (await sorgu(kok))('SELECT strCharID FROM CURRENTUSER').map((s) => s[0].trim());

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

/** Çalışan bot yönetmeninin süreç numarası; yoksa 0. */
function botPid(kok: string): number {
  try {
    const pid = Number(fs.readFileSync(path.join(kok, 'donusturulmus', 'botlar', 'yonetmen.pid'), 'utf8'));
    if (!Number.isInteger(pid) || pid <= 0) return 0;
    process.kill(pid, 0); // yalnız yaşıyor mu diye bakar
    return pid;
  } catch { return 0; }
}

const psKomut = (kok: string, komut: string) => calistir('powershell', ['-NoProfile', '-Command', komut], kok);

async function botSecenekleri(kok: string): Promise<string | null> {
  const pid = botPid(kok);
  if (!pid) return null;
  const r = await psKomut(kok, `(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine`);
  if (!r.tamam) throw new Error(`Bot yönetmeni sorgulanamadı: ${r.cikti}`);
  if (!/yonetmen\.ts/.test(r.cikti)) return null; // eski PID dosyası: numara başka bir programa geçmiş
  return (r.cikti.match(/--(adet|sure|grup|aralik) \d+/g) ?? []).join(' ');
}

/** Botlar önceki seçenekleriyle, simge durumunda ayrı bir pencerede (geliştirme sunucusu kapansa da sürer). */
async function botlariAc(kok: string, secenek: string): Promise<void> {
  const komut = `/c title KnightEmpire botlari && node botlar\\yonetmen.ts ${secenek} > donusturulmus\\botlar\\yonetmen.log 2>&1`;
  const r = await psKomut(kok, `Start-Process cmd.exe -WindowStyle Minimized -WorkingDirectory '${kok.replaceAll("'", "''")}' -ArgumentList '${komut}'`);
  if (!r.tamam) throw new Error(`Botlar yeniden açılamadı: ${r.cikti}`);
}

export async function yenidenBaslat(kok: string, zorla = false): Promise<{ tamam: boolean; cikti: string; engel: string[] }> {
  const m = await modul<typeof import('../araclar/oyun/yeniden-baslat.ts')>(kok, 'araclar', 'oyun', 'yeniden-baslat.ts');
  const r = await m.guvenliYenidenBaslat({
    oyundakiler: () => oyundakiler(kok),
    botlar: () => botSecenekleri(kok),
    botlariDurdur: async () => {
      const d = await calistir(process.execPath, [path.join(kok, 'botlar', 'durdur.ts')], kok);
      if (!d.tamam) throw new Error(`Botlar durdurulamadı: ${d.cikti}`);
    },
    botlariAc: (secenek) => botlariAc(kok, secenek),
    kes: () => fetch(`http://127.0.0.1:${Number(process.env.KOPRU_PORT ?? 8081)}/kes`, { method: 'POST', signal: AbortSignal.timeout(5000) }).then((y) => y.ok, () => false),
    sunucu: () => sunucuyuBaslat(kok),
    bekle: (ms) => new Promise((coz) => setTimeout(coz, ms)),
  }, zorla);
  return { tamam: r.tamam, engel: r.engel, cikti: r.kayit.join('\n') };
}

async function sunucuyuBaslat(kok: string): Promise<{ tamam: boolean; cikti: string }> {
  const ps = (betik: string) => calistir('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(kok, 'kopru', betik)], kok);
  const dur = await ps('myko-durdur.ps1');
  if (!dur.tamam) return dur;
  const basla = await ps('myko-baslat.ps1');
  const tamam = basla.tamam && /dinlenen portlar: 15001, 15100/.test(basla.cikti);
  // betik çıktısı yalnız hata olursa gösterilir (BOM'suz betiklerin Türkçe iletileri PowerShell 5.1'de bozuk gelir)
  return { tamam, cikti: tamam ? 'Oyun sunucusu yeniden başlatıldı (15001 ve 15100 dinliyor).' : `${dur.cikti}\n${basla.cikti}` };
}

export function uygulaUcNoktasi(kok: string): Plugin {
  /** Kayıtlı düzenlemede oyuna henüz uygulanmamış olanlar. */
  async function bekleyen(harita: string) {
    const klasor = path.join(kok, 'donusturulmus', 'web', 'harita', harita);
    if (!/^[a-z0-9_]+$/.test(harita) || !fs.existsSync(path.join(klasor, 'arazi.json'))) throw hata('Bilinmeyen harita', 400);
    const dosya = path.join(kok, 'harita-duzenlemeleri', `${harita}.json`);
    if (!fs.existsSync(dosya)) return { npc: 0, canavar: 0, tur: 0, duvar: false, uyarilar: [] as string[] };
    const oku = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
    const d = duzenlemeDenetle(oku(dosya), harita, haritaGenisligi(oku(path.join(klasor, 'arazi.json'))));
    const c = await modul<typeof import('../araclar/harita/carpisma-uygula.ts')>(kok, 'araclar', 'harita', 'carpisma-uygula.ts');
    let uyarilar: string[] = [];
    if (d.npc.length) {
      // bölge, araçtaki gibi: dosyadaki "bolge", yoksa editörün verisinin dışa aktarıldığı bölge
      const bolge = d.bolge ?? Number(/bolge (\d+)$/.exec(oku(path.join(klasor, 'npc.json')).kaynak ?? '')?.[1]);
      const s = await modul<typeof import('../araclar/harita/npc-saldiri.ts')>(kok, 'araclar', 'harita', 'npc-saldiri.ts');
      uyarilar = s.npcUyarilari(d.npc, bolge, await sorgu(kok));
    }
    return { npc: d.npc.length, canavar: d.canavar.length, tur: d.turler?.length ?? 0, duvar: c.carpismaDurumu(d, path.join(klasor, 'carpisma.bin')) === 'gerekli', uyarilar };
  }

  const arac = (harita: string, mod: '--sina' | '--uygula') => calistir(process.execPath, [path.join(kok, 'araclar', 'harita', 'duzenleme-uygula.ts'), harita, mod], kok);

  async function uygula(harita: string) {
    const b = await bekleyen(harita);
    if (!b.npc && !b.canavar && !b.tur && !b.duvar) throw hata('Bu haritada oyuna uygulanacak bekleyen değişiklik yok.', 409);
    const kayit: string[] = [];
    const sonuc = (tamam: boolean, ozet: string) => ({ tamam, ozet, kayit: kayit.join('\n') });
    const sina = await arac(harita, '--sina');
    // geçen sınamanın çıktısı gösterilmez: uygulamayla aynı satırlar olduğundan işlemler iki kez yapılmış gibi görünüyordu
    kayit.push(sina.tamam ? 'Önce sınandı (hiçbir şey yazmadan): sorun yok.' : `----- Sınama (hiçbir şey yazılmaz) -----\n${sina.cikti}`);
    if (!sina.tamam) return sonuc(false, 'Sınama başarısız: oyuna hiçbir şey yazılmadı.');
    const u = await arac(harita, '--uygula');
    kayit.push('----- Uygulama -----', u.cikti);
    // aracın kendi iletileri: COMMIT'ten sonra "Uygulandı (yedek: …)", sunucu ızgarası yazılınca "Sunucu ızgarası yazıldı"
    const sunucuDegisti = /^Uygulandı \(yedek|^Sunucu ızgarası yazıldı/m.test(u.cikti);
    if (!sunucuDegisti) return sonuc(u.tamam, u.tamam ? 'Uygulandı. Oyun sayfasını yenile (F5); sunucuda değişen bir şey olmadığı için yeniden başlatılmadı.' : 'Uygulanamadı.');
    const r = await yenidenBaslat(kok);
    kayit.push('----- Oyun sunucusu -----', r.cikti);
    if (r.engel.length) return sonuc(false, 'Değişiklik yazıldı ama oyundaki karakterler çıkarılamadığı için sunucu yeniden başlatılmadı. Üstteki "Oyunda uygula" düğmesiyle yeniden dene.');
    if (!r.tamam) return sonuc(false, 'Değişiklik yazıldı ama oyun sunucusu açılamadı. Müdür\'e bu kaydı ilet.');
    return sonuc(u.tamam, u.tamam ? 'Uygulandı ve oyun sunucusu yeniden başlatıldı. Oyuna tekrar giriş yap.' : 'Veritabanı yazıldı ve sunucu yeniden başlatıldı, ama sonraki adımlardan biri hata verdi (aşağıdaki kayda bak).');
  }

  async function bekleyenHaritalar() {
    const liste = [];
    for (const f of fs.readdirSync(path.join(kok, 'harita-duzenlemeleri'))) {
      const harita = /^([a-z0-9_]+)\.json$/.exec(f)?.[1];
      if (!harita) continue;
      const b = await bekleyen(harita).catch((e: Error) => { throw hata(`${harita}: ${e.message}`, 500); });
      if (b.npc || b.canavar || b.tur || b.duvar) liste.push({ harita, ...b });
    }
    return liste;
  }

  async function hepsiniUygula(zorla: boolean) {
    const kayit: string[] = [];
    const sonuc = (tamam: boolean, ozet: string, engel: string[] = []) => ({ tamam, ozet, kayit: kayit.join('\n'), engel });
    const haritalar = await bekleyenHaritalar();
    // önce hepsi sınanır: biri geçmezse hiçbirine yazılmaz
    for (const { harita } of haritalar) {
      const s = await arac(harita, '--sina');
      if (s.tamam) continue;
      kayit.push(`----- Harita ${harita}: sınama -----`, s.cikti);
      return sonuc(false, `${harita} haritasının sınaması başarısız: hiçbir şey yazılmadı, sunucu yeniden başlatılmadı.`);
    }
    for (const { harita } of haritalar) {
      const u = await arac(harita, '--uygula');
      kayit.push(`----- Harita ${harita} -----`, u.cikti);
      if (!u.tamam) return sonuc(false, `${harita} haritası uygulanırken hata oldu; sunucu yeniden başlatılmadı. Müdür'e aşağıdaki kaydı ilet.`);
    }
    let esyaSorunu = false;
    if (await esyaIsi.is!.bekleyen()) {
      const e = await esyaIsi.is!.uygula();
      esyaSorunu = !e.tamam;
      kayit.push('----- Eşyalar -----', e.kayit);
    }
    const r = await yenidenBaslat(kok, zorla);
    kayit.push('----- Oyun sunucusu -----', r.cikti);
    if (r.engel.length) return sonuc(false, 'Oyundaki karakterler çıkarılamadı; sunucu yeniden başlatılmadı.', r.engel);
    if (!r.tamam) return sonuc(false, "Oyun sunucusu açılamadı. Müdür'e aşağıdaki kaydı ilet.");
    if (esyaSorunu) return sonuc(false, 'Oyun sunucusu yeniden başladı, ama eşya uygulamasının bir adımı hata verdi (aşağıdaki kayda bak).');
    return sonuc(true, 'Oyunda uygulandı: oyun sunucusu yeniden başladı. Oyun sayfasında OK deyip tekrar giriş yap.');
  }

  /** Aynı anda tek uygulama. */
  async function kilitli<T>(is: () => Promise<T>): Promise<T> {
    if (kilit.mesgul) throw hata('Şu an başka bir uygulama sürüyor; bitmesini bekle.', 409);
    kilit.mesgul = true;
    try { return await is(); } finally { kilit.mesgul = false; }
  }

  return {
    name: 'ke-uygula',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__uygula', async (yol) => {
        const harita = yol.slice(1);
        return { ...(await bekleyen(harita)), oyundakiler: await oyundakiler(kok), mesgul: kilit.mesgul };
      }, (yol) => kilitli(() => uygula(yol.slice(1))));
      yerelJsonUcu(sunucu, '/__oyunda-uygula', async (yol) => {
        if (yol !== '/') return undefined;
        return { haritalar: await bekleyenHaritalar(), esya: await esyaIsi.is!.bekleyen(), oyundakiler: await oyundakiler(kok), botlar: !!botPid(kok), mesgul: kilit.mesgul };
      }, async (yol, b) => (yol === '/' ? kilitli(() => hepsiniUygula(b.zorla === true)) : undefined));
    },
  };
}
