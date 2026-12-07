// Eşyanın alış / satış fiyatı kutusu. Drop Editor ve Traveller (exchange-editor.html) aynısını ve aynı yazma yolunu kullanır:
// /__ganimet/{fiyatlar, fiyat, satis-fiyati} → araclar/oyun/ganimet-duzenle.ts (ITEM_EDITOR_YEDEK, gecmis.jsonl, geri al).
import { el, hataGoster, istekci } from './ortak';

export interface Fiyat { alis: number; satis: number; kural: '' | 'tam' | 'npc' }
export type Alan = 'alis' | 'satis';
const ALAN_ADI: Record<Alan, string> = { alis: 'alış', satis: 'satış' };
export const FIYAT_UYGULA = 'Oyunda yeni fiyat için GM karakterle sohbete +reloaddrops yazın (ya da sunucuyu yeniden başlatın) ve açık oyun sayfasını F5 ile yenileyin.';
const FIYAT_AZAMI = 2_100_000_000;
const istek = istekci('/__ganimet');

/** Fiyat kutusunun bağlı olduğu sayfa ya da pencere. */
export interface FiyatYeri {
  /** sid: değişikliğin yapıldığı canavar (geçmişte görünür); 0 = canavar sayfası değil. */
  d: { sid: number; fiyatlar: Record<number, Fiyat> };
  /** Yazılmış ama kaydedilmemiş fiyatlar (yeniden çizimde korunur). */
  taslak: Record<Alan, Map<number, string>>;
  ad: (no: number) => string;
  /** Kutu çizildi ya da yazıldı: kaydet düğmesinin durumu yenilenir. */
  yazildi: () => void;
  /** Kayıt bitti (ileti boşsa hata oldu): yeniden okuyup çiz. */
  bitti: (mesaj: string) => void;
}

// Satışta 0 yazılamaz: sunucu 0'ı "otomatik" sayar.
export const fiyatGecerli = (yazi: string, alan: Alan) => /^\d+$/.test(yazi) && Number(yazi) <= FIYAT_AZAMI && (alan === 'alis' || Number(yazi) > 0);

export async function fiyatOku(nolar: number[], hedef: Record<number, Fiyat>): Promise<void> {
  // uç nokta tek istekte 500 numara alır
  for (let i = 0; i < nolar.length; i += 500) Object.assign(hedef, await istek<Record<number, Fiyat>>(`fiyatlar?nolar=${nolar.slice(i, i + 500).join(',')}`));
}

/**
 * Alış (NPC'den satın alma) ve satış (NPC'ye satma) fiyatı ayrı ayrı. Fiyat eşyanın geneline aittir; sayfanın listesinden bağımsız kaydedilir.
 * Satış normalde alıştan hesaplanır ("otomatik"); elle yazılırsa sabit kalır. yalnizAlis: zar ödülü tablosunda yalnız alış gösterilir.
 */
export function fiyatCiz(kutu: HTMLElement, no: number, yer: FiyatYeri, yalnizAlis = false): void {
  const f = yer.d.fiyatlar[no];
  if (!f) return kutu.replaceChildren(el('small', {}, '—'));
  const alanKutusu = (alan: Alan, ad: string, not: string, uyari: string) => {
    const girdi = el('input', { className: alan, inputMode: 'numeric', value: yer.taslak[alan].get(no) ?? String(f[alan]), title: `${ad} fiyatı (Coin)`, ariaLabel: `${ad} fiyatı` });
    const dugme = el('button', { className: `ana ${alan}Kaydet` }, `${ad} fiyatını kaydet`);
    const alt = el('div', {}, el('div', { className: 'uyari' }, uyari), dugme);
    const durum = () => {
      // Dokunulmamış değer taslak değildir: ucuz eşyada hesaplanan satış 0'dır (Arrow), 0 ise elle yazılamaz.
      const yazi = girdi.value.trim(), gecerli = yazi === String(f[alan]) || fiyatGecerli(yazi, alan);
      girdi.classList.toggle('gecersiz', !gecerli);
      alt.hidden = gecerli && Number(yazi) === f[alan]; dugme.disabled = !gecerli;
      if (alt.hidden) yer.taslak[alan].delete(no); else yer.taslak[alan].set(no, yazi);
      yer.yazildi();
    };
    girdi.oninput = durum;
    girdi.onkeydown = (o) => { if (o.key === 'Enter' && !alt.hidden && !dugme.disabled) dugme.click(); };
    dugme.onclick = () => void fiyatKaydet(yer, alan, no, Number(girdi.value.trim()), dugme);
    durum();
    return el('div', { className: 'fiyat-alani' }, el('label', {}, el('span', {}, ad), girdi), el('div', {}, el('small', {}, not)), alt);
  };
  const otomatik = el('button', {}, 'Satışı otomatiğe döndür');
  otomatik.onclick = () => void fiyatKaydet(yer, 'satis', no, null, otomatik);
  kutu.replaceChildren(
    alanKutusu('alis', 'Alış', 'NPC’den satın alma', 'Genel fiyattır: bütün mağazalar, otomatik satış ve tamir ücreti de değişir.'),
    ...(yalnizAlis ? [] : [
      alanKutusu('satis', 'Satış', f.kural === 'npc' ? 'sabit (alışla değişmez)' : f.kural === 'tam' ? 'otomatik: alışın tamamı' : 'otomatik: alış ÷ 6',
        'Genel fiyattır: NPC’ye her satışta bu ödenir; premium farkı uygulanmaz.'),
      ...(f.kural === 'npc' ? [otomatik] : [])]));
}

/** Tek fiyatı yazar; sayfadaki fiyatı ve taslağı günceller. yeni = null yalnız satışta: otomatiğe döner. */
export async function fiyatYolla({ d, taslak, ad }: FiyatYeri, alan: Alan, no: number, yeni: number | null): Promise<{ ad: string; uyari?: string }> {
  const f = d.fiyatlar[no];
  const onceki = alan === 'alis' ? f.alis : f.kural === 'npc' ? f.satis : null;
  const r = await istek<{ fiyat: Fiyat; uyari?: string }>(alan === 'alis' ? 'fiyat' : 'satis-fiyati', { sid: d.sid, esya: no, onceki, yeni });
  d.fiyatlar[no] = r.fiyat; taslak[alan].delete(no);
  return { ad: `${ad(no)} ${ALAN_ADI[alan]} fiyatı`, uyari: r.uyari };
}

async function fiyatKaydet(yer: FiyatYeri, alan: Alan, no: number, yeni: number | null, dugme: HTMLButtonElement): Promise<void> {
  dugme.disabled = true; dugme.textContent = 'Kaydediliyor…';
  let sonuc = '';
  try {
    const r = await fiyatYolla(yer, alan, no, yeni);
    sonuc = r.uyari ?? `${r.ad} kaydedildi. ${FIYAT_UYGULA}`;
  } catch (e) { delete yer.d.fiyatlar[no]; hataGoster(e); } // fiyat başka yerde değişmiş olabilir: yeniden okunur
  yer.bitti(sonuc);
}

export type FiyatTaslagi = readonly [Alan, number, string];
/** Bekleyen fiyatlar, yazılacak sırayla: aynı eşyada alış, eldeki sabit satışın altına iniyorsa önce satış (sunucu "satış > alış" hâlini reddeder). */
export function taslakListesi({ d, taslak }: FiyatYeri): FiyatTaslagi[] {
  const oncelik = ([alan, no]: FiyatTaslagi) => { const alis = taslak.alis.get(no), f = d.fiyatlar[no]; return alan === 'satis' && alis !== undefined && f.kural === 'npc' && Number(alis) < f.satis ? 0 : 1; };
  return (['alis', 'satis'] as const).flatMap((alan) => [...taslak[alan]].map(([no, yazi]) => [alan, no, yazi] as const)).filter(([, no]) => d.fiyatlar[no]).sort((a, b) => oncelik(a) - oncelik(b));
}
export const fiyatOnayMetni = ({ d, ad }: FiyatYeri, liste: FiyatTaslagi[]) =>
  `Genel fiyat da değişecek (bütün mağazalar):\n${liste.map(([alan, no, yazi]) => `${ad(no)} ${ALAN_ADI[alan]}: ${d.fiyatlar[no][alan].toLocaleString('tr-TR')} → ${Number(yazi).toLocaleString('tr-TR')}`).join('\n')}\n\nKaydedilsin mi?`;
