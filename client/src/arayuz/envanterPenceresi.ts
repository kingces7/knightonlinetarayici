// Envanter penceresi: eşya silme sorusu orijinal 1298 envanterindeki area_samma kutusudur (UIInventory.cpp).
// Bizim envanterin kırmızı "destroy" yuvasına, orijinalde kendi yuvasına göre durduğu yere takılır; resim ve yazı ulusa göredir.
import { UiPencere, karusMu, type Kutu, type Sade } from './orijinal';

export async function envanterPenceresiYukle(): Promise<UiPencere> {
  const [env, asil] = await Promise.all([
    UiPencere.veri('re_el_inventory'),
    UiPencere.veri(karusMu() ? 'usko_ka_inventory_us' : 'usko_el_inventory_us').catch(() => null), // dışa aktarılmamışsa eski kutu kalır
  ]);
  const bizim = env.kok.c!.find((n) => n.id === 'area_samma'), onunki = asil?.kok.c!.find((n) => n.id === 'area_samma');
  if (bizim && onunki) {
    const dx = bizim.k[0] - onunki.k[0], dy = bizim.k[1] - onunki.k[1];
    const k = (a: Kutu): Kutu => [a[0] + dx, a[1] + dy, a[2] + dx, a[3] + dy];
    const tasi = (n: Sade): Sade => ({ ...n, k: k(n.k), tk: n.tk && k(n.tk), c: n.c?.map(tasi) });
    bizim.c = onunki.c!.map(tasi);
    env.dokular = { ...env.dokular, ...asil!.dokular };
  } else if (bizim) bizim.c = bizim.c?.filter((n) => n.id !== 'string_Destroy2'); // "3 gün içinde geri satın alınır" bizde yok
  return UiPencere.kur({ ...env, ad: 're_el_inventory' });
}
