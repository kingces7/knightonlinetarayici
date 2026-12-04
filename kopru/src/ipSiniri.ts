// IP başına eşzamanlı oyun oturumu sınırı (kullanıcı kararı: en çok 2). GameServer bütün oyuncuları köprüden (127.0.0.1) gördüğü için sınır köprüdedir.
import type { IncomingMessage } from 'node:http';

export interface IpSiniriAyari {
  /** Aynı IP'den aynı anda en çok bu kadar /oyun oturumu. */
  azami: number;
  /** Bu bilgisayardan (127.x, ::1) gelenlere de uygulansın; varsayılan muaf (geliştirme: kullanıcı ve ajanlar aynı adresten bağlanır). */
  yerelDahil?: boolean;
  /** Köprü tek bir ters vekilin arkasındaysa: istemci IP'si X-Forwarded-For'un SON girdisidir. Vekil yokken açılırsa istemci IP uydurabilir. */
  vekilGuven?: boolean;
}

export function istemciIp(istek: IncomingMessage, vekilGuven = false): string {
  // Son girdiyi vekilin kendisi ekler; soldakileri istemci istediği gibi yazabilir.
  const iletilen = vekilGuven ? String(istek.headers['x-forwarded-for'] ?? '').split(',').pop()!.trim() : '';
  // shortcut: IPv6 adres adres sayılır; aynı evden farklı adres alınabilirse /64 öbeğine göre say.
  return (iletilen || istek.socket.remoteAddress || '').toLowerCase().replace(/^::ffff:/, '');
}

export class IpSayaci {
  #ayar: IpSiniriAyari;
  #adet = new Map<string, number>();
  constructor(ayar: IpSiniriAyari) { this.#ayar = ayar; }

  /** Yer varsa ayırır ve bırakma işlevini döndürür (yalnız ilk çağrısı etkilidir); sınır doluysa `null`. */
  al(ip: string): (() => void) | null {
    if (!this.#ayar.yerelDahil && (ip === '::1' || ip.startsWith('127.'))) return () => {};
    const n = this.#adet.get(ip) ?? 0;
    if (n >= this.#ayar.azami) return null;
    this.#adet.set(ip, n + 1);
    let birakildi = false;
    return () => {
      if (birakildi) return;
      birakildi = true;
      const kalan = this.#adet.get(ip)! - 1;
      if (kalan > 0) this.#adet.set(ip, kalan); else this.#adet.delete(ip);
    };
  }
}
