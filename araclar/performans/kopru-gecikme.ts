// bold — köprü gecikmesi: WebSocket ↔ TCP köprüsünün KENDİ ek gecikmesi (gerçek sunucudan bağımsız).
// Ayrı bir köprü örneği (rastgele port) yerel bir TCP yankı sunucusuna bağlanır; her mesaj gidip dönene kadar süre ölçülür.
// Kullanım (depo kökünden):  node araclar/performans/kopru-gecikme.ts [mesaj_sayisi=3000]
// Çalışan gerçek köprüye/sunucuya dokunmaz (8081/15001 kullanılmaz).
import net from 'node:net';
import { kopruBaslat } from '../../kopru/src/kopru.ts';

const N = Number(process.argv[2] ?? 3000);
const yanki = net.createServer((s) => { s.setNoDelay(true); s.on('data', (d) => s.write(d)); });
await new Promise<void>((r) => yanki.listen(0, '127.0.0.1', () => r()));
const yankiPort = (yanki.address() as net.AddressInfo).port;
const k = await kopruBaslat({ port: 0, hedefler: { '/oyun': { host: '127.0.0.1', port: yankiPort } } });

const ws = new WebSocket(`ws://127.0.0.1:${k.port}/oyun`); ws.binaryType = 'arraybuffer';
await new Promise<void>((r, h) => { ws.onopen = () => r(); ws.onerror = () => h(new Error('WS açılamadı')); });
const yuzde = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
const turla = async (boyut: number, aralikMs: number): Promise<{ boyut: number; aralikMs: number; p50: number; p95: number; p99: number; en: number; ort: number }> => {
  const yuk = new Uint8Array(boyut).fill(7); const sureler: number[] = [];
  for (let i = 0; i < N; i++) {
    const t0 = performance.now();
    await new Promise<void>((r) => { ws.onmessage = () => r(); ws.send(yuk); }); // yankı bölünmeden dönmeli (küçük mesajlar tek parça)
    sureler.push(performance.now() - t0);
    if (aralikMs) await new Promise((r) => setTimeout(r, aralikMs));
  }
  sureler.sort((a, b) => a - b);
  return { boyut, aralikMs, p50: +yuzde(sureler, 0.5).toFixed(3), p95: +yuzde(sureler, 0.95).toFixed(3), p99: +yuzde(sureler, 0.99).toFixed(3), en: +sureler[sureler.length - 1].toFixed(2), ort: +(sureler.reduce((a, b) => a + b, 0) / N).toFixed(3) };
};
console.log('Köprü gidiş-dönüş (ms), yalnızca köprü + yerel TCP yankı:');
for (const [boyut, aralik] of [[16, 0], [100, 0], [1000, 0], [16, 5]] as const) console.log(JSON.stringify(await turla(boyut, aralik)));
ws.close(); await k.kapat(); yanki.close();
