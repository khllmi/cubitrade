<script lang="ts">
  import { untrack } from 'svelte';
  import { portal } from '../../utils/portal';
  import { tr } from '../../i18n';

  interface Props {
    title: string;
    value?: string;
    submitLabel: string;
    onSubmit: (name: string) => void;
    onClose: () => void;
  }
  let { title, value = '', submitLabel, onSubmit, onClose }: Props = $props();

  let draft = $state(untrack(() => value));

  function focusInput(node: HTMLInputElement) {
    // Setelah portal memindahkan elemen, fokus dan seleksi baru bertahan
    queueMicrotask(() => {
      node.focus();
      node.select();
    });
  }
</script>

<div style="display: contents"><div use:portal style="display: contents">
  <button type="button" class="mobile-sheet-scrim" style="z-index: 1400" aria-label={$tr('Batal', 'Batal', 'Cancel')} onclick={onClose}></button>
  <!-- Di bagian atas layar supaya tidak tertutup keyboard iPhone -->
  <form
    onsubmit={(e) => {
      e.preventDefault();
      if (draft.trim()) onSubmit(draft.trim());
    }}
  >
    <label for="m-name">{title}</label>
    <input id="m-name" type="text" maxlength="40" autocomplete="off" use:focusInput bind:value={draft} />
    <div>
      <button type="button" onclick={onClose}>{$tr('Batal', 'Batal', 'Cancel')}</button>
      <button type="submit" class="primary" disabled={!draft.trim()}>{submitLabel}</button>
    </div>
  </form>
</div></div>

<style>
  form {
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
  label {
    display: block;
    margin-bottom: 10px;
    font-size: 17px;
    font-weight: 700;
  }
  input {
    width: 100%;
    height: 48px;
    box-sizing: border-box;
    padding: 0 14px;
    border: 1px solid var(--border-bright);
    border-radius: 10px;
    background: var(--bg-surface);
    color: var(--text-main);
    font-size: 16px;
  }
  form div {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 14px;
  }
  form div button {
    height: 46px;
    border: none;
    border-radius: 10px;
    background: var(--bg-elevated);
    color: var(--text-main);
    font-family: inherit;
    font-size: 16px;
    font-weight: 600;
  }
  form div .primary {
    background: var(--brand-primary);
    color: var(--on-brand-primary);
  }
  .primary:disabled {
    opacity: 0.45;
  }
</style>
