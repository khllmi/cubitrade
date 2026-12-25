<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import '../styles/theme.css';
  import '../styles/mobile.css';
  import { startPwaUpdater } from '$lib/utils/pwaUpdater';
  import { isTauriEnvironment } from '$lib/utils/tauriEnv';
  import TooltipHost from '$lib/components/common/TooltipHost.svelte';
  let { children } = $props();

  onMount(() => {
    if (isTauriEnvironment() || import.meta.env.DEV) return;
    void navigator.storage?.persist?.().catch(() => false);
    return startPwaUpdater(`${base}/service-worker.js`);
  });
</script>

{@render children()}
<TooltipHost />

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    overflow: hidden;
  }
</style>
