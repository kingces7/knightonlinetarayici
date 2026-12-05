/** Yükleyiciyi bir kez çalıştırır; aynı anda gelen çağrılar aynı sözü bekler. Hata çağırana gitmez, söz sıfırlanır: sonraki çağrı yeniden dener. */
export function birKez(yukle: () => Promise<void>): () => Promise<void> {
  let soz: Promise<void> | null = null;
  return () => (soz ??= yukle().catch(() => { soz = null; }));
}
