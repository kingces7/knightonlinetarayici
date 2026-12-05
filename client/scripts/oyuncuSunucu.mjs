// Sabit sürüm sunucusu (port 5180): derlenmiş client'ı (dist-oyun) ve oyun dosyalarını (../donusturulmus/web) sunar. Kod değişince kendiliğinden yenilenmez.
// Dosyalar sıkıştırılarak (br/gzip) gider ve ETag taşır: değişmeyen dosya bir daha indirilmez (304). Test: node --test scripts/oyuncuSunucu.test.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pipeline } from 'node:stream'; import { fileURLToPath, pathToFileURL } from 'node:url';
const k = path.dirname(fileURLToPath(import.meta.url)), kok = path.resolve(k, '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const SIKISTIR = new Set(['.html', '.js', '.css', '.json', '.glb', '.bin', '.wasm', '.wav', '.ttf', '.svg', '.ico']); // png/jpg/ogg/mp3/woff2 zaten sıkıştırılmış

export const sunucuOlustur = (klasorler = [path.join(kok, 'dist-oyun'), path.resolve(kok, '../donusturulmus/web')]) => http.createServer((i, o) => {
  let yol = null; try { yol = decodeURIComponent(new URL(i.url, 'http://x').pathname); } catch { /* bozuk % kodlaması */ }
  if (yol === null || yol.includes('\0')) { o.writeHead(400); o.end(); return; }
  if (yol.endsWith('/')) yol += 'index.html';
  for (const d of klasorler) {
    const f = path.join(d, yol), s = f.startsWith(d + path.sep) ? fs.statSync(f, { throwIfNoEntry: false }) : undefined;
    if (!s?.isFile()) continue;
    const uzanti = path.extname(f).toLowerCase(), etiket = `W/"${s.size.toString(36)}-${Math.trunc(s.mtimeMs).toString(36)}"`;
    const baslik = { 'content-type': TUR[uzanti] ?? 'application/octet-stream', 'cache-control': 'no-cache', etag: etiket, vary: 'accept-encoding' };
    if (i.headers['if-none-match'] === etiket) { o.writeHead(304, baslik); o.end(); return; }
    const kabul = i.headers['accept-encoding'] ?? '';
    const bicim = !SIKISTIR.has(uzanti) || s.size < 1024 ? null : /\bbr\b/.test(kabul) ? 'br' : /\bgzip\b/.test(kabul) ? 'gzip' : null;
    if (bicim) baslik['content-encoding'] = bicim; else baslik['content-length'] = s.size;
    o.writeHead(200, baslik);
    // shortcut: her yeni indirmede yeniden sıkıştırır (45 MB ≈ 0,7 sn işlemci); çok oyunculu yayında dosyalar önceden sıkıştırılmalı
    const sikici = bicim === 'br' ? [zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })] : bicim === 'gzip' ? [zlib.createGzip({ level: 5 })] : [];
    pipeline(fs.createReadStream(f), ...sikici, o, () => { /* tarayıcı yarıda kesebilir */ });
    return;
  }
  o.writeHead(404); o.end('yok');
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) sunucuOlustur().listen(5180, '0.0.0.0', () => console.log('Sabit sürüm: http://localhost:5180'));
