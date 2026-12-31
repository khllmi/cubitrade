import { askForRules, askForSummary, AiError, type AiAccess, type AiErrorReason } from './screenerAi';
import { sanitizeConfig, type ScreenerConfig } from './screenerEngine';
import { resultLabel, ruleLabel } from './screenerLabels';
import { FuturesDataError, runScreener, type ScanOutcome } from './screenerScan';

const STORAGE_KEY = 'cubitrade_screener';

function loadConfig(): ScreenerConfig {
  const fallback: ScreenerConfig = { timeframe: '4h', rules: [{ metric: 'rsi', op: 'lt', value: 30, period: 14 }] };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? sanitizeConfig(JSON.parse(saved)) : fallback;
  } catch {
    return fallback;
  }
}

/** Hidup di luar komponen supaya hasil tetap ada saat pengguna kembali dari grafik. */
class ScreenerState {
  config = $state<ScreenerConfig>(loadConfig());
  prompt = $state('');
  status = $state<'idle' | 'thinking' | 'scanning'>('idle');
  progress = $state({ done: 0, total: 0 });
  outcome = $state.raw<(ScanOutcome & { config: ScreenerConfig; at: number }) | null>(null);
  /** Watchlist yang dibuat dari hasil sekarang; hilang saat ada hasil baru. */
  savedList = $state<{ id: string; name: string } | null>(null);
  scanFailed = $state<'market' | 'futures' | null>(null);
  summary = $state('');
  unsupported = $state<string[]>([]);
  noRules = $state(false);
  aiError = $state<AiErrorReason | null>(null);
  private abort: AbortController | null = null;

  setConfig(next: ScreenerConfig) {
    this.config = next;
    this.noRules = false;
    this.unsupported = [];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Penyimpanan penuh atau diblokir: syarat tetap berlaku untuk sesi ini
    }
  }

  cancel() {
    this.abort?.abort();
    this.abort = null;
    this.status = 'idle';
  }

  async ask(access: AiAccess, language: 'id' | 'en') {
    const prompt = this.prompt.trim();
    if (!prompt || this.status !== 'idle') return;
    const abort = (this.abort = new AbortController());
    this.status = 'thinking';
    this.aiError = null;
    this.noRules = false;
    try {
      const { config, unsupported } = await askForRules(access, prompt, this.config.timeframe);
      if (abort.signal.aborted) return;
      this.status = 'idle';
      if (config.rules.length === 0) {
        this.unsupported = unsupported;
        this.noRules = true;
        return;
      }
      this.setConfig(config);
      this.unsupported = unsupported;
      await this.scan(language, access);
    } catch (error) {
      if (abort.signal.aborted) return;
      this.status = 'idle';
      this.aiError = error instanceof AiError ? error.reason : 'failed';
    }
  }

  /** Dengan `access`, hasilnya juga diringkas AI. Pindai manual tidak memakai jatah AI. */
  async scan(language: 'id' | 'en', access?: AiAccess) {
    if (this.config.rules.length === 0 || this.status !== 'idle') return;
    const abort = (this.abort = new AbortController());
    const config = $state.snapshot(this.config) as ScreenerConfig;
    this.status = 'scanning';
    this.scanFailed = null;
    this.summary = '';
    this.progress = { done: 0, total: 0 };
    let outcome: ScanOutcome;
    try {
      outcome = await runScreener(config, { signal: abort.signal, onProgress: (done, total) => (this.progress = { done, total }) });
    } catch (error) {
      if (!abort.signal.aborted) {
        this.scanFailed = error instanceof FuturesDataError ? 'futures' : 'market';
        this.status = 'idle';
      }
      return;
    }
    if (abort.signal.aborted) return;
    this.outcome = { ...outcome, config, at: Date.now() };
    this.savedList = null;
    this.status = 'idle';
    if (!access || outcome.matches.length === 0) return;
    const summary = await askForSummary(access, {
      language,
      timeframe: config.timeframe,
      rules: config.rules.map((r) => ruleLabel(language, r)),
      coins: outcome.matches
        .slice(0, 12)
        .map((m) => `${m.coin.symbol}: ${m.results.map((r) => resultLabel(language, r)).join(', ')}, 24h ${m.coin.change24h.toFixed(2)}%`),
      total: outcome.matches.length,
    }).catch(() => ''); // Ringkasan hanya pelengkap; daftar hasil sudah tampil
    if (!abort.signal.aborted && this.abort === abort) this.summary = summary;
  }
}

export const screenerState = new ScreenerState();
