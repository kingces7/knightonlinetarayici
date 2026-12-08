// Arka plandaki sekme: karakteri yerel otopilot süreci (kopru/src/otopilot.ts) botlar gibi oynatır; sekme öne gelince elle devam edilir.
// Bu sekme yalnız paket taşır: sunucu bağlantısı, şifreleme ve paket sırası burada kalır; hesap adı ve şifre dışarı çıkmaz.
import { WIZ } from '../../../kopru/protokol/opcode.ts';
import type { Paket } from '../../../kopru/protokol/kanal.ts';
import { otopilotGonderebilir, type DevirDurumu, type OtopilotGeri, type OtopilotIletisi } from '../../../kopru/protokol/otopilot.ts';
import type { SunucuOturumu } from '../ag/sunucu';

/** Yalnız kullanıcının kendi hesapları. */
const HESAPLAR = ['admin', 'admin2', 'batu', 'batu2'];
/** Yalnız otomatik testler için: localStorage `ke_otopilot_test` = '1' her hesapta açar. */
export const otopilotAcikMi = (hesap: string): boolean => HESAPLAR.includes(hesap.toLowerCase()) || localStorage.getItem('ke_otopilot_test') === '1';

/** Otopilot sürerken sekmenin kendi paketlerinden yalnız bunlar gider (görüntü verisi ve sunucunun başlattığı harita geçişi). */
const SEKME_GONDERIR = new Set<number>([WIZ.BOLGE_DEGISIMI, WIZ.NPC_LISTESI, WIZ.KULLANICI_LISTESI]);

export interface OtopilotKancalari {
  /** Devredilecek durum; null: şimdi devredilemez (pazar, takas, giriş ekranı). */
  anlik(): DevirDurumu | null;
  /** Devirden hemen önce: sekme kendi yürüyüşünü ve saldırısını bırakır. */
  birak(): void;
  /** Otopilotun bildirdiği konum, çanta, Coin, dayanım. */
  uygula(d: OtopilotGeri): void;
  /** Karakter yeniden elde: hareket bildirimi yeni konumdan başlar. */
  geriAlindi(): void;
  mesaj(m: string): void;
}

export class Otopilot {
  etkin = false;
  readonly #ws: WebSocket;
  readonly #k: OtopilotKancalari;
  readonly #giris: string;
  #bekleyen: Uint8Array[] = []; // bağlantı açılmadan gelen oyun paketleri
  #acildi = false;
  #kapandi = false;
  #baslik = '';
  #sureAsimi = 0;

  /** `s.gonder` ve `s.kapat` sarılır: otopilot sürerken sekme susar, oturum kapanınca otopilot da kapanır. */
  constructor(s: SunucuOturumu, k: OtopilotKancalari, adres = 'ws://127.0.0.1:8083') {
    this.#k = k;
    const gonder = s.gonder, kapat = s.kapat;
    s.gonder = (op, govde) => { if (!this.etkin || SEKME_GONDERIR.has(op)) gonder(op, govde); };
    s.kapat = () => { this.kapat(); return kapat(); };
    this.#giris = JSON.stringify({ tur: 'giris', benim: s.benim, bolge: s.bolge }, (_, v: unknown) => (typeof v === 'bigint' ? String(v) : v));
    const ws = this.#ws = new WebSocket(adres);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      this.#acildi = true;
      ws.send(this.#giris);
      for (const v of this.#bekleyen.splice(0)) ws.send(v);
      setTimeout(this.#gorunurluk, 3000); // arka planda açılan sekme (harita geçişi): dünya paketleri otursun
    };
    ws.onmessage = (e: MessageEvent<ArrayBuffer | string>) => {
      if (typeof e.data !== 'string') {
        const v = new Uint8Array(e.data), govde = v.slice(1);
        if (this.etkin && otopilotGonderebilir(v[0], govde)) gonder(v[0], govde);
        return;
      }
      const m = JSON.parse(e.data) as OtopilotIletisi;
      if (m.tur === 'hata') { k.mesaj(m.metin); this.kapat(); }
      else if (this.etkin) { k.uygula(m); if (m.son) this.#geriAl(); }
    };
    ws.onclose = () => {
      if (this.#kapandi) return;
      this.#bekleyen = [];
      k.mesaj(this.#acildi ? 'Otopilot kapandı; arka planda otomatik oynama yok.' : 'Otopilot çalışmıyor; arka planda otomatik oynama yok.');
      this.#geriAl();
    };
    document.addEventListener('visibilitychange', this.#gorunurluk);
  }

  /** Sunucudan gelen her oyun paketi otopilota da yollanır (görünürken yalnız izler). */
  paket(p: Paket): void {
    const v = new Uint8Array(p.govde.length + 1); v[0] = p.opcode; v.set(p.govde, 1);
    if (this.#ws.readyState === WebSocket.OPEN) this.#ws.send(v);
    else if (this.#ws.readyState === WebSocket.CONNECTING) this.#bekleyen.push(v);
  }

  kapat(): void {
    if (this.#kapandi) return;
    this.#kapandi = true;
    document.removeEventListener('visibilitychange', this.#gorunurluk);
    clearTimeout(this.#sureAsimi);
    if (this.etkin) { this.etkin = false; document.title = this.#baslik; }
    this.#ws.close();
  }

  readonly #gorunurluk = (): void => {
    if (this.#kapandi || this.#ws.readyState !== WebSocket.OPEN) return;
    clearTimeout(this.#sureAsimi);
    if (document.visibilityState === 'hidden') {
      if (this.etkin) return;
      const anlik = this.#k.anlik();
      if (!anlik) { this.#sureAsimi = window.setTimeout(this.#gorunurluk, 3000); return; } // yükleme ekranı, pazar, takas: sonra yeniden bakılır
      this.#k.birak();
      this.etkin = true;
      this.#baslik = document.title; document.title = `${this.#baslik} (otomatik)`;
      this.#ws.send(JSON.stringify({ tur: 'devral', anlik }));
    } else if (this.etkin) {
      this.#ws.send(JSON.stringify({ tur: 'dur' })); // son durum gelince geri alınır
      this.#sureAsimi = window.setTimeout(() => this.#geriAl(), 1500); // cevap gelmezse yine de oyuncuya ver
    }
  };

  #geriAl(): void {
    if (!this.etkin) return;
    clearTimeout(this.#sureAsimi);
    this.etkin = false;
    document.title = this.#baslik;
    this.#k.geriAlindi();
    this.#gorunurluk(); // cevap beklerken sekme yeniden arkaya geçtiyse devam
  }
}
