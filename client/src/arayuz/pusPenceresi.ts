// Power Up Store (orijinal re_powerupstore): kategori sekmeleri, ürün kartları (simge, ad, adet, fiyat, eşya ipucu) ve satın alma onayı.
// Para birimi Knight Cash ya da TL bakiyesi (kullanıcı kararı 2026-12-07). Fiyatı 0 olan ürün satılmaz: "Fiyat yakında". Sepet ve hediye yok.
import { UiPencere } from './orijinal';
import { yatayda } from './bilgiPenceresi';
import { esyaBulSunucu, type EsyaTanimi } from '../oyun/veri';
import type { PusKategorisi, PusUrunu } from '../../../kopru/protokol/pus.ts';

export interface PusVerisi { kategoriler: PusKategorisi[]; urunler: PusUrunu[]; cash: number; tl: number }
export interface PusBaglami {
  veri: () => PusVerisi | undefined;
  satinAl: (kimlik: number) => void;
  ipucu: (el: HTMLElement, e: EsyaTanimi | null) => void;
}

/** Orijinalde 5 sekme var; kategori daha çoksa sekmeler aynı şeride sığacak kadar daraltılır. */
export async function pusPenceresiYukle(kategori: number): Promise<UiPencere> {
  const veri = await UiPencere.veri('re_powerupstore');
  const eski = veri.kok.c!.filter((n) => /^btn_tab\d$/.test(n.id ?? ''));
  const sol = Math.min(...eski.map((n) => n.k[0])), sag = Math.max(...eski.map((n) => n.k[2]));
  const adet = Math.max(eski.length, kategori), gen = (sag - sol) / adet;
  const sekmeler = Array.from({ length: adet }, (_, i) => ({ ...yatayda(eski[0], eski[0].k, sol + i * gen, sol + (i + 1) * gen), id: `btn_tab${i + 1}` }));
  return UiPencere.kur({ ...veri, ad: 're_powerupstore', kok: { ...veri.kok, c: [...veri.kok.c!.filter((n) => !eski.includes(n)), ...sekmeler] } });
}

const ic = (kap: HTMLElement, id: string) => kap.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
const yaz = (el: HTMLElement, metin: string) => { el.querySelector('span')!.textContent = metin; };
const sayi = (n: number) => n.toLocaleString('en-US');
const birim = (u: PusUrunu) => (u.tl ? 'TL' : 'Knight Cash');
const simgeCiz = (el: HTMLElement, e: EsyaTanimi) => Object.assign(el.style, { backgroundImage: e.simge ? `url(${e.simge})` : '', backgroundSize: '142.22% 142.22%', backgroundPosition: '0 0' });

/** Pencereyi bir kez kurar. ciz: her açılışta; yenile: açıkken, bakiye ya da liste değiştiyse. */
export function pusKur(p: UiPencere, b: PusBaglami): { ciz: () => void; yenile: () => void } {
  p.gizleDesen(/^(purchase_list[0-9]|Basket_confirm|shopping_confirm|base_refund|btn_refund|text_basket_total_price|btn_buyall|btn_clearall)$/); // iade yok (sunucuda kapalı)
  const kartlar = [1, 2, 3].flatMap((s) => [1, 2, 3].map((k) => ic(p.bul(`items${s}`)[0], `item${k}`)));
  const fiyatYazilari: HTMLElement[][] = [], yakindalar: HTMLElement[] = [];
  for (const kart of kartlar) {
    const fiyatUstu = ic(kart, 'item_price').style.top, dugme = ic(kart, 'btn_purchase');
    fiyatYazilari.push([...kart.querySelectorAll<HTMLElement>('.ui-yazi')].filter((y) => y.style.top === fiyatUstu)); // fiyat ve etiketi
    ic(kart, 'btn_add_basket').style.display = 'none';
    const yakinda = document.createElement('div'); yakinda.className = 'pus-yakinda'; yakinda.textContent = 'Fiyat yakında';
    Object.assign(yakinda.style, { position: 'absolute', left: dugme.style.left, top: dugme.style.top, width: dugme.style.width, textAlign: 'center', font: '700 12px/22px Verdana, Arial, sans-serif', color: '#c9bc96' });
    kart.appendChild(yakinda); yakindalar.push(yakinda);
    ic(kart, 'item_icon').style.pointerEvents = 'auto';
  }
  const bos = document.createElement('div'); bos.className = 'pus-bos'; bos.textContent = 'Henüz satışta eşya yok.';
  Object.assign(bos.style, { position: 'absolute', left: '31px', top: '420px', width: '660px', textAlign: 'center', font: '700 16px Verdana, Arial, sans-serif', color: '#f2e7c9', pointerEvents: 'none' });
  p.el.appendChild(bos);

  // Onay (orijinal shopping_confirm): adet seçimi ve hediye alanı kullanılmaz (her tıklama 1 alım).
  const onay = p.bul('shopping_confirm')[0];
  onay.style.pointerEvents = 'auto';
  const adetYazisi = onay.querySelectorAll<HTMLElement>('[data-id="shopping_quantity"]');
  const sonraUstu = ic(onay, 'shopping_after').style.top;
  for (const y of onay.querySelectorAll<HTMLElement>(':scope > .ui-yazi')) if (!y.dataset.id && y.style.top !== sonraUstu) y.style.display = 'none'; // "Buying Count" ve hediye yazısı (düğme yazıları kalır)
  for (const el of [adetYazisi[1], ic(onay, 'txt_gift_name'), ic(onay, 'btn_up'), ic(onay, 'btn_down')]) el.style.display = 'none';
  let sorulan: PusUrunu | null = null;
  const bakiye = (u: PusUrunu) => (u.tl ? b.veri()?.tl : b.veri()?.cash) ?? 0;
  const onayKapat = () => { sorulan = null; onay.style.display = 'none'; };
  const onayCiz = () => {
    const u = sorulan!, e = esyaBulSunucu(u.no), kalan = bakiye(u) - u.fiyat;
    simgeCiz(ic(onay, 'shopping_icon'), e);
    yaz(ic(onay, 'shopping_name'), e.ad); yaz(ic(onay, 'shopping_price'), `${sayi(u.fiyat)} ${birim(u)}`); yaz(adetYazisi[0], `Quantity: ${u.adet}`);
    yaz(ic(onay, 'shopping_after'), kalan < 0 ? 'Bakiye yetersiz' : `${sayi(kalan)} ${birim(u)}`);
    ic(onay, 'btn_confirm').style.opacity = kalan < 0 ? '0.4' : '';
  };
  // Kimlikle bağlanır: genel pencere "cancel" düğmelerine pencereyi kapatmayı bağlar, burada onayın kapanmasıyla değiştirilir.
  p.tikla.set('btn_cancel', onayKapat);
  p.tikla.set('btn_confirm', () => { const u = sorulan; if (!u || bakiye(u) < u.fiyat) return; onayKapat(); b.satinAl(u.kimlik); });

  let secili = -1, sayfa = 0, imza = '';
  const veriImzasi = () => { const v = b.veri(); return v ? `${v.cash}|${v.tl}|${v.urunler.length}|${v.kategoriler.length}` : ''; };
  const liste = (): void => {
    const v = b.veri(), kategoriler = v?.kategoriler.filter((k) => k.acik) ?? [];
    imza = veriImzasi();
    p.metin('txt_cash', v ? sayi(v.cash) : '—'); p.metin('txt_tl_balance', v ? sayi(v.tl) : '—');
    if (!kategoriler.some((k) => k.kimlik === secili)) { secili = kategoriler[0]?.kimlik ?? -1; sayfa = 0; }
    for (let i = 0; p.bul(`btn_tab${i + 1}`).length; i++) {
      const id = `btn_tab${i + 1}`, k = kategoriler[i], sekme = p.bul(id)[0];
      sekme.style.display = k ? '' : 'none';
      if (!k) continue;
      yaz(ic(sekme, 'txt'), k.ad); sekme.title = k.ad;
      p.dugmeBasili(id, k.kimlik === secili);
      p.tikla.set(id, () => { secili = k.kimlik; sayfa = 0; onayKapat(); liste(); });
    }
    const urunler = v?.urunler.filter((u) => u.kategori === secili) ?? [];
    const sayfalar = Math.max(1, Math.ceil(urunler.length / kartlar.length)); sayfa = Math.min(sayfa, sayfalar - 1);
    kartlar.forEach((kart, i) => {
      const u = urunler[sayfa * kartlar.length + i], e = u ? esyaBulSunucu(u.no) : null, simge = ic(kart, 'item_icon');
      kart.style.display = u ? '' : 'none';
      b.ipucu(simge, e);
      if (!u || !e) return;
      yaz(ic(kart, 'item_name'), e.ad); yaz(ic(kart, 'item_quantitiy'), String(u.adet));
      simgeCiz(simge, e);
      const satilik = u.fiyat > 0, dugme = ic(kart, 'btn_purchase');
      for (const y of fiyatYazilari[i]) y.style.display = satilik ? 'flex' : 'none';
      if (satilik) yaz(ic(kart, 'item_price'), `${sayi(u.fiyat)} ${u.tl ? 'TL' : 'Cash'}`);
      dugme.style.display = satilik ? '' : 'none'; yakindalar[i].style.display = satilik ? 'none' : '';
      dugme.onclick = () => { sorulan = u; onay.style.display = ''; onayCiz(); };
    });
    bos.style.display = urunler.length ? 'none' : '';
    p.metin('txt_page', `${sayfa + 1} / ${sayfalar}`);
    p.dugmePasif('btn_previous', sayfa <= 0); p.dugmePasif('btn_next', sayfa >= sayfalar - 1);
    p.tikla.set('btn_previous', () => { if (sayfa > 0) { sayfa--; onayKapat(); liste(); } });
    p.tikla.set('btn_next', () => { if (sayfa < sayfalar - 1) { sayfa++; onayKapat(); liste(); } });
    if (sorulan) onayCiz();
  };
  return { ciz: () => { onayKapat(); liste(); }, yenile: () => { if (veriImzasi() !== imza) liste(); } };
}
