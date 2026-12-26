<script lang="ts">
  import { ArrowLeft, ChartSpline, Ellipsis, PencilLine, X } from '@lucide/svelte';
  import SymbolLogo from '../common/SymbolLogo.svelte';
  import MobileWheel from './MobileWheel.svelte';
  import { tr } from '../../i18n';
  import { resolveInstrumentIdentity } from '../../services/instrumentIdentity';
  import type { Timeframe } from '../../types/market';

  interface Props {
    activeSymbol: string;
    activeProviderId: string;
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
    onBack: () => void;
    /** Tertutup halaman lain: tetap terpasang supaya tinggi grafik tidak berubah. */
    isCovered?: boolean;
  }

  let {
    activeSymbol,
    activeProviderId,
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
    onBack,
    isCovered = false,
  }: Props = $props();

  // Entri watchlist bisa memakai awalan bursa (mis. "YAHOO:BBCA.JK")
  const bare = (s: string) => s.slice(s.lastIndexOf(':') + 1);

  const identity = $derived(resolveInstrumentIdentity(activeSymbol, { activeVenue: activeProviderId }));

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

<div class="bar" class:covered={isCovered} inert={isCovered} role="toolbar" aria-label={$tr('Alat chart', 'Alat grafik', 'Chart tools')}>
  <div class="bubble pair">
    <button type="button" class="logo" tabindex="-1" aria-hidden="true" onclick={onOpenSymbolSearch}>
      <SymbolLogo
        baseAsset={identity.base}
        quoteAsset={identity.quote}
        symbol={activeSymbol}
        provider={identity.providerId}
        size={26}
      />
    </button>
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
  </div>

  <div class="bubble tools">
    <button
      type="button"
      class="tool"
      class:active={isDrawing}
      aria-label={isDrawing
        ? $tr('Batal nggambar', 'Batal menggambar', 'Cancel drawing')
        : $tr('Alat gambar', 'Alat gambar', 'Drawing tools')}
      onclick={() => (isDrawing ? onCancelDraw() : onOpenDraw())}
    >
      <span class="icon">{#if isDrawing}<X size={22} />{:else}<PencilLine size={22} />{/if}</span>
    </button>
    <button type="button" class="tool" aria-label={$tr('Indikator', 'Indikator', 'Indicators')} onclick={onOpenIndicators}>
      <span class="icon"><ChartSpline size={22} /></span>
      {#if indicatorCount > 0}<span class="count mono-nums">{indicatorCount}</span>{/if}
    </button>
    <button type="button" class="tool" aria-label={$tr('Pilihan chart', 'Opsi grafik', 'Chart options')} onclick={onOpenMore}>
      <span class="icon"><Ellipsis size={22} /></span>
    </button>
  </div>

  <button
    type="button"
    class="bubble back"
    aria-label={$tr('Balik nang watchlist', 'Kembali ke watchlist', 'Back to watchlist')}
    onclick={onBack}
  >
    <span class="icon"><ArrowLeft size={23} /></span>
  </button>
</div>

<style>
  .bar {
    position: relative;
    z-index: 50;
    flex-shrink: 0;
    height: var(--m-tabbar-h);
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 5px max(var(--m-dock-x), env(safe-area-inset-right)) 0 max(var(--m-dock-x), env(safe-area-inset-left));
    background: var(--m-dock-bg);
  }
  .bubble {
    height: 54px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    border: 1px solid color-mix(in srgb, var(--text-main) 16%, transparent);
    border-radius: 27px;
    background: var(--bg-elevated);
    overflow: hidden;
  }
  button {
    display: grid;
    place-items: center;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--text-main);
  }

  /* Saat kembali, dua gelembung menyusut masuk ke tombol kembali, tempat bilah tab lalu terbuka */
  .pair,
  .tools {
    transform-origin: right center;
    transition:
      transform 0.34s cubic-bezier(0.3, 1.15, 0.5, 1),
      opacity 0.2s ease;
  }
  .covered .pair {
    transform: translateX(calc(100% - 10px)) scale(0.3);
    opacity: 0;
  }
  .covered .tools {
    transform: translateX(62px) scale(0.3);
    opacity: 0;
  }

  .pair {
    flex: 1 1 0;
    min-width: 0;
    max-width: 260px;
    padding: 0 11px 0 12px;
    gap: 7px;
  }
  .logo {
    flex: 0 0 26px;
    height: 52px;
  }
  .symbol {
    flex: 1 1 0;
    min-width: 0;
  }
  .symbol :global(.wheel) {
    width: 100%;
  }
  .pair :global(.wheel span) {
    font-size: 14px;
    text-overflow: clip;
  }
  /* Nama panjang memudar di tepi, bukan terpotong tajam */
  .symbol {
    mask-image: linear-gradient(to right, #000 calc(100% - 8px), transparent);
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 8px), transparent);
  }
  .timeframe {
    flex: 0 0 29px;
  }
  .timeframe :global(.wheel) {
    width: 29px;
    text-align: right;
  }

  .tools {
    flex: 0 0 auto;
    margin-left: auto;
    padding: 0 4px;
  }
  .tool {
    position: relative;
    width: 38px;
    height: 46px;
    border-radius: 23px;
    transition: background-color 0.2s ease;
  }
  .tool.active {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .count {
    position: absolute;
    top: 6px;
    right: 1px;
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
  .back {
    flex: 0 0 54px;
    display: grid;
  }

  .icon {
    display: grid;
    transition: transform 0.2s cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  button:active .icon {
    transform: scale(0.84);
  }
  @media (hover: hover) {
    .tool:not(.active):hover {
      background: color-mix(in srgb, var(--text-main) 10%, transparent);
    }
    .back:hover .icon {
      transform: translateX(-3px);
    }
  }
  /* Layar kecil (iPhone SE): nama simbol lebih penting daripada logo */
  @media (max-width: 374px) {
    .logo {
      display: none;
    }
    .pair {
      padding-left: 15px;
    }
    .bar {
      gap: 6px;
    }
    .tool {
      width: 36px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pair,
    .tools,
    .icon {
      transition: none;
    }
  }
</style>
