<script lang="ts">
  import { ArrowUp, Check, ChevronRight, ListPlus, Plus, Settings2, Trash2, X } from '@lucide/svelte';
  import MobileNamePrompt from './MobileNamePrompt.svelte';
  import MobileSheet from './MobileSheet.svelte';
  import ScreenerAiSetup from './ScreenerAiSetup.svelte';
  import SymbolLogo from '../common/SymbolLogo.svelte';
  import { currentLanguage, tr } from '../../i18n';
  import { resolveInstrumentIdentity } from '../../services/instrumentIdentity';
  import type { AiAccess } from '../../services/screener/screenerAi';
  import {
    MAX_RULES,
    METRIC_LIMITS,
    SCREENER_TIMEFRAMES,
    STRUCTURE_EVENTS,
    type ScreenerRule,
    type ScreenerTimeframe,
  } from '../../services/screener/screenerEngine';
  import { eventLabel, metricLabel, resultLabel, ruleLabel } from '../../services/screener/screenerLabels';
  import { UNIVERSE_SIZE } from '../../services/screener/screenerScan';
  import { screenerState as s } from '../../services/screener/screenerState.svelte';
  import { watchlistRegistry } from '../../services/watchlistRegistryService';
  import { formatWatchlistEntry } from '../../services/watchlistUtils';
  import { formatWatchlistPrice } from '../../utils/watchlistDisplay';

  interface Props {
    ai: AiAccess;
    onSaveAi: (access: AiAccess) => void;
    onOpenChart: (symbol: string, timeframe: ScreenerTimeframe) => void;
    onOpenWatchlist: () => void;
  }
  let { ai, onSaveAi, onOpenChart, onOpenWatchlist }: Props = $props();

  const language = $derived($currentLanguage === 'en' ? 'en' : 'id');
  const hasAi = $derived(Boolean(ai.url && ai.key));
  const isBusy = $derived(s.status !== 'idle');
  const isStale = $derived(s.outcome !== null && JSON.stringify(s.outcome.config) !== JSON.stringify(s.config));

  type Preset = { id: string; label: string; rules: ScreenerRule[] };
  const presets = $derived<Preset[]>([
    { id: 'oversold', label: 'Oversold', rules: [{ metric: 'rsi', op: 'lt', value: 30, period: 14 }] },
    {
      id: 'trend',
      label: $tr('', 'Tren naik', 'Uptrend'),
      rules: [
        { metric: 'emaDistance', op: 'gt', value: 0, period: 200 },
        { metric: 'rsi', op: 'gt', value: 50, period: 14 },
      ],
    },
    {
      id: 'breakout',
      label: 'Breakout',
      rules: [
        { metric: 'breakoutHigh', op: 'gt', value: 0, period: 20 },
        { metric: 'volumeRatio', op: 'gt', value: 1.5, period: 20 },
      ],
    },
    { id: 'choch', label: $tr('', 'CHoCH naik', 'Bullish CHoCH'), rules: [{ metric: 'structure', event: 'chochUp', value: 5 }] },
    { id: 'bos', label: $tr('', 'BOS naik', 'Bullish BOS'), rules: [{ metric: 'structure', event: 'bosUp', value: 5 }] },
    { id: 'volume', label: $tr('', 'Volume melonjak', 'Volume spike'), rules: [{ metric: 'volumeRatio', op: 'gt', value: 3, period: 20 }] },
    { id: 'funding', label: $tr('', 'Funding negatif', 'Negative funding'), rules: [{ metric: 'fundingRate', op: 'lt', value: 0 }] },
    {
      id: 'oi',
      label: $tr('', 'OI melonjak', 'Rising OI'),
      rules: [{ metric: 'openInterest24h', op: 'gt', value: 10 }],
    },
  ]);
  const activePreset = $derived(presets.find((p) => JSON.stringify(p.rules) === JSON.stringify(s.config.rules))?.id);

  const DEFAULT_RULES: ScreenerRule[] = [
    { metric: 'rsi', op: 'lt', value: 30, period: 14 },
    { metric: 'emaDistance', op: 'gt', value: 0, period: 200 },
    { metric: 'volumeRatio', op: 'gt', value: 2, period: 20 },
    { metric: 'breakoutHigh', op: 'gt', value: 0, period: 20 },
    { metric: 'breakdownLow', op: 'lt', value: 0, period: 20 },
    { metric: 'structure', event: 'anyUp', value: 5 },
    { metric: 'change24h', op: 'gt', value: 3 },
    { metric: 'volume24h', op: 'gt', value: 50 },
    { metric: 'fundingRate', op: 'lt', value: 0 },
    { metric: 'openInterest24h', op: 'gt', value: 10 },
    { metric: 'longShortRatio', op: 'lt', value: 1 },
  ];

  /** Usulan nama dari syarat yang menghasilkan daftar ini, misalnya "Oversold 4h". */
  const suggestedName = $derived.by(() => {
    if (!s.outcome) return '';
    const { rules, timeframe } = s.outcome.config;
    const preset = presets.find((p) => JSON.stringify(p.rules) === JSON.stringify(rules))?.label;
    return `${(preset ?? ruleLabel(language, rules[0])).slice(0, 34)} ${timeframe}`;
  });

  async function createWatchlist(name: string) {
    isNaming = false;
    if (!s.outcome) return;
    const items = s.outcome.matches.map((m) => formatWatchlistEntry(m.coin.symbol, 'binance')).filter(Boolean);
    const created = await watchlistRegistry.createWatchlist(name, items);
    s.savedList = { id: created.id, name: created.name };
  }
  async function openSavedList() {
    if (s.savedList) await watchlistRegistry.setActiveWatchlistId(s.savedList.id);
    onOpenWatchlist();
  }

  let isNaming = $state(false);
  let isAiSetupOpen = $state(false);
  let isAdding = $state(false);
  let editing = $state<{ index: number; rule: ScreenerRule; value: string; period: string } | null>(null);

  const parse = (text: string) => Number(text.trim().replace(',', '.') || Number.NaN);
  const editLimits = $derived(editing ? METRIC_LIMITS[editing.rule.metric] : null);
  const editValid = $derived.by(() => {
    if (!editing || !editLimits) return false;
    const v = parse(editing.value);
    const p = editLimits.period ? parse(editing.period) : 1;
    const isWhole = editing.rule.metric !== 'structure' || Number.isInteger(v);
    return (
      Number.isFinite(v) && isWhole && v >= editLimits.min && v <= editLimits.max &&
      Number.isInteger(p) && (!editLimits.period || (p >= editLimits.period.min && p <= editLimits.period.max))
    );
  });

  function openEditor(rule: ScreenerRule, index: number) {
    isAdding = false;
    const show = (n: number) => String(n).replace('.', language === 'id' ? ',' : '.');
    editing = { index, rule: { ...rule }, value: show(rule.value), period: rule.metric === 'structure' ? '' : String(rule.period ?? '') };
  }
  function saveRule() {
    if (!editing || !editValid) return;
    const rule = { ...$state.snapshot(editing.rule), value: parse(editing.value) } as ScreenerRule;
    if (rule.metric !== 'structure' && editLimits?.period) rule.period = parse(editing.period);
    const rules = [...s.config.rules];
    rules[editing.index] = rule;
    s.setConfig({ ...s.config, rules });
    editing = null;
  }
  function removeRule(index: number) {
    s.setConfig({ ...s.config, rules: s.config.rules.filter((_, i) => i !== index) });
    editing = null;
  }
  function flipSign() {
    if (editing) editing.value = editing.value.trim().startsWith('-') ? editing.value.trim().slice(1) : `-${editing.value.trim()}`;
  }

  function submitPrompt(event?: SubmitEvent) {
    event?.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    void s.ask(ai, language);
  }

  const unitOf = (rule: ScreenerRule) =>
    ({ rsi: '', emaDistance: '%', volumeRatio: '×', breakoutHigh: '%', breakdownLow: '%', change24h: '%', volume24h: $tr('', 'juta USDT', 'million USDT'), fundingRate: '%', openInterest24h: '%', longShortRatio: '', structure: 'candle' })[rule.metric];

  const aiErrors = $derived({
    invalid: $tr('', 'Alamat Worker belum benar.', 'The Worker address is not valid.'),
    unreachable: $tr('', 'Worker tidak bisa dihubungi. Periksa koneksi dan alamatnya.', 'Cannot reach the Worker. Check your connection and its address.'),
    password: $tr('', 'Kata sandi AI salah. Periksa di pengaturan AI.', 'The AI password is wrong. Check the AI settings.'),
    notSetUp: $tr('', 'AI belum diatur di Worker. Buka pengaturan AI untuk langkahnya.', 'AI is not set up in the Worker. Open AI settings for the steps.'),
    quota: $tr('', 'Jatah AI gratis hari ini habis. Pilihan siap pakai di bawah tetap bisa dipakai.', "Today's free AI allowance is used up. The presets below still work."),
    failed: $tr('', 'AI gagal menjawab. Coba tulis ulang lebih singkat.', 'The AI could not answer. Try a shorter request.'),
  });
</script>

<section class="scr" aria-label="Screener">
  <header>
    <h1>Screener</h1>
    <button type="button" class="round" aria-label={$tr('', 'Pengaturan AI', 'AI settings')} onclick={() => (isAiSetupOpen = true)}>
      <Settings2 size={20} />
    </button>
  </header>

  <div class="body">
    {#if hasAi}
      <form class="ask" onsubmit={submitPrompt}>
        <textarea
          rows="2"
          maxlength="500"
          aria-label={$tr('', 'Cari dengan kalimat biasa', 'Search in plain words')}
          placeholder={$tr('', 'Contoh: RSI 4 jam di bawah 35 dan masih di atas EMA 200', 'Example: 4h RSI below 35 and still above EMA 200')}
          bind:value={s.prompt}
          onkeydown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              submitPrompt();
            }
          }}
        ></textarea>
        <button type="submit" aria-label={$tr('', 'Cari', 'Search')} disabled={isBusy || !s.prompt.trim()}><ArrowUp size={20} /></button>
      </form>
    {:else}
      <button type="button" class="enable" onclick={() => (isAiSetupOpen = true)}>
        <span>
          <strong>{$tr('', 'Cari dengan kalimat biasa', 'Search in plain words')}</strong>
          {$tr('', 'Aktifkan AI lewat Cloudflare Worker Anda', 'Turn on AI with your Cloudflare Worker')}
        </span>
        <ChevronRight size={20} />
      </button>
    {/if}
    {#if s.aiError}<p class="note" role="alert">{aiErrors[s.aiError]}</p>{/if}
    {#if s.noRules}
      <p class="note" role="alert">{$tr('', 'Tidak ada syarat yang bisa dihitung dari kalimat itu.', 'Nothing in that request can be measured.')}</p>
    {/if}
    {#if s.unsupported.length > 0}
      <p class="note">{$tr('', 'Belum didukung dan dilewati:', 'Not supported yet, skipped:')} {s.unsupported.join(', ')}</p>
    {/if}

    <div class="scroller" role="group" aria-label={$tr('', 'Siap pakai', 'Presets')}>
      {#each presets as p (p.id)}
        <button type="button" class="chip" aria-pressed={activePreset === p.id} onclick={() => s.setConfig({ ...s.config, rules: p.rules })}>{p.label}</button>
      {/each}
    </div>

    <h2>{$tr('', 'Timeframe', 'Timeframe')}</h2>
    <div class="segments" role="group" aria-label="Timeframe">
      {#each SCREENER_TIMEFRAMES as tf (tf)}
        <button type="button" aria-pressed={s.config.timeframe === tf} onclick={() => s.setConfig({ ...s.config, timeframe: tf })}>{tf}</button>
      {/each}
    </div>

    <h2>{$tr('', 'Syarat, semuanya harus terpenuhi', 'Conditions, all must hold')}</h2>
    <div class="rules">
      {#each s.config.rules as rule, i (i)}
        <button type="button" class="chip rule" onclick={() => openEditor(rule, i)}>{ruleLabel(language, rule)}</button>
      {/each}
      {#if s.config.rules.length < MAX_RULES}
        <button type="button" class="chip add" onclick={() => (isAdding = true)}><Plus size={16} />{$tr('', 'Syarat', 'Condition')}</button>
      {/if}
    </div>

    {#if s.status === 'idle'}
      <button type="button" class="run" disabled={s.config.rules.length === 0} onclick={() => s.scan(language)}>
        {$tr('', `Pindai ${UNIVERSE_SIZE} koin teramai`, `Scan the ${UNIVERSE_SIZE} most traded coins`)}
      </button>
    {:else}
      <button type="button" class="run busy" onclick={() => s.cancel()}>
        <span class="fill" style:transform="scaleX({s.progress.total ? s.progress.done / s.progress.total : 0})"></span>
        <span class="text mono-nums">
          {s.status === 'thinking'
            ? $tr('', 'AI membaca permintaan…', 'AI is reading your request…')
            : $tr('', `Memindai ${s.progress.done}/${s.progress.total}`, `Scanning ${s.progress.done}/${s.progress.total}`)}
        </span>
        <X size={18} aria-label={$tr('', 'Batal', 'Cancel')} />
      </button>
    {/if}
    {#if s.scanFailed}
      <p class="note" role="alert">{s.scanFailed === 'futures'
          ? $tr('', 'Data futures Binance tidak bisa diambil. Hapus syarat funding, OI, atau long/short, atau coba lagi nanti.', 'Could not load Binance futures data. Remove the funding, OI or long/short condition, or try again later.')
          : $tr('', 'Data Binance tidak bisa diambil. Periksa koneksi, lalu pindai lagi.', 'Could not load Binance data. Check your connection and scan again.')}</p>
    {/if}

    {#if s.outcome}
      <div class="results" class:stale={isStale || isBusy}>
        <div class="results-head" role="status">
          <strong>{$tr('', `${s.outcome.matches.length} koin cocok`, `${s.outcome.matches.length} matches`)}</strong>
          <span class="mono-nums">
            {s.outcome.config.timeframe} · {new Date(s.outcome.at).toLocaleTimeString(language === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        {#if s.savedList}
          <button type="button" class="save" onclick={openSavedList}>
            <Check size={18} /><span>{$tr('', `Tersimpan di "${s.savedList.name}"`, `Saved to "${s.savedList.name}"`)}</span>
            <strong>{$tr('', 'Buka', 'Open')}</strong>
          </button>
        {:else if s.outcome.matches.length > 0}
          <button type="button" class="save" disabled={isBusy} onclick={() => (isNaming = true)}>
            <ListPlus size={18} /><span>{$tr('', `Buat watchlist dari ${s.outcome.matches.length} koin ini`, `Create a watchlist from these ${s.outcome.matches.length} coins`)}</span>
          </button>
        {/if}
        {#if isStale && !isBusy}
          <p class="note">{$tr('', 'Syarat sudah berubah. Pindai lagi untuk hasil baru.', 'Conditions changed. Scan again for new results.')}</p>
        {/if}
        {#if s.outcome.failed > 0}
          <p class="note">{$tr('', `${s.outcome.failed} koin gagal dimuat dan tidak dihitung.`, `${s.outcome.failed} coins could not be loaded and were left out.`)}</p>
        {/if}
        {#if s.summary}<p class="summary">{s.summary}</p>{/if}
        {#each s.outcome.matches as m (m.coin.symbol)}
          {@const pair = resolveInstrumentIdentity(m.coin.symbol, { activeVenue: 'binance' })}
          <button type="button" class="row" onclick={() => onOpenChart(m.coin.symbol, s.outcome!.config.timeframe)}>
            <SymbolLogo baseAsset={pair.base} quoteAsset="" symbol={m.coin.symbol} provider="binance" size={36} />
            <span class="names">
              <span class="name">{m.coin.symbol}</span>
              <span class="values mono-nums">{m.results.map((r) => resultLabel(language, r)).join(' · ')}</span>
            </span>
            <span class="quote mono-nums">
              <span class="price">{formatWatchlistPrice(m.coin.price, m.coin.symbol)}</span>
              <span class:up={m.coin.change24h >= 0} class:down={m.coin.change24h < 0}>{m.coin.change24h >= 0 ? '+' : ''}{m.coin.change24h.toFixed(2)}%</span>
            </span>
          </button>
        {:else}
          <p class="empty">{$tr('', 'Tidak ada koin yang memenuhi semua syarat. Longgarkan angkanya atau ganti timeframe.', 'No coin meets every condition. Loosen a value or change the timeframe.')}</p>
        {/each}
        <p class="foot">{$tr('', 'Dihitung dari data publik Binance. Bukan saran beli atau jual.', 'Computed from public Binance data. Not a recommendation to buy or sell.')}</p>
      </div>
    {/if}
  </div>
</section>

{#if isNaming}
  <MobileNamePrompt
    title={$tr('', 'Nama watchlist', 'Watchlist name')}
    value={suggestedName}
    submitLabel={$tr('', 'Buat', 'Create')}
    onSubmit={createWatchlist}
    onClose={() => (isNaming = false)}
  />
{/if}

{#if isAiSetupOpen}
  <ScreenerAiSetup {ai} onSave={onSaveAi} onClose={() => (isAiSetupOpen = false)} />
{/if}

{#if isAdding}
  <MobileSheet title={$tr('', 'Tambah syarat', 'Add condition')} onClose={() => (isAdding = false)}>
    {#each DEFAULT_RULES as rule (rule.metric)}
      <button type="button" class="entry" onclick={() => openEditor(rule, s.config.rules.length)}>
        {metricLabel(language, rule.metric)}<ChevronRight size={18} />
      </button>
    {/each}
  </MobileSheet>
{/if}

{#if editing && editLimits}
  <MobileSheet title={metricLabel(language, editing.rule.metric)} onClose={() => (editing = null)}>
    <form
      class="editor"
      onsubmit={(e) => {
        e.preventDefault();
        saveRule();
      }}
    >
      {#if editing.rule.metric === 'structure'}
        <div class="events" role="group" aria-label={$tr('', 'Peristiwa', 'Event')}>
          {#each STRUCTURE_EVENTS as event (event)}
            <button
              type="button"
              aria-pressed={editing.rule.event === event}
              onclick={() => editing?.rule.metric === 'structure' && (editing.rule.event = event)}>{eventLabel(language, event)}</button
            >
          {/each}
        </div>
      {:else}
        <div class="segments" role="group" aria-label={$tr('', 'Pembanding', 'Comparison')}>
          <button type="button" aria-pressed={editing.rule.op === 'gt'} onclick={() => editing?.rule.metric !== 'structure' && editing && (editing.rule.op = 'gt')}>{$tr('', 'Lebih dari', 'More than')}</button>
          <button type="button" aria-pressed={editing.rule.op === 'lt'} onclick={() => editing?.rule.metric !== 'structure' && editing && (editing.rule.op = 'lt')}>{$tr('', 'Kurang dari', 'Less than')}</button>
        </div>
      {/if}
      <label>
        <span>{editing.rule.metric === 'structure' ? $tr('', 'Dalam berapa candle terakhir', 'Within the last bars') : $tr('', 'Nilai', 'Value')}</span>
        <span class="field">
          <input type="text" inputmode="decimal" autocomplete="off" bind:value={editing.value} />
          {#if editLimits.min < 0}<button type="button" class="sign" aria-label={$tr('', 'Ganti tanda plus minus', 'Switch sign')} onclick={flipSign}>±</button>{/if}
          <span class="unit">{unitOf(editing.rule)}</span>
        </span>
      </label>
      {#if editLimits.period}
        <label>
          <span>{$tr('', 'Periode', 'Period')}</span>
          <span class="field">
            <input type="text" inputmode="numeric" autocomplete="off" bind:value={editing.period} />
            <span class="unit">{editLimits.period.min}–{editLimits.period.max}</span>
          </span>
        </label>
      {/if}
      <div class="editor-actions">
        {#if editing.index < s.config.rules.length}
          <button type="button" class="delete" onclick={() => editing && removeRule(editing.index)}><Trash2 size={18} />{$tr('', 'Hapus', 'Remove')}</button>
        {/if}
        <button type="submit" class="run" disabled={!editValid}>{$tr('', 'Simpan syarat', 'Save condition')}</button>
      </div>
    </form>
  </MobileSheet>
{/if}

<style>
  .scr {
    position: fixed;
    inset: 0 0 var(--m-tabbar-h);
    z-index: 1110;
    display: flex;
    flex-direction: column;
    padding-top: env(safe-area-inset-top);
    box-sizing: border-box;
    border-radius: 0 0 var(--m-page-radius) var(--m-page-radius);
    background: var(--bg-surface);
    color: var(--text-main);
    overflow: hidden;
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
    justify-content: space-between;
    padding: 10px 16px 6px;
  }
  h1 {
    margin: 0;
    font-size: 27px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  h2 {
    margin: 20px 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .round {
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--bg-panel);
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 6px max(16px, env(safe-area-inset-right)) 24px max(16px, env(safe-area-inset-left));
  }

  .ask {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    padding: 8px 8px 8px 16px;
    border: 1px solid var(--border-bright);
    border-radius: 18px;
    background: var(--bg-panel);
  }
  .ask:focus-within {
    border-color: var(--brand-primary);
  }
  textarea {
    flex: 1;
    min-width: 0;
    padding: 4px 0;
    border: none;
    outline: none;
    resize: none;
    field-sizing: content;
    min-height: 53px;
    max-height: 120px;
    box-sizing: border-box;
    background: transparent;
    color: var(--text-main);
    font-family: inherit;
    font-size: 16px;
    line-height: 1.4;
  }
  textarea::placeholder {
    color: var(--text-muted);
  }
  .ask button {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  button:disabled {
    opacity: 0.4;
  }
  .enable {
    width: 100%;
    min-height: 64px;
    padding: 10px 14px 10px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-radius: 16px;
    background: var(--bg-panel);
    font-size: 14px;
    text-align: left;
    color: var(--text-muted);
  }
  .enable strong {
    display: block;
    margin-bottom: 2px;
    font-size: 16px;
    color: var(--text-main);
  }
  .note {
    margin: 10px 0 0;
    font-size: 14px;
    line-height: 1.45;
    color: var(--text-muted);
  }

  .scroller {
    display: flex;
    gap: 8px;
    margin: 14px -16px 0;
    padding: 0 16px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .scroller::-webkit-scrollbar {
    display: none;
  }
  .chip {
    flex-shrink: 0;
    height: 40px;
    padding: 0 15px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-radius: 20px;
    background: var(--bg-panel);
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
  }
  .rules {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .rule {
    background: var(--bg-active, var(--bg-elevated));
  }
  .add {
    padding-left: 11px;
    color: var(--text-muted);
  }
  .segments {
    display: flex;
    gap: 2px;
    padding: 3px;
    border-radius: 14px;
    background: var(--bg-panel);
  }
  .segments button {
    flex: 1;
    height: 38px;
    padding: 0;
    border-radius: 11px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .segments [aria-pressed='true'] {
    background: var(--bg-active, var(--bg-hover));
    color: var(--text-main);
  }
  .chip[aria-pressed='true'],
  .events [aria-pressed='true'] {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }

  .run {
    position: relative;
    width: 100%;
    height: 50px;
    margin-top: 20px;
    padding: 0 16px;
    border-radius: 14px;
    background: var(--brand-primary);
    color: var(--on-brand-primary);
    font-size: 16px;
    font-weight: 700;
    overflow: hidden;
  }
  .run.busy {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--bg-elevated);
    color: var(--text-main);
  }
  .fill {
    position: absolute;
    inset: 0;
    transform-origin: left;
    background: color-mix(in srgb, var(--brand-primary) 32%, transparent);
    transition: transform 0.2s linear;
  }
  .run .text,
  .run :global(svg) {
    position: relative;
  }

  .results {
    margin-top: 24px;
    transition: opacity 0.2s;
  }
  .stale .row,
  .stale .summary {
    opacity: 0.45;
  }
  .results-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    font-size: 17px;
  }
  .results-head span {
    font-size: 13px;
    color: var(--text-muted);
  }
  .save {
    width: 100%;
    height: 46px;
    margin: 12px 0 6px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    border-radius: 14px;
    background: var(--bg-elevated);
    font-size: 15px;
    font-weight: 600;
    text-align: left;
  }
  .save :global(svg) {
    flex-shrink: 0;
  }
  .save span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .save strong {
    color: var(--brand-primary);
  }
  .summary {
    margin: 12px 0 4px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--bg-panel);
    font-size: 15px;
    line-height: 1.5;
  }
  .row {
    width: 100%;
    min-height: 68px;
    padding: 8px 0;
    display: flex;
    align-items: center;
    gap: 12px;
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
  }
  .row:active {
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
    font-size: 16px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .values {
    font-size: 13px;
    line-height: 1.35;
    color: var(--text-muted);
  }
  .quote {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
    font-size: 13px;
    font-weight: 600;
  }
  .price {
    font-size: 16px;
  }
  .up {
    color: var(--change-up);
  }
  .down {
    color: var(--change-down);
  }
  .empty {
    margin: 0;
    padding: 28px 12px;
    text-align: center;
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-muted);
  }
  .foot {
    margin: 14px 0 0;
    font-size: 13px;
    color: var(--text-muted);
  }

  .entry {
    width: 100%;
    min-height: 50px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--border-subtle);
    color: var(--text-main);
    font-size: 16px;
    text-align: left;
  }
  .entry:last-child {
    border-bottom: none;
  }
  .entry :global(svg) {
    color: var(--text-muted);
  }
  .editor {
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: var(--text-main);
  }
  .editor .segments {
    background: var(--bg-base);
  }
  .events {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .events button {
    height: 44px;
    border-radius: 12px;
    background: var(--bg-elevated);
    font-size: 14px;
    font-weight: 600;
  }
  label > span:first-child {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .field {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 48px;
    padding: 0 14px;
    border: 1px solid var(--border-bright);
    border-radius: 12px;
  }
  .field:focus-within {
    border-color: var(--brand-primary);
  }
  .field input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text-main);
    font-family: inherit;
    font-size: 17px;
  }
  .sign {
    width: 44px;
    height: 36px;
    border-radius: 10px;
    background: var(--bg-elevated);
    font-size: 18px;
  }
  .unit {
    font-size: 14px;
    color: var(--text-muted);
  }
  .editor-actions {
    display: flex;
    gap: 10px;
  }
  .editor-actions .run {
    margin: 0;
  }
  .delete {
    flex-shrink: 0;
    height: 50px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-radius: 14px;
    background: var(--bg-elevated);
    color: var(--status-danger);
    font-size: 15px;
    font-weight: 600;
  }
</style>
