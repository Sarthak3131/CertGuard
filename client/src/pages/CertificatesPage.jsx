import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, getAllDomains, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useToast } from '../components/ToastProvider.jsx';
import {
  Button, ConfirmDialog, EmptyState, ErrorState, InlineRefresh, LoadingSkeleton, LoadingState, Modal,
  PageHeading, Pagination, SearchBox, StatusPill,
} from '../components/UI.jsx';
import { CertificateMetadata, ScanLedger, ValidityTimeline } from '../components/CertificateMetadata.jsx';
import { formatDate, formatDateTime, remainingText, driftLabel, driftTone } from '../utils/display.js';
import { refreshWorkspace } from '../utils/refreshEvents.js';

export default function CertificatesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedCertificateId = searchParams.get('id');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [trustStatus, setTrustStatus] = useState('');
  const [expiryStatus, setExpiryStatus] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [sort, setSort] = useState('validTo');
  const [order, setOrder] = useState('asc');
  const [createOpen, setCreateOpen] = useState(false);
  const [domainId, setDomainId] = useState('');
  const [hostname, setHostname] = useState('');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const debouncedSearch = useDebouncedValue(search);
  const notify = useToast();

  const load = useCallback(() => api.certificates({
    page,
    limit: 25,
    q: debouncedSearch || undefined,
    domainId: domainFilter || undefined,
    trustStatus: trustStatus || undefined,
    expiryStatus: expiryStatus || undefined,
    sort,
    order,
  }), [page, debouncedSearch, domainFilter, trustStatus, expiryStatus, sort, order]);
  const { data, error, loading, refreshing, refresh } = useAsyncData(load);
  const domainsLoad = useCallback(() => getAllDomains(), []);
  const { data: domains } = useAsyncData(domainsLoad);

  const domainNames = useMemo(() => new Map((domains || []).map((domain) => [String(domain._id), domain.name])), [domains]);

  useEffect(() => {
    if (linkedCertificateId) setSelectedId(linkedCertificateId);
  }, [linkedCertificateId]);

  useEffect(() => {
    let active = true;
    if (!selectedId) {
      setDetail(null);
      setDetailError('');
      return undefined;
    }

    setDetailLoading(true);
    setDetailError('');
    api.certificate(selectedId)
      .then((result) => { if (active) setDetail(result); })
      .catch((requestError) => { if (active) setDetailError(getApiErrorMessage(requestError)); })
      .finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [selectedId]);

  async function createCertificate(event) {
    event.preventDefault();
    setFormError('');
    if (!domainId || !hostname.trim()) {
      setFormError('Choose a domain and enter a public hostname.');
      return;
    }
    setCreating(true);
    try {
      const created = await api.createCertificate({ domainId, hostname: hostname.trim() });
      setCreateOpen(false);
      setHostname('');
      await refresh();
      refreshWorkspace();
      setSelectedId(String(created._id));
      notify('Certificate scanned and added to inventory.');
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError));
    } finally {
      setCreating(false);
    }
  }

  async function rescan() {
    if (!selectedId) return;
    setScanning(true);
    try {
      const result = await api.scanCertificate(selectedId);
      setDetail((current) => current ? { ...current, ...result.data } : result.data);
      const refreshed = await api.certificate(selectedId);
      setDetail(refreshed);
      await refresh();
      refreshWorkspace();
      notify(result.drift?.detected ? `Scan complete: ${driftLabel(result.drift)}.` : 'Scan complete. No certificate changes detected.');
    } catch (requestError) {
      notify(getApiErrorMessage(requestError), 'error');
    } finally {
      setScanning(false);
    }
  }

  async function deleteCertificate() {
    setDeleting(true);
    try {
      await api.deleteCertificate(deleteTarget._id);
      setDeleteTarget(null);
      if (selectedId === String(deleteTarget._id)) setSelectedId(null);
      await refresh();
      refreshWorkspace();
      notify('Certificate removed from inventory.');
    } catch (requestError) {
      notify(getApiErrorMessage(requestError), 'error');
    } finally {
      setDeleting(false);
    }
  }

  function closeDetail() {
    setSelectedId(null);
    if (linkedCertificateId) setSearchParams({}, { replace: true });
  }

  if (loading) return <LoadingSkeleton label="Loading certificate inventory" rows={6} />;

  const rows = data?.data || [];
  return (
    <>
      <PageHeading
        eyebrow="INVENTORY / TLS CERTIFICATES"
        title="Certificates."
        description="Live observations from public TLS endpoints, with history that stays attached to each record."
        actions={<><InlineRefresh busy={refreshing} onClick={refresh} /><Button onClick={() => setCreateOpen(true)}>Add certificate</Button></>}
      />
      {error && <ErrorState error={getApiErrorMessage(error)} retry={refresh} />}
      <section className="filter-bar" aria-label="Certificate filters">
        <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search hostname, issuer or serial" />
        <label className="filter-control"><span>Trust</span><select value={trustStatus} onChange={(event) => { setTrustStatus(event.target.value); setPage(1); }}>
          <option value="">All trust states</option><option value="trusted">Trusted</option><option value="untrusted">Untrusted</option><option value="unknown">Unknown</option>
        </select></label>
        <label className="filter-control"><span>Domain</span><select value={domainFilter} onChange={(event) => { setDomainFilter(event.target.value); setPage(1); }}>
          <option value="">All domains</option>{(domains || []).map((domain) => <option key={domain._id} value={domain._id}>{domain.name}</option>)}
        </select></label>
        <label className="filter-control"><span>Expiry</span><select value={expiryStatus} onChange={(event) => { setExpiryStatus(event.target.value); setPage(1); }}>
          <option value="">All expiry states</option>{['Expired', 'Critical', 'Warning', 'Expiring Soon', 'Healthy'].map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <label className="filter-control"><span>Sort by</span><select value={`${sort}:${order}`} onChange={(event) => { const [nextSort, nextOrder] = event.target.value.split(':'); setSort(nextSort); setOrder(nextOrder); }}>
          <option value="validTo:asc">Expiry · soonest</option><option value="validTo:desc">Expiry · latest</option><option value="hostname:asc">Hostname · A–Z</option><option value="hostname:desc">Hostname · Z–A</option><option value="issuer:asc">Issuer</option><option value="scannedAt:desc">Last scanned</option>
        </select></label>
        <span className="result-count">{data?.pagination?.total ?? '—'} certificates</span>
      </section>

      <section className="table-panel">
        {!rows.length && !error ? (
          <EmptyState title={debouncedSearch || trustStatus || expiryStatus || domainFilter ? 'No matching certificates' : 'No certificates tracked'}>
            {debouncedSearch || trustStatus || expiryStatus || domainFilter ? 'Try another search or filter.' : 'Register a hostname to trigger its first server-side TLS scan.'}
            {!debouncedSearch && !trustStatus && !expiryStatus && !domainFilter && <Button onClick={() => setCreateOpen(true)}>Add first certificate</Button>}
          </EmptyState>
        ) : (
          <div className="table-scroll" role="region" tabIndex="0" aria-label="Certificate inventory table">
            <table className="data-table">
              <thead><tr><th>Hostname</th><th>Domain</th><th>Issuer</th><th>Expires</th><th>Trust</th><th>Last scanned</th><th>Drift</th></tr></thead>
              <tbody>{rows.map((certificate) => (
                <tr key={certificate._id}>
                  <td><button className="table-primary mono" onClick={() => setSelectedId(String(certificate._id))}>{certificate.hostname}</button><span className="table-sub mono">{remainingText(certificate.validTo)}</span></td>
                  <td>{domainNames.get(String(certificate.domainId)) || <span className="mono muted-copy">{String(certificate.domainId).slice(-8)}</span>}</td>
                  <td className="issuer-cell">{certificate.issuer}</td>
                  <td className="mono">{formatDate(certificate.validTo)}</td>
                  <td><StatusPill value={certificate.trustStatus} /></td>
                  <td className="mono">{formatDateTime(certificate.scannedAt)}</td>
                  <td><StatusPill value={driftTone(certificate.drift)} label={driftLabel(certificate.drift)} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {data?.pagination && <Pagination {...data.pagination} page={page} onPageChange={setPage} />}
      </section>

      <Modal open={createOpen} onClose={() => !creating && setCreateOpen(false)} title="Register a TLS certificate">
        <form className="form-stack" onSubmit={createCertificate}>
          <p className="modal-copy">CertGuard will inspect the public hostname over TLS on port 443. Only the domain itself or one of its subdomains can be associated.</p>
          <label className="form-field"><span>Associated domain <b>*</b></span>
            <select autoFocus data-autofocus required value={domainId} onChange={(event) => setDomainId(event.target.value)}>
              <option value="">Select a tracked domain</option>
              {(domains || []).map((domain) => <option key={domain._id} value={domain._id}>{domain.name}</option>)}
            </select>
          </label>
          <label className="form-field"><span>Public hostname <b>*</b></span><input required maxLength="253" value={hostname} onChange={(event) => setHostname(event.target.value)} placeholder="www.example.com" /><small>Private, local and non-public addresses are rejected by the server.</small></label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          {!domains?.length && <p className="form-error">Register a domain before adding its certificate.</p>}
          <div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setCreateOpen(false)} disabled={creating}>Cancel</Button><Button type="submit" disabled={creating || !domains?.length}>{creating ? 'Scanning and saving…' : 'Scan and register'}</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(selectedId)} onClose={() => !scanning && closeDetail()} title="Certificate observation" className="wide-modal">
        {detailLoading ? <LoadingState label="Loading certificate history" />
          : detailError ? <div className="detail-stack"><p className="form-error" role="alert">{detailError}</p><Button variant="quiet" onClick={() => setSelectedId(null)}>Close</Button></div>
            : detail && (
              <div className="detail-stack">
                <div className="detail-lead">
                  <span className="eyebrow">CERTIFICATE / {String(detail._id).slice(-8)}</span>
                  <h3 className="mono">{detail.hostname}</h3>
                  <div className="detail-lead-tags"><StatusPill value={detail.trustStatus} /><StatusPill value={detail.expiryStatus} /><StatusPill value={driftTone(detail.drift)} label={driftLabel(detail.drift)} /></div>
                </div>
                <ValidityTimeline validFrom={detail.validFrom} validTo={detail.validTo} />
                <CertificateMetadata certificate={detail} />
                <section className="ledger-section"><div className="panel-heading"><div><p className="eyebrow">AUDIT HISTORY</p><h3>Successful observations</h3></div><span className="mono subtle">{detail.scanHistory?.length || 0}{detail.scanHistoryLimit ? ` / ${detail.scanHistoryLimit}` : ''}</span></div><ScanLedger entries={detail.scanHistory} /></section>
                <div className="modal-actions detail-actions">
                  <Button type="button" variant="danger-quiet" onClick={() => setDeleteTarget(detail)}>Delete</Button>
                  <div><Button type="button" variant="quiet" onClick={closeDetail} disabled={scanning}>Close</Button><Button type="button" disabled={scanning} onClick={rescan}>{scanning ? 'Scanning…' : 'Rescan now'}</Button></div>
                </div>
                <p className="fine-print">Trust and drift reflect the latest successful scan. A failed scan leaves the previous certificate data intact.</p>
              </div>
            )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete certificate record?"
        message="Certificates with retained scan or renewal history are protected and cannot be deleted."
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={deleteCertificate}
        busy={deleting}
      />
      <p className="fine-print">Certificate metadata is observed when you register or rescan. CertGuard does not scan continuously.</p>
    </>
  );
}
