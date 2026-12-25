/**
 * Memindahkan elemen ke akar shell aplikasi agar sheet tampil di atas tab bar, walaupun dipanggil dari panel
 * yang punya stacking context sendiri. Bungkus dengan induk `display: contents` supaya Svelte tetap memegang
 * node di posisi aslinya.
 */
export function portal(node: HTMLElement) {
  (document.querySelector('.app-layout') ?? document.body).appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}
