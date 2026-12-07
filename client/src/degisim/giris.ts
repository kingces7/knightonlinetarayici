// "Traveller" editörü (/exchange-editor.html; eski adı Exchange Editor): Traveller NPC'sinin "şunu getir → şunu al" listesi ve eşya fiyatları.
// Liste: client/vite.degisim.ts + araclar/oyun/degisim-duzenle.ts. Fiyat: ../ganimet/fiyat.ts (Drop Editor ile aynı yol). Ortak parçalar: ../ganimet/ortak.ts
import { aramaAlani, bul, el, esyaSatiri, hataGoster, ipucuGizle, ipucuVerisiYukle, istekci, kaydetDugmesiKur, pencereAc, pencereKapat, type Esya } from '../ganimet/ortak';
import { FIYAT_UYGULA, fiyatCiz, fiyatGecerli, fiyatOku, fiyatOnayMetni, fiyatYolla, taslakListesi, type Alan, type Fiyat, type FiyatYeri } from '../ganimet/fiyat';
import { esyaFiyatiAyarla, esyaSatisAyarla } from '../oyun/veri';

interface DegisimEsyasi extends Esya { yigin: boolean }
interface Degisim { istenen: number; istenenAdet: number; verilen: number; verilenAdet: number }
/** no = 0: henüz kaydedilmemiş yeni satır. kayitli: veritabanındaki hâl. */
interface Satir { no: number; kayitli: Degisim | null; taslak: Degisim }

const ENVANTER = 28, ADET_AZAMI = 9999; // sunucu tarafı aynı sınırları denetler
const UYGULA = 'Kaydedildi. Oyunda geçerli olması için GM karakterle sohbete +reloaddrops yazın (ya da sunucuyu yeniden başlatın).';
const istek = istekci('/__degisim'), fiyatIstegi = istekci('/__ganimet');
const esyalar: Record<number, DegisimEsyasi> = {};
let satirlar: Satir[] = [];
let mesaj = '';

const degisti = (s: Satir) => !s.kayitli || JSON.stringify(s.taslak) !== JSON.stringify(s.kayitli);

// ---- Fiyat: eşyanın geneline aittir, listeden bağımsız kaydedilir ----
const fiyatTaslak: Record<Alan, Map<number, string>> = { alis: new Map(), satis: new Map() };
let toplamlar: (() => void)[] = []; // satırlardaki "adet × fiyat" yazıları
const yer: FiyatYeri = {
  d: { sid: 0, fiyatlar: {} }, taslak: fiyatTaslak, ad: (no) => esyalar[no]?.ad ?? String(no),
  yazildi: () => baslikGuncelle(), bitti: (m) => { if (m) mesaj = m; void yenidenCiz(); },
};
const sayfadakiler = () => [...new Set(satirlar.flatMap((s) => [s.taslak.istenen, s.taslak.verilen]).filter(Boolean))];
/** Sayfadaki eşyaların eksik fiyatlarını okur (okunamazsa liste fiyatsız kalır) ve çizer. */
async function yenidenCiz(): Promise<void> {
  const eksik = sayfadakiler().filter((no) => !yer.d.fiyatlar[no]);
  if (eksik.length) try { await fiyatOku(eksik, yer.d.fiyatlar); } catch (e) { hataGoster(e); }
  ciz();
}
/** adet × fiyat. Yazılmış ama kaydedilmemiş fiyat da hesaba girer (otomatik satış yeni alıştan). */
function toplamYazisi(no: number, adet: number): string[] {
  const f = yer.d.fiyatlar[no];
  if (!f || !Number.isInteger(adet) || adet < 1) return [];
  const yazilan = (alan: Alan) => { const t = fiyatTaslak[alan].get(no); return t !== undefined && fiyatGecerli(t, alan) ? Number(t) : null; };
  const alis = yazilan('alis') ?? f.alis;
  const satis = yazilan('satis') ?? (f.kural === 'npc' || yazilan('alis') === null ? f.satis : f.kural === 'tam' ? alis : Math.floor(alis / 6));
  const coin = (n: number) => (n * adet).toLocaleString('tr-TR');
  return [`Toplam alış: ${coin(alis)}`, `Toplam satış: ${coin(satis)}`, ...(yazilan('alis') !== null || yazilan('satis') !== null ? ['(fiyat kaydedilmedi)'] : [])];
}
const bekliyor = () => satirlar.some(degisti) || fiyatTaslak.alis.size + fiyatTaslak.satis.size > 0;
window.addEventListener('beforeunload', (e) => { if (bekliyor()) e.preventDefault(); });

const azamiAdet = (no: number) => (esyalar[no] && !esyalar[no].yigin ? ENVANTER : ADET_AZAMI);
const gecerli = (d: Degisim) => ([[d.istenen, d.istenenAdet], [d.verilen, d.verilenAdet]] as const).every(([no, n]) => no > 0 && Number.isInteger(n) && n >= 1 && n <= azamiAdet(no)) && d.istenen !== d.verilen;

/** Başlıktaki düğme: bekleyen bütün satırlar ve fiyatlar; biri eksik ya da hatalıysa hiçbiri yazılmaz. */
const baslikGuncelle: () => void = kaydetDugmesiKur(bekliyor, async () => {
  const bekleyen = satirlar.filter(degisti), fiyatlar = taslakListesi(yer);
  if (!bekleyen.every((s) => gecerli(s.taslak))) return alert('Eksik ya da hatalı satır var: düzeltin ya da o satırda "Vazgeç" deyin. Hiçbir şey kaydedilmedi.');
  if (fiyatlar.some(([alan, , yazi]) => !fiyatGecerli(yazi, alan))) return alert('Önce kırmızı fiyat alanlarını düzeltin. Hiçbir şey kaydedilmedi.');
  if (fiyatlar.length && !confirm(fiyatOnayMetni(yer, fiyatlar))) return;
  const notlar = new Set<string>(), yazilan: string[] = [];
  try {
    for (const [alan, no, yazi] of fiyatlar) { const r = await fiyatYolla(yer, alan, no, Number(yazi)); yazilan.push(r.ad); if (r.uyari) notlar.add(r.uyari); }
  } catch (e) { hataGoster(e); for (const [, no] of fiyatlar) delete yer.d.fiyatlar[no]; return yenidenCiz(); }
  if (yazilan.length) notlar.add(`${yazilan.join(', ')} kaydedildi. ${FIYAT_UYGULA}`);
  mesaj = '';
  if (bekleyen.length) await kaydet(...bekleyen.map((s) => ({ s, yeni: s.taslak })));
  mesaj = [...notlar, mesaj].filter(Boolean).join(' ');
  ciz();
});

async function yukle(): Promise<void> {
  const y = await istek<{ kayitlar: (Degisim & { no: number })[]; esyalar: Record<number, DegisimEsyasi> }>('liste');
  Object.assign(esyalar, y.esyalar);
  // kaydedilmemiş taslaklar korunur
  const taslaklar = satirlar.filter(degisti);
  satirlar = y.kayitlar.map(({ no, ...d }) => ({ no, kayitli: d, taslak: { ...(taslaklar.find((t) => t.no === no)?.taslak ?? d) } }));
  satirlar.push(...taslaklar.filter((t) => !t.no));
  await yenidenCiz();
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
  const sec = el('button', { onclick: () => esyaSec((e) => { s.taslak[ad] = e.no; if (!e.yigin) s.taslak[adetAdi] = Math.min(s.taslak[adetAdi], ENVANTER); void yenidenCiz(); }) }, no ? 'Değiştir' : 'Eşya seç');
  const fiyat = no ? el('div', { className: 'fiyat' }) : null, toplam = el('div', { className: `toplam ${ad}` });
  if (fiyat) { fiyat.dataset.no = String(no); fiyatCiz(fiyat, no, yer); }
  const toplamYaz = () => toplam.replaceChildren(...toplamYazisi(no, s.taslak[adetAdi]).map((y) => el('div', {}, y)));
  toplamlar.push(toplamYaz); toplamYaz();
  return [
    el('td', {}, no ? esyaSatiri(esyalar[no], no) : '', el('div', { className: 'dugmeler' }, sec), fiyat),
    el('td', {}, '× ', adet, no && esyalar[no] && !esyalar[no].yigin ? el('div', { className: 'kucuk' }, `yığılmaz (en çok ${ENVANTER})`) : null, toplam),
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
  const sayfada = sayfadakiler();
  for (const m of Object.values(fiyatTaslak)) for (const no of m.keys()) if (!sayfada.includes(no)) m.delete(no); // ekranda olmayan fiyat yazılmasın
  for (const no of sayfada) { const f = yer.d.fiyatlar[no]; if (f) { esyaFiyatiAyarla(no, f.alis); esyaSatisAyarla(no, f.kural === 'npc' ? f.satis : null); } } // ipucundaki fiyat
  toplamlar = [];
  bul('detay').replaceChildren(el('div', {},
    el('p', {}, 'Moradon’daki “Traveller” oyuncudan soldaki eşyayı alır, karşılığında sağdakini verir. Her değişim kesindir (%100).'),
    el('p', { className: 'kucuk' }, 'Eşyanın altından alış ve satış fiyatını değiştirebilirsiniz (genel fiyattır, bütün mağazaları etkiler). Adedin altındaki toplam = adet × fiyat (Coin).'),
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
  // Fiyat kayıtları Drop Editor ile ortak geçmiştedir (oradan yapılanlar da görünür).
  let fiyatKayitlari: { no: string; zaman: string; tur: string; esyaAdi?: string; geriAlma: boolean; once: string; sonra: string }[] = [];
  try { fiyatKayitlari = (await fiyatIstegi<typeof fiyatKayitlari>('gecmis')).filter((k) => k.tur === 'fiyat' || k.tur === 'satis'); } catch (e) { hataGoster(e); }
  const fiyatSatiri = (k: (typeof fiyatKayitlari)[number]) => el('div', { className: 'satir fiyat-kaydi' },
    el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.esyaAdi}${k.geriAlma ? ' (geri alma)' : ''} `,
      el('button', { onclick: async () => {
        try {
          const r = await fiyatIstegi<{ uyari?: string }>('geri-al', { no: k.no });
          mesaj = `Geri alındı. ${r.uyari ?? FIYAT_UYGULA}`;
          yer.d.fiyatlar = {}; await yenidenCiz(); await gecmisPenceresi();
        } catch (e) { hataGoster(e); }
      } }, 'Geri al')),
    el('small', {}, `Önce: ${k.once} · Sonra: ${k.sonra}`));
  pencereAc('Değişiklik geçmişi (en yeni üstte)', el('strong', {}, 'Değişim listesi'), el('div', { className: 'sonuclar yarim' }, ...(kayitlar.length ? kayitlar.map((k) => k.bozuk ? el('div', { className: 'uyari' }, `Geçmiş dosyasında ${k.bozuk} satır okunamadı; atlandı.`) : el('div', { className: 'satir' },
    el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.kayitNo} numaralı değişim${k.geriAlma ? ' (geri alma)' : ''} `,
      el('button', { onclick: async () => {
        try { await istek('geri-al', { no: k.no }); mesaj = 'Geri alındı.'; await yukle(); await gecmisPenceresi(); } catch (e) { hataGoster(e); }
      } }, 'Geri al')),
    el('small', {}, `Önce: ${k.once}`), el('br'), el('small', {}, `Sonra: ${k.sonra}`))) : [el('small', {}, 'Henüz değişiklik yok.')])),
    el('strong', {}, 'Eşya fiyatları'),
    el('div', { className: 'sonuclar yarim' }, ...(fiyatKayitlari.length ? fiyatKayitlari.map(fiyatSatiri) : [el('small', {}, 'Henüz fiyat değişikliği yok.')])));
}

// Yazılan fiyat aynı eşyanın öbür satırlarına da yansır; fiyat ya da adet yazılınca toplamlar yenilenir.
bul('detay').addEventListener('input', (o) => {
  const kutu = (o.target as Element).closest<HTMLElement>('.fiyat');
  if (kutu) for (const k of bul('detay').querySelectorAll<HTMLElement>(`.fiyat[data-no="${kutu.dataset.no}"]`)) if (k !== kutu) fiyatCiz(k, Number(k.dataset.no), yer);
  for (const yaz of toplamlar) yaz();
});
void ipucuVerisiYukle();
bul('gecmisDugme').onclick = () => void gecmisPenceresi();
yukle().catch((e) => { bul('detay').textContent = `Liste alınamadı: ${(e as Error).message}`; });
