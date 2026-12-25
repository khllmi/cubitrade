import { formatPriceLabel } from './priceScaleLabelService';

/**
 * Label garis silang dua baris (harga + jarak persen dari harga terakhir), serta garis silang yang menetap
 * setelah layar disentuh.
 *
 * Bawaan Vela di layar sentuh: garis silang hanya tampil selama layar ditahan. Saat fitur ini menyala, ketukan atau
 * tahan-lalu-lepas membiarkannya tetap tampil; sentuhan berikutnya menghapusnya.
 */
let isEnabled = true;
const labels = new Set<{ render: () => void; clear: () => void }>();

export function setCrosshairPercentEnabled(enabled: boolean): void {
  if (isEnabled === enabled) return;
  isEnabled = enabled;
  for (const label of labels) {
    if (!enabled) label.clear();
    label.render();
  }
}

/** Kenaikan atau penurunan yang dibutuhkan dari `last` untuk mencapai `target`, mis. `+14.05%`. */
export function formatPercentToTarget(target: number, last: number): string | null {
  if (!Number.isFinite(target) || !Number.isFinite(last) || last <= 0) return null;
  const pct = (target / last - 1) * 100;
  const rounded = Number(pct.toFixed(2));
  return `${rounded > 0 ? '+' : ''}${(rounded === 0 ? 0 : rounded).toFixed(2)}%`;
}

const LABEL_HALF_HEIGHT = 19;
const LIVE_REFRESH_MS = 250;

export function attachCrosshairPercentLabel(native: any): void {
  const input = native?.input;
  const deps = input?.deps;
  const el: HTMLElement | null = input?.el ?? null;
  if (!deps || !el || native.__crosshairPercentAttached || typeof deps.onPointerMove !== 'function') return;
  native.__crosshairPercentAttached = true;

  const chip = document.createElement('div');
  chip.className = 'crosshair-percent-chip mono-nums';
  chip.hidden = true;
  const priceEl = chip.appendChild(document.createElement('span'));
  const percentEl = chip.appendChild(document.createElement('strong'));
  (el.parentElement ?? el).appendChild(chip);

  let isPinned = false;
  let wasPinnedOnPress = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  const stopTimer = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };

  const render = () => {
    if (!chip.isConnected) {
      stopTimer();
      labels.delete(label);
      return;
    }
    const cross = native.scene?.crosshair;
    const pane = isEnabled && cross ? native.paneNodeAtY?.(cross.y) : null;
    const bars = native.bars;
    const last = Array.isArray(bars) ? bars[bars.length - 1]?.close : undefined;
    const target = pane?.kind === 'price' ? native.coords?.yToPrice?.(cross.y, pane.scale, pane.bounds) : undefined;
    const percent = formatPercentToTarget(target, last);
    if (percent === null) {
      chip.hidden = true;
      stopTimer();
      return;
    }
    priceEl.textContent = formatPriceLabel(target);
    percentEl.textContent = percent;
    const y = Math.min(Math.max(cross.y, LABEL_HALF_HEIGHT), native.coords.height - LABEL_HALF_HEIGHT);
    chip.style.top = `${el.offsetTop + y}px`;
    chip.style.minWidth = `${Math.max(0, el.clientWidth - native.coords.width - 1)}px`;
    chip.hidden = false;
    // Harga terakhir terus bergerak walaupun garis silang diam
    timer ??= setInterval(render, LIVE_REFRESH_MS);
  };

  const origPointerMove = deps.onPointerMove;
  const clear = () => {
    if (!isPinned) return;
    isPinned = false;
    origPointerMove.call(deps, null, null);
  };
  const label = { render, clear };
  labels.add(label);

  deps.onPointerMove = function (x: number | null, y: number | null) {
    // `pointerleave` menyusul setiap jari diangkat; garis yang menetap hanya dihapus lewat clear()
    if (x === null && isPinned) return;
    // Lepas dari tahan-geser: biarkan garis silang di posisi terakhir
    if (isEnabled && x === null && input.dragging && input.region === 'crosshair' && native.scene?.crosshair) {
      isPinned = true;
      return;
    }
    if (x !== null) isPinned = false;
    origPointerMove.call(deps, x, y);
    render();
  };

  let isTouch = false;
  el.addEventListener(
    'pointerdown',
    (e) => {
      isTouch = e.pointerType === 'touch';
      if (!isTouch || !e.isPrimary) return;
      wasPinnedOnPress = isPinned;
      clear();
      render();
    },
    { capture: true }
  );

  const origClick = deps.onClick;
  if (typeof origClick === 'function') {
    deps.onClick = function (x: number, y: number) {
      origClick.call(deps, x, y);
      if (!isEnabled || !isTouch || wasPinnedOnPress) return;
      // Engine menghapus garis silang tepat setelah callback ini, jadi pasang sesudahnya
      queueMicrotask(() => {
        origPointerMove.call(deps, x, y);
        isPinned = Boolean(native.scene?.crosshair);
        render();
      });
    };
  }
}
