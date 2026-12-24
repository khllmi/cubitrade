/** Utilitas platform untuk iPhone/iPad (Safari, PWA terpasang, dan WKWebView Tauri). */

export type ShareOutcome = 'shared' | 'cancelled' | 'unavailable';

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  // iPadOS menyamar sebagai Macintosh, dibedakan lewat jumlah titik sentuh
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/** Benar bila aplikasi dibuka dari ikon Home Screen, bukan dari tab browser. */
export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? 'application/octet-stream';
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Membuka Share Sheet iOS. `unavailable` berarti pemanggil harus memakai jalur unduhan biasa. */
export async function shareFile(blob: Blob, filename: string): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return 'unavailable';
  const file = new File([blob], filename, { type: blob.type });
  if (!navigator.canShare?.({ files: [file] })) return 'unavailable';
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (err) {
    return (err as Error)?.name === 'AbortError' ? 'cancelled' : 'unavailable';
  }
}

/**
 * Tinggi layar penuh untuk iPhone yang dibuka dari Home Screen, atau null bila tinggi bawaan sudah benar.
 * Dengan status bar `black-translucent`, WebKit melaporkan viewport yang lebih pendek setinggi status bar
 * walaupun web view menutupi seluruh layar, sehingga muncul celah di bawah.
 */
export function resolveStandaloneHeight(env: {
  isStandalone: boolean;
  innerWidth: number;
  innerHeight: number;
  screenWidth: number;
  screenHeight: number;
}): number | null {
  if (!env.isStandalone) return null;
  // iOS tidak menukar screen.width/height saat lanskap
  const long = Math.max(env.screenWidth, env.screenHeight);
  const short = Math.min(env.screenWidth, env.screenHeight);
  const full = env.innerWidth > env.innerHeight ? short : long;
  return full > env.innerHeight ? full : null;
}
