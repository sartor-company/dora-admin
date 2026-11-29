import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { BackLink } from '../../components/ui/BackLink';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { TableWrap } from '../../components/ui/TableWrap';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApp } from '../../context/AppContext';
import { useTenantData } from '../../context/TenantDataContext';
import { downloadCsv, downloadPdfReport } from '../../utils/export';
import { useTableFilter } from '../../hooks/useTableFilter';
import type { BadgeVariant } from '../../types';
import { queueStatus, timestampInRange } from '../../utils/investigationStatus';

function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      style={{
        width: 22,
        height: 22,
        borderRadius: '50%',
        background: 'var(--text3)',
        color: '#fff',
        fontSize: 10,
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

export function InvClosedPage() {
  const { navigateLegacy, navigateWithQuery, companyName } = useApp();
  const { investigations } = useTenantData();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const closed = useMemo(
    () =>
      investigations.filter(
        (i) => i.status === 'Closed' && timestampInRange(i.closedAt, dateFrom, dateTo),
      ),
    [investigations, dateFrom, dateTo],
  );
  const { query, setQuery, filtered } = useTableFilter(closed, ['id', 'flag', 'product', 'officer']);

  const exportCsv = () => {
    downloadCsv(
      'closed-investigations.csv',
      ['ID', 'Severity', 'Batch', 'Product', 'Status', 'Closed', 'Officer'],
      filtered.map((i) => [i.id, i.flag, i.batch, i.product, queueStatus(i).label, i.closed || '—', i.officer || '—']),
    );
  };

  const exportPdf = () => {
    downloadPdfReport({
      title: 'Closed Investigations',
      company: companyName,
      headers: ['ID', 'Severity', 'Batch', 'Product', 'Status', 'Closed'],
      rows: filtered.map((i) => [i.id, i.flag, i.batch, i.product, queueStatus(i).label, i.closed || '—']),
      summary: [{ label: 'Closed cases', value: String(filtered.length) }],
    });
  };

  return (
    <>
      <BackLink onClick={() => navigateLegacy('pg-inv-queue')}>← Back to Investigation Queue</BackLink>

      <PageHeader
        title="Closed Investigations"
        subtitle="Resolved, cleared, and confirmed cases"
        actions={
          <div style={{ display: 'flex', gap: 6 }}>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={exportPdf}>
              Export PDF
            </Button>
          </div>
        }
      />

      <Card>
        <FilterBar>
          <input className="inp" placeholder="Search closed cases…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text3)' }}>
            From
            <input
              className="inp"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Closed from"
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
              aria-label="Closed to"
              style={{ flex: '0 0 150px' }}
            />
          </label>
        </FilterBar>
        <TableWrap minWidth={720}>
          <table>
            <thead>
              <tr>
                <th>Priority</th>
                <th>ID</th>
                <th>Flag</th>
                <th>Batch</th>
                <th>Product</th>
                <th>Status</th>
                <th>Closed</th>
                <th>Officer</th>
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
                    <PriorityBadge priority={inv.priority} />
                  </td>
                  <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{inv.id}</td>
                  <td>
                    <Badge variant={inv.flagVariant as BadgeVariant}>{inv.flag}</Badge>
                  </td>
                  <td>{inv.batch}</td>
                  <td>{inv.product}</td>
                  <td>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </td>
                  <td>{inv.closed || '—'}</td>
                  <td>{inv.officer || '—'}</td>
                </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text3)' }}>
                    {dateFrom || dateTo ? 'No closed investigations in this date range.' : 'No closed investigations yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableWrap>
      </Card>
    </>
  );
}
