<script lang="ts">
  import { ChevronDown, Layers, PencilLine, Star } from '@lucide/svelte';
  import SymbolLogo from '../common/SymbolLogo.svelte';
  import { resolveInstrumentIdentity } from '../../services/instrumentIdentity';
  import { formatPriceWithQuoteSymbol } from '../../services/priceScaleLabelService';
  import { tr } from '../../i18n';
  import type { Timeframe } from '../../types/market';

  interface Props {
    activeSymbol: string;
    activeProviderId: string;
    activeTimeframe: Timeframe;
    favoriteTimeframes?: Timeframe[];
    livePrice: number | null;
    change24h: number | null;
    isWatchlisted: boolean;
    isDrawOpen: boolean;
    onOpenSymbolSearch: () => void;
    onToggleWatchlist: () => void;
    onToggleDraw: () => void;
    onOpenIndicators: () => void;
    onTimeframeChange: (tf: Timeframe) => void;
  }

  let {
    activeSymbol,
    activeProviderId,
    activeTimeframe,
    favoriteTimeframes = [],
    livePrice,
    change24h,
    isWatchlisted,
    isDrawOpen,
    onOpenSymbolSearch,
    onToggleWatchlist,
    onToggleDraw,
    onOpenIndicators,
    onTimeframeChange,
  }: Props = $props();

  const CORE_TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'] as Timeframe[];
  const identity = $derived(resolveInstrumentIdentity(activeSymbol, { activeVenue: activeProviderId }));
  const timeframes = $derived.by(() => {
    const list = favoriteTimeframes.length > 0 ? favoriteTimeframes : CORE_TIMEFRAMES;
    return list.includes(activeTimeframe) ? list : [activeTimeframe, ...list];
  });
  const isUp = $derived((change24h ?? 0) >= 0);
</script>

<header class="m-top">
  <div class="m-row">
    <button type="button" class="m-symbol" onclick={onOpenSymbolSearch}>
      <SymbolLogo
        baseAsset={identity.base}
        quoteAsset={identity.quote}
        symbol={activeSymbol}
        provider={activeProviderId}
        size="sm"
      />
      <span class="m-symbol-text">
        <span class="m-symbol-name">{activeSymbol}<ChevronDown size={14} /></span>
        <span class="m-price mono-nums">
          {#if livePrice}
            {formatPriceWithQuoteSymbol(livePrice, identity.quote, activeSymbol)}
            {#if change24h !== null}
              <span class={isUp ? 'up' : 'down'}>{isUp ? '+' : ''}{change24h.toFixed(2)}%</span>
            {/if}
          {:else}
            {activeProviderId.toUpperCase()}
          {/if}
        </span>
      </span>
    </button>

    <button
      type="button"
      class="m-icon"
      class:starred={isWatchlisted}
      aria-pressed={isWatchlisted}
      aria-label={$tr('Watchlist', 'Simpan ke watchlist', 'Save to watchlist')}
      onclick={onToggleWatchlist}
    >
      <Star size={20} fill={isWatchlisted ? 'currentColor' : 'none'} />
    </button>
    <button
      type="button"
      class="m-icon"
      aria-label={$tr('Indikator', 'Indikator', 'Indicators')}
      onclick={onOpenIndicators}
    >
      <Layers size={20} />
    </button>
    <button
      type="button"
      class="m-icon"
      class:active={isDrawOpen}
      aria-pressed={isDrawOpen}
      aria-label={$tr('Alat gambar', 'Alat gambar', 'Drawing tools')}
      onclick={onToggleDraw}
    >
      <PencilLine size={20} />
    </button>
  </div>

  <div class="m-timeframes" role="group" aria-label="Timeframe">
    {#each timeframes as tf (tf)}
      <button
        type="button"
        class="m-tf mono-nums"
        class:active={tf === activeTimeframe}
        aria-pressed={tf === activeTimeframe}
        onclick={() => onTimeframeChange(tf)}
      >
        {tf}
      </button>
    {/each}
  </div>
</header>

<style>
  .m-top {
    flex-shrink: 0;
    background: var(--bg-container);
    padding-top: env(safe-area-inset-top);
    padding-left: env(safe-area-inset-left);
    padding-right: env(safe-area-inset-right);
    z-index: 60;
  }
  .m-row {
    display: flex;
    align-items: center;
    padding: 4px 6px 2px 12px;
  }
  button {
    border: none;
    background: transparent;
    color: var(--text-main);
    font-family: inherit;
    cursor: pointer;
  }
  .m-symbol {
    flex: 1;
    min-width: 0;
    height: 46px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0;
    text-align: left;
  }
  .m-symbol-text {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .m-symbol-name {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.2;
  }
  .m-price {
    font-size: 13px;
    color: var(--text-muted);
    white-space: nowrap;
  }
  .up {
    color: var(--bull-text);
  }
  .down {
    color: var(--bear-color);
  }
  .m-icon {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    border-radius: 10px;
  }
  .m-icon.starred {
    color: var(--status-warn);
  }
  .m-icon.active {
    color: var(--brand-cyan);
    background: var(--bg-elevated);
  }
  .m-timeframes {
    display: flex;
    gap: 2px;
    padding: 0 8px 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .m-timeframes::-webkit-scrollbar {
    display: none;
  }
  .m-tf {
    flex: 1 0 auto;
    min-width: 44px;
    height: 36px;
    padding: 0 10px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .m-tf.active {
    background: var(--bg-elevated);
    color: var(--text-main);
  }
  @media (max-height: 500px) {
    .m-top {
      display: flex;
      align-items: center;
    }
    .m-row {
      flex: 0 0 auto;
      padding-block: 0;
    }
    .m-timeframes {
      flex: 1;
      padding: 0 8px;
    }
  }
</style>
