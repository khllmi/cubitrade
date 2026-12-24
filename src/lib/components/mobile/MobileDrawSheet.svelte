<script lang="ts">
  import { Eye, EyeOff, Lock, Magnet, PanelTop, Star, Trash2, Unlock } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import MobileSheet from './MobileSheet.svelte';
  import { getIconComponent } from '../drawingToolIcons';
  import {
    DRAWING_TOOL_GROUPS,
    getFavoriteTools,
    getFavoritesBarVisible,
    setFavoritesBarVisible,
    subscribeDrawingToolsPreferences,
    toggleFavoriteTool,
    type DrawingGroupId,
    type DrawingToolId,
  } from '../../services/drawingToolsService';
  import { tr } from '../../i18n';
  import type { DrawingToolType, SnapMode } from '../../types/market';

  interface Props {
    activeTool: DrawingToolType | null;
    snapMode: SnapMode;
    isLocked: boolean;
    isHidden: boolean;
    onSelectTool: (tool: DrawingToolType) => void;
    onToggleSnap: () => void;
    onToggleLock: () => void;
    onToggleHide: () => void;
    onClear: () => void;
    onClose: () => void;
  }
  let {
    activeTool,
    snapMode,
    isLocked,
    isHidden,
    onSelectTool,
    onToggleSnap,
    onToggleLock,
    onToggleHide,
    onClear,
    onClose,
  }: Props = $props();

  let groupId = $state<DrawingGroupId>(DRAWING_TOOL_GROUPS[0].id);
  let favorites = $state<DrawingToolId[]>(getFavoriteTools());
  let isBarVisible = $state(getFavoritesBarVisible());
  let isClearArmed = $state(false);
  const group = $derived(DRAWING_TOOL_GROUPS.find((g) => g.id === groupId) ?? DRAWING_TOOL_GROUPS[0]);

  onMount(() =>
    subscribeDrawingToolsPreferences(() => {
      favorites = getFavoriteTools();
      isBarVisible = getFavoritesBarVisible();
    })
  );

  function pick(tool: DrawingToolId) {
    onSelectTool(tool as DrawingToolType);
    onClose();
  }

  function clearAll() {
    if (!isClearArmed) {
      isClearArmed = true;
      return;
    }
    onClear();
    onClose();
  }
</script>

<MobileSheet title={$tr('Alat gambar', 'Alat gambar', 'Drawing tools')} {onClose}>
  <div class="actions">
    <button type="button" class:on={snapMode !== 'off'} aria-pressed={snapMode !== 'off'} onclick={onToggleSnap}>
      <Magnet size={20} /><span>Magnet</span>
    </button>
    <button type="button" class:on={isLocked} aria-pressed={isLocked} onclick={onToggleLock}>
      {#if isLocked}<Lock size={20} />{:else}<Unlock size={20} />{/if}<span>{$tr('Kunci', 'Kunci', 'Lock')}</span>
    </button>
    <button type="button" class:on={isHidden} aria-pressed={isHidden} onclick={onToggleHide}>
      {#if isHidden}<EyeOff size={20} />{:else}<Eye size={20} />{/if}<span>{$tr('Dhelik', 'Sembunyi', 'Hide')}</span>
    </button>
    <button
      type="button"
      class:on={isBarVisible}
      aria-pressed={isBarVisible}
      onclick={() => setFavoritesBarVisible(!isBarVisible)}
    >
      <PanelTop size={20} /><span>{$tr('Favorit', 'Favorit', 'Favorites')}</span>
    </button>
    <button type="button" class:danger={isClearArmed} onclick={clearAll}>
      <Trash2 size={20} /><span>{isClearArmed ? $tr('Yakin?', 'Yakin?', 'Sure?') : $tr('Busek', 'Hapus', 'Clear')}</span>
    </button>
  </div>

  <div class="groups" role="group" aria-label={$tr('Kategori', 'Kategori', 'Categories')}>
    {#each DRAWING_TOOL_GROUPS as g (g.id)}
      <button type="button" class:active={g.id === groupId} aria-pressed={g.id === groupId} onclick={() => (groupId = g.id)}>
        {g.label}
      </button>
    {/each}
  </div>

  <ul>
    {#each group.tools as tool (tool.id)}
      {@const Icon = getIconComponent(tool.id as DrawingToolType)}
      {@const isFavorite = favorites.includes(tool.id)}
      <li class:selected={activeTool === tool.id}>
        <button type="button" class="tool" onclick={() => pick(tool.id)}><Icon size={20} /><span>{tool.label}</span></button>
        <button
          type="button"
          class="star"
          class:on={isFavorite}
          aria-pressed={isFavorite}
          aria-label="{$tr('Favorit', 'Favorit', 'Favorite')} {tool.label}"
          onclick={() => toggleFavoriteTool(tool.id)}
        >
          <Star size={18} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </li>
    {/each}
  </ul>
</MobileSheet>

<style>
  button {
    border: none;
    background: transparent;
    font-family: inherit;
    color: var(--text-main);
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
  }
  .actions button {
    height: 58px;
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-radius: 10px;
    background: var(--bg-elevated);
    font-size: 12px;
    font-weight: 600;
  }
  .actions .on {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .actions .danger {
    background: var(--status-danger);
    color: #0a0a0a;
  }
  .groups {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    gap: 4px;
    margin: 10px -16px 0;
    padding: 6px 16px;
    overflow-x: auto;
    scrollbar-width: none;
    background: var(--bg-panel);
  }
  .groups button {
    flex: 0 0 auto;
    height: 38px;
    padding: 0 14px;
    border-radius: 19px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .groups .active {
    background: var(--bg-hover);
    color: var(--text-main);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    min-height: 290px;
  }
  li {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--border-subtle);
  }
  .tool {
    flex: 1;
    min-height: 48px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 16px;
    text-align: left;
  }
  .tool :global(svg) {
    color: var(--text-muted);
  }
  .selected .tool,
  .selected .tool :global(svg) {
    color: var(--brand-primary);
  }
  .star {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    color: var(--text-dim);
  }
  .star.on {
    color: var(--status-warn);
  }
</style>
