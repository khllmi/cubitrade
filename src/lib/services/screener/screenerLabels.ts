import { METRIC_LIMITS, type RuleResult, type ScreenerRule, type StructureEvent } from './screenerEngine';

type Lang = 'id' | 'en';
const t = (lang: Lang, id: string, en: string) => (lang === 'en' ? en : id);
const num = (lang: Lang, v: number, digits = 2) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: digits }).format(v);
const signed = (lang: Lang, v: number) => `${v > 0 ? '+' : ''}${num(lang, v)}%`;
/** Funding rate berkisar 0,01%, jadi butuh empat angka di belakang koma. */
const funding = (lang: Lang, v: number) => `${v > 0 ? '+' : ''}${num(lang, v, 4)}%`;
const money = (lang: Lang, millions: number) =>
  millions >= 1000 ? `$${num(lang, millions / 1000, 1)} ${t(lang, 'M', 'B')}` : `$${num(lang, millions, 1)} ${t(lang, 'jt', 'M')}`;
const periodOf = (r: ScreenerRule) => (r.metric === 'structure' ? 0 : (r.period ?? METRIC_LIMITS[r.metric].period?.default ?? 0));

export function eventLabel(lang: Lang, event: StructureEvent): string {
  return {
    bosUp: t(lang, 'BOS naik', 'Bullish BOS'),
    bosDown: t(lang, 'BOS turun', 'Bearish BOS'),
    chochUp: t(lang, 'CHoCH naik', 'Bullish CHoCH'),
    chochDown: t(lang, 'CHoCH turun', 'Bearish CHoCH'),
    anyUp: t(lang, 'BOS/CHoCH naik', 'Bullish BOS/CHoCH'),
    anyDown: t(lang, 'BOS/CHoCH turun', 'Bearish BOS/CHoCH'),
  }[event];
}

export function metricLabel(lang: Lang, metric: ScreenerRule['metric']): string {
  return {
    rsi: 'RSI',
    emaDistance: t(lang, 'Jarak ke EMA', 'Distance to EMA'),
    volumeRatio: t(lang, 'Lonjakan volume', 'Volume spike'),
    breakoutHigh: t(lang, 'Jarak ke harga tertinggi', 'Distance to recent high'),
    breakdownLow: t(lang, 'Jarak ke harga terendah', 'Distance to recent low'),
    change24h: t(lang, 'Perubahan 24 jam', '24h change'),
    volume24h: t(lang, 'Nilai transaksi 24 jam', '24h traded value'),
    fundingRate: 'Funding rate',
    openInterest24h: t(lang, 'Perubahan open interest 24 jam', '24h open interest change'),
    longShortRatio: t(lang, 'Rasio long/short', 'Long/short ratio'),
    structure: t(lang, 'Struktur BOS dan CHoCH', 'BOS and CHoCH structure'),
  }[metric];
}

/** Satu syarat dalam bentuk ringkas untuk chip. */
export function ruleLabel(lang: Lang, r: ScreenerRule): string {
  if (r.metric === 'structure') return `${eventLabel(lang, r.event)} ≤ ${r.value} candle`;
  const p = periodOf(r);
  const op = r.op === 'gt' ? '>' : '<';
  const above = r.op === 'gt';
  switch (r.metric) {
    case 'rsi':
      return `RSI ${p} ${op} ${num(lang, r.value)}`;
    case 'emaDistance':
      return r.value === 0
        ? `${above ? t(lang, 'Di atas', 'Above') : t(lang, 'Di bawah', 'Below')} EMA ${p}`
        : `EMA ${p} ${op} ${signed(lang, r.value)}`;
    case 'volumeRatio':
      return `Volume ${op} ${num(lang, r.value)}×`;
    case 'breakoutHigh':
      return r.value === 0 && above ? t(lang, `Tembus high ${p}`, `Above ${p}-bar high`) : `High ${p} ${op} ${signed(lang, r.value)}`;
    case 'breakdownLow':
      return r.value === 0 && !above ? t(lang, `Tembus low ${p}`, `Below ${p}-bar low`) : `Low ${p} ${op} ${signed(lang, r.value)}`;
    case 'change24h':
      return `${t(lang, '24 jam', '24h')} ${op} ${signed(lang, r.value)}`;
    case 'volume24h':
      return `${t(lang, 'Transaksi', 'Turnover')} ${op} ${money(lang, r.value)}`;
    case 'fundingRate':
      return r.value === 0 ? (above ? t(lang, 'Funding positif', 'Positive funding') : t(lang, 'Funding negatif', 'Negative funding')) : `Funding ${op} ${funding(lang, r.value)}`;
    case 'openInterest24h':
      return `${t(lang, 'OI 24 jam', '24h OI')} ${op} ${signed(lang, r.value)}`;
    case 'longShortRatio':
      return `Long/short ${op} ${num(lang, r.value)}`;
  }
}

/** Nilai terhitung satu koin untuk satu syarat. */
export function resultLabel(lang: Lang, { rule, value, structure }: RuleResult): string {
  if (value === null) return '--';
  switch (rule.metric) {
    case 'structure': {
      const name = eventLabel(lang, `${structure!.type}${structure!.direction === 'up' ? 'Up' : 'Down'}` as StructureEvent);
      return value === 0 ? t(lang, `${name}, candle terakhir`, `${name}, last bar`) : t(lang, `${name}, ${value} candle lalu`, `${name}, ${value} bars ago`);
    }
    case 'rsi':
      return `RSI ${num(lang, value, 1)}`;
    case 'emaDistance':
      return `EMA ${periodOf(rule)} ${signed(lang, value)}`;
    case 'volumeRatio':
      return `Vol ${num(lang, value, 1)}×`;
    case 'breakoutHigh':
      return `High ${periodOf(rule)} ${signed(lang, value)}`;
    case 'breakdownLow':
      return `Low ${periodOf(rule)} ${signed(lang, value)}`;
    case 'change24h':
      return `${t(lang, '24 jam', '24h')} ${signed(lang, value)}`;
    case 'volume24h':
      return money(lang, value);
    case 'fundingRate':
      return `Funding ${funding(lang, value)}`;
    case 'openInterest24h':
      return `OI ${signed(lang, value)}`;
    case 'longShortRatio':
      return `L/S ${num(lang, value)}`;
  }
}
