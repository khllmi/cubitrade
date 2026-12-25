<script lang="ts">
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    tab: RightDockTab;
  }
  let { tab }: Props = $props();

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
  <h1>{title}</h1>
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
    background: var(--bg-container);
    color: var(--text-main);
  }
  h1 {
    margin: 0;
    font-size: 21px;
    letter-spacing: -0.01em;
  }
</style>
