<script lang="ts">
  import { ChartSpline, Ellipsis, PencilLine, Redo2, Undo2, X } from '@lucide/svelte';
  import MobileWheel from './MobileWheel.svelte';
  import { tr } from '../../i18n';
  import type { Timeframe } from '../../types/market';

  interface Props {
    activeSymbol: string;
    activeTimeframe: Timeframe;
    symbols: string[];
    timeframes?: Timeframe[];
    isDrawing: boolean;
    indicatorCount: number;
    onSelectSymbol: (symbol: string) => void;
    onSelectTimeframe: (tf: Timeframe) => void;
    onOpenSymbolSearch: () => void;
    onOpenTimeframes: () => void;
    onOpenDraw: () => void;
    onCancelDraw: () => void;
    onOpenIndicators: () => void;
    onOpenMore: () => void;
    onUndo: () => void;
    onRedo: () => void;
  }

  let {
    activeSymbol,
    activeTimeframe,
    symbols,
    timeframes = [],
    isDrawing,
    indicatorCount,
    onSelectSymbol,
    onSelectTimeframe,
    onOpenSymbolSearch,
    onOpenTimeframes,
    onOpenDraw,
    onCancelDraw,
    onOpenIndicators,
    onOpenMore,
    onUndo,
    onRedo,
  }: Props = $props();

  // Entri watchlist bisa memakai awalan bursa (mis. "YAHOO:BBCA.JK")
  const bare = (s: string) => s.slice(s.lastIndexOf(':') + 1);

  const symbolItems = $derived.by(() => {
    const list = symbols.map((s) => ({ id: s, label: bare(s) }));
    return list.some((i) => i.label === bare(activeSymbol))
      ? list
      : [{ id: activeSymbol, label: bare(activeSymbol) }, ...list];
  });
  const activeSymbolId = $derived(
    symbolItems.find((i) => i.id === activeSymbol)?.id ??
      symbolItems.find((i) => i.label === bare(activeSymbol))?.id ??
      activeSymbol
  );
  const timeframeItems = $derived(
    (timeframes.includes(activeTimeframe) ? timeframes : [activeTimeframe, ...timeframes]).map((tf) => ({
      id: tf as string,
      label: tf as string,
    }))
  );
</script>

<div class="bar" role="toolbar" aria-label={$tr('Alat chart', 'Alat grafik', 'Chart tools')}>
  <div class="symbol">
    <MobileWheel
      items={symbolItems}
      value={activeSymbolId}
      label={$tr('Simbol', 'Simbol', 'Symbol')}
      onChange={onSelectSymbol}
      onTap={onOpenSymbolSearch}
    />
  </div>
  <div class="timeframe">
    <MobileWheel
      items={timeframeItems}
      value={activeTimeframe}
      label="Timeframe"
      onChange={(tf) => onSelectTimeframe(tf as Timeframe)}
      onTap={onOpenTimeframes}
    />
  </div>

  <button
    type="button"
    class:active={isDrawing}
    aria-label={isDrawing
      ? $tr('Batal nggambar', 'Batal menggambar', 'Cancel drawing')
      : $tr('Alat gambar', 'Alat gambar', 'Drawing tools')}
    onclick={() => (isDrawing ? onCancelDraw() : onOpenDraw())}
  >
    {#if isDrawing}<X size={23} />{:else}<PencilLine size={23} />{/if}
  </button>
  <button type="button" aria-label={$tr('Indikator', 'Indikator', 'Indicators')} onclick={onOpenIndicators}>
    <ChartSpline size={23} />
    {#if indicatorCount > 0}<span class="count mono-nums">{indicatorCount}</span>{/if}
  </button>
  <button type="button" aria-label={$tr('Pilihan chart', 'Opsi grafik', 'Chart options')} onclick={onOpenMore}>
    <Ellipsis size={23} />
  </button>
  <span class="divider"></span>
  <button type="button" class="quiet" aria-label="Undo" onclick={onUndo}><Undo2 size={21} /></button>
  <button type="button" class="quiet" aria-label="Redo" onclick={onRedo}><Redo2 size={21} /></button>
</div>

<style>
  .bar {
    position: relative;
    z-index: 50;
    flex-shrink: 0;
    height: 56px;
    display: flex;
    align-items: center;
    padding: 0 max(4px, env(safe-area-inset-right)) 0 max(16px, env(safe-area-inset-left));
    background: var(--bg-container);
    border-bottom: 1px solid var(--border-subtle);
    overflow-x: auto;
    scrollbar-width: none;
  }
  .bar::-webkit-scrollbar {
    display: none;
  }
  .symbol {
    flex: 1 1 104px;
    min-width: 96px;
  }
  .symbol :global(.wheel) {
    width: 100%;
  }
  .timeframe {
    flex: 0 0 46px;
    margin-left: 6px;
  }
  .timeframe :global(.wheel) {
    width: 46px;
  }
  .bar > button {
    position: relative;
    flex: 0 0 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--text-main);
  }
  .bar > button.quiet {
    flex-basis: 40px;
    color: var(--text-muted);
  }
  .bar > button.active {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .count {
    position: absolute;
    top: 4px;
    right: 2px;
    min-width: 15px;
    padding: 0 3px;
    box-sizing: border-box;
    border-radius: 8px;
    background: var(--brand-primary);
    color: var(--on-brand-primary);
    font-size: 10px;
    font-weight: 700;
    line-height: 15px;
    text-align: center;
  }
  .divider {
    flex: 0 0 1px;
    height: 28px;
    margin: 0 2px;
    background: var(--border-bright);
  }
</style>
