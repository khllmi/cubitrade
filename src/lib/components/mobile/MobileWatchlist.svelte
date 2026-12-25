<script lang="ts">
  import { tick, untrack } from 'svelte';
  import {
    BellPlus,
    ChartCandlestick,
    Check,
    ChevronDown,
    CircleMinus,
    Copy,
    Ellipsis,
    Folder,
    GripVertical,
    Info,
    ListOrdered,
    Pencil,
    Plus,
    RotateCcw,
    Trash2,
  } from '@lucide/svelte';
  import MobileSheet from './MobileSheet.svelte';
  import SymbolLogo from '../common/SymbolLogo.svelte';
  import { marketFeed } from '../../services/market';
  import { resolveInstrumentIdentity } from '../../services/instrumentIdentity';
  import { resolveMacroIndexDescriptor } from '../../services/macroIndexCatalog';
  import { watchlistRegistry } from '../../services/watchlistRegistryService';
  import {
    formatSectionToken,
    isSectionToken,
    moveItemToSection,
    parseSectionToken,
    parseWatchlistEntry,
    removeSymbolFromWatchlist,
    reorderWatchlistItems,
  } from '../../services/watchlistUtils';
  import { formatCompactVolume, formatWatchlistPrice } from '../../utils/watchlistDisplay';
  import { portal } from '../../utils/portal';
  import { tr } from '../../i18n';
  import type { WatchlistRecord } from '../../types/market';

  interface Props {
    symbols: string[];
    activeSymbol: string;
    activeProviderId: string;
    registryWatchlists: WatchlistRecord[];
    activeWatchlist: WatchlistRecord;
    onSelectSymbol: (symbol: string, providerId?: string) => void;
    onUpdateWatchlist: (nextSymbols: string[]) => Promise<void>;
    onAddSymbol: () => void;
    onCreateAlert: (symbol: string, price?: number) => void;
  }
  let {
    symbols,
    activeSymbol,
    activeProviderId,
    registryWatchlists,
    activeWatchlist,
    onSelectSymbol,
    onUpdateWatchlist,
    onAddSymbol,
    onCreateAlert,
  }: Props = $props();

  type Ticker = { price: number; change24h: number; high24h: number; low24h: number; volume24h: number };
  type SheetName = 'lists' | 'options' | 'delete' | null;

  let tickers = $state<Record<string, Ticker>>({});
  let sheet = $state<SheetName>(null);
  let detailEntry = $state<string | null>(null);
  let isEditing = $state(false);
  let namePrompt = $state<{ mode: 'create' | 'rename'; value: string } | null>(null);
  let nameInput: HTMLInputElement | null = $state(null);
  let tabsEl: HTMLElement | null = $state(null);

  $effect(() => {
    const list = symbols.filter((s) => !isSectionToken(s));
    if (list.length === 0) return;
    return untrack(() =>
      marketFeed.subscribeWatchlistTickers(list, (next) => {
        tickers = { ...tickers, ...next };
      })
    );
  });

  // Tab daftar aktif selalu terlihat
  $effect(() => {
    void activeWatchlist.id;
    void tick().then(() =>
      tabsEl?.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
    );
  });

  function describe(raw: string) {
    const entry = parseWatchlistEntry(raw);
    const macro = resolveMacroIndexDescriptor(entry.symbol);
    const pair = resolveInstrumentIdentity(entry.symbol, { activeVenue: entry.providerId });
    const venue = macro ? 'Macro' : entry.providerId.toUpperCase();
    return {
      raw,
      ...entry,
      base: macro ? macro.shortName : pair.base,
      quote: macro ? '' : pair.quote,
      title: macro ? macro.shortName : entry.symbol,
      subtitle: macro || !pair.quote ? venue : `${pair.base} / ${pair.quote} · ${venue}`,
      ticker: tickers[raw] ?? tickers[entry.symbol],
      isActive: activeSymbol === entry.symbol && activeProviderId === entry.providerId,
    };
  }

  /** Satu daftar datar; baris di dalam kategori yang dilipat disembunyikan kecuali saat mengatur urutan. */
  const rows = $derived.by(() => {
    const out: ({ kind: 'section'; raw: string; id: string; name: string; isCollapsed: boolean; count: number } | { kind: 'symbol'; raw: string })[] = [];
    let current: Extract<(typeof out)[number], { kind: 'section' }> | null = null;
    for (const raw of new Set(symbols)) {
      const parsed = isSectionToken(raw) ? parseSectionToken(raw) : null;
      if (parsed) {
        current = { kind: 'section', raw, id: parsed.id, name: parsed.name, isCollapsed: parsed.isCollapsed, count: 0 };
        out.push(current);
        continue;
      }
      if (current) current.count += 1;
      if (current?.isCollapsed && !isEditing) continue;
      out.push({ kind: 'symbol', raw });
    }
    return out;
  });
  const sections = $derived(symbols.filter(isSectionToken).map(parseSectionToken).filter((s) => s !== null));
  const symbolCount = $derived(symbols.filter((s) => !isSectionToken(s)).length);
  const detail = $derived(detailEntry ? describe(detailEntry) : null);
  const countOf = (w: WatchlistRecord) => w.items.filter((i) => !isSectionToken(i)).length;

  function selectList(id: string) {
    sheet = null;
    isEditing = false;
    if (id !== activeWatchlist.id) void watchlistRegistry.setActiveWatchlistId(id);
  }

  async function openNamePrompt(mode: 'create' | 'rename') {
    sheet = null;
    namePrompt = { mode, value: mode === 'rename' ? activeWatchlist.name : '' };
    await tick();
    nameInput?.focus();
  }

  async function submitName() {
    const prompt = namePrompt;
    const name = prompt?.value.trim();
    if (!prompt || !name) return;
    namePrompt = null;
    if (prompt.mode === 'rename') {
      await watchlistRegistry.renameWatchlist(activeWatchlist.id, name);
      return;
    }
    const created = await watchlistRegistry.createWatchlist(name);
    await watchlistRegistry.setActiveWatchlistId(created.id);
  }

  async function removeEntry(raw: string) {
    detailEntry = null;
    // Menghapus kategori tidak menghapus simbol di dalamnya
    await onUpdateWatchlist(isSectionToken(raw) ? symbols.filter((s) => s !== raw) : removeSymbolFromWatchlist(symbols, raw));
  }

  async function toggleSection(raw: string) {
    const parsed = parseSectionToken(raw);
    if (!parsed) return;
    const next = formatSectionToken(parsed.name, parsed.id, !parsed.isCollapsed);
    await onUpdateWatchlist(symbols.map((s) => (s === raw ? next : s)));
  }

  // --- Atur urutan dengan sentuhan (drag & drop HTML5 tidak berjalan di iOS) ---
  let drag = $state<{ raw: string; offset: number } | null>(null);
  let dragStartY = 0;
  let dragOrder = $state<string[] | null>(null);
  const EDIT_ROW = 56;
  const editRows = $derived(dragOrder ? dragOrder.map((raw) => rows.find((r) => r.raw === raw)!).filter(Boolean) : rows);

  function startDrag(e: PointerEvent, raw: string) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragOrder = rows.map((r) => r.raw);
    dragStartY = e.clientY;
    drag = { raw, offset: 0 };
  }
  function moveDrag(e: PointerEvent) {
    if (!drag || !dragOrder) return;
    const from = dragOrder.indexOf(drag.raw);
    const steps = Math.round((e.clientY - dragStartY) / EDIT_ROW);
    const to = Math.min(Math.max(from + steps, 0), dragOrder.length - 1);
    if (to !== from) {
      const next = [...dragOrder];
      next.splice(to, 0, ...next.splice(from, 1));
      dragOrder = next;
      dragStartY += (to - from) * EDIT_ROW;
    }
    drag = { raw: drag.raw, offset: e.clientY - dragStartY };
  }
  async function endDrag() {
    const order = dragOrder;
    drag = null;
    if (order && order.join('\n') !== [...new Set(symbols)].join('\n')) await onUpdateWatchlist(order);
    dragOrder = null;
  }

  async function moveToSection(raw: string, sectionId: string | null) {
    detailEntry = null;
    await onUpdateWatchlist(moveItemToSection(symbols, raw, sectionId));
  }
  async function moveToTop(raw: string) {
    detailEntry = null;
    await onUpdateWatchlist(reorderWatchlistItems(symbols, symbols.indexOf(raw), 0, 'before'));
  }
</script>

<div class="wl">
  <header>
    <button type="button" class="title" aria-haspopup="dialog" onclick={() => (sheet = 'lists')}>
      <h1>{activeWatchlist.name}</h1>
      <ChevronDown size={22} />
    </button>
    {#if isEditing}
      <button type="button" class="done" onclick={() => (isEditing = false)}>{$tr('Rampung', 'Selesai', 'Done')}</button>
    {:else}
      <button type="button" class="round" aria-label={$tr('Tambah simbol', 'Tambah simbol', 'Add symbol')} onclick={onAddSymbol}>
        <Plus size={21} />
      </button>
      <button type="button" class="round" aria-label={$tr('Pilihan daftar', 'Opsi daftar', 'List options')} onclick={() => (sheet = 'options')}>
        <Ellipsis size={21} />
      </button>
    {/if}
  </header>

  {#if !isEditing}
    <div class="tabs-row">
      <div class="tabs" role="tablist" aria-label="Watchlist" bind:this={tabsEl}>
        {#each registryWatchlists as w (w.id)}
          <button type="button" role="tab" aria-selected={w.id === activeWatchlist.id} onclick={() => selectList(w.id)}>
            {w.name}
          </button>
        {/each}
      </div>
      <button type="button" class="new-list" aria-label={$tr('Gawe daftar anyar', 'Buat daftar baru', 'New list')} onclick={() => openNamePrompt('create')}>
        <Plus size={18} />
      </button>
    </div>
    <div class="columns">
      <span>{$tr('Simbol', 'Simbol', 'Symbol')}</span>
      <span>{$tr('Rego', 'Harga', 'Last')} · 24h%</span>
    </div>
  {/if}

  <div class="list" role="list">
    {#if isEditing}
      {#each editRows as row (row.raw)}
        {@const item = row.kind === 'symbol' ? describe(row.raw) : null}
        <div
          class="edit-row"
          class:lifted={drag?.raw === row.raw}
          style={drag?.raw === row.raw ? `transform: translateY(${drag.offset}px)` : ''}
          role="listitem"
        >
          <button type="button" class="remove" aria-label="{$tr('Busek', 'Hapus', 'Remove')} {item?.title ?? (row.kind === 'section' ? row.name : '')}" onclick={() => removeEntry(row.raw)}>
            <CircleMinus size={22} />
          </button>
          {#if item}
            <SymbolLogo baseAsset={item.base} quoteAsset="" symbol={item.symbol} provider={item.providerId} size={28} />
            <span class="edit-name">{item.title}</span>
          {:else if row.kind === 'section'}
            <span class="edit-name section-name">{row.name}</span>
          {/if}
          <button
            type="button"
            class="grip"
            aria-label={$tr('Geser urutan', 'Geser urutan', 'Drag to reorder')}
            onpointerdown={(e) => startDrag(e, row.raw)}
            onpointermove={moveDrag}
            onpointerup={endDrag}
            onpointercancel={endDrag}
          >
            <GripVertical size={20} />
          </button>
        </div>
      {/each}
    {:else}
      {#each rows as row (row.raw)}
        {#if row.kind === 'section'}
          <button type="button" class="section" aria-expanded={!row.isCollapsed} onclick={() => toggleSection(row.raw)}>
            <span class="chev" class:closed={row.isCollapsed}><ChevronDown size={16} /></span>
            {row.name}
            <span class="mono-nums">{row.count}</span>
          </button>
        {:else}
          {@const item = describe(row.raw)}
          {@const change = item.ticker?.change24h}
          <div class="row" class:active={item.isActive} role="listitem">
            <button type="button" class="main" onclick={() => onSelectSymbol(item.symbol, item.providerId)}>
              <SymbolLogo baseAsset={item.base} quoteAsset="" symbol={item.symbol} provider={item.providerId} size={38} />
              <span class="names">
                <span class="name">{item.title}</span>
                <span class="sub">{item.subtitle}</span>
              </span>
              <span class="quote mono-nums">
                <span class="price">{formatWatchlistPrice(item.ticker?.price, item.symbol)}</span>
                {#if change !== undefined}
                  <span class="pill" class:up={change >= 0} class:down={change < 0}>
                    <span class="sr">{change >= 0 ? $tr('munggah', 'naik', 'up') : $tr('mudhun', 'turun', 'down')}</span>
                    <svg viewBox="0 0 10 8" width="9" height="7" aria-hidden="true">
                      <path d={change >= 0 ? 'M5 0 10 8H0Z' : 'M0 0H10L5 8Z'} fill="currentColor" />
                    </svg>
                    {Math.abs(change).toFixed(2)}%
                  </span>
                {/if}
              </span>
            </button>
            <button type="button" class="info" aria-label="{$tr('Rincian', 'Detail', 'Details')} {item.title}" onclick={() => (detailEntry = row.raw)}>
              <Info size={19} />
            </button>
          </div>
        {/if}
      {/each}
    {/if}

    {#if symbolCount === 0}
      <div class="empty">
        <p>{$tr('Daftar iki isih kosong', 'Daftar ini masih kosong', 'This list is empty')}</p>
        <button type="button" onclick={onAddSymbol}>{$tr('Tambah simbol', 'Tambah simbol', 'Add symbol')}</button>
      </div>
    {/if}
  </div>
</div>

{#if sheet === 'lists'}
  <MobileSheet title={$tr('Daftar pantau', 'Daftar pantau', 'Watchlists')} onClose={() => (sheet = null)}>
    {#each registryWatchlists as w (w.id)}
      <button type="button" class="entry" aria-current={w.id === activeWatchlist.id} onclick={() => selectList(w.id)}>
        <span class="check">{#if w.id === activeWatchlist.id}<Check size={20} />{/if}</span>
        <span class="grow">{w.name}</span>
        <span class="mono-nums muted">{countOf(w)}</span>
      </button>
    {/each}
    <button type="button" class="entry accent" onclick={() => openNamePrompt('create')}>
      <span class="check"><Plus size={20} /></span>{$tr('Gawe daftar anyar', 'Buat daftar baru', 'New list')}
    </button>
  </MobileSheet>
{:else if sheet === 'options'}
  <MobileSheet title={activeWatchlist.name} onClose={() => (sheet = null)}>
    <button type="button" class="entry" onclick={() => { sheet = null; isEditing = true; }}>
      <ListOrdered size={20} />{$tr('Atur urutan lan busek', 'Atur urutan dan hapus', 'Reorder and remove')}
    </button>
    <button type="button" class="entry" onclick={() => openNamePrompt('rename')}>
      <Pencil size={20} />{$tr('Ganti jeneng', 'Ganti nama', 'Rename')}
    </button>
    <button type="button" class="entry" onclick={() => { sheet = null; void watchlistRegistry.duplicateWatchlist(activeWatchlist.id); }}>
      <Copy size={20} />{$tr('Gandakno', 'Duplikat', 'Duplicate')}
    </button>
    {#if activeWatchlist.isPreset}
      <button type="button" class="entry" onclick={() => { sheet = null; void watchlistRegistry.resetPresetWatchlist(activeWatchlist.id); }}>
        <RotateCcw size={20} />{$tr('Balekno isi bawaan', 'Kembalikan isi bawaan', 'Restore default symbols')}
      </button>
    {/if}
    {#if registryWatchlists.length > 1 && activeWatchlist.id !== 'default'}
      <button type="button" class="entry danger" onclick={() => (sheet = 'delete')}>
        <Trash2 size={20} />{$tr('Busek daftar', 'Hapus daftar', 'Delete list')}
      </button>
    {/if}
  </MobileSheet>
{:else if sheet === 'delete'}
  <MobileSheet title={$tr('Busek daftar iki?', 'Hapus daftar ini?', 'Delete this list?')} onClose={() => (sheet = null)}>
    <p class="confirm">
      {$tr(
        `"${activeWatchlist.name}" lan ${symbolCount} simbol nang njerone bakal ilang.`,
        `"${activeWatchlist.name}" dan ${symbolCount} simbol di dalamnya akan hilang.`,
        `"${activeWatchlist.name}" and its ${symbolCount} symbols will be removed.`
      )}
    </p>
    <button type="button" class="big danger-fill" onclick={() => { sheet = null; void watchlistRegistry.deleteWatchlist(activeWatchlist.id); }}>
      {$tr('Busek daftar', 'Hapus daftar', 'Delete list')}
    </button>
  </MobileSheet>
{/if}

{#if detail}
  <MobileSheet title={detail.title} onClose={() => (detailEntry = null)}>
    <dl class="stats mono-nums">
      <div><dt>{$tr('Rego', 'Harga', 'Last')}</dt><dd>{formatWatchlistPrice(detail.ticker?.price, detail.symbol)}</dd></div>
      <div>
        <dt>24h</dt>
        <dd>{detail.ticker ? `${detail.ticker.change24h >= 0 ? '+' : ''}${detail.ticker.change24h.toFixed(2)}%` : '--'}</dd>
      </div>
      <div><dt>{$tr('Paling dhuwur 24h', 'Tertinggi 24h', '24h high')}</dt><dd>{formatWatchlistPrice(detail.ticker?.high24h, detail.symbol)}</dd></div>
      <div><dt>{$tr('Paling endhek 24h', 'Terendah 24h', '24h low')}</dt><dd>{formatWatchlistPrice(detail.ticker?.low24h, detail.symbol)}</dd></div>
      <div><dt>Volume 24h</dt><dd>{formatCompactVolume(detail.ticker?.volume24h)}</dd></div>
      <div><dt>{$tr('Bursa', 'Bursa', 'Exchange')}</dt><dd>{detail.providerId.toUpperCase()}</dd></div>
    </dl>
    <button type="button" class="entry" onclick={() => { const d = detail; detailEntry = null; onSelectSymbol(d.symbol, d.providerId); }}>
      <ChartCandlestick size={20} />{$tr('Bukak chart', 'Buka grafik', 'Open chart')}
    </button>
    <button type="button" class="entry" onclick={() => { const d = detail; detailEntry = null; onCreateAlert(d.symbol, d.ticker?.price); }}>
      <BellPlus size={20} />{$tr('Gawe alert rego', 'Buat alert harga', 'Create price alert')}
    </button>
    {#if symbols[0] !== detail.raw}
      <button type="button" class="entry" onclick={() => moveToTop(detail.raw)}>
        <ListOrdered size={20} />{$tr('Pindah nang dhuwur dhewe', 'Pindahkan ke paling atas', 'Move to top')}
      </button>
    {/if}
    {#each sections as sec (sec.id)}
      <button type="button" class="entry" onclick={() => moveToSection(detail.raw, sec.id)}>
        <Folder size={20} />{$tr('Pindah nang', 'Pindahkan ke', 'Move to')} {sec.name}
      </button>
    {/each}
    <button type="button" class="entry danger" onclick={() => removeEntry(detail.raw)}>
      <Trash2 size={20} />{$tr('Busek teko daftar', 'Hapus dari daftar', 'Remove from list')}
    </button>
  </MobileSheet>
{/if}

{#if namePrompt}
  <div style="display: contents"><div use:portal style="display: contents">
  <button type="button" class="mobile-sheet-scrim prompt-scrim" style="z-index: 1400" aria-label={$tr('Batal', 'Batal', 'Cancel')} onclick={() => (namePrompt = null)}></button>
  <!-- Di bagian atas layar supaya tidak tertutup keyboard iPhone -->
  <form class="prompt" onsubmit={(e) => { e.preventDefault(); void submitName(); }}>
    <label for="wl-name">
      {namePrompt.mode === 'create' ? $tr('Jeneng daftar anyar', 'Nama daftar baru', 'New list name') : $tr('Ganti jeneng daftar', 'Ganti nama daftar', 'Rename list')}
    </label>
    <input id="wl-name" type="text" maxlength="40" autocomplete="off" bind:this={nameInput} bind:value={namePrompt.value} />
    <div>
      <button type="button" onclick={() => (namePrompt = null)}>{$tr('Batal', 'Batal', 'Cancel')}</button>
      <button type="submit" class="primary" disabled={!namePrompt.value.trim()}>
        {namePrompt.mode === 'create' ? $tr('Gawe', 'Buat', 'Create') : $tr('Simpen', 'Simpan', 'Save')}
      </button>
    </div>
  </form>
  </div></div>
{/if}

<style>
  .wl {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--bg-surface);
    color: var(--text-main);
  }
  button {
    border: none;
    background: transparent;
    color: inherit;
    font-family: inherit;
  }
  header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px 6px;
  }
  .title {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
  }
  .title :global(svg) {
    flex-shrink: 0;
    color: var(--text-muted);
  }
  h1 {
    margin: 0;
    font-size: 27px;
    font-weight: 700;
    letter-spacing: -0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .round {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--bg-panel);
  }
  .done {
    height: 44px;
    padding: 0 4px;
    color: var(--brand-primary);
    font-size: 17px;
    font-weight: 700;
  }
  .tabs-row {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    padding-right: 16px;
  }
  .tabs {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 22px;
    padding: 0 16px;
    overflow-x: auto;
    scrollbar-width: none;
    mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent);
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent);
  }
  .tabs::-webkit-scrollbar {
    display: none;
  }
  .tabs button {
    position: relative;
    flex: 0 0 auto;
    height: 46px;
    padding: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--text-muted);
    white-space: nowrap;
  }
  .tabs button:last-child {
    margin-right: 16px;
  }
  .tabs [aria-selected='true'] {
    color: var(--text-main);
  }
  .tabs [aria-selected='true']::after {
    content: '';
    position: absolute;
    inset: auto 0 3px;
    height: 3px;
    border-radius: 2px;
    background: var(--brand-primary);
  }
  .new-list {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: var(--bg-panel);
  }
  .columns {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    padding: 10px 56px 6px 16px;
    font-size: 13px;
    color: var(--text-muted);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: 16px;
  }
  .row {
    position: relative;
    display: flex;
    align-items: center;
    padding-left: 16px;
  }
  .main {
    position: relative;
    flex: 1;
    min-width: 0;
    height: 72px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  .row::after {
    content: '';
    position: absolute;
    inset: auto 0 0 66px;
    height: 1px;
    background: var(--border-subtle);
  }
  .main:active {
    opacity: 0.6;
  }
  .names {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .name {
    font-size: 17px;
    font-weight: 700;
  }
  .active .name {
    color: var(--brand-primary);
  }
  .sub {
    font-size: 13px;
    color: var(--text-muted);
  }
  .name,
  .sub {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .quote {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
  }
  .price {
    font-size: 17px;
    font-weight: 600;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 23px;
    padding: 0 9px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 700;
  }
  .up {
    color: var(--bull-text);
    background: color-mix(in srgb, var(--bull-text) 14%, transparent);
  }
  .down {
    color: var(--bear-color);
    background: color-mix(in srgb, var(--bear-color) 18%, transparent);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .info {
    flex-shrink: 0;
    width: 48px;
    height: 72px;
    padding: 0;
    display: grid;
    place-items: center;
    color: var(--text-dim);
  }
  .section {
    width: 100%;
    height: 44px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
    color: var(--text-muted);
  }
  .chev {
    display: grid;
    transition: transform 0.15s;
  }
  .chev.closed {
    transform: rotate(-90deg);
  }
  .edit-row {
    position: relative;
    height: 56px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding-left: 6px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    box-sizing: border-box;
  }
  .edit-row.lifted {
    z-index: 2;
    background: var(--bg-elevated);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
  }
  .edit-name {
    flex: 1;
    min-width: 0;
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .section-name {
    color: var(--text-muted);
  }
  .remove,
  .grip {
    width: 44px;
    height: 100%;
    padding: 0;
    display: grid;
    place-items: center;
  }
  .remove {
    color: var(--status-danger);
  }
  .grip {
    width: 52px;
    color: var(--text-muted);
    touch-action: none;
  }
  .empty {
    padding: 72px 24px;
    text-align: center;
  }
  .empty p {
    margin: 0 0 16px;
    font-size: 16px;
    color: var(--text-muted);
  }
  .empty button,
  .big {
    height: 48px;
    padding: 0 22px;
    border-radius: 12px;
    background: var(--brand-primary);
    color: var(--on-brand-primary);
    font-size: 16px;
    font-weight: 700;
  }
  .entry {
    width: 100%;
    min-height: 50px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    border-bottom: 1px solid var(--border-subtle);
    color: var(--text-main);
    font-size: 16px;
    text-align: left;
  }
  .entry:last-child {
    border-bottom: none;
  }
  .entry > :global(svg) {
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .entry.danger,
  .entry.danger > :global(svg) {
    color: var(--status-danger);
  }
  .accent,
  .check {
    color: var(--brand-primary);
  }
  .check {
    width: 20px;
    height: 20px;
  }
  .grow {
    flex: 1;
  }
  .muted {
    color: var(--text-muted);
  }
  .stats {
    margin: 0 0 8px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 20px;
    padding: 6px 0 14px;
    border-bottom: 1px solid var(--border-subtle);
  }
  .stats dt {
    font-size: 13px;
    color: var(--text-muted);
  }
  .stats dd {
    margin: 2px 0 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--text-main);
  }
  .confirm {
    margin: 4px 0 18px;
    font-size: 16px;
    line-height: 1.5;
    color: var(--text-main);
  }
  .big {
    width: 100%;
  }
  .danger-fill {
    background: var(--status-danger);
    color: #0a0a0a;
  }
  .prompt {
    position: fixed;
    top: calc(env(safe-area-inset-top) + 72px);
    left: 20px;
    right: 20px;
    z-index: 1401;
    padding: 18px;
    border-radius: 16px;
    background: var(--bg-panel);
    color: var(--text-main);
  }
  .prompt label {
    display: block;
    margin-bottom: 10px;
    font-size: 17px;
    font-weight: 700;
  }
  .prompt input {
    width: 100%;
    height: 48px;
    box-sizing: border-box;
    padding: 0 14px;
    border: 1px solid var(--border-bright);
    border-radius: 10px;
    background: var(--bg-surface);
    color: var(--text-main);
  }
  .prompt div {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 14px;
  }
  .prompt div button {
    height: 46px;
    border-radius: 10px;
    background: var(--bg-elevated);
    font-size: 16px;
    font-weight: 600;
  }
  .prompt div .primary {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .prompt .primary:disabled {
    opacity: 0.45;
  }
</style>
