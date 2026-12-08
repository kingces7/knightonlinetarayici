// Otopilot süreci: kullanıcının arka plandaki sekmesini botlar gibi oynatan yerel WebSocket kapısı (myko-baslat.ps1 açar).
// Yalnız bu bilgisayarı (127.0.0.1) dinler ve yalnız oyunun kendi adresinden gelen sayfayı kabul eder. Mantık: botlar/otopilot.ts.
// Ayarlar: KE_OTOPILOT_PORT (8083). Yalnız test: KE_OTOPILOT_TEST="ad1,ad2" → bu karakterler "kullanıcının karakteri" sayılır
// ve oyunun adresi yerine yalnız test adresi (5191) kabul edilir (kullanıcının sekmesi test otopilotuna bağlanamasın).
import fs from 'node:fs';
import { WebSocketServer } from 'ws';
import { avNoktalariOku } from '../../botlar/av.ts';
import { becerileriOku } from '../../botlar/beceri.ts';
import { pazarVerisiOku } from '../../botlar/esya.ts';
import { DURUM_DOSYASI, hataYaz, kullaniciKarakterleri } from '../../botlar/ortak.ts';
import { OtopilotOturumu, type OtopilotOrtami } from '../../botlar/otopilot.ts';
import { DavetDefteri } from '../../botlar/parti.ts';

const port = Number(process.env.KE_OTOPILOT_PORT ?? 8083);
const testAdlari = (process.env.KE_OTOPILOT_TEST ?? '').toLowerCase().split(',').filter(Boolean);
const IZINLI = new Set((testAdlari.length ? [5191] : [5173]).flatMap((p) => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]));

let adlar = new Set(testAdlari);
const adlariOku = () => {
  try { adlar = new Set([...testAdlari, ...kullaniciKarakterleri()]); }
  catch (e) { hataYaz('kullanici-adlari', `[otopilot] karakter adları okunamadı, öteki karakterin koruması çalışmaz: ${(e as Error).message.slice(0, 200)}`); }
};
adlariOku();
setInterval(adlariOku, 300_000);

const ortam: OtopilotOrtami = {
  av: { noktalar: avNoktalariOku(), doluluk: () => 0, al: () => {}, birak: () => {} },
  pazar: pazarVerisiOku(),
  beceriler: becerileriOku(),
  kullaniciAdlari: () => adlar,
  botlar: () => {
    try {
      if (Date.now() - fs.statSync(DURUM_DOSYASI).mtimeMs > 10_000) return []; // botlar kapalı: eski liste
      return (JSON.parse(fs.readFileSync(DURUM_DOSYASI, 'utf8')) as { botlar: ReturnType<OtopilotOrtami['botlar']> }).botlar;
    } catch { return []; } // dosya yok ya da o an yazılıyor: bu tur davet yok
  },
  oturumlar: new Set(),
  defter: new DavetDefteri(),
};

const sunucu = new WebSocketServer({ host: '127.0.0.1', port, maxPayload: 1 << 20, verifyClient: ({ origin }: { origin: string }) => IZINLI.has(origin) });
sunucu.on('connection', (ws) => {
  const oturum = new OtopilotOturumu(ortam, (v) => { if (ws.readyState === ws.OPEN) ws.send(v); });
  ws.on('message', (veri: Buffer, ikili: boolean) => {
    try {
      if (ikili) oturum.paket({ opcode: veri[0], govde: new Uint8Array(veri.subarray(1)) });
      else oturum.ileti(JSON.parse(veri.toString()));
    } catch (e) { hataYaz('ileti', `[otopilot] ileti işlenemedi: ${(e as Error).message.slice(0, 200)}`); }
  });
  ws.on('close', () => oturum.kapat());
  ws.on('error', (e) => hataYaz('soket', `[otopilot] bağlantı hatası: ${e.message}`));
});
sunucu.on('listening', () => console.log(`Otopilot hazır: ws://127.0.0.1:${port}${testAdlari.length ? `  (TEST: ${testAdlari.join(', ')})` : ''}`));
