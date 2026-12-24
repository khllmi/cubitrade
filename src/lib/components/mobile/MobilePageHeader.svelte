<script lang="ts">
  import { Plus } from '@lucide/svelte';
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    tab: RightDockTab;
    onAddSymbol: () => void;
  }
  let { tab, onAddSymbol }: Props = $props();

  const title = $derived(
    {
      watchlist: 'Watchlist',
      alerts: $tr('Alert rego', 'Alert harga', 'Price alerts'),
      plan: 'Trading plan',
      events: $tr('Kalender ekonomi', 'Kalender ekonomi', 'Economic calendar'),
      order: 'Order',
      chat: 'Rembug',
      objects: '',
      datawindow: '',
    }[tab]
  );
</script>

<header>
  <h1>{title}</h1>
  {#if tab === 'watchlist'}
    <button type="button" aria-label={$tr('Tambah simbol', 'Tambah simbol', 'Add symbol')} onclick={onAddSymbol}>
      <Plus size={24} />
    </button>
  {/if}
</header>

<style>
  header {
    position: fixed;
    inset: 0 0 auto;
    z-index: 1111;
    height: calc(env(safe-area-inset-top) + 52px);
    box-sizing: border-box;
    padding: env(safe-area-inset-top) max(6px, env(safe-area-inset-right)) 0 max(16px, env(safe-area-inset-left));
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--bg-container);
    color: var(--text-main);
  }
  h1 {
    margin: 0;
    font-size: 21px;
    letter-spacing: -0.01em;
  }
  button {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    background: transparent;
    color: var(--brand-primary);
  }
</style>
