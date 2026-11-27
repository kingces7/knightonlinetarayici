// Bot telemetrisi. Tek ortak biçim: bold'un `araclar/performans/botlar-telemetri.ts` dosyasındaki `Olay` (olaylar) ve `OlayBot` (anlık durum).
//  - Olaylar:      donusturulmus/botlar/kayit/olaylar-<YYYY-MM-DD>.jsonl   (her satır bir `Olay`; bold'un telemetriKaydet'i ile eklenir)
//  - Anlık durum:  donusturulmus/botlar/kayit/anlik-<YYYY-MM-DD>.jsonl     (30 sn'de bir, her bot için `{ zaman, ...OlayBot }`)
//  - Canlı özet:   donusturulmus/web/botlar/durum.json                     (2 sn'de bir; ross'un paneli client/botlar.html okur)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { telemetriKaydet, type Olay, type OlayBot } from '../araclar/performans/botlar-telemetri.ts';
import { DURUM_DOSYASI, KAYIT_KLASORU, dosyaYazAtomik, hataYaz } from './ortak.ts';

export type OlayTuru = Olay['tur'];

/** Panelin (client/botlar.html) beklediği satır. `ırkı`: panel ulus adıyla renklendirir ('Karus' / 'El Morad'). */
export interface PanelSatiri {
  id: string; adı: string; ırkı: string; sınıfı: string; seviye: number; harita: string; x: number; z: number;
  durum: string; can: number; canMax: number; kisilik: { cesaret: number; merak: number; sosyallik: number; sabir: number; acgozluluk: number };
  sonOlay: string; olayZaman: string;
}
export interface DurumOzeti { botlar: PanelSatiri[]; zaman: string; serverCpu: number | null; clientFps: number | null }

/** Dosya adı için YEREL tarih (YYYY-MM-DD); gece yarısından sonra yeni dosya açılır. */
const gun = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export class Telemetri {
  #bekleyen: Olay[] = [];
  #cpu: number | null = null;
  #cpuOlcuyor = false;

  /** Olay ekler (2 sn'de bir topluca diske yazılır). */
  olay(botId: string, ad: string, tur: OlayTuru, bilgi?: Record<string, unknown>): void {
    this.#bekleyen.push({ zaman: Date.now(), botId, ad, tur, ...(bilgi ? { bilgi } : {}) });
  }

  bosalt(): void {
    if (!this.#bekleyen.length) return;
    const l = this.#bekleyen; this.#bekleyen = [];
    try { telemetriKaydet(path.join(KAYIT_KLASORU, `olaylar-${gun()}.jsonl`), l); }
    catch (e) { hataYaz('telemetri:olaylar', `[telemetri] olaylar yazılamadı: ${(e as Error).message}`); this.#bekleyen.unshift(...l.slice(-5000)); }
  }

  anlikYaz(botlar: OlayBot[]): void {
    if (!botlar.length) return;
    const zaman = Date.now();
    try {
      fs.mkdirSync(KAYIT_KLASORU, { recursive: true });
      fs.appendFileSync(path.join(KAYIT_KLASORU, `anlik-${gun(zaman)}.jsonl`), botlar.map((b) => JSON.stringify({ zaman, ...b })).join('\n') + '\n', 'utf8');
    }
    catch (e) { hataYaz('telemetri:anlık durum', `[telemetri] anlık durum yazılamadı: ${(e as Error).message}`); }
  }

  durumYaz(botlar: PanelSatiri[]): void {
    const ozet: DurumOzeti = { botlar, zaman: new Date().toISOString(), serverCpu: this.#cpu, clientFps: null };
    try { dosyaYazAtomik(DURUM_DOSYASI, JSON.stringify(ozet, null, 1)); }
    catch (e) { hataYaz('telemetri:durum.json', `[telemetri] durum.json yazılamadı: ${(e as Error).message}`); }
  }

  /** GameServer CPU yüzdesi (tek çekirdeğe göre; 2 sn ölçüm). Arka planda PowerShell ile; sonuç bir sonraki durum.json'a girer. */
  cpuOlc(): void {
    if (this.#cpuOlcuyor || process.platform !== 'win32') return;
    this.#cpuOlcuyor = true;
    const k = "$p=Get-Process GameServer -ErrorAction SilentlyContinue; if ($p) { $a=$p.CPU; Start-Sleep -Seconds 2; $p.Refresh(); [math]::Round(($p.CPU-$a)/2*100,1) } else { 'yok' }";
    const c = spawn('powershell', ['-NoProfile', '-Command', k], { windowsHide: true });
    let cikti = '';
    c.stdout.on('data', (d) => { cikti += String(d); });
    c.on('error', () => { this.#cpuOlcuyor = false; });
    c.on('close', () => { this.#cpuOlcuyor = false; const v = Number(cikti.trim().replace(',', '.')); this.#cpu = Number.isFinite(v) ? v : null; });
  }
}
