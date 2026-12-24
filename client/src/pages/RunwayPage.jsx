import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllCertificates, getAllDomains, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { EmptyState, ErrorState, LoadingState, PageHeading, StatusPill } from '../components/UI.jsx';
import { combineExpirations, getRemainingDays, getRunwayPosition, splitRunway } from '../utils/expiryRunway.js';
import { formatDate, remainingText } from '../utils/display.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function resourceLink(resource) {
  return resource.type === 'domain'
    ? `/domains?id=${resource.resourceId}`
    : `/certificates?id=${resource.resourceId}`;
}

export default function RunwayPage() {
  const [range, setRange] = useState(60);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [nearestFirst, setNearestFirst] = useState(true);
  const load = useCallback(async () => {
    const [domains, certificates] = await Promise.all([getAllDomains(), getAllCertificates()]);
    return { domains, certificates, loadedAt: new Date() };
  }, []);
  const { data, error, loading, refreshing, refresh } = useAsyncData(load);

  const resources = useMemo(() => combineExpirations(data?.domains || [], data?.certificates || [])
    .filter((resource) => type === 'all' || resource.type === type)
    .filter((resource) => resource.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((left, right) => (nearestFirst ? 1 : -1) * (new Date(left.expiresAt) - new Date(right.expiresAt))),
  [data, type, search, nearestFirst]);

  if (loading) return <LoadingState label="Loading all expiry records for the runway" />;

  if (error && !data) {
    return <><PageHeading eyebrow="MONITORING / SHARED DATE AXIS" title="Expiry runway." description="Plan across domain and TLS certificate expirations." /><ErrorState error={getApiErrorMessage(error)} retry={refresh} /></>;
  }

  const now = data?.loadedAt || new Date();
  const groups = splitRunway(resources, now, range);
  const percentTicks = [0, 25, 50, 75, 100];
  const tickDays = percentTicks.map((percent) => Math.round((range * percent) / 100));
  const tickLabels = tickDays.map((days) => formatDate(new Date(now.getTime() + days * DAY_MS), { month: 'short', day: 'numeric' }));

  return (
    <>
      <PageHeading
        eyebrow="MONITORING / SHARED DATE AXIS"
        title="Expiry runway."
        description="Domain registrations and TLS certificates, positioned by their real expiration timestamps."
        actions={<button className={`button button-quiet ${refreshing ? 'is-busy' : ''}`} disabled={refreshing} onClick={refresh}>Refresh inventory</button>}
      />
      {error && <div className="partial-warning" role="status">Could not refresh the latest inventory. The last complete snapshot remains visible. {getApiErrorMessage(error)}</div>}
      <div className="runway-controls">
        <div className="segmented-control" role="group" aria-label="Runway date range">
          {[30, 60, 90].map((days) => <button key={days} className={range === days ? 'segment-active' : ''} aria-pressed={range === days} onClick={() => setRange(days)}>{days} days</button>)}
        </div>
        <label className="filter-control"><span>Resource</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="all">Domains + certificates</option><option value="domain">Domains</option><option value="certificate">Certificates</option></select></label>
        <label className="runway-search"><span className="sr-only">Search expiration resources</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find hostname or domain" /></label>
        <label className="toggle-control"><input type="checkbox" checked={nearestFirst} onChange={(event) => setNearestFirst(event.target.checked)} /><span>Nearest first</span></label>
      </div>

      <section className="runway-summary">
        <div><span className="eyebrow">IN SELECTED WINDOW</span><strong>{groups.inRange.length}</strong><span>resources expire within {range} days</span></div>
        <div><span className="eyebrow">OVERDUE</span><strong className="text-critical">{groups.overdue.length}</strong><span>already past their expiry timestamp</span></div>
        <div><span className="eyebrow">BEYOND WINDOW</span><strong>{groups.later.length}</strong><span>expire after this view's end date</span></div>
        <div className="mono runway-asof">Snapshot as of<br />{formatDate(now, { hour: '2-digit', minute: '2-digit' })}</div>
      </section>

      {groups.overdue.length > 0 && (
        <section className="overdue-section">
          <div className="section-title-row"><div><p className="eyebrow">PAST DUE</p><h2>Overdue resources</h2></div><StatusPill value="Expired" /></div>
          <div className="overdue-list">{groups.overdue.map((resource) => (
            <Link to={resourceLink(resource)} key={resource.id} className="overdue-item">
              <span className="resource-type-label">{resource.type === 'domain' ? 'DOMAIN' : 'TLS'}</span>
              <strong className={resource.type === 'certificate' ? 'mono' : ''}>{resource.name}</strong>
              <span className="mono">{formatDate(resource.expiresAt)}</span>
              <span className="mono text-critical">{remainingText(resource.expiresAt, now)}</span>
            </Link>
          ))}</div>
        </section>
      )}

      <section className="runway-panel">
        <div className="runway-panel-header"><div><p className="eyebrow">EXPIRATION TIMELINE</p><h2>Coming due</h2></div><div className="runway-legend"><span><i className="legend-domain" />Domain</span><span><i className="legend-cert" />TLS certificate</span></div></div>
        {!groups.inRange.length ? <EmptyState title={resources.length ? 'No expiry inside this window' : 'No matching resources'}>
          {resources.length ? `${groups.later.length} resource(s) expire beyond the selected ${range}-day range.` : 'There are no domain or certificate records matching this search.'}
        </EmptyState> : (
          <div className="runway-chart" role="list" aria-label={`${range}-day expiration timeline`}>
            <div className="runway-axis">
              <div className="axis-label">RESOURCE</div>
              <div className="axis-track">{percentTicks.map((tick, index) => <span className={`axis-tick ${tick === 0 ? 'axis-today' : ''}`} key={tick} style={{ left: `${tick}%` }}><i />{tick === 0 ? `TODAY · ${tickLabels[index]}` : tickLabels[index]}</span>)}</div>
              <div className="axis-date-label">EXPIRES</div>
            </div>
            {groups.inRange.map((resource) => {
              const position = getRunwayPosition(resource.expiresAt, now, range);
              return (
                <div className="runway-row" role="listitem" key={resource.id}>
                  <Link className="runway-resource" to={resourceLink(resource)}>
                    <span className={`runway-type-icon runway-${resource.type}`}>{resource.type === 'domain' ? 'D' : 'T'}</span>
                    <span><strong className={resource.type === 'certificate' ? 'mono' : ''}>{resource.name}</strong><small>{resource.type === 'domain' ? 'Registration' : 'TLS certificate'} · {getRemainingDays(resource.expiresAt, now)}d</small></span>
                  </Link>
                  <div className="runway-track" aria-label={`${resource.name} expires ${formatDate(resource.expiresAt)}`}>
                    {percentTicks.map((tick) => <i className={`track-guide ${tick === 0 ? 'today-guide' : ''}`} key={tick} style={{ left: `${tick}%` }} />)}
                    <span className={`runway-marker marker-${resource.status.toLowerCase().replace(/\s+/g, '-')}`} style={{ left: `${Math.min(100, Math.max(0, position))}%` }} />
                  </div>
                  <span className="runway-expiry mono">{formatDate(resource.expiresAt)}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <p className="fine-print">Timeline positions use expiration timestamps, not rounded remaining-day values. The domain registration date is manually entered; certificate expiry comes from the latest successful TLS observation.</p>
    </>
  );
}
