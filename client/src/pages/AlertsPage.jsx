import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { EmptyState, ErrorState, InlineRefresh, LoadingState, PageHeading, Pagination, StatusPill } from '../components/UI.jsx';
import { formatDateTime, remainingText } from '../utils/display.js';

const PAGE_SIZE = 25;

function alertResourceType(type) {
  if (type.startsWith('domain-')) return 'Domain';
  return 'Certificate';
}

function alertLink(alert) {
  if (alert.type.startsWith('domain-')) return `/domains?id=${alert.domainId}`;
  if (alert.certificateId) return `/certificates?id=${alert.certificateId}`;
  return '/certificates';
}

export default function AlertsPage() {
  const [severity, setSeverity] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [page, setPage] = useState(1);
  const load = useCallback(() => api.alerts(), []);
  const { data, error, loading, refreshing, refresh } = useAsyncData(load);

  const filtered = useMemo(() => (data?.data || []).filter((alert) => (
    (!severity || alert.severity === severity)
    && (!resourceType || alertResourceType(alert.type) === resourceType)
  )), [data, severity, resourceType]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading) return <LoadingState label="Loading current alert signals" />;

  return (
    <>
      <PageHeading
        eyebrow="MONITORING / CURRENT SIGNALS"
        title="Alerts."
        description="Signals derived dynamically from current inventory and the latest successful certificate observations."
        actions={<InlineRefresh busy={refreshing} onClick={refresh} />}
      />
      <div className="notice-strip"><strong>Live inventory view.</strong> Alerts are recalculated from saved expiry dates, trust status and current drift. No notification delivery or dismissal state is implied.</div>
      {error && <ErrorState error={getApiErrorMessage(error)} retry={refresh} />}
      <section className="filter-bar">
        <label className="filter-control"><span>Severity</span><select value={severity} onChange={(event) => { setSeverity(event.target.value); setPage(1); }}>
          <option value="">All severities</option><option value="critical">Critical</option><option value="warning">Warning</option><option value="informational">Informational</option>
        </select></label>
        <label className="filter-control"><span>Resource</span><select value={resourceType} onChange={(event) => { setResourceType(event.target.value); setPage(1); }}>
          <option value="">All resources</option><option value="Domain">Domains</option><option value="Certificate">Certificates</option>
        </select></label>
        <span className="result-count">{filtered.length} active signals</span>
      </section>

      {error && !data ? null : !visible.length ? (
        <section className="table-panel"><EmptyState title={data?.data?.length ? 'No alerts match these filters' : 'No active alerts'}>
          {data?.data?.length ? 'Choose another severity or resource type.' : 'The current inventory and last certificate observations show no active signals.'}
        </EmptyState></section>
      ) : (
        <section className="alerts-list" aria-label="Active alerts">
          {visible.map((alert) => (
            <article key={alert.id} className={`alert-row alert-${alert.severity}`}>
              <span className={`alert-severity-marker severity-${alert.severity}`} aria-hidden="true" />
              <div className="alert-main">
                <div className="alert-title-row"><StatusPill value={alert.severity} /><span className="alert-type">{alert.type.replaceAll('-', ' ')}</span><span className="alert-resource">{alertResourceType(alert.type)}</span></div>
                <h2>{alert.subject}</h2>
                <p>{alert.type.includes('expiry')
                  ? `${alert.status} · ${remainingText(alert.expiresAt)} · expires ${formatDateTime(alert.expiresAt)}`
                  : alert.type === 'trust-failure'
                    ? `Latest observed trust status: ${alert.status}.`
                    : `${alert.status.replaceAll('-', ' ')} · changed ${alert.changedFields?.join(', ') || 'certificate trust'}.`}</p>
                {alert.observedAt && <span className="mono alert-time">Observed {formatDateTime(alert.observedAt)}</span>}
              </div>
              <Link to={alertLink(alert)} className="button button-quiet alert-open">Open record <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </section>
      )}
      {filtered.length > PAGE_SIZE && (
        <Pagination page={page} limit={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      )}
    </>
  );
}
