/**
 * Yaşayan botlar — sunucu tarafı performans ölçümü (bold).
 *
 * 50 gerçek bot bağlıyken (botlar/yonetmen.ts çalışırken) şunları örnekler:
 *  - GameServer: işlemci (CPU) yüzdesi, bellek (çalışma kümesi ve özel bellek), iş parçacığı ve tutamaç sayısı
 *  - Bot yönetmeni (Node süreci, PID: donusturulmus/botlar/yonetmen.pid): CPU ve bellek  → 50 botluk sürecin sızıntı/yük kontrolü
 *  - 15001 numaralı bağlantı noktasında kurulu (Established) bağlantı sayısı (her bot 1 bağlantı) ve durum.json'daki bağlı bot sayısı
 * Tarayıcı FPS'i AYRI ve isteğe bağlıdır: `client/scripts/boldBotFps.mjs` ölçer, buraya `--fps dosya.json` ile eklenir.
 *
 * Bu araç bot BAŞLATMAZ, sunucuyu yeniden başlatmaz, yalnız süreçleri okur. Botları başlatma/durdurma: `node botlar/yonetmen.ts`, `node botlar/durdur.ts`.
 *
 * Kullanım (PowerShell'den):
 *   node araclar/performans/botlar-perf.ts [--sure 300] [--aralik 10] [--etiket 50bot] [--md rapor.md] [--cikti dosya.json] [--fps fps.json]
 *   --sure     ölçüm süresi (sn; varsayılan 300)        --aralik  örnek aralığı (sn; varsayılan 10, en az 3)
 *   --etiket   rapora yazılır (ör. `0bot` taban, `50bot` yük); taban ve yük ölçümünü ayrı çalıştırıp karşılaştırın
 *   --cikti    ham JSON (varsayılan donusturulmus/botlar/kayit/perf-<zaman>.json; git dışı)
 * CPU ölçeği: yüzde 100 = tek çekirdeğin tamamı (botlar/telemetri.ts ile aynı); "makine %" = tüm çekirdeklere bölünmüş hali.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { durumOku, durumOzeti } from './botlar-telemetri.ts';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DONUSTURULMUS = process.env.KE_DONUSTURULMUS ?? path.join(KOK, 'donusturulmus');
const PID_DOSYASI = path.join(DONUSTURULMUS, 'botlar', 'yonetmen.pid');
const DURUM_DOSYASI = path.join(DONUSTURULMUS, 'web', 'botlar', 'durum.json');
const OYUN_PORTU = Number(process.env.KE_OYUN_PORT ?? 15001);

export interface SurecOrnegi { cpuSn: number; wsMB: number; ozelMB: number; is: number; tutamak: number }
export interface HamOrnek { t: number; gs: SurecOrnegi | null; yon: SurecOrnegi | null; baglanti: number | null; cekirdek: number }

export interface SurecDegeri { cpuTek: number | null; wsMB: number; ozelMB: number; is: number; tutamak: number }
export interface Ornek {
  /** Ölçüm başından beri sn. */
  sn: number;
  /** durum.json'a göre bağlı bot (özet yoksa null). */
  botAdedi: number | null;
  /** Oyun portunda kurulu bağlantı (botlar + gerçek oyuncular + köprü). */
  baglanti: number | null;
  gs: SurecDegeri | null;
  yon: SurecDegeri | null;
}

export interface Istatistik { ort: number; p95: number; en: number; }
export interface SurecOzeti {
  ornek: number;
  cpuTek?: Istatistik;
  cpuMakine?: Istatistik;
  wsBasMB: number; wsSonMB: number;
  /** En küçük kareler doğrusunun eğimi (MB/saat): pozitif ve büyükse bellek sürekli büyüyor. */
  wsEgimMBSaat: number;
  ozelEgimMBSaat: number;
  isMax: number; tutamakBas: number; tutamakSon: number;
}
export interface PerfRaporu {
  etiket: string;
  baslangic: string;
  sureSn: number;
  aralikSn: number;
  cekirdek: number;
  ornekler: Ornek[];
  gameServer: SurecOzeti | null;
  yonetmen: SurecOzeti | null;
  botAdediOrt: number | null;
  baglantiOrt: number | null;
  /** boldBotFps.mjs çıktısından (isteğe bağlı). */
  tarayiciFps?: FpsOzeti;
  uyarilar: string[];
}
export interface FpsOzeti { ornek: number; fpsOrt: number; fpsEnDusuk: number; p99MsEnKotu: number; yiginArtisMB: number | null; digerOyuncuOrt: number | null }

// ---------------------------------------------------------------- ölçüm

const PS = `$ErrorActionPreference='SilentlyContinue'
$g = Get-Process GameServer | Select-Object -First 1
$y = $null; if (Test-Path $env:KE_PID) { $id = [int](Get-Content $env:KE_PID); $y = Get-Process -Id $id }
$c = @(Get-NetTCPConnection -LocalPort $env:KE_PORT -State Established).Count
function O($p) { if ($p) { @{ cpuSn = $p.TotalProcessorTime.TotalSeconds; wsMB = [math]::Round($p.WorkingSet64/1MB,1); ozelMB = [math]::Round($p.PrivateMemorySize64/1MB,1); is = $p.Threads.Count; tutamak = $p.HandleCount } } else { $null } }
@{ t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); gs = (O $g); yon = (O $y); baglanti = $c; cekirdek = [Environment]::ProcessorCount } | ConvertTo-Json -Compress -Depth 4`;

/** Tek PowerShell çağrısıyla GameServer + yönetmen + bağlantı sayısını okur. */
export function hamOrnekAl(): Promise<HamOrnek> {
  return new Promise((tamam, red) => {
    execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', PS], {
      encoding: 'utf8', windowsHide: true, timeout: 20000,
      env: { ...process.env, KE_PID: PID_DOSYASI, KE_PORT: String(OYUN_PORTU) },
    }, (hata, cikti) => {
      if (hata) return red(hata);
      try { tamam(JSON.parse(cikti.trim()) as HamOrnek); } catch (e) { red(new Error(`PowerShell çıktısı çözülemedi: ${cikti.slice(0, 200)}`)); }
    });
  });
}

/** İki ham örnek arasından süreç değerlerini hesaplar (CPU: işlemci saniyesi farkı / gerçek süre × 100). */
export function surecDegeri(onceki: SurecOrnegi | null | undefined, simdi: SurecOrnegi | null, dtSn: number): SurecDegeri | null {
  if (!simdi) return null;
  const cpuTek = onceki && dtSn > 0 ? Math.max(0, ((simdi.cpuSn - onceki.cpuSn) / dtSn) * 100) : null;
  return { cpuTek, wsMB: simdi.wsMB, ozelMB: simdi.ozelMB, is: simdi.is, tutamak: simdi.tutamak };
}

// ---------------------------------------------------------------- istatistik

export function istatistik(d: number[]): Istatistik | undefined {
  if (!d.length) return undefined;
  const s = [...d].sort((a, b) => a - b);
  return { ort: d.reduce((a, b) => a + b, 0) / d.length, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], en: s[s.length - 1] };
}

/** En küçük kareler eğimi: (y birimi) / saat; x = sn. En az 3 örnek ve 60 sn aralık yoksa 0. */
export function egimSaat(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 3 || x[n - 1] - x[0] < 60) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let pay = 0, payda = 0;
  for (let i = 0; i < n; i++) { pay += (x[i] - mx) * (y[i] - my); payda += (x[i] - mx) ** 2; }
  return payda ? (pay / payda) * 3600 : 0;
}

export function surecOzetle(ornekler: Ornek[], sec: (o: Ornek) => SurecDegeri | null, cekirdek: number): SurecOzeti | null {
  const sat = ornekler.flatMap((o) => { const v = sec(o); return v ? [{ sn: o.sn, v }] : []; });
  if (!sat.length) return null;
  const cpu = sat.flatMap((s) => (s.v.cpuTek === null ? [] : [s.v.cpuTek]));
  return {
    ornek: sat.length,
    cpuTek: istatistik(cpu),
    cpuMakine: istatistik(cpu.map((c) => c / Math.max(1, cekirdek))),
    wsBasMB: sat[0].v.wsMB, wsSonMB: sat[sat.length - 1].v.wsMB,
    wsEgimMBSaat: egimSaat(sat.map((s) => s.sn), sat.map((s) => s.v.wsMB)),
    ozelEgimMBSaat: egimSaat(sat.map((s) => s.sn), sat.map((s) => s.v.ozelMB)),
    isMax: Math.max(...sat.map((s) => s.v.is)),
    tutamakBas: sat[0].v.tutamak, tutamakSon: sat[sat.length - 1].v.tutamak,
  };
}

/** `boldBotFps.mjs` çıktısını ({ ornekler: [{ fps, p99, yiginMB, gorunenBot, ... }] }) özetler. */
export function fpsOzetle(j: { ornekler?: Array<{ fps?: number; p99?: number; yiginMB?: number; gorunenBot?: number }> }): FpsOzeti | undefined {
  const o = (j.ornekler ?? []).filter((x) => typeof x.fps === 'number');
  if (!o.length) return undefined;
  const fps = o.map((x) => x.fps!), yigin = o.flatMap((x) => (typeof x.yiginMB === 'number' ? [x.yiginMB] : []));
  const gorunen = o.flatMap((x) => (typeof x.gorunenBot === 'number' ? [x.gorunenBot] : []));
  return {
    ornek: o.length, fpsOrt: fps.reduce((a, b) => a + b, 0) / fps.length, fpsEnDusuk: Math.min(...fps),
    p99MsEnKotu: Math.max(...o.map((x) => x.p99 ?? 0)),
    yiginArtisMB: yigin.length > 1 ? yigin[yigin.length - 1] - yigin[0] : null,
    digerOyuncuOrt: gorunen.length ? gorunen.reduce((a, b) => a + b, 0) / gorunen.length : null,
  };
}

// ---------------------------------------------------------------- ana akış

export interface OlcumSecenekleri { sureSn: number; aralikSn: number; etiket: string; ilerleme?: (o: Ornek) => void }

export async function botPerfOlc(sec: OlcumSecenekleri): Promise<PerfRaporu> {
  const baslangic = new Date();
  const ornekler: Ornek[] = [];
  const uyarilar: string[] = [];
  let onceki: HamOrnek | null = null, cekirdek = 1;
  const t0 = Date.now();
  while (true) {
    const basla = Date.now();
    let ham: HamOrnek;
    try { ham = await hamOrnekAl(); } catch (e) { uyarilar.push(`örnek alınamadı (${new Date().toLocaleTimeString('tr-TR')}): ${(e as Error).message}`); if (Date.now() - t0 >= sec.sureSn * 1000) break; await new Promise((r) => setTimeout(r, sec.aralikSn * 1000)); continue; }
    cekirdek = ham.cekirdek || cekirdek;
    const dt = onceki ? (ham.t - onceki.t) / 1000 : 0;
    const d = durumOku(DURUM_DOSYASI);
    const o: Ornek = {
      sn: (ham.t - t0) / 1000, baglanti: ham.baglanti, botAdedi: d ? durumOzeti(d).bagli : null,
      gs: surecDegeri(onceki?.gs, ham.gs, dt), yon: surecDegeri(onceki?.yon, ham.yon, dt),
    };
    ornekler.push(o); sec.ilerleme?.(o);
    onceki = ham;
    const gecen = Date.now() - basla;
    if (Date.now() - t0 + sec.aralikSn * 1000 > sec.sureSn * 1000) break;
    await new Promise((r) => setTimeout(r, Math.max(0, sec.aralikSn * 1000 - gecen)));
  }
  const gs = surecOzetle(ornekler, (o) => o.gs, cekirdek), yon = surecOzetle(ornekler, (o) => o.yon, cekirdek);
  if (!gs) uyarilar.push('GameServer süreci bulunamadı (Get-Process GameServer)');
  if (!yon) uyarilar.push('Bot yönetmeni çalışmıyor görünüyor (yonetmen.pid yok ya da süreç kapalı): yük ölçümü geçersiz olabilir');
  const botlar = ornekler.flatMap((o) => (o.botAdedi === null ? [] : [o.botAdedi])), bag = ornekler.flatMap((o) => (o.baglanti === null ? [] : [o.baglanti]));
  const ort = (d: number[]) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : null);
  if (botlar.length && Math.max(...botlar) === 0) uyarilar.push('durum.json\'a göre hiç bot bağlı değildi: bu bir TABAN (0 bot) ölçümü');
  return { etiket: sec.etiket, baslangic: baslangic.toISOString(), sureSn: Math.round((Date.now() - t0) / 1000), aralikSn: sec.aralikSn, cekirdek, ornekler, gameServer: gs, yonetmen: yon, botAdediOrt: ort(botlar), baglantiOrt: ort(bag), uyarilar };
}

// ---------------------------------------------------------------- rapor

const f = (n: number | undefined, k = 1) => (n === undefined ? '—' : n.toFixed(k));
function surecSatiri(ad: string, s: SurecOzeti | null): string {
  if (!s) return `| ${ad} | — | — | — | — | — | — |`;
  return `| ${ad} | ${f(s.cpuTek?.ort)} / ${f(s.cpuTek?.p95)} / ${f(s.cpuTek?.en)} | ${f(s.cpuMakine?.ort, 2)} | ${f(s.wsBasMB)} → ${f(s.wsSonMB)} | ${f(s.wsEgimMBSaat)} | ${f(s.ozelEgimMBSaat)} | ${s.tutamakBas} → ${s.tutamakSon} (iş parçacığı en çok ${s.isMax}) |`;
}

export function perfRaporuMarkdown(r: PerfRaporu): string {
  return `# Bot performans ölçümü — ${r.etiket}

**Başlangıç:** ${r.baslangic} — **Süre:** ${r.sureSn} sn, ${r.ornekler.length} örnek (aralık ${r.aralikSn} sn) — **Çekirdek:** ${r.cekirdek}
**Bağlı bot (durum.json) ort.:** ${f(r.botAdediOrt ?? undefined)} — **Oyun portu bağlantısı ort.:** ${f(r.baglantiOrt ?? undefined)}

CPU: yüzde 100 = tek çekirdeğin tamamı; "makine %" tüm çekirdeklere bölünmüş. Eğim: en küçük kareler, MB/saat (kısa ölçümde güvenilmez; en az 10-15 dk).

| Süreç | CPU ort / p95 / en çok (tek çekirdek %) | CPU makine % ort | Bellek (çalışma kümesi MB) | Eğim MB/sa | Özel bellek eğimi MB/sa | Tutamaç |
|---|---|---|---|---|---|---|
${surecSatiri('GameServer', r.gameServer)}
${surecSatiri('Bot yönetmeni (Node)', r.yonetmen)}
${r.tarayiciFps ? `
## Tarayıcı (isteğe bağlı ölçüm)

${r.tarayiciFps.ornek} örnek; FPS ort. ${f(r.tarayiciFps.fpsOrt)}, en düşük ${f(r.tarayiciFps.fpsEnDusuk)}, en kötü p99 kare ${f(r.tarayiciFps.p99MsEnKotu)} ms, JS yığını artışı ${f(r.tarayiciFps.yiginArtisMB ?? undefined)} MB, görünen diğer oyuncu ort. ${f(r.tarayiciFps.digerOyuncuOrt ?? undefined)}.
` : ''}${r.uyarilar.length ? `
## Uyarılar

${r.uyarilar.map((u) => `- ${u}`).join('\n')}
` : ''}`;
}

// ---------------------------------------------------------------- CLI

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2);
  const deger = (ad: string) => { const i = arg.indexOf(ad); return i >= 0 ? arg[i + 1] : undefined; };
  const sayi = (ad: string, v: number, min: number) => { const n = Number(deger(ad)); return Number.isFinite(n) && n >= min ? n : v; };
  const sureSn = sayi('--sure', 300, 10), aralikSn = sayi('--aralik', 10, 3), etiket = deger('--etiket') ?? 'olcum';
  console.log(`Bot performans ölçümü: ${sureSn} sn, ${aralikSn} sn aralık, etiket "${etiket}" (bot başlatmaz; yalnız okur)`);
  const r = await botPerfOlc({
    sureSn, aralikSn, etiket,
    ilerleme: (o) => console.log(`  ${o.sn.toFixed(0).padStart(5)} sn | bot ${o.botAdedi ?? '—'} | bağlantı ${o.baglanti ?? '—'} | GameServer CPU ${o.gs?.cpuTek?.toFixed(1) ?? '—'}% ${o.gs?.wsMB ?? '—'} MB | yönetmen CPU ${o.yon?.cpuTek?.toFixed(1) ?? '—'}% ${o.yon?.wsMB ?? '—'} MB`),
  });
  const fpsYolu = deger('--fps');
  if (fpsYolu) { try { r.tarayiciFps = fpsOzetle(JSON.parse(fs.readFileSync(fpsYolu, 'utf8'))); } catch (e) { r.uyarilar.push(`FPS dosyası okunamadı: ${(e as Error).message}`); } }
  const cikti = deger('--cikti') ?? path.join(DONUSTURULMUS, 'botlar', 'kayit', `perf-${r.baslangic.replace(/[:.]/g, '-')}.json`);
  fs.mkdirSync(path.dirname(cikti), { recursive: true });
  fs.writeFileSync(cikti, JSON.stringify(r, null, 1), 'utf8');
  const md = perfRaporuMarkdown(r);
  const mdYolu = deger('--md');
  if (mdYolu) { fs.mkdirSync(path.dirname(path.resolve(mdYolu)), { recursive: true }); fs.writeFileSync(mdYolu, md, 'utf8'); }
  console.log('\n' + md);
  console.log(`Ham veri: ${cikti}${mdYolu ? `; rapor: ${mdYolu}` : ''}`);
}
