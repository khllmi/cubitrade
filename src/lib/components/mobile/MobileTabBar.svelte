<script lang="ts">
  import { ChartCandlestick, List, Menu, ScanSearch } from '@lucide/svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { tr } from '../../i18n';

  type MobileTab = 'chart' | 'watchlist' | 'screener' | 'menu';

  interface Props {
    activeTab: string;
    activeAlertsCount?: number;
    onSelect: (tab: MobileTab) => void;
  }

  let { activeTab, activeAlertsCount = 0, onSelect }: Props = $props();

  const items = $derived([
    { id: 'watchlist' as const, icon: List, label: 'Watchlist' },
    { id: 'chart' as const, icon: ChartCandlestick, label: $tr('Chart', 'Grafik', 'Chart') },
    { id: 'screener' as const, icon: ScanSearch, label: 'Screener' },
    // Alert, plan, dan kalender dibuka dari halaman Menu
    { id: 'menu' as const, icon: Menu, label: 'Menu' },
  ]);
  const highlighted = $derived(items.some((i) => i.id === activeTab) ? activeTab : ['objects', 'datawindow'].includes(activeTab) ? 'chart' : 'menu');
  const activeIndex = $derived(items.findIndex((i) => i.id === highlighted));
  /**
   * Kapsul melebar dari tombol kembali di MobileChartBar (lingkaran 54px di tepi kiri) dan menyusut ke sana.
   * Yang dianimasikan lebarnya, bukan clip-path, supaya garis tepinya utuh; isinya memakai lebar penuh yang tetap.
   */
  function unfold(node: HTMLElement) {
    const full = node.offsetWidth;
    node.style.setProperty('--full', `${full}px`);
    return {
      duration: prefersReducedMotion.current ? 0 : 340,
      easing: cubicOut,
      // Ikon memudar lebih dulu, jadi yang tersisa di ujung animasi hanya lingkaran tombol kembali
      css: (t: number) => `width: ${54 + t * (full - 54)}px; --reveal: ${Math.min(1, Math.max(0, t * 2.2 - 0.25))}; opacity: ${Math.min(1, t * 14)};`,
    };
  }
</script>

<nav class="m-tabs" aria-label={$tr('Navigasi utama', 'Navigasi utama', 'Main navigation')}>
  <div class="capsule" style:--tabs={items.length} transition:unfold|global onintroend={(e) => e.currentTarget.style.removeProperty('--full')}>
    <div class="row">
    <span class="pill" style:transform="translateX({activeIndex * 100}%)" aria-hidden="true"></span>
    {#each items as item (item.id)}
      {@const Icon = item.icon}
      {@const isActive = highlighted === item.id}
      {@const hasAlerts = item.id === 'menu' && activeAlertsCount > 0}
      <button
        type="button"
        class:active={isActive}
        aria-label={hasAlerts ? `${item.label}, ${activeAlertsCount} ${$tr('', 'alert aktif', 'active alerts')}` : item.label}
        aria-current={isActive ? 'page' : undefined}
        onclick={() => onSelect(item.id)}
      >
        <span class="icon">
          <Icon
            size={24}
            strokeWidth={isActive ? 2.5 : 2}
          />
          {#if hasAlerts}<span class="dot"></span>{/if}
        </span>
      </button>
    {/each}
    </div>
  </div>
</nav>

<style>
  .m-tabs {
    position: absolute;
    inset: auto 0 0;
    z-index: 1200;
    height: var(--m-tabbar-h);
    box-sizing: border-box;
    padding: 5px max(var(--m-dock-x), env(safe-area-inset-right)) 0 max(var(--m-dock-x), env(safe-area-inset-left));
    pointer-events: none;
  }
  .capsule {
    height: 54px;
    max-width: 440px;
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--text-main) 16%, transparent);
    border-radius: 27px;
    background: var(--bg-elevated);
    overflow: hidden;
    pointer-events: auto;
  }
  .row {
    position: relative;
    display: flex;
    /* Selama animasi `--full` menahan lebar isi supaya ikon tidak ikut terhimpit */
    width: calc(var(--full, 100%) - 2 * var(--edge));
    --edge: 0px;
    height: 100%;
    padding: 3px;
    box-sizing: border-box;
    opacity: var(--reveal, 1);
  }
  .capsule[style*='--full'] .row {
    --edge: 1px;
  }
  /* Satu penanda yang meluncur antar-tab, bukan latar di tiap tombol */
  .pill {
    position: absolute;
    inset: 3px auto 3px 3px;
    width: calc((100% - 6px) / var(--tabs));
    border-radius: 23px;
    background: color-mix(in srgb, var(--text-main) 24%, transparent);
    transition: transform 0.38s cubic-bezier(0.3, 1.25, 0.5, 1);
  }
  button {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    display: grid;
    place-items: center;
    padding: 0;
    border: none;
    border-radius: 23px;
    background: transparent;
    /* Tab tidak aktif memudar, tetapi tetap cukup kontras untuk dibaca */
    color: color-mix(in srgb, var(--text-main) 48%, var(--bg-elevated));
    cursor: pointer;
    transition:
      background-color 0.2s ease,
      color 0.25s ease;
  }
  button.active {
    color: var(--text-main);
  }
  button:active .icon {
    transform: scale(0.84);
  }
  @media (hover: hover) {
    button:not(.active):hover {
      background: color-mix(in srgb, var(--text-main) 10%, transparent);
    }
    button:not(.active):hover .icon {
      transform: scale(1.12);
    }
  }
  /* Ikon grafik: hanya badan lilin yang terisi, bukan garis sumbunya */
  button.active :global(svg rect) {
    fill: currentColor;
  }
  .icon {
    position: relative;
    display: grid;
    transition: transform 0.2s cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .dot {
    position: absolute;
    right: -4px;
    bottom: 0;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ff3040;
  }
  @media (prefers-reduced-motion: reduce) {
    .pill,
    .icon {
      transition: none;
    }
  }
</style>
