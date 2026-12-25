/**
 * Pendaftaran service worker dan pembaruan otomatis PWA.
 *
 * iOS sering hanya membekukan aplikasi, bukan menutupnya, sehingga versi lama bisa bertahan berhari-hari.
 * Versi baru dicek setiap kali aplikasi kembali ke layar. Muat ulang hanya terjadi saat baru dibuka atau saat
 * aplikasi sedang di latar belakang, supaya tidak memotong pekerjaan pengguna.
 */
const FRESH_LAUNCH_MS = 8000;

export function startPwaUpdater(scriptUrl: string): () => void {
  if (!('serviceWorker' in navigator)) return () => {};
  const container = navigator.serviceWorker;
  const startedAt = Date.now();
  // Pemasangan pertama juga memicu controllerchange, tetapi halaman sudah memakai versi yang benar
  let hadController = Boolean(container.controller);
  let isReloadPending = false;
  let hasInteracted = false;

  const onInteract = () => {
    hasInteracted = true;
  };
  const onControllerChange = () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    const isFreshLaunch = !hasInteracted && Date.now() - startedAt < FRESH_LAUNCH_MS;
    if (isFreshLaunch || document.visibilityState === 'hidden') location.reload();
    else isReloadPending = true;
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      if (isReloadPending) location.reload();
      return;
    }
    void container.getRegistration().then((r) => r?.update()).catch(() => {});
  };

  container.addEventListener('controllerchange', onControllerChange);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pointerdown', onInteract, { once: true, capture: true });
  container.register(scriptUrl, { updateViaCache: 'none' }).catch((err) => {
    console.warn('[PWA] Service worker gagal didaftarkan:', err);
  });

  return () => {
    container.removeEventListener('controllerchange', onControllerChange);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pointerdown', onInteract, { capture: true });
  };
}
