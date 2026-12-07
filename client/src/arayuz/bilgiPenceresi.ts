// Information penceresi: orijinalin eski penceresi (el/ka_msgoutput, UIMessageWnd). Orijinalde olmayan "Merchant Chat" ve "Recent Notices"
// sekmeleri bizim eklememiz (kullanıcı kararı): alt şeride sohbet penceresinin (el/ka_chat) orijinal sekme parçalarıyla kurulur.
import { UiPencere, type Kutu, type Sade } from './orijinal';

/** Sağ alttaki kilit topuna ayrılan şerit genişliği. */
const KILIT = 19;

/** Düğümü ve çocuklarını, `eski` kutusu yatayda [x0, x1] aralığına oturacak şekilde taşır/uzatır. */
export function yatayda(n: Sade, eski: Kutu, x0: number, x1: number): Sade {
  const x = (v: number) => x0 + ((v - eski[0]) * (x1 - x0)) / (eski[2] - eski[0]);
  const k = (a: Kutu): Kutu => [x(a[0]), a[1], x(a[2]), a[3]];
  return { ...n, k: k(n.k), tk: n.tk && k(n.tk), c: n.c?.map((c) => yatayda(c, eski, x0, x1)) };
}

export async function bilgiPenceresiYukle(): Promise<UiPencere> {
  const [bilgi, sohbet] = await Promise.all([UiPencere.veri('el_msgoutput_us'), UiPencere.veri('el_chat_us')]);
  const dugme = sohbet.kok.c!.find((n) => n.id === 'btn_normal')!; // 55 px'lik sekme düğmesi (üç durum resmi + yazı)
  const zemin = sohbet.kok.c!.find((n) => n.t === 4 && n.k[0] === dugme.k[0] && n.k[1] > 100)!; // düğmenin altındaki şerit parçası
  const baslik = bilgi.kok.c!.find((n) => n.t === 4 && n.k[1] > 100)!; // "Information" sekmesi
  const sol = baslik.k[2], sag = bilgi.kok.k[2], gen = (sag - sol - KILIT) / 2;
  const sekmeler = [['btn_Merchant', 'Merchant Chat'], ['btn_notice', 'Recent Notices']].map(([id, yazi], i) => {
    const d = yatayda(dugme, dugme.k, sol + i * gen + 2, sol + (i + 1) * gen - 2);
    return { ...d, id, c: d.c!.map((c) => (c.y ? { ...c, y: { ...c.y, s: yazi } } : c)) };
  });
  bilgi.kok.c!.push(...[0, 1].map((i) => yatayda(zemin, zemin.k, sol + i * gen, sol + (i + 1) * gen)), yatayda(zemin, zemin.k, sag - KILIT, sag), ...sekmeler);
  return UiPencere.kur({ ad: 'el_msgoutput_us', dokular: { ...sohbet.dokular, ...bilgi.dokular }, kok: bilgi.kok });
}
