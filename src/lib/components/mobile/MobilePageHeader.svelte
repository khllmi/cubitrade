<script lang="ts">
  import { ChevronLeft } from '@lucide/svelte';
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    tab: RightDockTab;
    onBack: () => void;
  }
  let { tab, onBack }: Props = $props();

  const title = $derived(
    {
      watchlist: '',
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
  <button type="button" aria-label={$tr('', 'Kembali ke Menu', 'Back to Menu')} onclick={onBack}><ChevronLeft size={26} /></button>
  <h1>{title}</h1>
</header>

<style>
  header {
    position: fixed;
    inset: 0 0 auto;
    z-index: 1111;
    height: calc(env(safe-area-inset-top) + 52px);
    box-sizing: border-box;
    padding: env(safe-area-inset-top) max(6px, env(safe-area-inset-right)) 0 max(4px, env(safe-area-inset-left));
    display: flex;
    align-items: center;
    background: var(--bg-container);
    color: var(--text-main);
  }
  button {
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: none;
    background: transparent;
    color: inherit;
  }
  h1 {
    margin: 0;
    font-size: 21px;
    letter-spacing: -0.01em;
  }
</style>
