<script lang="ts">
  import { Star } from '@lucide/svelte';
  import MobileSheet from './MobileSheet.svelte';
  import { sortTimeframes, supportsSubMinuteTimeframe } from '../../utils/timeframeAdapter';
  import { tr } from '../../i18n';
  import type { Timeframe } from '../../types/market';

  interface Props {
    activeTimeframe: Timeframe;
    activeProviderId: string;
    favorites: Timeframe[];
    onSelect: (tf: Timeframe) => void;
    onFavoritesChange: (tfs: Timeframe[]) => void;
    onClose: () => void;
  }
  let { activeTimeframe, activeProviderId, favorites, onSelect, onFavoritesChange, onClose }: Props = $props();

  let isEditing = $state(false);
  const groups = $derived([
    ...(supportsSubMinuteTimeframe(activeProviderId)
      ? [{ label: $tr('Detik', 'Detik', 'Seconds'), items: ['1s', '5s', '15s', '30s'] }]
      : []),
    { label: $tr('Menit', 'Menit', 'Minutes'), items: ['1m', '3m', '5m', '15m', '30m', '45m'] },
    { label: $tr('Jam', 'Jam', 'Hours'), items: ['1h', '2h', '4h', '6h', '12h'] },
    { label: $tr('Dino', 'Hari ke atas', 'Days and up'), items: ['1D', '1W', '1M'] },
  ] as { label: string; items: Timeframe[] }[]);

  function pick(tf: Timeframe) {
    if (!isEditing) {
      onSelect(tf);
      onClose();
      return;
    }
    const next = favorites.includes(tf) ? favorites.filter((f) => f !== tf) : sortTimeframes([...favorites, tf]);
    if (next.length > 0) onFavoritesChange(next);
  }
</script>

<MobileSheet title="Timeframe" {onClose}>
  {#each groups as group (group.label)}
    <h3>{group.label}</h3>
    <div class="grid">
      {#each group.items as tf (tf)}
        {@const isOn = isEditing ? favorites.includes(tf) : tf === activeTimeframe}
        <button type="button" class="mono-nums" class:active={isOn} aria-pressed={isOn} onclick={() => pick(tf)}>
          {tf}
        </button>
      {/each}
    </div>
  {/each}
  <button type="button" class="edit" aria-pressed={isEditing} onclick={() => (isEditing = !isEditing)}>
    <Star size={18} fill={isEditing ? 'currentColor' : 'none'} />
    {isEditing
      ? $tr('Rampung', 'Selesai memilih', 'Done choosing')
      : $tr('Pilih isi gulungan', 'Pilih isi gulungan', 'Choose what the wheel shows')}
  </button>
</MobileSheet>

<style>
  h3 {
    margin: 12px 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
    gap: 8px;
  }
  button {
    border: none;
    font-family: inherit;
    color: var(--text-main);
  }
  .grid button {
    height: 44px;
    border-radius: 10px;
    background: var(--bg-elevated);
    font-size: 15px;
    font-weight: 600;
  }
  .grid button.active {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .edit {
    width: 100%;
    height: 48px;
    margin-top: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: transparent;
    color: var(--brand-primary);
    font-size: 15px;
    font-weight: 600;
  }
</style>
