// Command (H) penceresi paketleri: selam/kışkırtma (WIZ_STATE_CHANGE tür 4); şehre dön (WIZ_HOME) ve kaydet (WIZ_DATASAVE) gövdesizdir. Takas: takas.ts.
// Kaynak: client OpenKO GameProcMain.cpp (ParseChattingCommand, MsgSend_StateChange); sunucu User.cpp (StateChange, Home, UserDataSaveToAgent).
import { PaketYazici } from './ikili.ts';

/** `u8 4, u32 değer`: 1-3 selam, 11-13 kışkırtma. Sunucu aynı paketi (başında `u16 oyuncu`) kendimiz dahil bölgeye yayar. */
export function duyguIstegi(deger: number): Uint8Array { return new PaketYazici().u8(4).u32(deger).baytlar(); }
/** Duygu değeri ↔ oyuncu iskeletindeki animasyon numarası (104-106 selam, 107-109 kışkırtma); tanınmayan 0. */
export function duyguAnimNo(deger: number): number { return deger >= 1 && deger <= 3 ? 103 + deger : deger >= 11 && deger <= 13 ? 96 + deger : 0; }
export function duyguDegeri(animNo: number): number { return animNo >= 104 && animNo <= 106 ? animNo - 103 : animNo >= 107 && animNo <= 109 ? animNo - 96 : 0; }
