<script lang="ts">
  import {
    BellPlus,
    ChartArea,
    ChartCandlestick,
    ChartLine,
    ChartNoAxesColumn,
    ChartNoAxesCombined,
    FileSpreadsheet,
    History,
    Percent,
    Redo2,
    Settings,
    Layers2,
    Share,
    Star,
    TableProperties,
    Undo2,
  } from '@lucide/svelte';
  import MobileSheet from './MobileSheet.svelte';
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    activeSymbol: string;
    activePriceStyle: string;
    isWatchlisted: boolean;
    isReplayActive: boolean;
    showPercent: boolean;
    onTogglePercent: (next: boolean) => void;
    onOpenChartSettings: () => void;
    onClose: () => void;
    onPriceStyleChange: (style: string) => void;
    onUndo: () => void;
    onRedo: () => void;
    onToggleWatchlist: () => void;
    onCreateAlert: () => void;
    onOpenDock: (tab: RightDockTab) => void;
    onToggleReplay: () => void;
    onShareSnapshot: () => void;
    onExportCsv: () => void;
  }
  let {
    activeSymbol,
    activePriceStyle,
    isWatchlisted,
    isReplayActive,
    showPercent,
    onTogglePercent,
    onOpenChartSettings,
    onClose,
    onPriceStyleChange,
    onUndo,
    onRedo,
    onToggleWatchlist,
    onCreateAlert,
    onOpenDock,
    onToggleReplay,
    onShareSnapshot,
    onExportCsv,
  }: Props = $props();

  const styles = $derived([
    { id: 'candles', icon: ChartCandlestick, label: $tr('Lilin', 'Lilin', 'Candles') },
    { id: 'bars', icon: ChartNoAxesColumn, label: 'Bar' },
    { id: 'line', icon: ChartLine, label: $tr('Garis', 'Garis', 'Line') },
    { id: 'area', icon: ChartArea, label: 'Area' },
    { id: 'heikinashi', icon: ChartNoAxesCombined, label: 'Heikin' },
  ]);

  /** Mode aktif bisa berada di luar layar karena barisnya digulir ke samping. */
  function revealActive(row: HTMLElement) {
    // Tunggu satu frame: sheet baru punya ukuran setelah dipindah ke body oleh portal
    requestAnimationFrame(() => {
      const active = row.querySelector<HTMLElement>('.active');
      if (active) row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    });
  }

  function run(action: () => void) {
    onClose();
    action();
  }
</script>

{#snippet tile(Icon: any, label: string, action: () => void)}
  <button type="button" class="tile" onclick={action}><Icon size={22} /><span>{label}</span></button>
{/snippet}

<MobileSheet title={activeSymbol} {onClose}>
  <h3>{$tr('Mode candle', 'Mode candle', 'Candle mode')}</h3>
  <div class="styles" use:revealActive role="group" aria-label={$tr('Mode candle', 'Mode candle', 'Candle mode')}>
    {#each styles as style (style.id)}
      {@const Icon = style.icon}
      <button
        type="button"
        class="tile"
        class:active={activePriceStyle === style.id}
        aria-pressed={activePriceStyle === style.id}
        onclick={() => run(() => onPriceStyleChange(style.id))}><Icon size={22} /><span>{style.label}</span></button
      >
    {/each}
  </div>

  <h3>Setup</h3>
  <div class="grid">
    <!-- Undo/redo tidak menutup menu supaya bisa ditekan berulang -->
    {@render tile(Undo2, 'Undo', onUndo)}
    {@render tile(Redo2, 'Redo', onRedo)}
    <button
      type="button"
      class="tile"
      class:active={showPercent}
      role="switch"
      aria-checked={showPercent}
      aria-label={$tr('Persen nang rego sing didemek', 'Persentase ke harga yang disentuh', 'Percent to touched price')}
      onclick={() => onTogglePercent(!showPercent)}
    >
      <Percent size={22} /><span>{$tr('Persen demek', 'Persen sentuh', 'Percent to touch')}</span>
    </button>
    {@render tile(BellPlus, $tr('Gawe alert', 'Buat alert', 'Create alert'), () => run(onCreateAlert))}
    {@render tile(
      Star,
      isWatchlisted
        ? $tr('Busek teko watchlist', 'Hapus dari watchlist', 'Remove from watchlist')
        : $tr('Lebokno watchlist', 'Tambah ke watchlist', 'Add to watchlist'),
      () => run(onToggleWatchlist)
    )}
    {@render tile(Layers2, $tr('Obyek lan indikator', 'Objek dan indikator', 'Objects and indicators'), () =>
      run(() => onOpenDock('objects'))
    )}
  </div>

  <h3>Tools</h3>
  <div class="grid">
    {@render tile(TableProperties, 'Data candle', () => run(() => onOpenDock('datawindow')))}
    {@render tile(History, isReplayActive ? $tr('Tutup Replay', 'Tutup Replay', 'Close Replay') : 'Bar Replay', () =>
      run(onToggleReplay)
    )}
    {@render tile(Share, $tr('Bagekno gambar', 'Bagikan gambar', 'Share image'), () => run(onShareSnapshot))}
    {@render tile(FileSpreadsheet, $tr('Ekspor CSV', 'Ekspor CSV', 'Export CSV'), () => run(onExportCsv))}
    {@render tile(Settings, $tr('Setelan chart', 'Pengaturan grafik', 'Chart settings'), () => run(onOpenChartSettings))}
  </div>
</MobileSheet>

<style>
  button {
    border: none;
    font-family: inherit;
    color: var(--text-main);
    background: var(--bg-elevated);
  }
  h3 {
    margin: 18px 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-muted);
  }
  h3:first-child {
    margin-top: 0;
  }
  /* Lebar kotak sama dengan kolom di bawahnya; barisnya menembus tepi supaya terlihat bisa digulir */
  .styles {
    --edge-l: max(16px, env(safe-area-inset-left));
    --edge-r: max(16px, env(safe-area-inset-right));
    position: relative;
    display: flex;
    gap: 8px;
    margin: 0 calc(-1 * var(--edge-r)) 0 calc(-1 * var(--edge-l));
    padding: 0 var(--edge-r) 0 var(--edge-l);
    scroll-padding: 0 var(--edge-r) 0 var(--edge-l);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .styles::-webkit-scrollbar {
    display: none;
  }
  .styles .tile {
    flex: 0 0 calc((100% - 16px) / 3);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .tile {
    box-sizing: border-box;
    min-width: 0;
    height: 76px;
    padding: 0 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.15;
    text-align: center;
  }
  .tile:active {
    background: var(--bg-hover);
  }
  .tile.active {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
</style>
