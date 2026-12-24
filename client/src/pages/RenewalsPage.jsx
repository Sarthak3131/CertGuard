import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import {
  EmptyState, ErrorState, LoadingSkeleton, PageHeading, Pagination, StatusPill,
} from '../components/UI.jsx';
import { formatDateTime } from '../utils/display.js';
import { formatValidityExtension } from '../utils/renewalForm.js';

function sourceLabel(source) {
  if (source === 'manual-confirmation') return 'Team-confirmed domain renewal';
  if (source === 'certificate-observation') return 'Detected from successful TLS scan';
  return 'Legacy history record';
}

export default function RenewalsPage() {
  const [page, setPage] = useState(1);
  const [resourceType, setResourceType] = useState('all');
  const [resourceId, setResourceId] = useState('');
  const completeResourceId = resourceId.trim().length === 24 ? resourceId.trim() : '';
  const load = useCallback(() => api.renewals({
    page,
    limit: 25,
    resourceType,
    resourceId: completeResourceId || undefined,
  }), [page, resourceType, completeResourceId]);
  const { data, error, loading, refresh } = useAsyncData(load);

  if (loading) return <LoadingSkeleton label="Loading renewal history" rows={6} />;

  const rows = data?.data || [];
  return (
    <>
      <PageHeading
        eyebrow="AUDIT LEDGER / RENEWALS"
        title="Renewal history."
        description="A chronological record of confirmed domain renewals and certificate renewals observed during successful scans."
      />
      <div className="notice-strip">
        <strong>Recorded history, not automation.</strong>
        Domain dates are confirmed by your team; CertGuard does not contact registrars or purchase renewals.
      </div>
      {error && <ErrorState error={getApiErrorMessage(error)} retry={refresh} />}
      <section className="filter-bar" aria-label="Renewal history filters">
        <label className="filter-control">
          <span>Resource type</span>
          <select value={resourceType} onChange={(event) => { setResourceType(event.target.value); setPage(1); }}>
            <option value="all">All resources</option>
            <option value="domain">Domains</option>
            <option value="certificate">Certificates</option>
          </select>
        </label>
        <label className="filter-control renewal-reference-filter">
          <span>Resource reference</span>
          <input
            value={resourceId}
            onChange={(event) => { setResourceId(event.target.value); setPage(1); }}
            placeholder="Optional resource ID"
            maxLength="24"
          />
          {resourceId.trim() && !completeResourceId && <small>Enter the complete 24-character resource ID to filter.</small>}
        </label>
        <span className="result-count">{data?.pagination?.total ?? '—'} renewals</span>
      </section>
      {rows.length > 0 && <p className="renewal-scroll-hint">Scroll the ledger horizontally to view all columns.</p>}
      <section className="table-panel">
        {rows.length === 0 && !error ? (
          <EmptyState title={resourceId ? 'No matching renewals' : 'No renewal history yet'}>
            {resourceId
              ? 'Check the resource reference or change the resource-type filter.'
              : 'Confirmed domain renewals and qualifying certificate renewals will appear here.'}
          </EmptyState>
        ) : (
          <div className="table-scroll" role="region" tabIndex="0" aria-label="Renewal history ledger">
            <table className="data-table renewal-table">
              <thead>
                <tr><th>Recorded</th><th>Resource</th><th>Previous expiry</th><th>New expiry</th><th>Extension</th><th>Source</th></tr>
              </thead>
              <tbody>
                {rows.map((entry) => (
                  <tr key={entry._id}>
                    <td className="mono">{formatDateTime(entry.timestamp)}</td>
                    <td>
                      <StatusPill value={entry.resourceType} label={entry.resourceType === 'domain' ? 'Domain' : 'Certificate'} />
                      <Link
                        className="table-sub mono break-all renewal-resource-link"
                        to={`/${entry.resourceType === 'domain' ? 'domains' : 'certificates'}?id=${encodeURIComponent(entry.resourceId)}`}
                      >
                        {entry.resourceName || entry.resourceId}
                      </Link>
                      {entry.resourceName && entry.resourceName !== entry.resourceId && (
                        <span className="table-sub mono break-all">{entry.resourceId}</span>
                      )}
                    </td>
                    <td className="mono">{formatDateTime(entry.previousExpiryDate)}</td>
                    <td className="mono">{formatDateTime(entry.newExpiryDate)}</td>
                    <td className="mono">{formatValidityExtension(entry.previousExpiryDate, entry.newExpiryDate)}</td>
                    <td>
                      <strong>{sourceLabel(entry.source)}</strong>
                      {entry.notes && <span className="table-sub renewal-notes">{entry.notes}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data?.pagination && <Pagination {...data.pagination} page={page} onPageChange={setPage} />}
      </section>
    </>
  );
}
