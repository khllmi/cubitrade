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
    Settings,
    Layers2,
    Share,
    Star,
    TableProperties,
  } from '@lucide/svelte';
  import ToggleSwitch from '../common/ToggleSwitch.svelte';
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

  function run(action: () => void) {
    onClose();
    action();
  }
</script>

{#snippet entry(Icon: any, label: string, action: () => void)}
  <button type="button" class="entry" onclick={() => run(action)}><Icon size={21} /><span>{label}</span></button>
{/snippet}

<MobileSheet title={activeSymbol} {onClose}>
  <div class="styles" role="group" aria-label={$tr('Gaya chart', 'Gaya grafik', 'Chart style')}>
    {#each styles as style (style.id)}
      {@const Icon = style.icon}
      <button
        type="button"
        class:active={activePriceStyle === style.id}
        aria-pressed={activePriceStyle === style.id}
        onclick={() => run(() => onPriceStyleChange(style.id))}><Icon size={21} /><span>{style.label}</span></button
      >
    {/each}
  </div>

  <div class="entry">
    <Percent size={21} />
    <span class="grow">{$tr('Persen nang rego sing didemek', 'Persentase ke harga yang disentuh', 'Percent to touched price')}</span>
    <ToggleSwitch
      checked={showPercent}
      label={$tr('Persen nang rego sing didemek', 'Persentase ke harga yang disentuh', 'Percent to touched price')}
      onchange={onTogglePercent}
    />
  </div>
  {@render entry(BellPlus, $tr('Gawe alert rego', 'Buat alert harga', 'Create price alert'), onCreateAlert)}
  {@render entry(
    Star,
    isWatchlisted
      ? $tr('Busek teko watchlist', 'Hapus dari watchlist', 'Remove from watchlist')
      : $tr('Lebokno watchlist', 'Tambah ke watchlist', 'Add to watchlist'),
    onToggleWatchlist
  )}
  {@render entry(Layers2, $tr('Obyek lan indikator', 'Objek dan indikator', 'Objects and indicators'), () => onOpenDock('objects'))}
  {@render entry(TableProperties, 'Data candle', () => onOpenDock('datawindow'))}
  {@render entry(History, isReplayActive ? $tr('Tutup Replay', 'Tutup Replay', 'Close Replay') : 'Bar Replay', onToggleReplay)}
  {@render entry(Share, $tr('Bagekno gambar chart', 'Bagikan gambar grafik', 'Share chart image'), onShareSnapshot)}
  {@render entry(FileSpreadsheet, $tr('Ekspor data CSV', 'Ekspor data CSV', 'Export CSV data'), onExportCsv)}
  {@render entry(Settings, $tr('Setelan chart', 'Pengaturan grafik', 'Chart settings'), onOpenChartSettings)}
</MobileSheet>

<style>
  button {
    border: none;
    background: transparent;
    font-family: inherit;
    color: var(--text-main);
  }
  .styles {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    margin-bottom: 8px;
  }
  .styles button {
    height: 58px;
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-radius: 10px;
    background: var(--bg-elevated);
    font-size: 12px;
    font-weight: 600;
  }
  .styles .active {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .grow {
    flex: 1;
  }
  .entry {
    box-sizing: border-box;
    color: var(--text-main);
    width: 100%;
    min-height: 50px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 16px;
    text-align: left;
  }
  .entry:last-child {
    border-bottom: none;
  }
  .entry :global(svg) {
    color: var(--text-muted);
  }
</style>
