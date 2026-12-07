/**
 * Yaşayan botlar — telemetri ortak biçimi, okuyucular ve öğrenme eğrisi hesabı (bold).
 *
 * Bu dosya botların ORTAK olay biçimini tanımlar; bugger'ın `botlar/telemetri.ts` dosyası `Olay` / `OlayBot` /
 * `telemetriKaydet`'i buradan alır. Yazım tarafı (botlar) ve okuma tarafı (bu dosya + `client/scripts/boldBotAstama1.mjs`)
 * aynı tipleri kullanır; biçimi değiştirmeden önce bold'a haber verin.
 *
 * Dosyalar (hepsi `donusturulmus/` altında, git dışı; kök `KE_DONUSTURULMUS` ile değiştirilebilir):
 *  - Olaylar:      botlar/kayit/olaylar-<YYYY-MM-DD>.jsonl   her satır bir `Olay` (botlar yazar)
 *  - Anlık durum:  botlar/kayit/anlik-<YYYY-MM-DD>.jsonl     30 sn'de bir, her bot için `{ zaman, ...OlayBot }` (botlar yazar)
 *  - Canlı özet:   web/botlar/durum.json                     2 sn'de bir `PanelDurumu` (botlar yazar; ross'un paneli okur)
 * Bu dosya yalnız OKUR ve rapor üretir; durum.json'u YAZMAZ (tek yazar: botlar/telemetri.ts).
 */

import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------- ortak biçimler (botlar da kullanır)

/** Bir botun anlık durumu (30 sn'lik anlık kayıt satırının gövdesi). */
export interface OlayBot {
  id: string;        // bot kimliği (b01..b50; oyunda görünmez)
  ad: string;        // karakter adı
  seviye: number;    // şu anki seviye
  can: number;       // şu anki can
  mana: number;      // şu anki mana
  coin: number;      // oturumda KAZANILAN toplam coin (harcama düşmez; bakiye değildir)
  esya: Array<{      // oturumda alınan eşyalar
    id: number;
    ad: string;
    adet: number;
  }>;
  ulus: 'Karus' | 'El Morad';
  sinif: 'Warrior' | 'Rogue' | 'Mage' | 'Priest';
  harita: string;    // şu anki harita adı
  konum: { x: number; y: number; z: number };
}

/** Anlık kayıt satırı: `OlayBot` + zaman damgası. */
export type AnlikSatir = OlayBot & { zaman: number };

/**
 * Bir botun olayı. `bilgi` anahtarları (okuyucunun dayandığı sözleşme):
 *  - 'seviye'         { seviye: number, onceki?: number }
 *  - 'oldur'          { canavar?: number|null, seviye?: number|null, toplam?: number }
 *  - 'oldu'           { saldiran?: number|null, x?: number, z?: number, toplam?: number }
 *  - 'coin'           { miktar: number, toplam?: number }
 *  - 'esya'           { no: number, adet: number }
 *  - 'harita'         { bolge: number, harita: string }
 *  - 'oturum-basladi' { bolge?: number, x?: number, z?: number, seviye?: number, coin?: number }
 *  - 'oturum-bitti'   { neden?: string, seviye?: number, oldurme?: number, olum?: number, coin?: number }
 *  - 'login'          { hesapGirisi?: boolean }
 *  - 'hata'           { mesaj: string, yer?: string }
 *  - 'hedef-yok'      { bolge: number, seviye: number (botun), canavar?: number, x?: number, z?: number, neden: 'bos'|'ulasilamadi'|'yol-yok'|'nokta-yok' }
 *  - 'zorlanma'       { canavar: number, neden: 'olum'|'sure', seviye: number (botun) }
 *  - 'terfi'          { sinif: number, seviye: number }
 *  - 'kusan'          { no: number, yuva: number }
 *  - 'alisveris'      { tur: 'al'|'sat', no: number, adet: number, tutar: number }
 */
export interface Olay {
  zaman: number;           // ms, Date.now()
  botId: string;
  ad: string;              // karakter adı
  tur: 'login' | 'seviye' | 'oldur' | 'oldu' | 'coin' | 'esya' | 'harita' | 'oturum-basladi' | 'oturum-bitti' | 'hata' | 'hedef-yok' | 'zorlanma' | 'terfi' | 'kusan' | 'alisveris';
  bilgi?: Record<string, unknown>; // Olay türüne göre extra veri
}

/** `web/botlar/durum.json` içeriği (botlar/telemetri.ts `DurumOzeti` ile aynı; panel bunu okur). */
export interface PanelBot {
  id: string; adı: string; ırkı: string; sınıfı: string; seviye: number; harita: string; x: number; z: number;
  durum: string; can: number; canMax: number; sonOlay: string; olayZaman: string;
}
export interface PanelDurumu { botlar: PanelBot[]; zaman: string; serverCpu: number | null; clientFps: number | null }

// ---------------------------------------------------------------- yazma / okuma

/** Olayları JSONL dosyasına ekler (her satır bir `Olay`). Boş liste dosyaya hiçbir şey yazmaz. */
export function telemetriKaydet(dosyaYolu: string, olaylar: Olay[]): void {
  if (!olaylar.length) return;
  fs.mkdirSync(path.dirname(dosyaYolu), { recursive: true });
  fs.appendFileSync(dosyaYolu, olaylar.map((o) => JSON.stringify(o)).join('\n') + '\n', 'utf8');
}

/** JSONL dosyasını satır satır çözer; bozuk satırlar atlanır ve sayılır. */
export function jsonlOku<T>(dosyaYolu: string): { satirlar: T[]; bozuk: number } {
  if (!fs.existsSync(dosyaYolu)) return { satirlar: [], bozuk: 0 };
  const satirlar: T[] = [];
  let bozuk = 0;
  for (const s of fs.readFileSync(dosyaYolu, 'utf8').split('\n')) {
    if (!s.trim()) continue;
    try { satirlar.push(JSON.parse(s) as T); } catch { bozuk++; }
  }
  return { satirlar, bozuk };
}

export function telemetriOku(dosyaYolu: string): Olay[] { return jsonlOku<Olay>(dosyaYolu).satirlar; }

/** Kayıt klasöründen `<onek>-YYYY-MM-DD.jsonl` dosyalarını (isteğe bağlı gün süzgeciyle) tarih sırasıyla okur. */
export function kayitlariOku<T>(klasor: string, onek: 'olaylar' | 'anlik', gun?: string): { satirlar: T[]; dosyalar: string[]; bozuk: number } {
  if (!fs.existsSync(klasor)) return { satirlar: [], dosyalar: [], bozuk: 0 };
  const dosyalar = fs.readdirSync(klasor)
    .filter((d) => new RegExp(`^${onek}-\\d{4}-\\d{2}-\\d{2}\\.jsonl$`).test(d) && (!gun || d === `${onek}-${gun}.jsonl`))
    .sort();
  const satirlar: T[] = [];
  let bozuk = 0;
  for (const d of dosyalar) { const r = jsonlOku<T>(path.join(klasor, d)); satirlar.push(...r.satirlar); bozuk += r.bozuk; }
  return { satirlar, dosyalar, bozuk };
}

/** Canlı özeti (durum.json) okur; yok ya da bozuksa null. */
export function durumOku(dosyaYolu: string): PanelDurumu | null {
  try {
    const j = JSON.parse(fs.readFileSync(dosyaYolu, 'utf8')) as PanelDurumu;
    return Array.isArray(j.botlar) ? j : null;
  } catch { return null; }
}

// ---------------------------------------------------------------- öğrenme eğrileri

export type Aralik = '1h' | '6h' | '24h';
export const ARALIK_MS: Record<Aralik, number> = { '1h': 3600000, '6h': 21600000, '24h': 86400000 };

/** Bir botun belirli bir andaki birikimli sayaçları. */
export interface BotAni { seviye: number; oldurme: number; olum: number; coin: number; esya: number; aktifSaat: number; haritalar: number }

export interface BotEgrisi {
  botId: string;
  ad: string;
  /** Gözlenen ilk an (ilk 'oturum-basladi'; yoksa ilk olay). */
  ilk: number;
  /** Bu botun son olayı. */
  son: number;
  /** Verinin sonuna kadar olan durum. */
  simdi: BotAni;
  /** 1 sa / 6 sa / 24 sa sonraki durum; gözlem o kadar sürmediyse null (tahmin YAPILMAZ). */
  kontrol: Record<Aralik, BotAni | null>;
  /** Seviye zaman çizgisi: [ilk'ten beri geçen ms, seviye]. */
  seviyeCizgisi: Array<[number, number]>;
  haritalar: string[];
}

export interface Birlesik {
  aralik: Aralik | 'simdi';
  botSayisi: number;
  ortSeviye: number;
  medyanSeviye: number;
  enHizli?: { ad: string; seviye: number };
  enYavas?: { ad: string; seviye: number };
  /** Ölüm başına öldürülen canavar (ölüm 0 ise toplam öldürme). */
  oldurmeOlumBasina: number;
  coinSaat: number;
  esyaSaat: number;
  toplamAktifSaat: number;
}

function sayi(v: unknown): number | undefined { return typeof v === 'number' && Number.isFinite(v) ? v : undefined; }

/** Bir bot için olay akışından eğri çıkarır. `veriSonu`: verideki son an (bütün botlar için ortak). */
export function botEgrisiHesapla(botId: string, olaylar: Olay[], anlik: AnlikSatir[], veriSonu: number): BotEgrisi | null {
  const o = olaylar.filter((x) => x.botId === botId).sort((a, b) => a.zaman - b.zaman);
  if (!o.length) return null;
  const ilkOturum = o.find((x) => x.tur === 'oturum-basladi');
  const ilk = (ilkOturum ?? o[0]).zaman;
  let seviye = sayi(ilkOturum?.bilgi?.seviye) ?? 1;
  let oldurme = 0, olum = 0, coin = 0, esya = 0, aktifMs = 0, oturumBasi: number | null = null;
  const haritalar = new Set<string>();
  for (const a of anlik) if (a.id === botId && a.zaman <= veriSonu && a.harita) haritalar.add(a.harita);
  const cizgi: Array<[number, number]> = [[0, seviye]];
  const ani = (t: number): BotAni => ({ seviye, oldurme, olum, coin, esya, aktifSaat: (aktifMs + (oturumBasi !== null ? Math.max(0, t - oturumBasi) : 0)) / 3600000, haritalar: haritalar.size });
  const kontrol: Record<Aralik, BotAni | null> = { '1h': null, '6h': null, '24h': null };
  const bekleyen = (Object.keys(ARALIK_MS) as Aralik[]).filter((k) => ilk + ARALIK_MS[k] <= veriSonu);
  let sonraki = 0;
  const kontrolAl = (upto: number) => {
    while (sonraki < bekleyen.length && ilk + ARALIK_MS[bekleyen[sonraki]] <= upto) { kontrol[bekleyen[sonraki]] = ani(ilk + ARALIK_MS[bekleyen[sonraki]]); sonraki++; }
  };
  for (const e of o) {
    kontrolAl(e.zaman - 1); // olaydan hemen önceki durum
    switch (e.tur) {
      case 'oturum-basladi': if (oturumBasi === null) oturumBasi = e.zaman; break;
      case 'oturum-bitti': if (oturumBasi !== null) { aktifMs += e.zaman - oturumBasi; oturumBasi = null; } break;
      case 'seviye': { const s = sayi(e.bilgi?.seviye); if (s !== undefined) { seviye = s; cizgi.push([e.zaman - ilk, s]); } break; }
      case 'oldur': oldurme++; break;
      case 'oldu': olum++; break;
      case 'coin': coin += sayi(e.bilgi?.miktar) ?? 0; break;
      case 'esya': esya += sayi(e.bilgi?.adet) ?? 1; break;
      case 'harita': { const h = e.bilgi?.harita; if (typeof h === 'string') haritalar.add(h); break; }
      default: break;
    }
  }
  kontrolAl(veriSonu);
  // açık oturum varsa veri sonuna kadar say
  return { botId, ad: o[0].ad, ilk, son: o[o.length - 1].zaman, simdi: ani(veriSonu), kontrol, seviyeCizgisi: cizgi, haritalar: [...haritalar] };
}

const ortalama = (d: number[]) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0);
const medyan = (d: number[]) => { if (!d.length) return 0; const s = [...d].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Botların aynı aralıktaki durumlarını birleştirir. */
export function birlestir(botlar: BotEgrisi[], aralik: Aralik | 'simdi'): Birlesik {
  const satir = botlar.flatMap((b) => { const a = aralik === 'simdi' ? b.simdi : b.kontrol[aralik]; return a ? [{ ad: b.ad, a }] : []; });
  const sv = satir.map((s) => s.a.seviye);
  const topAktif = satir.reduce((t, s) => t + s.a.aktifSaat, 0);
  const topOldur = satir.reduce((t, s) => t + s.a.oldurme, 0), topOlum = satir.reduce((t, s) => t + s.a.olum, 0);
  const sirali = [...satir].sort((x, y) => y.a.seviye - x.a.seviye || x.a.aktifSaat - y.a.aktifSaat);
  return {
    aralik, botSayisi: satir.length, ortSeviye: ortalama(sv), medyanSeviye: medyan(sv),
    enHizli: sirali[0] && { ad: sirali[0].ad, seviye: sirali[0].a.seviye },
    enYavas: sirali.at(-1) && { ad: sirali.at(-1)!.ad, seviye: sirali.at(-1)!.a.seviye },
    oldurmeOlumBasina: topOlum > 0 ? topOldur / topOlum : topOldur,
    coinSaat: topAktif > 0 ? satir.reduce((t, s) => t + s.a.coin, 0) / topAktif : 0,
    esyaSaat: topAktif > 0 ? satir.reduce((t, s) => t + s.a.esya, 0) / topAktif : 0,
    toplamAktifSaat: topAktif,
  };
}

/** Bir botun, ilk anından `gecen` ms sonraki seviyesi. */
export function seviyeAni(b: BotEgrisi, gecen: number): number {
  let s = b.seviyeCizgisi[0][1];
  for (const [t, v] of b.seviyeCizgisi) { if (t <= gecen) s = v; else break; }
  return s;
}

/** Ortalama seviye eğrisi: her `adimMs`'de, o ana kadar gözlenmiş botların ortalama seviyesi. */
export function seviyeEgrisi(botlar: BotEgrisi[], veriSonu: number, adimMs: number, enFazlaMs = ARALIK_MS['24h']): Array<{ gecenMs: number; botSayisi: number; ortSeviye: number }> {
  const sonuc: Array<{ gecenMs: number; botSayisi: number; ortSeviye: number }> = [];
  for (let t = 0; t <= enFazlaMs; t += adimMs) {
    const gorulen = botlar.filter((b) => b.ilk + t <= veriSonu);
    if (!gorulen.length) break;
    sonuc.push({ gecenMs: t, botSayisi: gorulen.length, ortSeviye: ortalama(gorulen.map((b) => seviyeAni(b, t))) });
  }
  return sonuc;
}

export interface EgriRaporu {
  veriBasi: number; veriSonu: number; botlar: BotEgrisi[];
  birlesik: Birlesik[]; seviyeEgrisi: ReturnType<typeof seviyeEgrisi>; adimMs: number;
}

/** Olaylardan ve anlık kayıtlardan bütün raporu hesaplar. Olay yoksa null (rapor UYDURULMAZ). */
export function egriRaporuHesapla(olaylar: Olay[], anlik: AnlikSatir[] = []): EgriRaporu | null {
  if (!olaylar.length) return null;
  const veriBasi = Math.min(...olaylar.map((o) => o.zaman));
  const veriSonu = Math.max(...olaylar.map((o) => o.zaman), ...anlik.map((a) => a.zaman));
  const idler = [...new Set(olaylar.map((o) => o.botId))].sort();
  const botlar = idler.flatMap((id) => { const b = botEgrisiHesapla(id, olaylar, anlik, veriSonu); return b ? [b] : []; });
  const gozlem = veriSonu - veriBasi;
  const adimMs = gozlem >= 6 * 3600000 ? 3600000 : gozlem >= 3600000 ? 600000 : 60000;
  return {
    veriBasi, veriSonu, botlar,
    birlesik: [birlestir(botlar, 'simdi'), ...(['1h', '6h', '24h'] as Aralik[]).map((a) => birlestir(botlar, a))],
    seviyeEgrisi: seviyeEgrisi(botlar, veriSonu, adimMs), adimMs,
  };
}

// ---------------------------------------------------------------- Markdown

const f1 = (n: number) => n.toFixed(1);
const sure = (ms: number) => (ms >= 3600000 ? `${(ms / 3600000).toFixed(1)} sa` : `${Math.round(ms / 60000)} dk`);

export function egriRaporuMarkdown(r: EgriRaporu, tarih: string): string {
  const b = (x: Birlesik) => x.botSayisi
    ? `| ${x.aralik === 'simdi' ? 'Şimdiye kadar' : x.aralik} | ${x.botSayisi} | ${f1(x.ortSeviye)} | ${f1(x.medyanSeviye)} | ${x.enHizli?.ad} (${x.enHizli?.seviye}) | ${x.enYavas?.ad} (${x.enYavas?.seviye}) | ${f1(x.oldurmeOlumBasina)} | ${Math.round(x.coinSaat)} | ${f1(x.esyaSaat)} | ${f1(x.toplamAktifSaat)} |`
    : `| ${x.aralik} | 0 | gözlem bu süreye ulaşmadı | | | | | | | |`;
  const satirlar = [...r.botlar].sort((x, y) => y.simdi.seviye - x.simdi.seviye || x.ad.localeCompare(y.ad));
  return `# Bot öğrenme eğrileri

**Tarih:** ${tarih} — **Gözlem:** ${new Date(r.veriBasi).toLocaleString('tr-TR')} → ${new Date(r.veriSonu).toLocaleString('tr-TR')} (${sure(r.veriSonu - r.veriBasi)}), ${r.botlar.length} bot

Veri kaynağı: gerçek bot olayları (\`donusturulmus/botlar/kayit/olaylar-*.jsonl\`). Gözlem 1/6/24 saate ulaşmadıysa o satır boştur; tahmin yapılmaz.

## Birleşik özet

| Aralık (ilk girişten) | Bot | Ort. seviye | Medyan | En hızlı | En yavaş | Öldürme / ölüm | Coin / saat | Eşya / saat | Aktif saat |
|---|---|---|---|---|---|---|---|---|---|
${r.birlesik.map(b).join('\n')}

## Ortalama seviye eğrisi (her ${sure(r.adimMs)})

| Geçen süre | Gözlenen bot | Ort. seviye |
|---|---|---|
${r.seviyeEgrisi.map((s) => `| ${sure(s.gecenMs)} | ${s.botSayisi} | ${f1(s.ortSeviye)} |`).join('\n')}

## Botlar (şimdiye kadar)

| Bot | Seviye | Öldürme | Ölüm | Coin (kazanılan) | Eşya | Aktif saat | Gezilen harita |
|---|---|---|---|---|---|---|---|
${satirlar.map((x) => `| ${x.ad} | ${x.simdi.seviye} | ${x.simdi.oldurme} | ${x.simdi.olum} | ${x.simdi.coin} | ${x.simdi.esya} | ${f1(x.simdi.aktifSaat)} | ${x.haritalar.join(', ') || '—'} |`).join('\n')}
`;
}

/** Canlı özetin tek satırlık metni ve durum dağılımı. `yasMs`: özetin kaç ms önce yazıldığı. */
export function durumOzeti(d: PanelDurumu, simdi = Date.now()): { bagli: number; toplam: number; dagilim: Record<string, number>; yasMs: number; ortSeviye: number; cpu: number | null } {
  const dagilim: Record<string, number> = {};
  for (const b of d.botlar) dagilim[b.durum] = (dagilim[b.durum] ?? 0) + 1;
  const bagli = d.botlar.filter((b) => !['giris', 'koptu', 'offline'].includes(b.durum)).length;
  const baglilar = d.botlar.filter((b) => !['giris', 'koptu', 'offline'].includes(b.durum));
  return { bagli, toplam: d.botlar.length, dagilim, yasMs: simdi - Date.parse(d.zaman), ortSeviye: ortalama(baglilar.map((b) => b.seviye)), cpu: d.serverCpu };
}
