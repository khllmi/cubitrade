<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import '../styles/theme.css';
  import '../styles/mobile.css';
  import { isTauriEnvironment } from '$lib/utils/tauriEnv';
  import TooltipHost from '$lib/components/common/TooltipHost.svelte';
  let { children } = $props();

  onMount(() => {
    if (isTauriEnvironment() || import.meta.env.DEV || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(`${base}/service-worker.js`).catch((err) => {
      console.warn('[PWA] Service worker gagal didaftarkan:', err);
    });
    void navigator.storage?.persist?.().catch(() => false);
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
