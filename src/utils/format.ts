import { Currency, Invoice, UsageRight } from '../types';

export const CURRENCIES: Currency[] = ['USD', 'EUR', 'GBP', 'NGN'];

// Static indicative rates used only for cross-currency summary totals in this prototype.
export const FX_TO_USD: Record<Currency, number> = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  NGN: 0.00063,
};

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  NGN: '₦',
};

export function toUSD(amount: number, currency: Currency): number {
  return amount * FX_TO_USD[currency];
}

export function formatMoney(amount: number, currency: Currency, compact = false): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const isNGN = currency === 'NGN';
  if (compact && Math.abs(amount) >= 1_000_000) {
    return `${symbol}${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(amount) >= 10_000) {
    return `${symbol}${(amount / 1_000).toFixed(1)}k`;
  }
  return `${symbol}${amount.toLocaleString('en-US', {
    minimumFractionDigits: isNGN ? 0 : amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: isNGN ? 0 : 2,
  })}`;
}

export function getTodayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function addDaysISO(offsetDays: number, base?: Date): string {
  const d = base ? new Date(base) : new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(dateISO: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${dateISO}T00:00:00`);
  const diffMs = target.getTime() - now.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDate(dateISO: string): string {
  if (!dateISO) return '—';
  const d = new Date(dateISO.length === 10 ? `${dateISO}T12:00:00` : dateISO);
  if (Number.isNaN(d.getTime())) return dateISO;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateISO: string): string {
  if (!dateISO) return '—';
  const d = new Date(dateISO.length === 10 ? `${dateISO}T12:00:00` : dateISO);
  if (Number.isNaN(d.getTime())) return dateISO;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelativeTime(isoString: string): string {
  const then = new Date(isoString).getTime();
  const diffMin = Math.floor((Date.now() - then) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(isoString);
}

export function getInvoicePaidTotal(invoice: Invoice): number {
  return invoice.payments.reduce((sum, p) => sum + p.amount, 0);
}

export function getInvoiceBalance(invoice: Invoice): number {
  return Math.max(0, invoice.amount - getInvoicePaidTotal(invoice));
}

export function getExpiryBadge(right: UsageRight): {
  label: string;
  tone: 'danger' | 'warning' | 'neutral' | 'success';
  days: number;
} {
  const days = daysUntil(right.expiryDate);
  if (right.renewalStatus === 'Renewed') {
    return { label: `Renewed · ${days}d left`, tone: 'success', days };
  }
  if (days < 0 || right.renewalStatus === 'Expired') {
    return {
      label: days < 0 ? `Expired ${Math.abs(days)}d ago` : 'Expired',
      tone: 'danger',
      days,
    };
  }
  if (days <= 30) {
    return {
      label: days === 0 ? 'Expires today' : `Expiring in ${days}d`,
      tone: 'warning',
      days,
    };
  }
  return { label: `${days}d remaining`, tone: 'neutral', days };
}

export function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export function hoursAgoISO(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

export function formatTimeShort(isoString: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function computeShortHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const full = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  return `sha256:${full.slice(0, 4)}…${full.slice(-4)}`;
}

export async function computeFileSha256Short(file: File): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex.slice(0, 4)}…${hex.slice(-4)}`;
    }
  } catch {
    // Fallback below if Web Crypto is unavailable
  }
  return computeShortHash(`${file.name}:${file.size}:${file.lastModified}`);
}

