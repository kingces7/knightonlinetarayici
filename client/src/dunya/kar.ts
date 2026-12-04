// Kar yağışı (kış görünümlü haritalar, arazi.json `kis`): kameranın çevresindeki kutuda sabit sayıda tane. Doku: orijinal Misc/snow.DXT (araclar/harita/cli.ts kar.png).
// Sunucu havayı hep "açık" gönderdiği için (GameServerDlg.cpp) yağış haritaya bağlıdır.
import * as THREE from 'three';

const ADET = 1800, KENAR = 36; // m
/** a'yı merkezin çevresindeki [-KENAR/2, KENAR/2) aralığına sarar: kamera ilerledikçe taneler dünyada yerinde kalır. */
const sar = (a: number, merkez: number) => merkez + ((((a - merkez + KENAR / 2) % KENAR) + KENAR) % KENAR) - KENAR / 2;

export class Kar {
  readonly nokta: THREE.Points;
  private zaman = 0;
  constructor(url: string) {
    const p = new Float32Array(ADET * 3);
    for (let i = 0; i < p.length; i++) p[i] = Math.random() * KENAR;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
    const doku = new THREE.TextureLoader().load(url);
    doku.colorSpace = THREE.SRGBColorSpace;
    this.nokta = new THREE.Points(g, new THREE.PointsMaterial({ map: doku, size: 0.22, transparent: true, depthWrite: false }));
    this.nokta.frustumCulled = false;
  }

  guncelle(dt: number, kamera: THREE.Vector3): void {
    this.zaman += dt;
    const konum = this.nokta.geometry.getAttribute('position') as THREE.BufferAttribute, p = konum.array as Float32Array;
    for (let i = 0; i < ADET; i++) {
      const o = i * 3, hiz = 1.1 + (i % 7) * 0.12;
      p[o] = sar(p[o] + Math.sin(this.zaman * 0.7 + i) * 0.25 * dt, kamera.x);
      p[o + 1] = sar(p[o + 1] - hiz * dt, kamera.y);
      p[o + 2] = sar(p[o + 2] + Math.cos(this.zaman * 0.5 + i) * 0.25 * dt, kamera.z);
    }
    konum.needsUpdate = true;
  }
}
