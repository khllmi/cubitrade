<script lang="ts">
  import MobileSheet from './MobileSheet.svelte';
  import { tr } from '../../i18n';
  import { AiError, testAi, type AiAccess, type AiErrorReason } from '../../services/screener/screenerAi';

  interface Props {
    ai: AiAccess;
    onSave: (access: AiAccess) => void;
    onClose: () => void;
  }
  let { ai, onSave, onClose }: Props = $props();

  // svelte-ignore state_referenced_locally
  let url = $state(ai.url);
  // svelte-ignore state_referenced_locally
  let key = $state(ai.key);
  let isTesting = $state(false);
  let error = $state<AiErrorReason | null>(null);

  const errors = $derived({
    invalid: $tr('', 'Alamat tidak valid. Contoh: cubitrade.nama-anda.workers.dev', 'Invalid address. Example: cubitrade.your-name.workers.dev'),
    unreachable: $tr('', 'Worker tidak bisa dihubungi. Periksa alamatnya, dan pastikan kode terbaru sudah di-deploy.', 'Cannot reach the Worker. Check the address and make sure the latest code is deployed.'),
    password: $tr('', 'Kata sandi tidak sama dengan AI_PASSWORD di Worker.', 'The password does not match AI_PASSWORD in the Worker.'),
    notSetUp: $tr('', 'Worker aktif, tetapi AI belum lengkap. Pastikan kodenya terbaru, binding AI ada, dan secret AI_PASSWORD terisi.', 'The Worker is up, but AI is not ready. Check for the latest code, the AI binding and the AI_PASSWORD secret.'),
    quota: $tr('', 'Jatah AI gratis hari ini habis.', "Today's free AI allowance is used up."),
    failed: $tr('', 'Worker membalas dengan kesalahan. Coba lagi sebentar lagi.', 'The Worker returned an error. Try again shortly.'),
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (isTesting) return;
    isTesting = true;
    error = null;
    try {
      const origin = await testAi({ url, key: key.trim() });
      onSave({ url: origin, key: key.trim() });
      onClose();
    } catch (e) {
      error = e instanceof AiError ? e.reason : 'failed';
    }
    isTesting = false;
  }
</script>

<MobileSheet title={$tr('', 'AI untuk Screener', 'AI for the Screener')} {onClose}>
  <form onsubmit={save}>
    <p>
      {$tr(
        '',
        'AI mengubah kalimat Anda menjadi syarat, lalu meringkas hasilnya. Semua angka tetap dihitung aplikasi. AI berjalan di Cloudflare Worker milik Anda.',
        'AI turns your words into conditions and summarises the results. The app still computes every number. It runs on your own Cloudflare Worker.'
      )}
      <a href="https://github.com/khllmi/cubitrade/tree/main/cloudflare/yahoo-proxy#ai-untuk-screener" target="_blank" rel="noopener noreferrer"
        >{$tr('', 'Cara menyiapkannya', 'How to set it up')}</a
      >
    </p>
    <label for="ai-url">{$tr('', 'Alamat Worker', 'Worker address')}</label>
    <input id="ai-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="cubitrade.nama-anda.workers.dev" bind:value={url} />
    <label for="ai-key">{$tr('', 'Kata sandi AI', 'AI password')}</label>
    <input id="ai-key" type="password" autocomplete="off" bind:value={key} />
    {#if error}<p class="error" role="alert">{errors[error]}</p>{/if}
    <button type="submit" class="primary" disabled={isTesting || !url.trim() || !key.trim()}>
      {isTesting ? $tr('', 'Mengetes…', 'Testing…') : $tr('', 'Tes dan simpan', 'Test and save')}
    </button>
    {#if ai.key}
      <button
        type="button"
        onclick={() => {
          onSave({ url: '', key: '' });
          onClose();
        }}>{$tr('', 'Matikan AI', 'Turn off AI')}</button
      >
    {/if}
  </form>
</MobileSheet>

<style>
  form {
    display: flex;
    flex-direction: column;
    color: var(--text-main);
  }
  p {
    margin: 0 0 16px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--text-muted);
  }
  a {
    color: var(--brand-primary);
  }
  label {
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-muted);
  }
  input {
    height: 48px;
    margin-bottom: 14px;
    padding: 0 14px;
    border: 1px solid var(--border-bright);
    border-radius: 12px;
    background: var(--bg-base);
    color: var(--text-main);
    font-family: inherit;
    font-size: 16px;
  }
  .error {
    color: var(--status-danger);
  }
  button {
    height: 50px;
    margin-top: 4px;
    border: none;
    border-radius: 14px;
    background: transparent;
    color: var(--text-muted);
    font-family: inherit;
    font-size: 15px;
    font-weight: 600;
  }
  .primary {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
    font-size: 16px;
    font-weight: 700;
  }
  .primary:disabled {
    opacity: 0.4;
  }
</style>
