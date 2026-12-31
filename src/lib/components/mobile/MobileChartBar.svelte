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
    backLabel: string;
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
    backLabel,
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
  <button
    type="button"
    class="bubble back"
    aria-label={backLabel}
    onclick={onBack}
  >
    <span class="icon"><ArrowLeft size={23} /></span>
  </button>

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
      <span class="sizer" aria-hidden="true">{bare(activeSymbol)}</span>
      <MobileWheel
        items={symbolItems}
        value={activeSymbolId}
        label={$tr('Simbol', 'Simbol', 'Symbol')}
        onChange={onSelectSymbol}
        onTap={onOpenSymbolSearch}
      />
    </div>
    <div class="timeframe">
      <span class="sizer" aria-hidden="true">{activeTimeframe}</span>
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

  /*
   * Saat kembali, dua gelembung meluncur masuk ke tombol kembali di kiri, dan bilah tab terbuka dari
   * tombol yang sama di atasnya. Durasi dan kurvanya disamakan dengan `unfold` di MobileTabBar.
   */
  .pair,
  .tools {
    transform-origin: left center;
    transition:
      transform 0.34s cubic-bezier(0.215, 0.61, 0.355, 1),
      opacity 0.22s ease-out;
  }
  /* Saat grafik dibuka, gelembung alat menyusul sedikit di belakang gelembung pair */
  .tools {
    transition-delay: 0.04s;
  }
  .covered .pair {
    transform: translateX(-62px) scale(0.6);
    opacity: 0;
  }
  .covered .tools {
    transform: translateX(-150px) scale(0.6);
    opacity: 0;
    transition-delay: 0s;
  }

  /* Lebar mengikuti isinya, jadi jarak logo, nama, timeframe, dan tepi selalu sama untuk pair apa pun */
  .pair {
    flex: 0 1 auto;
    min-width: 0;
    padding: 0 18px 0 13px;
  }
  .logo {
    flex: 0 0 26px;
    height: 52px;
  }
  .symbol,
  .timeframe {
    position: relative;
    height: 56px;
    font-size: 14px;
    font-weight: 600;
  }
  .sizer {
    display: block;
    visibility: hidden;
    white-space: nowrap;
  }
  .pair :global(.wheel) {
    position: absolute;
    inset: 0;
    width: 100%;
  }
  .pair :global(.wheel span) {
    font-size: 14px;
    text-overflow: clip;
  }
  /* Nama yang tidak muat memudar di 6px terakhir, bukan terpotong tajam */
  .symbol {
    flex: 0 1 auto;
    min-width: 0;
    margin-left: 8px;
    padding-right: 6px;
    overflow: hidden;
    mask-image: linear-gradient(to right, #000 calc(100% - 6px), transparent);
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 6px), transparent);
  }
  .timeframe {
    flex: 0 0 auto;
    margin-left: 5px;
  }
  /* Area sentuh melebar sampai tepi gelembung walau tulisannya pendek */
  .timeframe :global(.wheel) {
    inset: 0 -18px 0 -5px;
    width: auto;
    padding-left: 5px;
    padding-right: 0;
  }

  /* Mengisi sisa lebar supaya celah antargelembung selalu sama */
  .tools {
    flex: 1 0 auto;
    max-width: 200px;
    justify-content: space-evenly;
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
      padding-left: 9px;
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
