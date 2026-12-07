// Davet penceresi (parti / takas isteği): tarayıcı confirm() yerine oyunun resmî 1298 mesaj kutusu (usko_el_messagebox_us: Text_title, Text_Message, btn_yes, btn_no), ekranın tam ortasında.
// Accept / Decline düğmeleri; Enter kabul, Esc ret; süre sınırı yok: karşı taraf cevaplayana kadar açık kalır. Aynı anda tek davet: yenisi gelince eskisi reddedilir.
import { UiPencere, sprite } from './orijinal';

export interface DavetSecenek {
  baslik: string;
  mesaj: string;
  kabulYazisi?: string; retYazisi?: string;
  /** Yalnız vazgeçme düğmesi (karşı tarafın cevabı beklenirken). */
  yalnizIptal?: boolean;
  /** Cevap: true = kabul, false = ret. */
  sonuc: (kabul: boolean) => void;
}

let aktif: { kapat: (kabul: boolean) => void } | null = null;

function dugmeYazisi(p: UiPencere, id: string, yazi: string): void {
  for (const el of p.bul(id)) for (const sp of el.querySelectorAll('span')) sp.textContent = yazi;
}

/** Davet penceresini ekranın ortasında açar (büyütülmüş, diğer onay kutularıyla aynı: zoom 1.3). Dönen işlev pencereyi cevapsız kapatır. */
export async function davetGoster(ust: HTMLElement, s: DavetSecenek): Promise<() => void> {
  aktif?.kapat(false); // önceki davet reddedilir
  const p = await UiPencere.yukle('usko_el_messagebox_us').catch(() => UiPencere.yukle('MessageBox')); // orijinal pencere dışa aktarılmamışsa Myko'nunkine düşer
  let bitti = false;
  const kapat = (kabul: boolean | null) => {
    if (bitti) return; bitti = true; removeEventListener('keydown', tus, true);
    p.el.remove(); if (aktif?.kapat === kapatDis) aktif = null;
    if (kabul !== null) s.sonuc(kabul);
  };
  const kapatDis = (k: boolean) => kapat(k);
  const tus = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || (e.key !== 'Enter' && e.key !== 'Escape')) return;
    e.preventDefault(); e.stopPropagation(); kapat(e.key === 'Enter' && !s.yalnizIptal); // yalnız Cancel'lı kutuda Enter da vazgeçer (orijinal MB_CANCEL)
  };
  p.gizle('btn_ok'); p.gizle('btn_cancel'); p.gizle('Edit_Common'); if (s.yalnizIptal) p.gizle('btn_yes');
  dugmeYazisi(p, 'btn_yes', s.kabulYazisi ?? 'Accept'); dugmeYazisi(p, 'btn_no', s.retYazisi ?? (s.yalnizIptal ? 'Cancel' : 'Decline'));
  p.metin('Text_title', s.baslik); p.metin('Text_Message', s.mesaj);
  p.tikla.set('btn_yes', () => kapat(true)); p.tikla.set('btn_no', () => kapat(false));
  // tam ortada (CSS ile: ekran boyutu değişse de kaymaz), oyun pencerelerinin üstünde; zoom: scale dokuz parçalı çerçevede ince dikiş çizgisi bırakıyordu
  Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '50%', translate: '-50% -50%', zoom: '1.3', zIndex: '8500', pointerEvents: 'auto' });
  for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none';
  const alan = p.alan('Text_Message'); if (alan) Object.assign(alan.style, { whiteSpace: 'pre-wrap', alignItems: 'flex-start', justifyContent: 'center', textAlign: 'center', fontWeight: 'normal', lineHeight: '19px' }); // boy .uif'ten (b=11 → 14,7 px); kalın değil (kullanıcının orijinal görüntüsü)
  ust.appendChild(p.el); addEventListener('keydown', tus, true);
  aktif = { kapat: kapatDis };
  return () => kapat(null);
}

export interface GirdiSecenek {
  baslik: string;
  mesaj: string;
  /** En çok karakter (varsayılan 20). */
  maks?: number;
  /** Başka bir orijinal pencere ve yazı alanı (varsayılan MessageBox / Edit_Common). */
  pencere?: string; alan?: string;
  /** Boş metinle onay hiçbir şey yapmaz (kutu açık kalır). */
  bosOlmaz?: boolean;
  /** Onay: girilen metin (boşlukları kırpılmış); iptal: null. */
  sonuc: (metin: string | null) => void;
}

/** Metin sorma kutusu (tarayıcı prompt() yerine): aynı MessageBox penceresi, ortadaki Edit_Common alanına gerçek bir <input> konur.
 *  Confirm (btn_yes) / Enter onaylar, Cancel (btn_no) / Esc iptal eder; süre sınırı yoktur. */
export async function girdiSor(ust: HTMLElement, s: GirdiSecenek): Promise<() => void> {
  const p = await UiPencere.yukle(s.pencere ?? 'MessageBox');
  let bitti = false;
  const girdi = document.createElement('input');
  const kapat = (metin: string | null, bildir = true) => {
    if (bitti) return; bitti = true; removeEventListener('keydown', tus, true); p.el.remove();
    if (bildir) s.sonuc(metin);
  };
  const onayla = () => { const m = girdi.value.trim(); if (m || !s.bosOlmaz) kapat(m); };
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onayla(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(null); }
    else if (e.target === girdi) e.stopPropagation(); // yazarken oyun kısayolları (I, K, M…) çalışmasın
  };
  p.gizle('btn_ok');
  p.metin('Text_title', s.baslik); p.metin('Text_Message', s.mesaj);
  p.tikla.set('btn_yes', onayla); p.tikla.set('btn_no', () => kapat(null));
  Object.assign(p.el.style, { position: 'fixed', left: `${Math.round((innerWidth - 327) / 2)}px`, top: `${Math.round(innerHeight * 0.3)}px`, zIndex: '8500', pointerEvents: 'auto' });
  for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none';
  const mesaj = p.alan('Text_Message'); if (mesaj) Object.assign(mesaj.style, { whiteSpace: 'pre-wrap', color: '#f2e7c9', alignItems: 'flex-start', justifyContent: 'center', textAlign: 'center' });
  const alan = p.alan(s.alan ?? 'Edit_Common');
  if (alan) {
    alan.replaceChildren(); alan.style.pointerEvents = 'auto';
    sprite(alan, 'ui_message', [0.654296875, 0.048828125, 0.748046875, 0.0703125], 173, 20); // oyunun yazı alanı zemini (re_creat_clan Edit_Clan; MessageBox alanında resim yok)
    girdi.type = 'text'; girdi.maxLength = s.maks ?? 20; girdi.spellcheck = false; girdi.autocomplete = 'off';
    Object.assign(girdi.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '0 5px', background: 'transparent', border: '0', outline: '0', color: '#fff', font: '13px Verdana, Arial, sans-serif', userSelect: 'text' });
    alan.appendChild(girdi);
  }
  ust.appendChild(p.el); addEventListener('keydown', tus, true);
  setTimeout(() => girdi.focus(), 0);
  return () => kapat(null, false);
}

/** Ölüm kutusu: orijinal client ölünce (iki ırkta da) El Morad mesaj kutusunu yalnız "O K" ile açar, metin IDS_REGENERATION; OK → WIZ_REGENE (GameProcMain.cpp:3187, 3214; UIMessageBoxManager.cpp, UIMessageBox.cpp:139).
 *  Yazı orijinaldeki gibi sola ve üste yaslıdır (CN3UIString ortalamayı yalnız tek satırda uygular). Görünüm kullanıcının verdiği orijinal ekran görüntüsüne göredir.
 *  OK'a basılınca kutu açık kalır (tekrar gönderilmez, m_iSendRegeneration = 2); sunucu cevabı gelince (yeniden doğunca) dönen işlevle kapatılır. */
export function olumKutusuAc(ust: HTMLElement, tamam: () => void): Promise<() => void> {
  return tamamKutusu(ust, '', 'Press OK to teleport back to the\nre-spawn point.', tamam); // satır kırılması orijinaldeki yerde
}

/** Yalnız "O K" düğmeli orijinal mesaj kutusu (ölüm, bağlantı kopması). OK bir kez çalışır; kutu dönen işlevle kapatılana kadar açık kalır. */
export async function tamamKutusu(ust: HTMLElement, baslik: string, mesaj: string, tamam: () => void): Promise<() => void> {
  // Orijinal pencere üretilmemişse (USKO istemcisi yok / dışa aktarılmadı) Myko'nun mesaj kutusuna düşülür: oyuncu OK'sız ölü kalmasın
  const p = await UiPencere.yukle('usko_el_messagebox_us').catch(() => UiPencere.yukle('MessageBox'));
  let gonderildi = false;
  const birak = () => removeEventListener('keydown', tus, true);
  const onayla = () => { if (gonderildi) return; gonderildi = true; birak(); tamam(); };
  // orijinal MB_OK: Enter ve Esc de "O K" sayılır (UIMessageBox.cpp, OnKeyPress)
  const tus = (e: KeyboardEvent) => {
    if (!p.el.isConnected) return birak(); // kutunun kabı kapatılmadan kaldırılmışsa tuşu yutma
    if ((e.key !== 'Enter' && e.key !== 'Escape') || e.repeat || e.target instanceof HTMLInputElement) return;
    e.preventDefault(); e.stopImmediatePropagation(); onayla();
  };
  for (const id of ['btn_yes', 'btn_no', 'btn_cancel', 'Edit_Common']) p.gizle(id);
  p.metin('Text_title', baslik); p.metin('Text_Message', mesaj);
  p.tikla.set('btn_ok', onayla);
  Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '50%', translate: '-50% -50%', zoom: '1.3', zIndex: '8500', pointerEvents: 'auto' }); // zoom: scale dokuz parçalı çerçevede ince dikiş çizgisi bırakıyordu; tam ortada: pencere boyutu/ölçek değişse de kayma yok (CSS ile ortalanır, sürüklenmez)
  for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none';
  const alan = p.alan('Text_Message'); if (alan) Object.assign(alan.style, { whiteSpace: 'pre-wrap', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', fontWeight: 'normal', lineHeight: '18px' }); // boy .uif'ten; uzun iletiler (giriş hataları) satıra sığar
  for (const sp of p.el.querySelectorAll<HTMLElement>('[data-id="btn_ok"] span')) Object.assign(sp.style, { whiteSpace: 'pre' }), Object.assign(sp.parentElement!.style, { color: '#f0f0f0' }); // orijinal görüntüde "O  K" beyaz; boy .uif'ten (b=12 → 16 px)
  ust.appendChild(p.el); addEventListener('keydown', tus, true);
  return () => { birak(); p.el.remove(); };
}

/** İki düğmeli orijinal mesaj kutusu (ör. takas onayı: Trade / Cancel). Yalnız fareyle onaylanır (yanlışlıkla Enter takası onaylamasın); Esc vazgeçer.
 *  `sonuc` en çok bir kez çalışır; dönen işlev kutuyu cevapsız kapatır. `olcek`: büyütme (varsayılan 1,3; örs onayı orijinal boyut = 1). */
export async function onayKutusu(ust: HTMLElement, mesaj: string, evet: string, hayir: string, sonuc: (kabul: boolean) => void, olcek = 1.3): Promise<() => void> {
  const p = await UiPencere.yukle('usko_el_messagebox_us').catch(() => UiPencere.yukle('MessageBox'));
  let bitti = false;
  const kapat = () => { bitti = true; removeEventListener('keydown', tus, true); p.el.remove(); };
  const cevap = (k: boolean) => { if (bitti) return; kapat(); sonuc(k); };
  const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cevap(false); } };
  p.gizle('btn_ok'); p.gizle('btn_cancel'); p.gizle('Edit_Common');
  p.metin('Text_title', ''); p.metin('Text_Message', mesaj);
  dugmeYazisi(p, 'btn_yes', evet); dugmeYazisi(p, 'btn_no', hayir);
  p.tikla.set('btn_yes', () => cevap(true)); p.tikla.set('btn_no', () => cevap(false));
  Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '50%', translate: '-50% -50%', zoom: String(olcek), zIndex: '8500', pointerEvents: 'auto' });
  for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none';
  const alan = p.alan('Text_Message'); if (alan) Object.assign(alan.style, { whiteSpace: 'pre-wrap', justifyContent: 'center', alignItems: 'flex-start', textAlign: 'center', fontWeight: 'normal', lineHeight: '19px' }); // boy .uif'ten (b=11 → 14,7 px)
  ust.appendChild(p.el); addEventListener('keydown', tus, true);
  return kapat;
}
