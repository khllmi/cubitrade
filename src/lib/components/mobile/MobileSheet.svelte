<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import { portal } from '../../utils/portal';
  import { tr } from '../../i18n';

  interface Props {
    title: string;
    onClose: () => void;
    children: Snippet;
  }
  let { title, onClose, children }: Props = $props();
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onClose()} />

<div style="display: contents"><div use:portal style="display: contents">
<button type="button" class="mobile-sheet-scrim" style="z-index: 1290" aria-label={$tr('Tutup', 'Tutup', 'Close')} onclick={onClose}></button>
<div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
  <header>
    <h2>{title}</h2>
    <button type="button" aria-label={$tr('Tutup', 'Tutup', 'Close')} onclick={onClose}><X size={20} /></button>
  </header>
  <div class="content">{@render children()}</div>
</div>
</div></div>

<style>
  .sheet {
    position: fixed;
    inset: auto 0 0;
    z-index: 1300;
    max-height: calc(var(--app-height, 100dvh) * 0.76);
    display: flex;
    flex-direction: column;
    background: var(--bg-panel);
    border-radius: 16px 16px 0 0;
    animation: rise 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 8px 4px max(16px, env(safe-area-inset-left));
  }
  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    color: var(--text-main);
  }
  header button {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    background: transparent;
    color: var(--text-muted);
  }
  .content {
    min-height: 0;
    overflow-y: auto;
    padding: 0 max(16px, env(safe-area-inset-right)) calc(var(--m-safe-bottom, 0px) + 16px)
      max(16px, env(safe-area-inset-left));
  }
  @keyframes rise {
    from {
      transform: translateY(40%);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet {
      animation: none;
    }
  }
</style>
