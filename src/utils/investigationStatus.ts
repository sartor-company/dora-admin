import type { BadgeVariant } from '../types';

export type QueueStatusLabel = 'Open' | 'In Progress' | 'Resolved' | 'Confirmed';

export function queueStatus(inv: { status?: string | null; lifecycle?: string | null; outcome?: string | null }): {
  label: QueueStatusLabel;
  variant: BadgeVariant;
} {
  const life = String(inv.lifecycle || '');
  const outcome = String(inv.outcome || '');
  if (life === 'Counterfeit Confirmed' || /confirmed/i.test(outcome)) {
    return { label: 'Confirmed', variant: 'br' };
  }
  if (life === 'False Positive' || life === 'Closed' || inv.status === 'Closed') {
    return { label: 'Resolved', variant: 'bg' };
  }
  if (inv.status === 'In Progress') {
    return { label: 'In Progress', variant: 'ba' };
  }
  return { label: 'Open', variant: 'br' };
}

/** Inclusive local-day range. Empty bounds are open. Rows with no timestamp drop out once a bound is set. */
export function timestampInRange(ts: number | null | undefined, from: string, to: string) {
  if (!from && !to) return true;
  if (ts == null || !Number.isFinite(Number(ts))) return false;
  const value = Number(ts);
  const start = from ? new Date(`${from}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
  const end = to ? new Date(`${to}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
  return value >= start && value <= end;
}
