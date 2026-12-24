import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, getAllCertificates, getAllDomains, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { PageHeading, Metric, StatusPill, LoadingState, InlineRefresh, EmptyState } from '../components/UI.jsx';
import { formatDate, formatDateTime, remainingText } from '../utils/display.js';

function rowError(result) {
  return result.status === 'rejected' ? getApiErrorMessage(result.reason) : '';
}

export default function OverviewPage() {
  const load = useCallback(async () => {
    const results = await Promise.allSettled([
      getAllDomains(),
      getAllCertificates(),
      api.alerts(),
    ]);
    return {
      domains: results[0].status === 'fulfilled' ? results[0].value : null,
      certificates: results[1].status === 'fulfilled' ? results[1].value : null,
      alerts: results[2].status === 'fulfilled' ? results[2].value.data : null,
      errors: results.map(rowError).filter(Boolean),
    };
  }, []);
  const { data, loading, refreshing, refresh } = useAsyncData(load);

  if (loading) return <LoadingState label="Gathering lifecycle inventory" />;

  const domains = data?.domains;
  const certificates = data?.certificates;
  const alerts = data?.alerts;
  const expiringResources = [
    ...(domains || []).filter((item) => item.expiryStatus !== 'Healthy')
      .map((item) => ({ id: item._id, name: item.name, type: 'Domain', date: item.expiryDate, status: item.expiryStatus })),
    ...(certificates || []).filter((item) => item.expiryStatus !== 'Healthy')
      .map((item) => ({ id: item._id, name: item.hostname, type: 'Certificate', date: item.validTo, status: item.expiryStatus })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));
  const expiring = expiringResources.slice(0, 5);
  const recent = [...(certificates || [])]
    .sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt))
    .slice(0, 4);
  const trusted = certificates?.filter((item) => item.trustStatus === 'trusted').length;
  const critical = [...(domains || []), ...(certificates || [])]
    .filter((item) => ['Expired', 'Critical'].includes(item.expiryStatus)).length;

  return (
    <>
      <PageHeading
        eyebrow="SECURITY OPERATIONS / 01"
        title="Lifecycle overview."
        description="Monitor certificate health, upcoming expirations and infrastructure changes."
        actions={<InlineRefresh busy={refreshing} onClick={refresh} />}
      />
      {data?.errors.length > 0 && (
        <div className="partial-warning" role="status">
          Some overview data is unavailable. Counts show an em dash rather than a partial or invented total.
          <span>{data.errors.join(' ')}</span>
        </div>
      )}

      <section className="metrics-strip" aria-label="Inventory summary">
        <Metric label="Tracked domains" value={domains?.length ?? '—'} note={domains ? 'manual registration records' : 'unavailable'} />
        <Metric label="TLS certificates" value={certificates?.length ?? '—'} note={certificates ? 'stored observations' : 'unavailable'} />
        <Metric label="Trusted certificates" value={trusted ?? '—'} note={certificates ? 'current trust status' : 'unavailable'} tone="sage" />
        <Metric label="Expiring resources" value={domains && certificates ? expiringResources.length : '—'} note="within 30 days or overdue" tone="warning" />
        <Metric label="Critical / expired" value={domains && certificates ? critical : '—'} note="requires immediate review" tone="critical" />
        <Metric label="Active alerts" value={alerts?.length ?? '—'} note="dynamically derived" />
      </section>

      <section className="overview-intro">
        <div>
          <p className="eyebrow">YOUR INVENTORY, AT A GLANCE</p>
          <h2>Make the next expiry<br />a planned event.</h2>
        </div>
        <p>Domain dates are entered by your team. Certificate validity and trust are observed directly from public TLS endpoints when you register or scan a certificate.</p>
      </section>

      <div className="overview-grid">
        <section className="panel overview-runway">
          <div className="panel-heading">
            <div><p className="eyebrow">NEXT 30 DAYS</p><h2>Expiry runway</h2></div>
            <Link to="/runway" className="text-link">Open runway <span aria-hidden="true">→</span></Link>
          </div>
          {(!domains || !certificates) ? <p className="muted-copy">Runway preview is unavailable until both inventories load.</p>
            : expiring.length === 0 ? <EmptyState title="Clear horizon">No tracked resources expire within 30 days.</EmptyState>
              : (
                <ul className="compact-list">
                  {expiring.map((item) => (
                    <li key={`${item.type}-${item.id}`}>
                      <span className={`list-marker marker-${item.status.toLowerCase().replace(/\s+/g, '-')}`} />
                      <div className="compact-main"><strong>{item.name}</strong><span>{item.type} · {formatDate(item.date)}</span></div>
                      <div className="compact-end"><StatusPill value={item.status} /><span className="mono">{remainingText(item.date)}</span></div>
                    </li>
                  ))}
                </ul>
              )}
        </section>

        <section className="panel trust-panel">
          <div className="panel-heading"><div><p className="eyebrow">OBSERVED TRUST</p><h2>Certificate posture</h2></div></div>
          {!certificates ? <p className="muted-copy">Certificate posture unavailable.</p> : (
            <div className="trust-summary">
              <div className="trust-number">{certificates.length ? Math.round((trusted / certificates.length) * 100) : '—'}<span>{certificates.length ? '%' : ''}</span></div>
              <div><strong>{trusted} of {certificates.length} trusted</strong><p>Untrusted or unknown certificates need context before they can be considered safe.</p></div>
              <div className="trust-bar" aria-label={`${trusted} of ${certificates.length} certificates trusted`}>
                <span style={{ width: `${certificates.length ? (trusted / certificates.length) * 100 : 0}%` }} />
              </div>
              <Link to="/certificates" className="text-link">Review certificates <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">LATEST OBSERVATIONS</p><h2>Recent scans</h2></div><Link to="/drift" className="text-link">Drift ledger <span aria-hidden="true">→</span></Link></div>
          {!certificates ? <p className="muted-copy">Scan history unavailable.</p> : recent.length === 0
            ? <EmptyState title="No observations yet">Register a certificate to capture its first live TLS observation.</EmptyState>
            : <ul className="observation-list">{recent.map((certificate) => (
              <li key={certificate._id}>
                <span className="mono observation-time">{formatDateTime(certificate.scannedAt)}</span>
                <div><strong>{certificate.hostname}</strong><span>{certificate.drift?.detected ? certificate.drift.category : 'Certificate observed'}</span></div>
                <StatusPill value={certificate.trustStatus} />
              </li>
            ))}</ul>}
        </section>

        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">CURRENT SIGNALS</p><h2>Recent alerts</h2></div><Link to="/alerts" className="text-link">All alerts <span aria-hidden="true">→</span></Link></div>
          {alerts === null ? <p className="muted-copy">Alert data unavailable.</p> : alerts.length === 0
            ? <EmptyState title="No active alerts">Current inventory and successful scans show no active signals.</EmptyState>
            : <ul className="alert-preview">{alerts.slice(0, 4).map((alert) => (
              <li key={alert.id}><StatusPill value={alert.severity} /><div><strong>{alert.subject}</strong><span>{alert.type.replaceAll('-', ' ')} · {alert.status}</span></div></li>
            ))}</ul>}
        </section>
      </div>

      <section className="quick-actions">
        <p className="eyebrow">QUICK ACTIONS</p>
        <Link to="/domains"><span className="quick-icon">+</span><span><strong>Register a domain</strong><small>Record manually verified renewal details</small></span><span className="quick-arrow">→</span></Link>
        <Link to="/certificates"><span className="quick-icon">+</span><span><strong>Add a certificate</strong><small>Capture a public TLS certificate</small></span><span className="quick-arrow">→</span></Link>
        <Link to="/inspector"><span className="quick-icon"><span className="mono">TLS</span></span><span><strong>Inspect SSL</strong><small>Examine a public endpoint on port 443</small></span><span className="quick-arrow">→</span></Link>
      </section>
      <p className="fine-print">Expiry status follows the backend's exact-time classification rules. “Trusted” reflects the most recent successful observation, not continuous monitoring.</p>
    </>
  );
}
