<script lang="ts">
  import { untrack } from 'svelte';

  interface Props {
    items: { id: string; label: string }[];
    value: string;
    label: string;
    /** Dipanggil saat gulungan berhenti di pilihan lain. */
    onChange: (id: string) => void;
    /** Ketukan membuka daftar lengkap. */
    onTap: () => void;
  }
  let { items, value, label, onChange, onTap }: Props = $props();

  const ROW = 28;
  let el: HTMLButtonElement | null = $state(null);
  let isUserScroll = false;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  const index = $derived(Math.max(0, items.findIndex((i) => i.id === value)));

  $effect(() => {
    const top = index * ROW;
    void items.length;
    untrack(() => {
      if (el && !isUserScroll) el.scrollTop = top;
    });
  });

  function handleScroll() {
    if (!isUserScroll) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      isUserScroll = false;
      const next = items[Math.round((el?.scrollTop ?? 0) / ROW)];
      if (next && next.id !== value) onChange(next.id);
    }, 160);
  }
</script>

<button
  type="button"
  class="wheel"
  bind:this={el}
  aria-label="{label}: {items[index]?.label ?? ''}"
  ontouchstart={() => (isUserScroll = true)}
  onwheel={() => (isUserScroll = true)}
  onscroll={handleScroll}
  onclick={onTap}
>
  {#each items as item (item.id)}
    <span class:current={item.id === value}>{item.label}</span>
  {/each}
</button>

<style>
  .wheel {
    display: block;
    height: 56px;
    padding: 14px 0;
    box-sizing: border-box;
    border: none;
    background: transparent;
    font-family: inherit;
    text-align: left;
    overflow: hidden auto;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    touch-action: pan-y;
    overscroll-behavior: contain;
    mask-image: linear-gradient(transparent, #000 32%, #000 68%, transparent);
    -webkit-mask-image: linear-gradient(transparent, #000 32%, #000 68%, transparent);
  }
  .wheel::-webkit-scrollbar {
    display: none;
  }
  span {
    display: block;
    height: 28px;
    line-height: 28px;
    scroll-snap-align: center;
    font-size: 16px;
    font-weight: 600;
    color: var(--text-dim);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .current {
    color: var(--text-main);
  }
</style>
