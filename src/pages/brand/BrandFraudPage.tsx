import { useEffect, useState } from 'react';
import { investigationsApi } from '../../api/investigations';
import { analyticsApi } from '../../api/analytics';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TableWrap } from '../../components/ui/TableWrap';
import { KCard, KCardGrid } from '../../components/ui/KCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { RestrictBanner } from '../../components/ui/RestrictBanner';
import { useApp } from '../../context/AppContext';
import { useTenantData } from '../../context/TenantDataContext';
import { useToast } from '../../context/ToastContext';
import type { FraudAnalytics } from '../../types/analytics';
import { formatApiDate } from '../../utils/mappers';

type FraudAlert = FraudAnalytics['alerts'][number];

export function BrandFraudPage() {
  const { isReadOnly, navigateWithQuery } = useApp();
  const { refreshInvestigations } = useTenantData();
  const { showToast } = useToast();
  const [fraud, setFraud] = useState<FraudAnalytics | null>(null);
  const [openingKey, setOpeningKey] = useState<string | null>(null);

  useEffect(() => {
    analyticsApi.fraud(30).then(setFraud).catch(() => setFraud(null));
  }, []);

  const openCase = (id: string) => {
    navigateWithQuery('/investigations/detail', { id });
  };

  const escalate = async (row: FraudAlert) => {
    if (isReadOnly || openingKey) return;
    if (row.investigationId) {
      openCase(row.investigationId);
      return;
    }
    const key = `${row.patternType}-${row.batchNumber}`;
    setOpeningKey(key);
    try {
      const label = row.patternLabel || row.patternType;
      const gps =
        row.latitude != null && row.longitude != null
          ? `${row.latitude}, ${row.longitude}`
          : undefined;
      const created = await investigationsApi.create({
        batch: row.batchNumber,
        product: row.productName || undefined,
        severity: row.severity === 'Critical' || row.patternType.includes('HIGH_RISK') || row.patternType.includes('BATCH_MISMATCH') ? 'P1' : 'P2',
        patternType: row.patternType,
        doraScore: row.doraScore ?? undefined,
        pin: row.pin || undefined,
        sessionId: row.sessionId || undefined,
        latitude: row.latitude ?? undefined,
        longitude: row.longitude ?? undefined,
        location: row.location || gps,
        resultCode: row.patternType,
        description: `Escalated from fraud alerts: ${row.patternType} (${label}) on batch ${row.batchNumber}`,
      });
      await refreshInvestigations();
      const id = created.id || created.displayId;
      if (id) {
        openCase(String(id));
        return;
      }
      showToast('Investigation opened from fraud alert.', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not open investigation.');
    } finally {
      setOpeningKey(null);
    }
  };

  const actionLabel = (row: FraudAlert) => {
    if (row.investigationOpen) return 'Open';
    if (row.investigationId) return 'View';
    return 'Investigate';
  };

  return (
    <>
      <PageHeader title="Fraud Alerts" subtitle="Active fraud pattern detections — powered by DORA AI" />

      {isReadOnly ? (
        <RestrictBanner>
          🔒 Investigation details managed by your Investigation Officer. This view shows alert summaries only.
        </RestrictBanner>
      ) : null}

      <KCardGrid columns={3}>
        <KCard label="Active Alerts" value={String(fraud?.kpis.activeAlerts ?? 0)} style={{ borderLeft: '3px solid var(--red)' }} trend={undefined} />
        <KCard label="Under investigation" value={String(fraud?.kpis.underInvestigation ?? 0)} style={{ borderLeft: '3px solid var(--amber)' }} trend={undefined} />
        <KCard label="Resolved (30d)" value={String(fraud?.kpis.resolved ?? 0)} style={{ borderLeft: '3px solid var(--green)' }} trend={undefined} />
      </KCardGrid>

      <Card>
        <TableWrap minWidth={860}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Pattern Type</th>
                <th>Affected Batch</th>
                <th>Events</th>
                <th>Severity</th>
                <th>Case</th>
                {!isReadOnly && <th></th>}
              </tr>
            </thead>
            <tbody>
              {(fraud?.alerts ?? []).map((row, i) => {
                const rowKey = `${row.patternType}-${row.batchNumber}`;
                return (
                <tr key={`${rowKey}-${i}`}>
                  <td>{formatApiDate(row.date ? new Date(row.date).getTime() : undefined)}</td>
                  <td>{row.patternLabel || row.patternType}</td>
                  <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{row.batchNumber}</td>
                  <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{row.eventCount ?? 1}</td>
                  <td>
                    <Badge variant={row.severity === 'Critical' ? 'br' : 'ba'}>{row.severity}</Badge>
                  </td>
                  <td>
                    {row.investigationId ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{row.investigationId}</span>
                        {row.investigationStatus ? (
                          <Badge variant={row.investigationStatus === 'Resolved' ? 'bg' : row.investigationStatus === 'In Progress' ? 'ba' : 'br'}>
                            {row.investigationStatus}
                          </Badge>
                        ) : null}
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  {!isReadOnly && (
                    <td>
                      <Button size="sm" variant="secondary" disabled={openingKey !== null} onClick={() => escalate(row)}>
                        {openingKey === rowKey ? 'Opening…' : actionLabel(row)}
                      </Button>
                    </td>
                  )}
                </tr>
                );
              })}
              {(fraud?.alerts ?? []).length === 0 && (
                <tr>
                  <td colSpan={isReadOnly ? 6 : 7} style={{ textAlign: 'center', color: 'var(--text3)', padding: 20 }}>
                    No fraud alerts in the last 30 days.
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
