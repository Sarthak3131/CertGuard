import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import {
  EmptyState, ErrorState, InlineRefresh, LoadingState, PageHeading, Pagination, SearchBox, StatusPill,
} from '../components/UI.jsx';
import { driftLabel, formatDateTime, driftTone } from '../utils/display.js';

function observationsFromDetails(details) {
  const observations = [];
  for (const result of details) {
    if (result.status !== 'fulfilled') continue;
    const certificate = result.value;
    const history = [...(certificate.scanHistory || [])].sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt));
    history.forEach((entry, index) => {
      observations.push({
        ...entry,
        certificateId: certificate._id,
        hostname: certificate.hostname,
        previous: history[index + 1]?.normalizedSnapshot || null,
      });
    });
  }
  return observations.sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt));
}

function SnapshotComparison({ previous, current, changedFields }) {
  if (!previous || !changedFields?.length) return null;
  const pairs = [
    ['fingerprint', 'Fingerprint', previous.fingerprint, current.fingerprint],
    ['issuer', 'Issuer', previous.issuer, current.issuer],
    ['serial', 'Serial', previous.serial, current.serial],
    ['sans', 'SANs', (previous.sans || []).join(', '), (current.sans || []).join(', ')],
    ['validTo', 'Expiry', formatDateTime(previous.validTo), formatDateTime(current.validTo)],
    ['trustStatus', 'Trust status', previous.trustStatus, current.trustStatus],
  ].filter(([key]) => changedFields.includes(key));

  return (
    <div className="comparison-grid">
      {pairs.map(([key, label, before, after]) => (
        <div className="comparison-item" key={key}>
          <span>{label}</span>
          <div className="comparison-values"><code title={String(before || '')}>{before || '—'}</code><span aria-hidden="true">→</span><code title={String(after || '')}>{after || '—'}</code></div>
        </div>
      ))}
    </div>
  );
}

export default function DriftPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [showAll, setShowAll] = useState(true);
  const debouncedSearch = useDebouncedValue(search);
  const load = useCallback(async () => {
    const list = await api.certificates({
      page,
      limit: 15,
      q: debouncedSearch || undefined,
      sort: 'scannedAt',
      order: 'desc',
    });
    const details = await Promise.allSettled(list.data.map((certificate) => api.certificate(certificate._id)));
    return {
      pagination: list.pagination,
      observations: observationsFromDetails(details),
      failures: details.filter((item) => item.status === 'rejected').length,
    };
  }, [page, debouncedSearch]);
  const { data, error, loading, refreshing, refresh } = useAsyncData(load);

  const filtered = useMemo(() => (data?.observations || []).filter((entry) => {
    const detected = entry.drift?.detected === true;
    if (!showAll && !detected) return false;
    if (severity && entry.drift?.severity !== severity) return false;
    return true;
  }), [data, showAll, severity]);

  if (loading) return <LoadingState label="Reading certificate observation ledger" />;
  if (error && !data) {
    return (
      <>
        <PageHeading eyebrow="MONITORING / CHANGE INTELLIGENCE" title="Drift monitor." description="A ledger of successful certificate observations, compared with each hostname's previous scan." />
        <ErrorState error={getApiErrorMessage(error)} retry={refresh} />
      </>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="MONITORING / CHANGE INTELLIGENCE"
        title="Drift monitor."
        description="A ledger of successful certificate observations, compared with each hostname's previous scan."
        actions={<InlineRefresh busy={refreshing} onClick={refresh} />}
      />
      <div className="notice-strip"><strong>Context matters.</strong> Certificate drift signals a change that deserves review; it is not proof of an attack. Scans are point-in-time, not continuous.</div>
      {error && <ErrorState error={getApiErrorMessage(error)} retry={refresh} />}
      {data?.failures > 0 && <div className="partial-warning" role="status">{data.failures} certificate history record(s) could not be loaded. Showing available observations only.</div>}

      <section className="filter-bar">
        <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Filter by hostname" />
        <label className="filter-control"><span>Severity</span><select value={severity} onChange={(event) => setSeverity(event.target.value)}>
          <option value="">All severities</option><option value="informational">Informational</option><option value="warning">Warning</option><option value="critical">Critical</option>
        </select></label>
        <label className="toggle-control"><input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} /><span>Show baseline &amp; unchanged</span></label>
        <span className="result-count">{data?.pagination?.total ?? 0} certificates · this page's history</span>
      </section>

      {filtered.length === 0 ? (
        <section className="table-panel"><EmptyState title={data?.observations?.length ? 'No matching observations' : showAll ? 'No observations yet' : 'No drift incidents'}>
          {data?.observations?.length
            ? 'The current filters hide all observations. Show baseline and unchanged entries or broaden the severity filter.'
            : showAll
              ? 'Successful scans will appear here with their baseline, unchanged or drift status.'
              : 'No certificate drift has been observed in the loaded inventory. Turn on baseline and unchanged observations to review the full ledger.'}
        </EmptyState></section>
      ) : (
        <section className="drift-ledger">
          {filtered.map((entry) => {
            const detected = entry.drift?.detected === true;
            return (
              <article className={`drift-event drift-${detected ? entry.drift.severity : 'baseline'}`} key={entry._id || `${entry.certificateId}-${entry.scannedAt}`}>
                <div className="drift-event-rail"><span className={`drift-node node-${detected ? entry.drift.severity : 'baseline'}`} /><span className="drift-line" /></div>
                <div className="drift-event-body">
                  <div className="drift-event-head">
                    <div><p className="mono drift-time">{formatDateTime(entry.scannedAt)}</p><h2>{entry.hostname}</h2></div>
                    <div className="drift-event-tags">
                      <StatusPill value={driftTone(entry.drift)} label={driftLabel(entry.drift)} />
                      {detected && <StatusPill value={entry.drift.severity} />}
                    </div>
                  </div>
                  {detected ? (
                    <>
                      <p className="drift-fields">Observed changes: {entry.drift.changedFields?.join(', ') || 'Trust verification failed'}</p>
                      <SnapshotComparison
                        previous={entry.previous}
                        current={entry.normalizedSnapshot}
                        changedFields={entry.drift.changedFields}
                      />
                    </>
                  ) : <p className="muted-copy">{entry.drift?.category === 'baseline' ? 'Initial successful observation; no prior snapshot to compare.' : 'No change from the preceding successful observation.'}</p>}
                  <div className="drift-event-foot">
                    <StatusPill value={entry.normalizedSnapshot?.trustStatus} />
                    <Link to={`/certificates?id=${entry.certificateId}`} className="text-link">Certificate record <span aria-hidden="true">→</span></Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
      {data?.pagination && <Pagination
        {...data.pagination}
        page={page}
        onPageChange={setPage}
        rangeLabel={`Certificate page ${page} of ${Math.max(1, Math.ceil(data.pagination.total / data.pagination.limit))} · ${data.observations.length} observations shown`}
      />}
    </>
  );
}
