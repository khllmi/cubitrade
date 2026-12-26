<script lang="ts">
  import { Bell, ChartCandlestick, List, Menu, Target } from '@lucide/svelte';
  import { tr } from '../../i18n';

  type MobileTab = 'chart' | 'watchlist' | 'alerts' | 'plan' | 'menu';

  interface Props {
    activeTab: string;
    activeAlertsCount?: number;
    onSelect: (tab: MobileTab) => void;
  }

  let { activeTab, activeAlertsCount = 0, onSelect }: Props = $props();

  const items = $derived([
    { id: 'watchlist' as const, icon: List, canFill: false, label: 'Watchlist' },
    { id: 'chart' as const, icon: ChartCandlestick, canFill: false, label: $tr('Chart', 'Grafik', 'Chart') },
    { id: 'alerts' as const, icon: Bell, canFill: true, label: 'Alert' },
    { id: 'plan' as const, icon: Target, canFill: false, label: 'Plan' },
    { id: 'menu' as const, icon: Menu, canFill: false, label: 'Menu' },
  ]);
  const highlighted = $derived(items.some((i) => i.id === activeTab) ? activeTab : ['objects', 'datawindow'].includes(activeTab) ? 'chart' : 'menu');
</script>

<nav class="m-tabs" aria-label={$tr('Navigasi utama', 'Navigasi utama', 'Main navigation')}>
  <div class="capsule">
    {#each items as item (item.id)}
      {@const Icon = item.icon}
      {@const isActive = highlighted === item.id}
      {@const hasAlerts = item.id === 'alerts' && activeAlertsCount > 0}
      <button
        type="button"
        class:active={isActive}
        aria-label={hasAlerts ? `${item.label} (${activeAlertsCount})` : item.label}
        aria-current={isActive ? 'page' : undefined}
        onclick={() => onSelect(item.id)}
      >
        <span class="icon">
          <Icon
            size={24}
            strokeWidth={isActive ? 2.5 : 2}
            fill={isActive && item.canFill ? 'currentColor' : 'none'}
          />
          {#if hasAlerts}<span class="dot"></span>{/if}
        </span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .m-tabs {
    position: absolute;
    inset: auto 0 0;
    z-index: 1200;
    height: var(--m-tabbar-h);
    box-sizing: border-box;
    background: var(--bg-surface);
    padding: 5px max(22px, env(safe-area-inset-right)) 0 max(22px, env(safe-area-inset-left));
  }
  .capsule {
    display: flex;
    height: 54px;
    max-width: 440px;
    margin: 0 auto;
    padding: 3px;
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--text-main) 16%, transparent);
    border-radius: 27px;
    background: var(--bg-elevated);
  }
  button {
    flex: 1 1 0;
    min-width: 0;
    display: grid;
    place-items: center;
    padding: 0;
    border: none;
    border-radius: 23px;
    background: transparent;
    color: var(--text-main);
    cursor: pointer;
    transition: background-color 0.15s ease;
  }
  button.active {
    background: color-mix(in srgb, var(--text-main) 24%, transparent);
  }
  /* Ikon grafik: hanya badan lilin yang terisi, bukan garis sumbunya */
  button.active :global(svg rect) {
    fill: currentColor;
  }
  .icon {
    position: relative;
    display: grid;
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
</style>
