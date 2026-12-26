<script lang="ts">
  import { tick, untrack } from 'svelte';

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
  /** Jari masih menempel di roda. */
  let isTouching = false;
  /** Gulungan berasal dari pengguna, jadi posisi akhirnya adalah pilihan. */
  let isUserScroll = false;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  const index = $derived(Math.max(0, items.findIndex((i) => i.id === value)));
  const count = $derived(items.length);

  function align() {
    if (el && Math.abs(el.scrollTop - index * ROW) > 1) el.scrollTop = index * ROW;
  }

  // Nilai dari luar (daftar timeframe, watchlist, pintasan) selalu menang atas posisi roda
  $effect(() => {
    void index;
    void count;
    untrack(() => {
      isUserScroll = false;
      align();
    });
  });

  // Posisi gulir hilang saat roda disembunyikan (layar penuh, lanskap): pulihkan saat tampil lagi
  $effect(() => {
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!isTouching && !isUserScroll) align();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (settleTimer) clearTimeout(settleTimer);
    };
  });

  function settle() {
    if (isTouching) return;
    const wasUser = isUserScroll;
    isUserScroll = false;
    if (!el?.clientHeight) return;
    const next = items[Math.round(el.scrollTop / ROW)];
    if (wasUser && next && next.id !== value) onChange(next.id);
    // Roda tidak pernah boleh berhenti di pilihan yang bukan nilai aktif
    void tick().then(align);
  }

  function scheduleSettle() {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 160);
  }

  function handleTouchStart() {
    isTouching = true;
    isUserScroll = true;
  }

  // Ketukan tanpa gulungan juga berakhir di sini, sehingga roda kembali mengikuti nilai aktif
  function handleTouchEnd() {
    isTouching = false;
    scheduleSettle();
  }
</script>

<button
  type="button"
  class="wheel"
  bind:this={el}
  aria-label="{label}: {items[index]?.label ?? ''}"
  ontouchstart={handleTouchStart}
  ontouchend={handleTouchEnd}
  ontouchcancel={handleTouchEnd}
  onwheel={() => (isUserScroll = true)}
  onscroll={scheduleSettle}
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
