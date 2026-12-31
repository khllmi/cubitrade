<script lang="ts">
  import { Bell, Target, Calendar, ChartNoAxesColumn, ChevronRight, CircleHelp, Code, Info, MessageSquareText, Moon, Palette, Settings, Zap } from '@lucide/svelte';
  import { version as buildVersion } from '$app/environment';
  import { APP_VERSION } from '../../config/version';
  import { tr } from '../../i18n';
  import type { RightDockTab } from '../../services/workspaceShellService';

  interface Props {
    /** Fitur yang butuh Rust Core (Rembug) hanya tampil di build native. */
    isNative: boolean;
    colorModePreference: string;
    showOrder: boolean;
    hasStockProxy: boolean;
    activeAlertsCount: number;
    onOpenPage: (page: 'alerts' | 'plan') => void;
    onOpenDock: (tab: RightDockTab) => void;
    onOpenPine: () => void;
    onCycleColorMode: () => void;
    onOpenHelp: () => void;
    onOpenSettings: (tab: 'general' | 'appearance' | 'about' | 'feed') => void;
  }
  let {
    isNative,
    colorModePreference,
    showOrder,
    hasStockProxy,
    activeAlertsCount,
    onOpenPage,
    onOpenDock,
    onOpenPine,
    onCycleColorMode,
    onOpenHelp,
    onOpenSettings,
  }: Props = $props();

  // Versi SvelteKit adalah waktu build, jadi pengguna bisa memastikan pembaruan sudah terpasang
  const buildLabel = new Date(Number(buildVersion)).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const modeLabel = $derived(
    colorModePreference === 'dark'
      ? $tr('Peteng', 'Gelap', 'Dark')
      : colorModePreference === 'light'
        ? $tr('Padhang', 'Terang', 'Light')
        : $tr('Melu iPhone', 'Ikut iPhone', 'Match iPhone')
  );
</script>

{#snippet entry(Icon: any, label: string, action: () => void, hint = '')}
  <button type="button" onclick={action}>
    <Icon size={21} /><span>{label}</span>
    {#if hint}<span class="hint">{hint}</span>{:else}<ChevronRight size={18} />{/if}
  </button>
{/snippet}

<section class="menu" aria-label="Menu">
  <div class="brand">
    <img src="/logo.png" alt="" width="56" height="56" />
    <div>
      <h1>cubitrade</h1>
      <p class="mono-nums">v{APP_VERSION} · {buildLabel}</p>
    </div>
  </div>

  <div class="group">
    {@render entry(Bell, $tr('', 'Alert harga', 'Price alerts'), () => onOpenPage('alerts'), activeAlertsCount > 0 ? $tr('', `${activeAlertsCount} aktif`, `${activeAlertsCount} on`) : '')}
    {@render entry(Target, 'Trading plan', () => onOpenPage('plan'))}
    {@render entry(Calendar, $tr('Kalender ekonomi', 'Kalender ekonomi', 'Economic calendar'), () => onOpenDock('events'))}
    {@render entry(Code, 'Pine Script', onOpenPine)}
    {#if !isNative}{@render entry(ChartNoAxesColumn, $tr('', 'Data saham', 'Stock data'), () => onOpenSettings('feed'), hasStockProxy ? $tr('', 'Aktif', 'On') : $tr('', 'Belum diatur', 'Not set up'))}{/if}
    {#if isNative}{@render entry(MessageSquareText, 'Rembug (AI)', () => onOpenDock('chat'))}{/if}
    {#if showOrder}{@render entry(Zap, 'Order', () => onOpenDock('order'))}{/if}
  </div>
  <div class="group">
    {@render entry(Moon, $tr('Mode tampilan', 'Mode tampilan', 'Appearance'), onCycleColorMode, modeLabel)}
    {@render entry(Palette, $tr('Tema lan werna', 'Tema dan warna', 'Themes and colors'), () => onOpenSettings('appearance'))}
    {@render entry(Settings, $tr('Setelan', 'Pengaturan', 'Settings'), () => onOpenSettings('general'))}
  </div>
  <div class="group">
    {@render entry(CircleHelp, $tr('Pandhuan sentuhan', 'Panduan sentuhan', 'Touch guide'), onOpenHelp)}
    {@render entry(Info, $tr('Tentang aplikasi', 'Tentang aplikasi', 'About'), () => onOpenSettings('about'))}
  </div>
</section>

<style>
  .menu {
    position: fixed;
    inset: 0 0 var(--m-tabbar-h);
    z-index: 1110;
    overflow-y: auto;
    padding: calc(env(safe-area-inset-top) + 20px) max(16px, env(safe-area-inset-right)) 20px
      max(16px, env(safe-area-inset-left));
    border-radius: 0 0 var(--m-page-radius) var(--m-page-radius);
    background: var(--bg-surface);
    color: var(--text-main);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 22px;
  }
  .brand img {
    border-radius: 13px;
  }
  h1 {
    margin: 0;
    font-size: 22px;
    letter-spacing: -0.01em;
  }
  p {
    margin: 2px 0 0;
    font-size: 14px;
    color: var(--text-muted);
  }
  .group {
    margin-bottom: 14px;
    border-radius: 12px;
    background: var(--bg-panel);
    overflow: hidden;
  }
  button {
    width: 100%;
    min-height: 50px;
    padding: 0 14px 0 16px;
    display: flex;
    align-items: center;
    gap: 14px;
    border: none;
    background: transparent;
    color: var(--text-main);
    font-family: inherit;
    font-size: 16px;
    text-align: left;
  }
  button + button {
    border-top: 1px solid var(--border-subtle);
  }
  button span:first-of-type {
    flex: 1;
  }
  button :global(svg) {
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .hint {
    color: var(--text-muted);
    font-size: 15px;
  }
</style>
