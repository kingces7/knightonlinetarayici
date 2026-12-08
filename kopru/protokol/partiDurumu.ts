// Parti durumu (client tarafı): sunucunun WIZ_PARTY paketlerinden üye listesi, lider ve "partideyim" bilgisini tutar. Saf mantık (DOM/three yok), testli.
// Sunucu kuralları (GameServer/PartyHandler.cpp):
//  - Katılan üyeye listedeki HERKES (lider dahil, kendisi dahil) PARTY_INSERT ile gelir; liderin kendi kaydı ise liderin kendisine GELMEZ (yalnız katılanlar bildirilir).
//  - Lider devrinde (PARTY_PROMOTE) yeni lider herkese `konum = 100` ile yeniden bildirilir; eski lider listede kalır.
//  - Üye çıkınca/atılınca PARTY_REMOVE (herkese); iki kişilik partide çıkış ya da liderin ayrılması partiyi dağıtır (PARTY_DELETE).
import type { PartiPaketi, PartiUyesi } from './parti.ts';

export type PartiOlayi =
  | { olay: 'katildi'; ad: string }
  | { olay: 'ayrildi'; ad: string; ben: boolean }
  | { olay: 'dagildi' }
  | { olay: 'liderDegisti'; ad: string; ben: boolean }
  | { olay: 'hata'; metin: string }
  | { olay: 'davet'; kimlik: number; ad: string }
  | { olay: null };

export class PartiDurumu {
  /** Sunucunun bildirdiği üyeler (liderin kendisi bu listede olmayabilir). */
  private uyeler: PartiUyesi[] = [];
  /** Lider devrinde bildirilen lider (yoksa -1: lider ilk bildirilen üyedir ya da, kendimiz listede yoksa, biziz). */
  private liderId = -1;
  /** Davet gönderdik ya da bir partidayız: sonraki davetler PARTY_INSERT, parti sohbeti açık. */
  partide = false;
  private readonly benimId: () => number;
  private readonly benKaydi: () => PartiUyesi;
  /** `benimId`: soket numaramız; `benKaydi`: kendi güncel kaydımız (partiyi kuran lider sunucu listesinde yoktur; lider devrinde sıraya girerken kullanılır). */
  constructor(benimId: () => number, benKaydi: () => PartiUyesi) { this.benimId = benimId; this.benKaydi = benKaydi; }

  temizle(): void { this.uyeler = []; this.liderId = -1; this.partide = false; }
  /** Davet gönderildi: parti sunucuda kurulmuştur (hata gelirse `uygula` geri alır). */
  davetGonderildi(): void { this.partide = true; }

  private kendimizListede(): boolean { return this.uyeler.some((u) => u.id === this.benimId()); }
  /** Kendimiz dahil üye sayısı (liderin kendisi sunucu listesinde olmayabilir). */
  get uyeSayisi(): number { return this.uyeler.length ? this.uyeler.length + (this.kendimizListede() ? 0 : 1) : 0; }

  /**
   * Arayüze verilen liste: lider BAŞTA. `ben` kendi güncel kaydımızdır (liderin kendisi sunucudan gelmediği için eklenir; listede varsa sunucudaki kayıt kullanılır).
   * Lider: devirde bildirilen; yoksa kendimiz listede değilsek (partiyi biz kurduk) biz; kendimiz listedeyse sunucu sırasındaki ilk üye.
   */
  liste(ben: PartiUyesi): PartiUyesi[] {
    if (!this.uyeler.length) return [];
    const hepsi = this.kendimizListede() ? [...this.uyeler] : [...this.uyeler, ben];
    const lider = this.liderId >= 0 ? this.liderId : this.kendimizListede() ? this.uyeler[0].id : ben.id;
    const i = hepsi.findIndex((u) => u.id === lider);
    if (i > 0) hepsi.unshift(...hepsi.splice(i, 1));
    return hepsi;
  }

  /** Liderken öteki üyelerin adları (harita değiştirince yeniden bağlanılır, bunlar tekrar davet edilir); lider değilsek boş. */
  geriCagrilacaklar(ben: PartiUyesi): string[] {
    const l = this.liste(ben);
    return l[0]?.id === ben.id ? l.slice(1).map((u) => u.ad) : [];
  }

  /** Sunucudan gelen parti paketini uygular; yapılan değişikliği (mesaj için) döndürür. */
  uygula(p: PartiPaketi): PartiOlayi {
    const ben = this.benimId();
    switch (p.tur) {
      case 'hata': if (!this.uyeler.length) this.partide = false; return { olay: 'hata', metin: p.metin }; // zaten bir partideysek hata (parti dolu…) partiyi bozmaz
      case 'davet': return { olay: 'davet', kimlik: p.kimlik, ad: p.ad };
      case 'uye': {
        const i = this.uyeler.findIndex((u) => u.id === p.uye.id);
        const yeni = i < 0;
        if (yeni) this.uyeler.push(p.uye); else this.uyeler[i] = { ...this.uyeler[i], ...p.uye };
        this.partide = true;
        if (p.uye.lider) {
          // Sunucu `std::swap(uid[0], uid[yeni lider konumu])` yapar: eski lider, yeni liderin eski yerine geçer. Partiyi kuran liderin kendisi listede yoktu: sıranın başındaydı.
          if (!this.kendimizListede()) this.uyeler.unshift(this.benKaydi());
          const k = this.uyeler.findIndex((u) => u.id === p.uye.id);
          if (k > 0) [this.uyeler[0], this.uyeler[k]] = [this.uyeler[k], this.uyeler[0]];
          this.liderId = p.uye.id; return { olay: 'liderDegisti', ad: p.uye.ad, ben: p.uye.id === ben }; }
        return yeni && p.uye.id !== ben ? { olay: 'katildi', ad: p.uye.ad } : { olay: null };
      }
      case 'cikti': {
        if (p.id === ben) { const ad = this.uyeler.find((u) => u.id === ben)?.ad ?? ''; this.temizle(); return { olay: 'ayrildi', ad, ben: true }; }
        const u = this.uyeler.find((x) => x.id === p.id);
        if (!u) return { olay: null };
        this.uyeler = this.uyeler.filter((x) => x.id !== p.id);
        if (this.liderId === p.id) this.liderId = -1;
        if (this.uyeSayisi < 2) this.temizle(); // lider tarafında kendimiz listede değiliz: sayım kendimiz dahil yapılır (eskiden 3 kişilik partide biri çıkınca liste yanlışlıkla kapanıyordu)
        return { olay: 'ayrildi', ad: u.ad, ben: false };
      }
      case 'dagildi': { const vardi = this.partide || this.uyeler.length > 0; this.temizle(); return vardi ? { olay: 'dagildi' } : { olay: null }; }
      case 'can': { const u = this.uyeler.find((x) => x.id === p.id); if (u) { u.enCokCan = p.enCokCan; u.can = p.can; u.enCokMana = p.enCokMana; u.mana = p.mana; } return { olay: null }; }
      case 'adlaCan': { const u = this.uyeler.find((x) => x.ad === p.ad); if (u) { u.enCokCan = p.enCokCan; u.can = p.can; } return { olay: null }; }
      case 'seviye': { const u = this.uyeler.find((x) => x.id === p.id); if (u) u.seviye = p.seviye; return { olay: null }; }
      case 'sinif': { const u = this.uyeler.find((x) => x.id === p.id); if (u) u.sinif = p.sinif; return { olay: null }; }
      default: return { olay: null };
    }
  }
}
