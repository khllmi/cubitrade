<script lang="ts">
  import {
    Calendar,
    CircleHelp,
    Code,
    FileSpreadsheet,
    History,
    Layers2,
    MessageSquareText,
    Moon,
    Settings,
    Share,
    TableProperties,
    Zap,
  } from '@lucide/svelte';
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    isOpen: boolean;
    /** Fitur yang butuh Rust Core (Rembug) hanya tampil di build native. */
    isNative: boolean;
    activePriceStyle: string;
    colorModePreference: string;
    isReplayActive: boolean;
    showOrder: boolean;
    onClose: () => void;
    onOpenDock: (tab: RightDockTab) => void;
    onOpenPine: () => void;
    onToggleReplay: () => void;
    onShareSnapshot: () => void;
    onExportCsv: () => void;
    onPriceStyleChange: (style: string) => void;
    onCycleColorMode: () => void;
    onOpenHelp: () => void;
    onOpenSettings: () => void;
  }

  let {
    isOpen,
    isNative,
    activePriceStyle,
    colorModePreference,
    isReplayActive,
    showOrder,
    onClose,
    onOpenDock,
    onOpenPine,
    onToggleReplay,
    onShareSnapshot,
    onExportCsv,
    onPriceStyleChange,
    onCycleColorMode,
    onOpenHelp,
    onOpenSettings,
  }: Props = $props();

  const styles = $derived([
    { id: 'candles', label: $tr('Lilin', 'Lilin', 'Candles') },
    { id: 'bars', label: 'Bar' },
    { id: 'line', label: $tr('Garis', 'Garis', 'Line') },
    { id: 'area', label: 'Area' },
    { id: 'heikinashi', label: 'Heikin' },
  ]);
  const modeLabel = $derived(
    colorModePreference === 'dark'
      ? $tr('Peteng', 'Gelap', 'Dark')
      : colorModePreference === 'light'
        ? $tr('Padhang', 'Terang', 'Light')
        : $tr('Melu iPhone', 'Ikut iPhone', 'Match iPhone')
  );

  function run(action: () => void) {
    onClose();
    action();
  }
</script>

{#snippet entry(Icon: any, label: string, action: () => void, hint = '')}
  <button type="button" class="entry" onclick={() => run(action)}>
    <Icon size={20} />
    <span>{label}</span>
    {#if hint}<span class="hint">{hint}</span>{/if}
  </button>
{/snippet}

{#if isOpen}
  <button type="button" class="mobile-sheet-scrim" aria-label={$tr('Tutup', 'Tutup', 'Close')} onclick={onClose}></button>
  <div class="m-sheet" role="dialog" aria-label={$tr('Liyane', 'Lainnya', 'More')}>
    <div class="styles" role="group" aria-label={$tr('Gaya chart', 'Gaya grafik', 'Chart style')}>
      {#each styles as style (style.id)}
        <button
          type="button"
          class:active={activePriceStyle === style.id}
          aria-pressed={activePriceStyle === style.id}
          onclick={() => run(() => onPriceStyleChange(style.id))}>{style.label}</button
        >
      {/each}
    </div>

    <div class="group">
      {@render entry(Layers2, $tr('Obyek lan indikator', 'Objek dan indikator', 'Objects and indicators'), () => onOpenDock('objects'))}
      {@render entry(TableProperties, $tr('Data candle', 'Data candle', 'Candle data'), () => onOpenDock('datawindow'))}
      {@render entry(Calendar, $tr('Kalender ekonomi', 'Kalender ekonomi', 'Economic calendar'), () => onOpenDock('events'))}
      {@render entry(History, isReplayActive ? $tr('Tutup Replay', 'Tutup Replay', 'Close Replay') : 'Bar Replay', onToggleReplay)}
      {@render entry(Code, 'Pine Script', onOpenPine)}
      {#if isNative}
        {@render entry(MessageSquareText, 'Rembug (AI)', () => onOpenDock('chat'))}
      {/if}
      {#if showOrder}
        {@render entry(Zap, 'Order', () => onOpenDock('order'))}
      {/if}
    </div>

    <div class="group">
      {@render entry(Share, $tr('Bagekno gambar chart', 'Bagikan gambar grafik', 'Share chart image'), onShareSnapshot)}
      {@render entry(FileSpreadsheet, $tr('Ekspor data CSV', 'Ekspor data CSV', 'Export CSV data'), onExportCsv)}
    </div>

    <div class="group">
      {@render entry(Moon, $tr('Mode tampilan', 'Mode tampilan', 'Appearance'), onCycleColorMode, modeLabel)}
      {@render entry(CircleHelp, $tr('Pandhuan sentuhan', 'Panduan sentuhan', 'Touch guide'), onOpenHelp)}
      {@render entry(Settings, $tr('Setelan', 'Pengaturan', 'Settings'), onOpenSettings)}
    </div>
  </div>
{/if}

<style>
  .m-sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--m-tabbar-h);
    z-index: 1110;
    max-height: calc(var(--app-height, 100dvh) - var(--m-tabbar-h) - env(safe-area-inset-top) - 40px);
    overflow-y: auto;
    padding: 14px max(12px, env(safe-area-inset-right)) 12px max(12px, env(safe-area-inset-left));
    background: var(--bg-shell);
    border-radius: 16px 16px 0 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .group {
    background: var(--bg-container);
    border-radius: 12px;
    overflow: hidden;
  }
  button {
    border: none;
    font-family: inherit;
    cursor: pointer;
  }
  .entry {
    width: 100%;
    min-height: 48px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 14px;
    background: transparent;
    color: var(--text-main);
    font-size: 16px;
    text-align: left;
  }
  .entry + .entry {
    border-top: 1px solid var(--border-subtle);
  }
  .entry :global(svg) {
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .hint {
    margin-left: auto;
    color: var(--text-muted);
    font-size: 14px;
  }
  .styles {
    flex-shrink: 0;
    display: flex;
    padding: 3px;
    background: var(--bg-container);
    border-radius: 12px;
  }
  .styles button {
    flex: 1;
    height: 38px;
    border-radius: 9px;
    background: transparent;
    color: var(--text-muted);
    font-size: 14px;
    font-weight: 600;
  }
  .styles button.active {
    background: var(--bg-elevated);
    color: var(--text-main);
  }
</style>
