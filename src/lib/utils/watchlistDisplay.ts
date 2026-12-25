import { resolveInstrumentIdentity } from '../services/instrumentIdentity';
import { resolveMacroIndexDescriptor } from '../services/macroIndexCatalog';
import { formatPriceLabel } from '../services/priceScaleLabelService';

/** Harga untuk baris watchlist; dipakai bersama tampilan desktop dan iPhone. */
export function formatWatchlistPrice(price?: number, symbol?: string): string {
  if (!price) return '--';
  const macro = symbol ? resolveMacroIndexDescriptor(symbol) : null;
  if (macro) {
    const compact = formatPriceLabel(price, macro.quoteUnit, symbol);
    return macro.quoteUnit === '%' ? compact : `$${compact}`;
  }
  const quote = symbol ? resolveInstrumentIdentity(symbol).quote : undefined;
  return quote === 'IDR' ? `Rp ${formatPriceLabel(price, 'IDR')}` : formatPriceLabel(price, quote, symbol);
}

export function formatCompactVolume(value?: number): string {
  if (!value) return '--';
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value);
}
