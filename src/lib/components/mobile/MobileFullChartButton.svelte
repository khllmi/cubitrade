<script lang="ts">
  import { Scan } from '@lucide/svelte';
  import { tr } from '../../i18n';

  interface Props {
    onExit: () => void;
  }
  let { onExit }: Props = $props();
</script>

<button
  type="button"
  aria-label={$tr('Metu teko layar kebak', 'Keluar dari layar penuh', 'Exit full screen')}
  onclick={onExit}
>
  <span><Scan size={18} strokeWidth={2.5} /></span>
</button>

<style>
  /* Di kiri sumbu harga supaya angka harga tetap terbaca */
  button {
    position: fixed;
    top: calc(env(safe-area-inset-top) + 2px);
    right: calc(env(safe-area-inset-right) + 66px);
    z-index: 55;
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: none;
    background: transparent;
  }
  span {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    background: var(--text-main);
    color: var(--bg-surface);
  }
</style>
