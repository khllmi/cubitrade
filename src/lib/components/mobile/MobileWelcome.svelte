<script lang="ts">
  import { tr } from '../../i18n';
  import { isIosDevice, isStandalonePwa } from '../../utils/mobilePlatform';
  import { isTauriEnvironment } from '../../utils/tauriEnv';
  import type { AppSettings } from '../../types/market';

  type Language = NonNullable<AppSettings['language']>;
  interface Props {
    language: Language;
    onLanguageChange: (lang: Language) => void;
    onDone: () => void;
  }
  let { language, onLanguageChange, onDone }: Props = $props();

  const languages: { id: Language; label: string }[] = [
    { id: 'id', label: 'Indonesia' },
    { id: 'jv', label: 'Jawa' },
    { id: 'en', label: 'English' },
  ];
  const showInstallHint = isIosDevice() && !isStandalonePwa() && !isTauriEnvironment();
</script>

<div class="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
  <div class="body">
    <img src="/logo-icon.svg" alt="" width="64" height="64" />
    <h1 id="welcome-title">cubitrade</h1>

    <div class="langs" role="group" aria-label="Language">
      {#each languages as lang (lang.id)}
        <button
          type="button"
          class:active={language === lang.id}
          aria-pressed={language === lang.id}
          onclick={() => onLanguageChange(lang.id)}>{lang.label}</button
        >
      {/each}
    </div>

    <dl>
      <dt>{$tr('Geser siji driji', 'Geser satu jari', 'Drag with one finger')}</dt>
      <dd>{$tr('Ndelok rego sak durunge', 'Melihat harga sebelumnya', 'Move through price history')}</dd>
      <dt>{$tr('Cubit loro driji', 'Cubit dua jari', 'Pinch')}</dt>
      <dd>{$tr('Nggedhekno utawa nyilikno chart', 'Memperbesar atau memperkecil grafik', 'Zoom the chart')}</dd>
      <dt>{$tr('Ketuk ping pindho', 'Ketuk dua kali', 'Double-tap')}</dt>
      <dd>{$tr('Chart kebak layar, baleni kanggo metu', 'Grafik layar penuh, ulangi untuk keluar', 'Full-screen chart, repeat to exit')}</dd>
      <dt>{$tr('Gulung jeneng simbol', 'Gulir nama simbol di bawah', 'Scroll the symbol name')}</dt>
      <dd>{$tr('Ganti simbol teko watchlist', 'Berpindah simbol di watchlist', 'Step through your watchlist')}</dd>
      <dt>{$tr('Ikon potlot', 'Ikon pensil', 'Pencil icon')}</dt>
      <dd>{$tr('Mbukak alat gambar', 'Membuka alat gambar', 'Open the drawing tools')}</dd>
    </dl>

    {#if showInstallHint}
      <p class="install">
        {$tr(
          'Ben dadi aplikasi: pencet tombol Bagikan nang Safari, terus pilih "Tambah ke Layar Utama".',
          'Agar jadi aplikasi penuh: ketuk tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama".',
          'To install as an app: tap Share in Safari, then "Add to Home Screen".'
        )}
      </p>
    {/if}
    <p class="note">
      {$tr(
        'Alert mlaku pas aplikasi dibukak.',
        'Alert harga diperiksa selama aplikasi terbuka.',
        'Price alerts are checked while the app is open.'
      )}
    </p>
  </div>
  <button type="button" class="start" onclick={onDone}>
    {$tr('Bukak chart', 'Buka grafik', 'Open chart')}
  </button>
</div>

<style>
  .welcome {
    position: fixed;
    inset: 0;
    z-index: 2000;
    display: flex;
    flex-direction: column;
    background: var(--bg-shell);
    color: var(--text-main);
    padding: calc(env(safe-area-inset-top) + 32px) 24px calc(env(safe-area-inset-bottom) + 20px);
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
  h1 {
    margin: 14px 0 22px;
    font-size: 32px;
    letter-spacing: -0.02em;
  }
  button {
    border: none;
    font-family: inherit;
    cursor: pointer;
  }
  .langs {
    display: flex;
    padding: 3px;
    border-radius: 12px;
    background: var(--bg-container);
  }
  .langs button {
    flex: 1;
    height: 42px;
    border-radius: 9px;
    background: transparent;
    color: var(--text-muted);
    font-size: 15px;
    font-weight: 600;
  }
  .langs button.active {
    background: var(--bg-elevated);
    color: var(--text-main);
  }
  dl {
    margin: 26px 0 8px;
  }
  dt {
    font-size: 16px;
    font-weight: 700;
  }
  dd {
    margin: 2px 0 16px;
    font-size: 16px;
    color: var(--text-muted);
  }
  .install {
    margin: 4px 0 12px;
    padding: 14px;
    border-radius: 12px;
    background: var(--bg-container);
    font-size: 15px;
    line-height: 1.5;
  }
  .note {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--text-muted);
  }
  .start {
    flex-shrink: 0;
    height: 52px;
    margin-top: 16px;
    border-radius: 14px;
    background: var(--brand-primary);
    color: var(--on-brand-primary);
    font-size: 17px;
    font-weight: 700;
  }
</style>
