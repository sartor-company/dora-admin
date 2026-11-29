import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { TableWrap } from '../../components/ui/TableWrap';
import { useApp } from '../../context/AppContext';
import { useTenantData } from '../../context/TenantDataContext';
import { useTableFilter } from '../../hooks/useTableFilter';
import type { InvestigationRow } from '../../api/investigations';
import type { BadgeVariant } from '../../types';
import { formatApiDate } from '../../utils/mappers';
import { queueStatus, timestampInRange } from '../../utils/investigationStatus';

type QueueState = 'active' | 'open' | 'progress' | 'resolved' | 'confirmed';

const QUEUE_STATES: { id: QueueState; label: string }[] = [
  { id: 'active', label: 'Active queue' },
  { id: 'open', label: 'Open' },
  { id: 'progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'confirmed', label: 'Confirmed counterfeit' },
];

function isConfirmed(inv: InvestigationRow) {
  return /confirmed/i.test(String(inv.outcome || ''));
}

function queueState(inv: InvestigationRow): Exclude<QueueState, 'active'> {
  const life = String(inv.lifecycle || '');
  if (life === 'Counterfeit Confirmed' || isConfirmed(inv)) return 'confirmed';
  if (life === 'False Positive' || life === 'Closed' || inv.status === 'Closed') return 'resolved';
  if (inv.status === 'In Progress') return 'progress';
  return 'open';
}

const PRIORITY_RANK: Record<string, number> = { P1: 0, P2: 1, P3: 2 };

function matchesQueueState(inv: InvestigationRow, state: QueueState) {
  if (state === 'active') return inv.status !== 'Closed';
  return queueState(inv) === state;
}

function countByState(rows: InvestigationRow[]) {
  return {
    active: rows.filter((inv) => matchesQueueState(inv, 'active')).length,
    open: rows.filter((inv) => matchesQueueState(inv, 'open')).length,
    progress: rows.filter((inv) => matchesQueueState(inv, 'progress')).length,
    resolved: rows.filter((inv) => matchesQueueState(inv, 'resolved')).length,
    confirmed: rows.filter((inv) => matchesQueueState(inv, 'confirmed')).length,
  };
}

const priorityLegend = [
  { label: 'P1', desc: 'Critical — immediate action' },
  { label: 'P2', desc: 'High — review within 24h' },
  { label: 'P3', desc: 'Standard — queue order' },
];

function PriorityBadge({ priority, color, size = 22 }: { priority: string; color: string; size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        color: '#fff',
        fontSize: size === 22 ? 10 : 9,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {priority}
    </span>
  );
}

export function InvQueuePage() {
  const { companyName, navigateWithQuery } = useApp();
  const { investigations, investigationStats, loading } = useTenantData();
  const [queueStateFilter, setQueueStateFilter] = useState<QueueState>('active');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const dated = useMemo(
    () => investigations.filter((inv) => timestampInRange(inv.openedAt, dateFrom, dateTo)),
    [investigations, dateFrom, dateTo],
  );
  const stateRows = useMemo(
    () =>
      dated
        .filter((inv) => matchesQueueState(inv, queueStateFilter))
        .sort((a, b) => {
          const byPriority = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
          if (byPriority !== 0) return byPriority;
          return (b.openedAt || 0) - (a.openedAt || 0);
        }),
    [dated, queueStateFilter],
  );
  const { query, setQuery, filtered } = useTableFilter(stateRows, [
    'id',
    'flag',
    'product',
    'location',
    'batch',
    'sessionId',
    'pin',
    'outcome',
    'source',
  ]);
  const totals = useMemo(() => countByState(investigations), [investigations]);
  const counts = useMemo(() => countByState(dated), [dated]);
  const showOutcome = queueStateFilter === 'resolved' || queueStateFilter === 'confirmed';

  return (
    <>
      <PageHeader
        title="Investigation Queue"
        subtitle={companyName}
        actions={
          <div style={{ display: 'flex', gap: 6 }}>
            <Badge variant="br" style={{ fontSize: 12, padding: '5px 9px' }}>
              {investigationStats?.queue ?? totals.active} Active
            </Badge>
            <Badge variant="bg" style={{ fontSize: 12, padding: '5px 9px' }}>
              {investigationStats?.resolved ?? totals.resolved} Resolved
            </Badge>
            <Badge variant="br" style={{ fontSize: 12, padding: '5px 9px' }}>
              {investigationStats?.confirmed ?? totals.confirmed} Confirmed
            </Badge>
          </div>
        }
      />

      <div className="invleg">
        <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>Priority Order — DORA AI scoring</div>
        <div className="invgrid">
          {priorityLegend.map((item) => (
            <div key={item.label} className="invitem">
              <strong>{item.label}</strong> {item.desc}
            </div>
          ))}
        </div>
      </div>

      <Card>
        <FilterBar>
          <input
            className="inp"
            placeholder="Search investigations, session, or PIN..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="inp"
            value={queueStateFilter}
            onChange={(e) => setQueueStateFilter(e.target.value as QueueState)}
            style={{ width: 220 }}
            aria-label="Queue state"
          >
            {QUEUE_STATES.map((state) => (
              <option key={state.id} value={state.id}>
                {state.label} ({counts[state.id]})
              </option>
            ))}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text3)' }}>
            From
            <input
              className="inp"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Opened from"
              style={{ flex: '0 0 150px' }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text3)' }}>
            To
            <input
              className="inp"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Opened to"
              style={{ flex: '0 0 150px' }}
            />
          </label>
        </FilterBar>
        {loading && !investigations.length ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text3)' }}>Loading…</div>
        ) : (
          <TableWrap minWidth={800}>
            <table>
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>ID</th>
                  <th>Opened</th>
                  <th>Flag</th>
                  <th>Source</th>
                  <th>Batch</th>
                  <th>Product</th>
                  <th>DORA</th>
                  <th>Status</th>
                  {showOutcome && <th>Outcome</th>}
                  <th>Location</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const status = queueStatus(inv);
                  return (
                  <tr
                    key={inv.id}
                    className="cl"
                    onClick={() => navigateWithQuery('/investigations/detail', { id: inv.id })}
                  >
                    <td>
                      <PriorityBadge priority={inv.priority} color={inv.priorityColor} />
                    </td>
                    <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{inv.id}</td>
                    <td>{inv.openedAt ? formatApiDate(inv.openedAt) : inv.opened || '—'}</td>
                    <td>
                      <Badge variant={inv.flagVariant as BadgeVariant}>{inv.flag}</Badge>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {(inv.source || 'Manual').split(' · ').map((label) => (
                          <Badge
                            key={label}
                            variant={label === 'Customer report' ? 'br' : label === 'PIN lockout' ? 'ba' : 'bg'}
                          >
                            {label}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{inv.batch}</td>
                    <td>{inv.product}</td>
                    <td
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontWeight: 700,
                        color: inv.dora == null ? 'var(--text3)' : 'var(--rt)',
                      }}
                    >
                      {inv.dora == null ? '—' : inv.dora}
                    </td>
                    <td>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </td>
                    {showOutcome && (
                      <td>
                        <Badge variant={(inv.outcomeVariant as BadgeVariant) || 'bg'}>{inv.outcome || inv.lifecycle || '—'}</Badge>
                      </td>
                    )}
                    <td>{inv.location}</td>
                    <td>
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateWithQuery('/investigations/detail', { id: inv.id });
                        }}
                      >
                        Review
                      </Button>
                    </td>
                    </tr>
                  );
                })}
                {!filtered.length && (
                  <tr>
                    <td colSpan={showOutcome ? 12 : 11} style={{ textAlign: 'center', padding: 24, color: 'var(--text3)' }}>
                      {dateFrom || dateTo
                        ? 'No investigations opened in this date range.'
                        : queueStateFilter === 'resolved'
                          ? 'No resolved cases yet.'
                          : queueStateFilter === 'confirmed'
                            ? 'No confirmed counterfeit cases yet.'
                            : 'No investigations in this queue state.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
    </>
  );
}
