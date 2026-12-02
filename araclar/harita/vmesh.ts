// .n3vmesh (çarpışma ağı) okuyucu
// Biçim (N3VMesh.cpp): CN3BaseFileAccess başlığı [int32 ad uzunluğu][ad] + [int32 köşe sayısı][köşe sayısı × 3 float32] + [int32 dizin sayısı][dizin sayısı × uint16]

export interface VmeshBilgisi {
  ad: string;
  koseSayisi: number;
  dizinSayisi: number;
  ucgenSayisi: number; // dizinSayisi / 3 (ya da koseSayisi / 3 dizin yok ise)
  okunmusBayt: number;
}

/** .n3vmesh dosyasını aç ve bilgi oku. Şifreli olabilir (.n3pmesh gibi). */
export function vmeshOku(veri: Uint8Array, dosyaAdi: string): VmeshBilgisi {
  let ofset = 0;

  // Başlık: [int32 ad uzunluğu][ad]
  const adUzunlugu = new DataView(veri.buffer, veri.byteOffset + ofset, 4).getInt32(0, true);
  ofset += 4;
  const ad = new TextDecoder('utf-8').decode(veri.slice(ofset, ofset + adUzunlugu));
  ofset += adUzunlugu;

  // Köşeler: [int32 köşe sayısı][köşe sayısı × 3 float32]
  const koseSayisi = new DataView(veri.buffer, veri.byteOffset + ofset, 4).getInt32(0, true);
  ofset += 4;
  ofset += koseSayisi * 3 * 4; // 3 × float32 atlama

  // Dizinler: [int32 dizin sayısı][dizin sayısı × uint16]
  const dizinSayisi = new DataView(veri.buffer, veri.byteOffset + ofset, 4).getInt32(0, true);
  ofset += 4;
  ofset += dizinSayisi * 2; // uint16 × dizin sayısı
  const ucgenSayisi = dizinSayisi === 0 ? koseSayisi / 3 : dizinSayisi / 3;

  return { ad, koseSayisi, dizinSayisi, ucgenSayisi, okunmusBayt: ofset };
}

/** Yerel koordinatta üçgenler: 9 float / üçgen (dizin yoksa köşeler sırayla üçer üçer). */
export function vmeshUcgenleri(veri: Uint8Array): Float32Array {
  const dv = new DataView(veri.buffer, veri.byteOffset, veri.byteLength);
  let o = 4 + dv.getInt32(0, true);
  const kose = dv.getInt32(o, true); o += 4;
  const k = new Float32Array(kose * 3);
  for (let i = 0; i < k.length; i++) k[i] = dv.getFloat32(o + i * 4, true);
  o += kose * 12;
  const dizin = dv.getInt32(o, true); o += 4;
  const n = dizin === 0 ? kose : dizin;
  const f = new Float32Array(Math.floor(n / 3) * 9);
  for (let i = 0; i < f.length / 3; i++) {
    const v = dizin === 0 ? i : dv.getUint16(o + i * 2, true);
    f.set(k.subarray(v * 3, v * 3 + 3), i * 3);
  }
  return f;
}
