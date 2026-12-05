// Arazi: yükseklik ızgarası + karo dokuları (araclar/harita ile üretilen veriler).
// Koordinatlar: Knight Online (x, y, z) -> sahne (x, y, -z). glTF nesneleri de aynı dönüşümle üretildi.
import * as THREE from 'three';
import { suzme } from '../oyun/grafik';
import { Carpisma } from './carpisma';

export interface AraziBilgisi {
  ad: string; boyut: number; birim: number; karoSayisi: number;
  atlas: { dosya: string; kolon: number; satir: number; karoPx: number };
  /** Gerçek renk haritası (.tct) varsa: ham RGBA, boyut×boyut, satır = z, sütun = x. */
  renk?: { dosya: string; boyut: number } | null;
  /** Kış görünümü (araclar/harita/kis.ts): susler.glb ve kar yağışı. */
  kis?: boolean;
  /** Hazır zemin gölge/ışık dokuları (.tlt; araclar/harita/golge.ts): golge.bin = uint16 dizin[(k/4)²] + uint16 RGBA4444 atlas (32 px doku = 16×16 m). */
  golge?: { dosya: string; kolon: number; satir: number; bicim?: string };
}

export class Arazi {
  readonly bilgi: AraziBilgisi;
  readonly yukseklik: Float32Array;
  /** Arazi parçaları (her biri kendi sınırıyla görüş alanı dışında çizilmez); tıklama ışını için `intersectObject(mesh)` kullanılır. */
  readonly mesh: THREE.Group;
  private readonly malzeme: THREE.ShaderMaterial;
  /** Haritanın kenar uzunluğu (metre). */
  readonly genislik: number;
  /** Sunucu haritasından gelen duvar/zemin üçgenleri (varsa). */
  carpisma: Carpisma | null = null;

  private constructor(bilgi: AraziBilgisi, yukseklik: Float32Array, mesh: THREE.Group, malzeme: THREE.ShaderMaterial) {
    this.bilgi = bilgi; this.yukseklik = yukseklik; this.mesh = mesh; this.malzeme = malzeme;
    this.genislik = (bilgi.boyut - 1) * bilgi.birim;
  }

  static async yukle(klasor: string): Promise<Arazi> {
    const bilgi = (await (await fetch(`${klasor}/arazi.json`)).json()) as AraziBilgisi;
    const bin = await (await fetch(`${klasor}/arazi.bin`)).arrayBuffer();
    const n = bilgi.boyut, nn = n * n;
    let o = 0;
    const yukseklik = new Float32Array(bin, o, nn); o += nn * 4;
    const doku1 = new Uint16Array(bin, o, nn); o += nn * 2;
    const doku2 = new Uint16Array(bin, o, nn); o += nn * 2;
    const yon1 = new Uint8Array(bin, o, nn); o += nn;
    const yon2 = new Uint8Array(bin, o, nn);
    const karolar = await karoDizisi(`${klasor}/karolar.bin`, bilgi);

    // Karo bilgisi dokuları (karo başına bir piksel)
    const k = n - 1;
    const v1 = new Uint8Array(k * k * 4), v2 = new Uint8Array(k * k * 4);
    for (let tx = 0; tx < k; tx++) for (let tz = 0; tz < k; tz++) {
      const i = tx * n + tz, p = (tz * k + tx) * 4;
      v1[p] = doku1[i] & 255; v1[p + 1] = doku1[i] >> 8; v1[p + 2] = yon1[i];
      const var2 = doku2[i] < bilgi.karoSayisi;
      v2[p] = doku2[i] & 255; v2[p + 1] = doku2[i] >> 8; v2[p + 2] = yon2[i]; v2[p + 3] = var2 ? 255 : 0;
    }
    const veriDokusu = (v: Uint8Array) => {
      const t = new THREE.DataTexture(v, k, k, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
    };
    // Taban renk: gerçek renk haritası (.tct, ~1 piksel/metre) varsa o; yoksa karo ortalamalarından yaklaşık harita.
    let taban: THREE.DataTexture;
    if (bilgi.renk) {
      const r = bilgi.renk, veri = new Uint8Array(await (await fetch(`${klasor}/${r.dosya}`)).arrayBuffer());
      taban = new THREE.DataTexture(veri, r.boyut, r.boyut, THREE.RGBAFormat, THREE.UnsignedByteType);
      taban.minFilter = THREE.LinearMipmapLinearFilter; taban.generateMipmaps = true; suzme(taban, 'arazi', 8);
    } else {
      const tabanVeri = new Uint8Array(await (await fetch(`${klasor}/taban.bin`)).arrayBuffer());
      taban = new THREE.DataTexture(tabanVeri, k, k, THREE.RGBAFormat, THREE.UnsignedByteType);
      taban.minFilter = THREE.LinearFilter;
    }
    taban.magFilter = THREE.LinearFilter; taban.colorSpace = THREE.SRGBColorSpace; taban.needsUpdate = true;

    // Gölge katmanı (?golge=0 kapatır)
    let golgeDizin: THREE.DataTexture | null = null, golgeAtlas: THREE.DataTexture | null = null;
    const g = new URLSearchParams(location.search).get('golge') === '0' || bilgi.golge?.bicim !== 'rgba4' ? undefined : bilgi.golge; // eski biçimli dönüştürme: gölgesiz (npm run harita yeniler)
    if (g) {
      const h = k / 4, veri = await (await fetch(`${klasor}/${g.dosya}`)).arrayBuffer(), dizin = new Uint16Array(veri, 0, h * h), v = new Uint8Array(h * h * 4);
      dizin.forEach((no, i) => { v[i * 4] = no & 255; v[i * 4 + 1] = no >> 8; });
      golgeDizin = new THREE.DataTexture(v, h, h, THREE.RGBAFormat, THREE.UnsignedByteType);
      golgeDizin.magFilter = golgeDizin.minFilter = THREE.NearestFilter; golgeDizin.needsUpdate = true;
      golgeAtlas = new THREE.DataTexture(new Uint16Array(veri, h * h * 2), g.kolon * 32, g.satir * 32, THREE.RGBAFormat, THREE.UnsignedShort4444Type);
      golgeAtlas.magFilter = golgeAtlas.minFilter = THREE.LinearFilter; golgeAtlas.needsUpdate = true;
    }

    // Geometri: köşe başına bir nokta
    const geo = new THREE.BufferGeometry();
    const konum = new Float32Array(nn * 3);
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
      const i = x * n + z;
      konum[i * 3] = x * bilgi.birim; konum[i * 3 + 1] = yukseklik[i]; konum[i * 3 + 2] = -z * bilgi.birim;
    }
    const indeks = new Uint32Array(k * k * 6);
    let t = 0;
    for (let x = 0; x < k; x++) for (let z = 0; z < k; z++) {
      const a = x * n + z, b = (x + 1) * n + z, c = x * n + z + 1, d = (x + 1) * n + z + 1;
      indeks.set([a, b, c, c, b, d], t); t += 6;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setIndex(new THREE.BufferAttribute(indeks, 1));
    geo.computeVertexNormals();
    // Tüm arazi tek geometriydi (513×513 haritada ≈526 bin üçgen, hep çizilirdi). Şimdi PARCA×PARCA karelik parçalara bölünür: köşe ve normal verisi ortak, her parçanın kendi indeksi ve sınır küresi var;
    // görüş alanı (ve kamera uzak sınırı) dışındaki parçalar çizilmez. Üçgen bölünmesi öncekiyle aynı (yükseklikAl ve çarpışma bozulmaz).
    const PARCA = 32;
    const parcalar: { ix: Uint32Array; kure: THREE.Sphere }[] = [];
    for (let px = 0; px < k; px += PARCA) for (let pz = 0; pz < k; pz += PARCA) {
      const x1 = Math.min(px + PARCA, k), z1 = Math.min(pz + PARCA, k);
      const ix = new Uint32Array((x1 - px) * (z1 - pz) * 6); let q = 0, yMin = Infinity, yMax = -Infinity;
      for (let x = px; x < x1; x++) for (let z = pz; z < z1; z++) {
        const a = x * n + z, b = (x + 1) * n + z, c = x * n + z + 1, e = (x + 1) * n + z + 1;
        ix[q++] = a; ix[q++] = b; ix[q++] = c; ix[q++] = c; ix[q++] = b; ix[q++] = e;
        for (const v of [a, b, c, e]) { const h = yukseklik[v]; if (h < yMin) yMin = h; if (h > yMax) yMax = h; }
      }
      const cx = ((px + x1) / 2) * bilgi.birim, cz = -((pz + z1) / 2) * bilgi.birim, cy = (yMin + yMax) / 2;
      const yar = Math.hypot(((x1 - px) * bilgi.birim) / 2, ((z1 - pz) * bilgi.birim) / 2, (yMax - yMin) / 2) + 1;
      parcalar.push({ ix, kure: new THREE.Sphere(new THREE.Vector3(cx, cy, cz), yar) });
    }

    const malzeme = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        karolar: { value: karolar }, bilgi1: { value: veriDokusu(v1) }, bilgi2: { value: veriDokusu(v2) }, taban: { value: taban },
        birim: { value: bilgi.birim }, karoSayisi: { value: k }, karoAdedi: { value: bilgi.karoSayisi }, detay: { value: 1.0 }, mod: { value: Number(new URLSearchParams(location.search).get('dokuv') ?? 3) /* bit0: orijinal yön tablosu, bit1: orijinal ADD birleştirme; 0 = eski sezgisel çizim (karşılaştırma) */ },
        gunesYonu: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
        golgeDizin: { value: golgeDizin }, golgeAtlas: { value: golgeAtlas }, golge: { value: new THREE.Vector3(g?.kolon ?? 1, g?.satir ?? 1, g ? 1 : 0) /* atlas kolonu, satırı, açık */ },
        sisRengi: { value: new THREE.Color(0x9fb4c8) }, sisYakin: { value: 150 }, sisUzak: { value: 600 },
      },
      vertexShader: /* glsl */ `
        out vec3 vDunya; out vec3 vNormal; out float vDerinlik;
        void main() {
          vDunya = position; vNormal = normal;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDerinlik = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; precision highp sampler2DArray;
        layout(location = 0) out highp vec4 pc_fragColor;
        #define gl_FragColor pc_fragColor
        uniform sampler2DArray karolar; uniform sampler2D bilgi1; uniform sampler2D bilgi2; uniform sampler2D taban;
        uniform float birim; uniform float karoSayisi; uniform float karoAdedi; uniform float detay; uniform float mod; uniform vec3 gunesYonu;
        uniform vec3 sisRengi; uniform float sisYakin; uniform float sisUzak;
        uniform sampler2D golgeDizin; uniform sampler2D golgeAtlas; uniform vec3 golge;
        in vec3 vDunya; in vec3 vNormal; in float vDerinlik;
        // Karo yön kodu 0-7: orijinal N3Terrain.cpp tablosu (m_fTileDirU/V), köşe sırası [LT, RT, LB, RB] AYNEN, dönüşümsüz.
        // Karonun köşeleri A=(x,z)=LB [2], B=(x,z+1)=LT [0], C=(x+1,z+1)=RT [1], D=(x+1,z)=RB [3]; (u,v) D3D düzeninde (v=0 görüntünün üstü = +z).
        // karolar.bin satırları üstten alta dizili olduğundan v doğrudan örneklenir (çevirme yok). Doğrulama: araclar/harita/karo-denetim.ts —
        // bu tablo 8 olası global dönüşümün en az dikiş hatasını verir (karus2004 %2,2; önceki "yön=dönüşüm" eşlemesi %6,6, v çevirmeli eski hali %7,5) ve yollar kesintisiz çıkar.
        const float YU[32] = float[32](0.,1.,0.,1.,  0.,0.,1.,1.,  1.,0.,1.,0.,  1.,1.,0.,0.,  1.,0.,1.,0.,  0.,0.,1.,1.,  0.,1.,0.,1.,  1.,1.,0.,0.);
        const float YV[32] = float[32](0.,0.,1.,1.,  1.,0.,1.,0.,  1.,1.,0.,0.,  0.,1.,0.,1.,  0.,0.,1.,1.,  0.,1.,0.,1.,  1.,1.,0.,0.,  1.,0.,1.,0.);
        vec2 yonUv(float yon, vec2 p) {
          int d = (int(yon + 0.5) & 7) * 4;
          float u = mix(mix(YU[d + 2], YU[d + 3], p.x), mix(YU[d], YU[d + 1], p.x), p.y);
          float v = mix(mix(YV[d + 2], YV[d + 3], p.x), mix(YV[d], YV[d + 1], p.x), p.y);
          return vec2(u, v);
        }
        vec2 yonUvEski(float yon, vec2 uv) {
          int d = int(yon + 0.5) & 7;
          if (d == 1) return vec2(uv.y, 1.0 - uv.x);
          if (d == 2) return vec2(1.0 - uv.x, 1.0 - uv.y);
          if (d == 3) return vec2(1.0 - uv.y, uv.x);
          if (d == 4) return vec2(1.0 - uv.x, uv.y);
          if (d == 5) return vec2(uv.x, 1.0 - uv.y);
          if (d == 6) return vec2(uv.y, uv.x);
          if (d == 7) return vec2(1.0 - uv.y, 1.0 - uv.x);
          return uv;
        }
        vec2 yonSec(float yon, vec2 p) { return (int(mod + 0.5) & 1) != 0 ? yonUv(yon, p) : yonUvEski(yon, p); }
        void main() {
          vec2 ko = vec2(vDunya.x, -vDunya.z) / birim;
          ivec2 karo = clamp(ivec2(floor(ko)), ivec2(0), ivec2(int(karoSayisi) - 1));
          vec2 yerel = fract(ko);
          vec4 b1 = texelFetch(bilgi1, karo, 0) * 255.0;
          vec4 b2 = texelFetch(bilgi2, karo, 0) * 255.0;
          vec2 dx = dFdx(ko), dy = dFdy(ko); // türevler karo sınırında sıçramasın diye sürekli koordinattan
          // Orijinal çizim (N3TerrainPatch.cpp Render): iki katman varsa doku1 + doku2 (D3DTOP_ADD), tek katman ise yalnız doku1; geçerli doku yoksa renk haritası.
          float ilk = b1.x + b1.y * 256.0;
          vec3 c;
          if (ilk >= karoAdedi) {
            c = texture(taban, (ko - 0.5) / karoSayisi + 0.5 / karoSayisi).rgb;
          } else if ((int(mod + 0.5) & 2) != 0) { // orijinal: doku1 + doku2 (ADD)
            c = textureGrad(karolar, vec3(yonSec(b1.z, yerel), ilk), dx, dy).rgb;
            if (b2.w > 0.5) c += textureGrad(karolar, vec3(yonSec(b2.z, yerel), b2.x + b2.y * 256.0), dx, dy).rgb;
          } else { // eski: koyuluk = saydamlık, renk haritası üstüne bindirme
            c = texture(taban, (ko - 0.5) / karoSayisi + 0.5 / karoSayisi).rgb;
            vec3 t1 = textureGrad(karolar, vec3(yonSec(b1.z, yerel), ilk), dx, dy).rgb;
            float a1 = smoothstep(0.02, 0.22, max(t1.r, max(t1.g, t1.b)));
            c = mix(c, t1 / max(a1, 0.35), a1 * detay);
            if (b2.w > 0.5) {
              vec3 t2 = textureGrad(karolar, vec3(yonSec(b2.z, yerel), b2.x + b2.y * 256.0), dx, dy).rgb;
              float a2 = smoothstep(0.02, 0.22, max(t2.r, max(t2.g, t2.b)));
              c = mix(c, t2 / max(a2, 0.35), a2 * 0.85 * detay);
            }
          }
          c = min(c, vec3(1.0));
          // Yumuşak diz: koyu/orta tonlar korunur (zemin canlı kalır), yalnızca parlak tonlar sıkıştırılır (beyaza/açık griye yanmasın, nesnelerle aynı koyulukta dursun).
          c = pow(c, vec3(1.12));
          vec3 asiri = max(c - vec3(0.62), vec3(0.0));
          c = min(c, vec3(0.62)) + asiri * 0.45;
          float isik = 0.84 + 0.24 * max(dot(normalize(vNormal), gunesYonu), 0.0); // orijinal arazi köşe normali sabit (0,1,0): yamaç gölgesi yalnız hafif (4 m ızgarada büyük gölge üçgenleri oluşmasın)
          vec3 r = c * isik;
          // Hazır gölge/ışık dokuları (.tlt): alfa karışımı (çoğu siyah, bazıları renkli ışık); doku 16×16 m, 1 px kenar payı. Orijinal yalnız yakında çizer (burada 64-96 m arası söner).
          if (golge.z > 0.5) {
            vec4 gd = texelFetch(golgeDizin, karo / 4, 0) * 255.0;
            float no = floor(gd.r + gd.g * 256.0 + 0.5) - 1.0;
            if (no >= 0.0) {
              float satirNo = floor((no + 0.5) / golge.x); // mod() kullanılamaz: bu shader'da "mod" adlı bir uniform var (burada ters tırnak da yazılamaz: metin ters tırnak içinde)
              vec2 yuva = vec2(no - satirNo * golge.x, satirNo);
              vec2 hucre = fract(ko / 4.0);
              vec2 uvG = (yuva + vec2(0.03125 + 0.9375 * hucre.x, 0.96875 - 0.9375 * hucre.y)) / golge.xy;
              vec4 gt = textureLod(golgeAtlas, uvG, 0.0);
              float a = gt.a * (1.0 - smoothstep(64.0, 96.0, vDerinlik));
              r = pow(mix(pow(r, vec3(1.0 / 2.2)), gt.rgb, a), vec3(2.2)); // orijinal gama uzayında karıştırır; burada değerler doğrusal
            }
          }
          float sis = smoothstep(sisYakin, sisUzak, vDerinlik);
          gl_FragColor = vec4(mix(r, sisRengi, sis), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Group();
    mesh.name = 'arazi';
    const konumAttr = geo.getAttribute('position'), normalAttr = geo.getAttribute('normal');
    for (const p of parcalar) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', konumAttr); g.setAttribute('normal', normalAttr); g.setIndex(new THREE.BufferAttribute(p.ix, 1));
      g.boundingSphere = p.kure; g.boundingBox = new THREE.Box3().setFromCenterAndSize(p.kure.center, new THREE.Vector3(p.kure.radius * 2, p.kure.radius * 2, p.kure.radius * 2));
      const m = new THREE.Mesh(g, malzeme); m.name = 'arazi-parca'; mesh.add(m);
    }
    geo.dispose();
    const arazi = new Arazi(bilgi, yukseklik, mesh, malzeme);
    // Çarpışma verisi isteğe bağlı: yoksa karakterler duvarlardan geçer (eski davranış).
    arazi.carpisma = await Carpisma.yukle(`${klasor}/carpisma.bin`, arazi.genislik).catch(() => null);
    return arazi;
  }

  /** Knight Online koordinatında (x, z) yükseklik (çift doğrusal ara değer). */
  yukseklikAl(x: number, z: number): number {
    const n = this.bilgi.boyut, b = this.bilgi.birim;
    const fx = Math.min(Math.max(x / b, 0), n - 1.001), fz = Math.min(Math.max(z / b, 0), n - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    const h = (i: number, j: number) => this.yukseklik[i * n + j];
    // Üçgen bölünmesi geometriyle aynı: (a,b,c) ve (c,b,d)
    if (ax + az <= 1) return h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ax + (h(ix, iz + 1) - h(ix, iz)) * az;
    return h(ix + 1, iz + 1) + (h(ix, iz + 1) - h(ix + 1, iz + 1)) * (1 - ax) + (h(ix + 1, iz) - h(ix + 1, iz + 1)) * (1 - az);
  }

  /** Sis ayarı (nesnelerle uyumlu olsun diye). */
  sisAyarla(renk: THREE.Color, yakin: number, uzak: number): void {
    const u = this.malzeme.uniforms;
    u.sisRengi.value.copy(renk); u.sisYakin.value = yakin; u.sisUzak.value = uzak;
  }
}

async function karoDizisi(url: string, bilgi: AraziBilgisi): Promise<THREE.DataArrayTexture> {
  // Ham RGBA (karo karo art arda). PNG + canvas kullanılmıyor: saydam piksellerin rengini siliyor.
  const p = bilgi.atlas.karoPx;
  const veri = new Uint8Array(await (await fetch(url)).arrayBuffer());
  if (veri.length !== p * p * 4 * bilgi.karoSayisi) throw new Error('karolar.bin boyutu beklenenden farklı');
  const t = new THREE.DataArrayTexture(veri, p, p, bilgi.karoSayisi);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  // Kenara sabitle: Repeat'te karo kenarı karşı kenarla karışır; geçiş karolarında (bir kenar siyah, öbürü dolu) karo sınırında ince çizgi çıkar.
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; suzme(t, 'arazi', 4); // 8 idi: zayıf ekran kartında arazi süresi ~%15 fazla, görüntü farkı gözle seçilmiyor
  t.needsUpdate = true;
  return t;
}
