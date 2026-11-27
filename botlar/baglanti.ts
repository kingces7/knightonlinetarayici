// Botun oyun sunucusuna (GameServer, TCP 15001) bağlantısı: gerçek bir oyuncu client'ı gibi giriş yapar.
// kopru/src/oyunBaglantisi.ts'ten farkı: süreç çapında `uncaughtException` → `process.exit` kurmaz (50 botluk süreç tek botun hatasıyla kapanmasın),
// gelen paketleri sınırsız biriktirmez (uzun çalışmada bellek büyümesin), her bağlantı kendi hatasını kendisi bildirir.
import net from 'node:net';
import { PaketKanali, type Paket } from '../kopru/protokol/kanal.ts';
import { PaketOkuyucu, PaketYazici } from '../kopru/protokol/ikili.ts';
import { GIRIS_SONUCU, LS, WIZ } from '../kopru/protokol/opcode.ts';
import { benimBilgim, karakterListesi, karakterSecCevabi, oyunGirisCevabi, type BenimBilgim, type KarakterOzeti, type KarakterSecSonucu } from '../kopru/protokol/paketler.ts';
import { YENI_KARAKTER_MESAJLARI, ulusSecIstegi, yeniKarakterIstegi, type YeniKarakter } from '../kopru/protokol/olustur.ts';
import { GIRIS_SUNUCUSU, OYUN_SUNUCUSU, bekle, hataYaz, type Ulus } from './ortak.ts';

/** Giriş sırasında beklenmeyen paketler bu kadarla sınırlı tutulur. */
const KUYRUK_SINIRI = 2000;

export class BotBaglantisi {
  readonly kanal = new PaketKanali();
  readonly ad: string;
  kapandi = false;
  kapanmaNedeni = '';
  /** Oyuna girildikten sonra her paket buraya verilir (kuyruk kullanılmaz). */
  dinleyici: ((p: Paket) => void) | null = null;
  #kuyruk: Paket[] = [];
  #s: net.Socket;
  #baglandi: Promise<void>;

  constructor(ad: string) {
    this.ad = ad;
    this.#s = net.connect(OYUN_SUNUCUSU.port, OYUN_SUNUCUSU.host);
    this.#s.setNoDelay(true);
    this.#baglandi = new Promise<void>((tamam, hata) => {
      this.#s.once('connect', () => tamam());
      this.#s.once('error', (e) => hata(e));
    });
    this.#s.on('data', (d) => {
      let paketler: Paket[];
      try { paketler = this.kanal.al(d); } catch (e) { this.#kapat(`çerçeve hatası: ${(e as Error).message}`); return; }
      for (const p of paketler) {
        if (this.dinleyici) { try { this.dinleyici(p); } catch (e) { hataYaz(`paket:${p.opcode}:${(e as Error).message}`, `[${this.ad}] paket işleme hatası 0x${p.opcode.toString(16)}: ${(e as Error).message}`); } }
        else { this.#kuyruk.push(p); if (this.#kuyruk.length > KUYRUK_SINIRI) this.#kuyruk.shift(); }
      }
    });
    this.#s.on('close', () => this.#kapat(this.kapanmaNedeni || 'sunucu bağlantıyı kapattı'));
    this.#s.on('error', (e) => this.#kapat(`soket hatası: ${e.message}`));
  }

  #kapat(neden: string): void { if (this.kapandi) return; this.kapandi = true; this.kapanmaNedeni = neden; }

  async hazir(ms = 5000): Promise<void> {
    await Promise.race([this.#baglandi, bekle(ms).then(() => { throw new Error(`${this.ad}: bağlantı ${ms} ms'de kurulamadı`); })]);
  }

  gonder(op: number, govde?: Uint8Array): void {
    if (this.kapandi) return;
    this.#s.write(this.kanal.paketYap(op, govde));
  }

  /** Giriş aşamasında belirli bir opcode'u bekler (kuyruktan alır). */
  async al(op: number, ms = 5000): Promise<Paket> {
    const son = Date.now() + ms;
    while (Date.now() < son) {
      const i = this.#kuyruk.findIndex((p) => p.opcode === op);
      if (i >= 0) return this.#kuyruk.splice(i, 1)[0];
      if (this.kapandi) throw new Error(`${this.ad}: bağlantı kapandı (0x${op.toString(16)} beklenirken; ${this.kapanmaNedeni})`);
      await bekle(15);
    }
    throw new Error(`${this.ad}: 0x${op.toString(16)} ${ms} ms içinde gelmedi`);
  }

  /** Kuyruktaki (oyuna girerken gelmiş) paketleri verir ve kuyruğu boşaltır. */
  kuyruguBosalt(): Paket[] { const k = this.#kuyruk; this.#kuyruk = []; return k; }

  kapat(neden = 'istemci kapattı'): void { this.kapanmaNedeni ||= neden; this.#s.destroy(); this.#kapat(neden); }
}

/**
 * Giriş sunucusu (LogInServer, TCP 15100): gerçek client'ın ilk adımı — sürüm → şifreleme (0xF2) → hesap girişi → sunucu listesi.
 * Gerekli: LogInServer girişte `ACCOUNT_PREMIUM_V2` yordamını çağırır ve hesabın ACCOUNT_PREMIUM_DATA satırını açar;
 * bu satır yoksa GameServer karakter seçiminde `LoadPremiumServiceUser` hatası verir ("Cannot Select Character", kod 0).
 * Akış kopru/src/deneme-myko.ts ile aynı (docs/protokol.md §5).
 */
export async function girisSunucusu(hesap: string, sifre: string, ms = 6000): Promise<void> {
  const s = net.connect(GIRIS_SUNUCUSU.port, GIRIS_SUNUCUSU.host);
  const kanal = new PaketKanali();
  const kuyruk: Paket[] = [];
  let hata: Error | null = null;
  s.on('data', (d) => { try { kuyruk.push(...kanal.al(d)); } catch (e) { hata = e as Error; } });
  s.on('error', (e) => { hata = e; });
  const al = async (op: number): Promise<Paket> => {
    const son = Date.now() + ms;
    while (Date.now() < son) {
      const i = kuyruk.findIndex((p) => p.opcode === op);
      if (i >= 0) return kuyruk.splice(i, 1)[0];
      if (hata) throw hata;
      await bekle(15);
    }
    throw new Error(`giriş sunucusu: 0x${op.toString(16)} gelmedi`);
  };
  try {
    await new Promise<void>((tamam, red) => { s.once('connect', () => tamam()); s.once('error', red); });
    s.write(kanal.paketYap(LS.SURUM)); await al(LS.SURUM);
    s.write(kanal.paketYap(LS.SIFRELEME));
    kanal.sifrelemeyiAc(new PaketOkuyucu((await al(LS.SIFRELEME)).govde).u64());
    s.write(kanal.paketYap(LS.GIRIS, new PaketYazici().yazi(hesap).yazi(sifre).baytlar()));
    const g = new PaketOkuyucu((await al(LS.GIRIS)).govde); g.u16();
    const sonuc = g.u8();
    if (sonuc !== GIRIS_SONUCU.BASARILI) throw new Error(`giriş sunucusu hesabı reddetti (kod ${sonuc})`);
    s.write(kanal.paketYap(LS.SUNUCU_LISTESI, new PaketYazici().u16(1).baytlar())); await al(LS.SUNUCU_LISTESI);
  } finally { s.destroy(); }
}

/** Sürüm denetimi + hesap girişi. Dönen ulus 0 ise hesapta henüz ulus seçilmemiştir. */
export async function hesapGirisi(b: BotBaglantisi, hesap: string, sifre: string): Promise<0 | 1 | 2> {
  await b.hazir();
  b.gonder(WIZ.SURUM_KONTROL); await b.al(WIZ.SURUM_KONTROL);
  b.gonder(WIZ.GIRIS, new PaketYazici().yazi(hesap).yazi(sifre).baytlar());
  const g = oyunGirisCevabi((await b.al(WIZ.GIRIS)).govde);
  if (!g.basarili || g.ulus === -1) throw new Error(`${b.ad}: hesap girişi reddedildi`);
  return g.ulus;
}

export async function ulusSec(b: BotBaglantisi, ulus: Ulus): Promise<void> {
  b.gonder(WIZ.ULUS_SEC, ulusSecIstegi(ulus));
  const c = (await b.al(WIZ.ULUS_SEC)).govde[0];
  if (c !== ulus) throw new Error(`${b.ad}: ulus seçimi cevabı ${c} (beklenen ${ulus})`);
}

export async function karakterleriListele(b: BotBaglantisi): Promise<KarakterOzeti[]> {
  b.gonder(WIZ.TUM_KARAKTER_BILGISI, new PaketYazici().u8(1).baytlar());
  return karakterListesi((await b.al(WIZ.TUM_KARAKTER_BILGISI)).govde).yuvalar;
}

/** Yeni karakter (WIZ_NEW_CHAR): 0 başarılı, diğerleri YENI_KARAKTER_MESAJLARI. */
export async function karakterOlustur(b: BotBaglantisi, k: YeniKarakter): Promise<{ kod: number; mesaj: string }> {
  b.gonder(WIZ.YENI_KARAKTER, yeniKarakterIstegi(k));
  const kod = (await b.al(WIZ.YENI_KARAKTER, 8000)).govde[0];
  return { kod, mesaj: kod === 0 ? 'tamam' : (YENI_KARAKTER_MESAJLARI[kod] ?? `kod ${kod}`) };
}

/** Karakter seç → oyuna gir (client'ın sırası: SEL_CHAR → GAMESTART 1 → MYINFO … → GAMESTART 2). */
export async function oyunaGir(b: BotBaglantisi, hesap: string, karakter: string): Promise<{ benim: BenimBilgim; sec: KarakterSecSonucu }> {
  b.gonder(WIZ.KARAKTER_SEC, new PaketYazici().yazi(hesap).yazi(karakter).u8(1).baytlar());
  const sec = karakterSecCevabi((await b.al(WIZ.KARAKTER_SEC)).govde);
  if (!sec.basarili) throw new Error(`${b.ad}: karakter seçilemedi (kod ${sec.kod})`);
  b.gonder(WIZ.OYUN_BASLAT, new PaketYazici().u8(1).yazi(karakter, false).baytlar());
  const benim = benimBilgim((await b.al(WIZ.BENIM_BILGIM, 8000)).govde);
  await b.al(WIZ.OYUN_BASLAT, 8000);
  b.gonder(WIZ.OYUN_BASLAT, new PaketYazici().u8(2).yazi(karakter, false).baytlar());
  return { benim, sec };
}
