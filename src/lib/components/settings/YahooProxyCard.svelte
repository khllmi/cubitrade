<script lang="ts">
  import { Check, LoaderCircle, TriangleAlert } from '@lucide/svelte';
  import { tr } from '../../i18n';
  import { testYahooProxy, type YahooProxyTest } from '../../services/yahooProxy';

  interface Props {
    value: string;
    onSave: (url: string) => void;
  }
  let { value, onSave }: Props = $props();

  // svelte-ignore state_referenced_locally
  let draft = $state(value);
  let isTesting = $state(false);
  let result = $state<YahooProxyTest | null>(null);

  const errors = $derived({
    invalid: $tr('', 'Alamat tidak valid. Contoh: cubitrade.nama-anda.workers.dev', 'Invalid address. Example: cubitrade.your-name.workers.dev'),
    unreachable: $tr(
      '',
      'Worker tidak bisa dihubungi. Periksa alamatnya, dan pastikan kode cubitrade sudah di-deploy.',
      'Cannot reach the Worker. Check the address and make sure the cubitrade code is deployed.'
    ),
    notWorker: $tr(
      '',
      'Alamat ini menjawab, tetapi tidak mengirim data saham. Pastikan kode Worker cubitrade sudah ditempel dan di-deploy.',
      'This address responds but sends no stock data. Make sure the cubitrade Worker code is pasted and deployed.'
    ),
    yahooBlocked: $tr(
      '',
      'Worker aktif, tetapi Yahoo sedang menolak permintaannya. Coba lagi beberapa menit lagi.',
      'The Worker is up, but Yahoo is refusing its requests. Try again in a few minutes.'
    ),
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (isTesting) return;
    isTesting = true;
    result = null;
    result = await testYahooProxy(draft);
    isTesting = false;
    if (result.ok) {
      draft = result.origin;
      onSave(result.origin);
    }
  }

  function remove() {
    draft = '';
    result = null;
    onSave('');
  }
</script>

<form class="proxy" onsubmit={save}>
  <h4 class="section-title">{$tr('', 'Data saham (Yahoo Finance)', 'Stock data (Yahoo Finance)')}</h4>
  <p>
    {$tr(
      '',
      'Saham IDX, emas, dan indeks butuh Cloudflare Worker milik Anda karena browser tidak boleh membaca Yahoo langsung.',
      'IDX stocks, gold and indices need your own Cloudflare Worker, because browsers cannot read Yahoo directly.'
    )}
    <a href="https://github.com/khllmi/cubitrade/tree/main/cloudflare/yahoo-proxy" target="_blank" rel="noopener noreferrer"
      >{$tr('', 'Cara membuatnya', 'How to set it up')}</a
    >
  </p>
  <label for="yahoo-proxy-url">{$tr('', 'Alamat Worker', 'Worker address')}</label>
  <input
    id="yahoo-proxy-url"
    type="text"
    inputmode="url"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    placeholder="cubitrade.nama-anda.workers.dev"
    bind:value={draft}
    oninput={() => (result = null)}
  />
  <div class="actions">
    <button type="submit" class="primary" disabled={isTesting || !draft.trim()}>
      {#if isTesting}<LoaderCircle size={15} class="spin" />{/if}
      {isTesting ? $tr('', 'Mengetes…', 'Testing…') : $tr('', 'Tes dan simpan', 'Test and save')}
    </button>
    {#if value}<button type="button" onclick={remove}>{$tr('', 'Hapus alamat', 'Remove address')}</button>{/if}
  </div>
  <div role="status">
    {#if result?.ok}
      <p class="ok">
        <Check size={16} />{$tr('', 'Tersimpan', 'Saved')}. {result.symbol}
        {result.currency}
        {result.price.toLocaleString('id-ID')}
      </p>
    {:else if result}
      <p class="error"><TriangleAlert size={16} />{errors[result.reason]}</p>
    {/if}
  </div>
</form>

<style>
  .proxy {
    padding: 14px;
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    background: var(--bg-panel);
  }
  h4 {
    margin: 0;
  }
  p {
    margin: 6px 0 12px;
    font-size: 13px;
    line-height: 1.45;
    color: var(--text-muted);
  }
  a {
    color: var(--brand-primary);
  }
  label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-main);
  }
  input {
    width: 100%;
    height: 44px;
    padding: 0 12px;
    box-sizing: border-box;
    border: 1px solid var(--border-bright);
    border-radius: 10px;
    background: var(--bg-base);
    color: var(--text-main);
    font-family: inherit;
    font-size: 14px;
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-top: 10px;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 44px;
    padding: 0 16px;
    border: none;
    border-radius: 10px;
    background: var(--bg-elevated);
    color: var(--text-main);
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .primary {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .ok,
  .error {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 12px 0 0;
    color: var(--text-main);
  }
  .ok :global(svg),
  .error :global(svg) {
    flex-shrink: 0;
    margin-top: 1px;
  }
  .ok :global(svg) {
    color: var(--brand-primary);
  }
  .error :global(svg) {
    color: var(--status-warn);
  }
  .proxy :global(.spin) {
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
