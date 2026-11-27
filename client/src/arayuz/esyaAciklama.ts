// Eşya açıklaması (ipucu) işleme: Myko tablosundaki işaretleri (<font color=@#rrggbb@>, <b>, <u>, <p>) gerçek renk/kalına çevirir
// ve açıklamalardaki Türkçe kısımları İngilizceye çevirir/siler (oyun içeriği İngilizce; veritabanına/tabloya dokunulmaz).

/** Cümle içinde boşluk ve işaretler (ör. `</b></font> 'e`) arasındaki ayraç. */
const AYRAC = String.raw`(?:\s|<[^>]*>)+`;

/** Türkçe kısımlar: [kalıp, yerine]. Sıra önemli: önce uzun/özel kalıplar. */
const TURKCE_KURALLARI: [RegExp, string][] = [
  // Bütünüyle Türkçe açıklamalar
  [/^[\s\S]*Bu itemden 6 Adet toplayip[\s\S]*$/, '<font color=@#999900@><b>Collect 6 of this item and exchange them at [Hepa Pupil] Shozin in Moradon for a random one of the original drops.</b></font>'],
  [/Bu scroll ile 70 Quest Itemlerinizi 70 (Dagger|Bow|Sword|Spear|Pole Staff|Staff|Shield|Mace)\S* cevirebilirsiniz\.[\s\S]*$/, 'Convert your 70 Quest Items into the 70 $1 with this scroll. Exchange it at [Hepa Pupil] Shozin; it works on items between +5 and +9.'],
  [/Bir \(1\) Saat boyunca Drop Oraninizi Arttirmaktadir\./, 'Increases your drop rate for one (1) hour.'],
  [/Moradon'da Bulunan \[Hepa Pupil\] Shozin NPC'sinde kirdirmak icin[\s\S]*?gereklidir\./, 'You need 100 of each letter to exchange it.'],
  // İngilizce cümleden sonra gelen Türkçe tekrarlar silinir
  [/(?:<[^>]*>)*Kirdirildiktan sonra aktarilamaz[\s\S]*$/, ''],
  [/(?:<[^>]*>)*Kirdirildiginda diger karakterlerinde aktif olmaz[\s\S]*$/, ''],
  [/(?:<[^>]*>)*Bronze premium veya uzeri gerektirir\.[\s\S]*$/, ''],
  [/Moradon'da [Bb]ulunan [^.]*?\s[Aa]dl[iı?]\s*NPC'den [Kk]irdirabilirsiniz\.\s*/g, ''],
  [/\[[^\]]+\]\s*\w+'te (?:kullanabilirsiniz|kirdirabilirsiniz)\.\s*/g, ''],
  [/\[Grand Merchant\] Kaishan'da kullanabilirsiniz\./, ''],
  [/\s*Master Acmaz, Aciksada Kapatmaz\./, ''],
  [/\s*MASTER ACIKSA KAPATIR/, ''],
  [/10x Moradon'da bulunan (?:Hepa|hepa pupil)(?:'dan|den)\s+kirdirabilirsiniz\.\s*/, ''],
  [/<(?:font|b)[^>]*>\s*Relogta silinmez\.\s*/, ''],
  // Power Up Store / pet eşyaları
  [/Power Up Store'de satilmaktadir\./g, 'Sold at the Power Up Store.'],
  [/Maradon > ([\d.]+) > \[VIP Manager\] Julianeden kirabilirsiniz\./, 'Rent it from [VIP Manager] Juliane (Moradon $1).'],
  [/Maradon > ([\d.]+) > \[Vendor\] Kairadan kirabilirsiniz\./, 'Rent it from [Vendor] Kaira (Moradon $1).'],
  [/Automatic (Mining|Fishing) ve Auto Loot Birlikte kullanilir\./, 'Automatic $1 and Auto Loot are used together.'],
  [new RegExp(`Cikan${AYRAC}tum${AYRAC}itemler${AYRAC}Inn${AYRAC}Hostess${AYRAC}'e${AYRAC}gider\\.`), 'All obtained items are sent to the Inn Hostess.'],
  [/Maradon > ([\d.]+) > \[Vendor\] Iruta npc'den\s+kirabilirsiniz\./, 'Rent it from [Vendor] Iruta (Moradon $1).'],
  [/Butun Clandakiler[\s\S]*?Kordinat:\s*([\d,]+)/, 'Logs every clan member out of the game. Only the Clan Leader can use it. Use it through [Peddler] Hemes in Moradon ($1).'],
  [/Robin Loot mesafesi; 2500 metredir\./, 'Robin Loot range: 2500 m.'],
  [/Pet slotuna takarak kullanilabilir\./, 'Equip it in the pet slot to use it.'],
  [/Pet slotuna takarak kullanilir\.+/, 'Equip it in the pet slot to use it.'],
  [/\s*MSoft\b/g, ''],
];

/** Açıklamadaki Türkçe kısımları temizler (işaretler korunur). */
export function aciklamaIngilizce(ham: string): string {
  let s = ham;
  for (const [kalip, yerine] of TURKCE_KURALLARI) s = s.replace(kalip, yerine);
  return s;
}

const RENKLER: Record<string, string> = { yellow: '#ffff00', lime: '#00ff00' };
function renkCoz(r: string): string | null {
  const k = r.trim().toLowerCase();
  if (RENKLER[k]) return RENKLER[k];
  if (/^#?[0-9a-f]{6}$/.test(k)) return k.startsWith('#') ? k : `#${k}`;
  return null;
}

/** İşaretli açıklamayı renkli/kalın parçalara çevirir ve `hedef`e ekler. Eksik kapanışlar (açık kalan <font>, <b>) hoşgörülür. */
export function aciklamaIsle(hedef: HTMLElement, ham: string, varsayilanRenk: string): void {
  const renkler: string[] = [varsayilanRenk]; let kalin = false, alt = false;
  // Tablo sütunu ~255 karakterde kesildiği için sonda yarım kalan etiket (`<font c`) olabilir; ham yazı olarak görünmesin
  const parcalar = ham.replace(/<[^>]*$/, '').split(/(<[^>]*>)/);
  const ekle = (metin: string) => {
    if (!metin) return;
    const sp = document.createElement('span'); sp.textContent = metin; sp.style.color = renkler[renkler.length - 1];
    if (kalin) sp.style.fontWeight = '700'; if (alt) sp.style.textDecoration = 'underline';
    hedef.appendChild(sp);
  };
  for (const p of parcalar) {
    if (!p.startsWith('<')) { ekle(p); continue; }
    const etiket = p.slice(1, -1).trim().toLowerCase();
    if (!/^\/?(font|b|u|i|p|br)(\s|\/|$)/.test(etiket)) { ekle(p); continue; } // işaret değil, yazının parçası (ör. "<Horse Trainer>", "<selfname>")
    if (etiket.startsWith('font')) { const m = /color\s*=\s*@?([#\w]+)@?/i.exec(p); renkler.push((m && renkCoz(m[1])) || renkler[renkler.length - 1]); }
    else if (etiket === '/font') { if (renkler.length > 1) renkler.pop(); }
    else if (etiket === 'b') kalin = true; else if (etiket === '/b') kalin = false;
    else if (etiket === 'u') alt = true; else if (etiket === '/u') alt = false;
    else if (etiket === 'p' || etiket === '/p' || /^br\b/.test(etiket)) ekle(' ');
    // <i> gibi tanınan ama işlenmeyen işaretler yok sayılır (ham yazı olarak görünmez)
  }
}
