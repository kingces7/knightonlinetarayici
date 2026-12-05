// Exchange Editor sayfası (/exchange-editor.html): "Traveller" NPC'sinin "şunu getir → şunu al" listesi.
// Sunucu tarafı: client/vite.degisim.ts + araclar/oyun/degisim-duzenle.ts. Ortak parçalar: ../ganimet/ortak.ts
import { aramaAlani, bul, el, esyaSatiri, hataGoster, ipucuGizle, ipucuVerisiYukle, istekci, kaydetDugmesiKur, pencereAc, pencereKapat, type Esya } from '../ganimet/ortak';

interface DegisimEsyasi extends Esya { yigin: boolean }
interface Degisim { istenen: number; istenenAdet: number; verilen: number; verilenAdet: number }
/** no = 0: henüz kaydedilmemiş yeni satır. kayitli: veritabanındaki hâl. */
interface Satir { no: number; kayitli: Degisim | null; taslak: Degisim }

const ENVANTER = 28, ADET_AZAMI = 9999; // sunucu tarafı aynı sınırları denetler
const UYGULA = 'Kaydedildi. Oyunda geçerli olması için GM karakterle sohbete +reloaddrops yazın (ya da sunucuyu yeniden başlatın).';
const istek = istekci('/__degisim');
const esyalar: Record<number, DegisimEsyasi> = {};
let satirlar: Satir[] = [];
let mesaj = '';

const degisti = (s: Satir) => !s.kayitli || JSON.stringify(s.taslak) !== JSON.stringify(s.kayitli);
window.addEventListener('beforeunload', (e) => { if (satirlar.some(degisti)) e.preventDefault(); });

const azamiAdet = (no: number) => (esyalar[no] && !esyalar[no].yigin ? ENVANTER : ADET_AZAMI);
const gecerli = (d: Degisim) => ([[d.istenen, d.istenenAdet], [d.verilen, d.verilenAdet]] as const).every(([no, n]) => no > 0 && Number.isInteger(n) && n >= 1 && n <= azamiAdet(no)) && d.istenen !== d.verilen;

/** Başlıktaki düğme: bekleyen bütün satırlar; biri eksik ya da hatalıysa hiçbiri yazılmaz. */
const baslikGuncelle = kaydetDugmesiKur(() => satirlar.some(degisti), async () => {
  const bekleyen = satirlar.filter(degisti);
  if (!bekleyen.every((s) => gecerli(s.taslak))) return alert('Eksik ya da hatalı satır var: düzeltin ya da o satırda "Vazgeç" deyin. Hiçbir şey kaydedilmedi.');
  await kaydet(...bekleyen.map((s) => ({ s, yeni: s.taslak })));
});

async function yukle(): Promise<void> {
  const y = await istek<{ kayitlar: (Degisim & { no: number })[]; esyalar: Record<number, DegisimEsyasi> }>('liste');
  Object.assign(esyalar, y.esyalar);
  // kaydedilmemiş taslaklar korunur
  const taslaklar = satirlar.filter(degisti);
  satirlar = y.kayitlar.map(({ no, ...d }) => ({ no, kayitli: d, taslak: { ...(taslaklar.find((t) => t.no === no)?.taslak ?? d) } }));
  satirlar.push(...taslaklar.filter((t) => !t.no));
  ciz();
}

function esyaSec(secildi: (e: DegisimEsyasi) => void): void {
  const a = aramaAlani<DegisimEsyasi>((sorgu) => istek(`esya-ara?${sorgu}`), () => { /* ad yalnız seçilince saklanır */ }, (e) => { esyalar[e.no] = e; pencereKapat(); secildi(e); });
  pencereAc('Eşya seç', ...a.kutular);
  a.odak();
}

/** Bir tarafın iki hücresi: eşya (seç/değiştir) ve adet. */
function taraf(s: Satir, ad: 'istenen' | 'verilen', dugmeDurumu: () => void): HTMLElement[] {
  const adetAdi = `${ad}Adet` as const, no = s.taslak[ad];
  const adet = el('input', { className: 'kisa', type: 'number', min: '1', max: String(azamiAdet(no)), value: String(s.taslak[adetAdi]) });
  const isaretle = () => adet.classList.toggle('hatali', !(Number.isInteger(s.taslak[adetAdi]) && s.taslak[adetAdi] >= 1 && s.taslak[adetAdi] <= azamiAdet(no)));
  adet.oninput = () => { s.taslak[adetAdi] = Number(adet.value); isaretle(); dugmeDurumu(); };
  isaretle();
  const sec = el('button', { onclick: () => esyaSec((e) => { s.taslak[ad] = e.no; if (!e.yigin) s.taslak[adetAdi] = Math.min(s.taslak[adetAdi], ENVANTER); ciz(); }) }, no ? 'Değiştir' : 'Eşya seç');
  return [
    el('td', {}, no ? esyaSatiri(esyalar[no], no) : '', el('div', { className: 'dugmeler' }, sec)),
    el('td', {}, '× ', adet, no && esyalar[no] && !esyalar[no].yigin ? el('div', { className: 'kucuk' }, `yığılmaz (en çok ${ENVANTER})`) : null),
  ];
}

function satirCiz(s: Satir): HTMLElement {
  const kaydetDugmesi = el('button', { className: 'ana kaydet', onclick: () => void kaydet({ s, yeni: s.taslak }) }, 'Kaydet');
  const vazgec = el('button', { onclick: () => { if (s.kayitli) s.taslak = { ...s.kayitli }; else satirlar = satirlar.filter((x) => x !== s); ciz(); } }, 'Vazgeç');
  const dugmeDurumu = () => { kaydetDugmesi.disabled = !degisti(s) || !gecerli(s.taslak); vazgec.disabled = !degisti(s); baslikGuncelle(); };
  const sil = el('button', { className: 'tehlike', disabled: !s.no, onclick: () => { if (confirm('Bu değişim silinsin mi? (Geçmişten geri alınabilir.)')) void kaydet({ s, yeni: null }); } }, 'Sil');
  const tr = el('tr', {},
    ...taraf(s, 'istenen', dugmeDurumu),
    el('td', { className: 'ok' }, '→'),
    ...taraf(s, 'verilen', dugmeDurumu),
    el('td', {}, el('div', { className: 'dugmeler' }, kaydetDugmesi, vazgec, sil),
      s.taslak.istenen && s.taslak.istenen === s.taslak.verilen ? el('div', { className: 'uyari' }, 'İstenen ve verilen aynı eşya olamaz') : null));
  dugmeDurumu();
  return tr;
}

function ciz(): void {
  ipucuGizle();
  bul('detay').replaceChildren(el('div', {},
    el('p', {}, 'Moradon’daki “Traveller” oyuncudan soldaki eşyayı alır, karşılığında sağdakini verir. Her değişim kesindir (%100).'),
    mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
    el('table', {}, el('tr', {}, el('th', {}, 'Oyuncudan istenen'), el('th', {}, 'Adet'), el('th', {}), el('th', {}, 'Karşılığında verilen'), el('th', {}, 'Adet'), el('th', {})), ...satirlar.map(satirCiz)),
    satirlar.length ? null : el('p', { className: 'kucuk' }, 'Henüz değişim yok.'),
    el('div', { className: 'dugmeler' }, el('button', { id: 'yeni', onclick: () => { mesaj = ''; satirlar.push({ no: 0, kayitli: null, taslak: { istenen: 0, istenenAdet: 1, verilen: 0, verilenAdet: 1 } }); ciz(); } }, '+ Yeni değişim')),
  ));
  baslikGuncelle();
}

/** Satırları sırayla yazar (yeni = null: siler). Hata olursa durur; yazılmayanlar taslakta kalır. */
async function kaydet(...yazilacak: { s: Satir; yeni: Degisim | null }[]): Promise<void> {
  const uyarilar = new Set<string>();
  let yazilan = 0;
  for (const { s, yeni } of yazilacak) {
    try {
      const { uyari } = await istek<{ uyari?: string }>('kaydet', { no: s.no, onceki: s.kayitli, yeni });
      if (uyari) uyarilar.add(uyari);
    } catch (e) { hataGoster(e); break; }
    satirlar = satirlar.filter((x) => x !== s); // veritabanındaki hâli yeniden okunur
    yazilan++;
  }
  if (!yazilan) return;
  mesaj = [...uyarilar, UYGULA].join(' ');
  try { await yukle(); } catch (e) { hataGoster(e); }
}

async function gecmisPenceresi(): Promise<void> {
  let kayitlar: { no: string; zaman: string; kayitNo: number; geriAlma: boolean; once: string; sonra: string; bozuk?: number }[];
  try { kayitlar = await istek('gecmis'); } catch (e) { return hataGoster(e); }
  pencereAc('Değişiklik geçmişi (en yeni üstte)', el('div', { className: 'sonuclar' }, ...(kayitlar.length ? kayitlar.map((k) => k.bozuk ? el('div', { className: 'uyari' }, `Geçmiş dosyasında ${k.bozuk} satır okunamadı; atlandı.`) : el('div', { className: 'satir' },
    el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.kayitNo} numaralı değişim${k.geriAlma ? ' (geri alma)' : ''} `,
      el('button', { onclick: async () => {
        try { await istek('geri-al', { no: k.no }); mesaj = 'Geri alındı.'; await yukle(); await gecmisPenceresi(); } catch (e) { hataGoster(e); }
      } }, 'Geri al')),
    el('small', {}, `Önce: ${k.once}`), el('br'), el('small', {}, `Sonra: ${k.sonra}`))) : [el('small', {}, 'Henüz değişiklik yok.')])));
}

void ipucuVerisiYukle();
bul('gecmisDugme').onclick = () => void gecmisPenceresi();
yukle().catch((e) => { bul('detay').textContent = `Liste alınamadı: ${(e as Error).message}`; });
