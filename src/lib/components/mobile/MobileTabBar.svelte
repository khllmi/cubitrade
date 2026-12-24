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
    { id: 'watchlist' as const, icon: List, label: 'Watchlist' },
    { id: 'chart' as const, icon: ChartCandlestick, label: $tr('Chart', 'Grafik', 'Chart') },
    { id: 'alerts' as const, icon: Bell, label: 'Alert' },
    { id: 'plan' as const, icon: Target, label: 'Plan' },
    { id: 'menu' as const, icon: Menu, label: 'Menu' },
  ]);
  const highlighted = $derived(items.some((i) => i.id === activeTab) ? activeTab : ['objects', 'datawindow'].includes(activeTab) ? 'chart' : 'menu');
</script>

<nav class="m-tabs" aria-label="Navigasi utama">
  {#each items as item (item.id)}
    {@const Icon = item.icon}
    <button
      type="button"
      class:active={highlighted === item.id}
      aria-current={highlighted === item.id ? 'page' : undefined}
      onclick={() => onSelect(item.id)}
    >
      <span class="tile"><Icon size={21} /></span>
      <span class="label">{item.label}</span>
      {#if item.id === 'alerts' && activeAlertsCount > 0}
        <span class="m-badge mono-nums">{activeAlertsCount}</span>
      {/if}
    </button>
  {/each}
</nav>

<style>
  .m-tabs {
    position: relative;
    z-index: 1200;
    flex-shrink: 0;
    display: flex;
    background: var(--bg-container);
    padding: 0 env(safe-area-inset-right) var(--m-safe-bottom, 0px) env(safe-area-inset-left);
  }
  button {
    position: relative;
    flex: 1;
    height: 50px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: none;
    background: transparent;
    color: var(--text-muted);
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  button.active {
    color: var(--text-main);
  }
  .tile {
    width: 44px;
    height: 26px;
    display: grid;
    place-items: center;
    border-radius: 9px;
  }
  button.active .tile {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .m-badge {
    position: absolute;
    top: 4px;
    left: calc(50% + 6px);
    min-width: 16px;
    padding: 1px 4px;
    border-radius: 8px;
    background: var(--bear-color);
    color: var(--on-bear-color, #0f0f0f);
    font-size: 10px;
    line-height: 14px;
  }
</style>
