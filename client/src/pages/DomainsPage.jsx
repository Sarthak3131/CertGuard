import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useToast } from '../components/ToastProvider.jsx';
import {
  Button, ConfirmDialog, EmptyState, ErrorState, FieldError, InlineRefresh, LoadingSkeleton,
  Modal, PageHeading, Pagination, SearchBox, StatusPill,
} from '../components/UI.jsx';
import { formatDate, remainingText } from '../utils/display.js';
import { toDomainPayload, validateDomainForm } from '../utils/domainForm.js';
import { toRenewalPayload, validateRenewalForm } from '../utils/renewalForm.js';
import { refreshWorkspace } from '../utils/refreshEvents.js';

const EMPTY_FORM = {
  name: '',
  registrar: '',
  environment: '',
  expiryDate: '',
  autoRenewal: false,
  notes: '',
};

function localDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

function ApiFieldErrors({ error }) {
  const details = error?.response?.data?.details;
  if (!Array.isArray(details)) return null;
  return <div className="form-server-errors" role="alert">{details.map((item, index) => <p key={`${item.path}-${index}`}>{item.path}: {item.message}</p>)}</div>;
}

export default function DomainsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedDomainId = searchParams.get('id');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [expiryStatus, setExpiryStatus] = useState('');
  const [environment, setEnvironment] = useState('');
  const [sort, setSort] = useState('expiryDate');
  const [order, setOrder] = useState('asc');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [renewalForm, setRenewalForm] = useState({ newExpiryDate: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [renewalErrors, setRenewalErrors] = useState({});
  const [pending, setPending] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const debouncedSearch = useDebouncedValue(search);
  const notify = useToast();

  const load = useCallback(() => api.domains({
    page,
    limit: 25,
    q: debouncedSearch || undefined,
    expiryStatus: expiryStatus || undefined,
    environment: environment || undefined,
    sort,
    order,
  }), [page, debouncedSearch, expiryStatus, environment, sort, order]);
  const { data, error: loadError, loading, refreshing, refresh } = useAsyncData(load);

  useEffect(() => {
    if (!linkedDomainId) return undefined;
    let active = true;
    api.domain(linkedDomainId)
      .then((domain) => { if (active) setModal({ type: 'detail', domain }); })
      .catch((error) => { if (active) notify(getApiErrorMessage(error), 'error'); });
    return () => { active = false; };
  }, [linkedDomainId, notify]);

  function closeDetails() {
    setModal(null);
    if (linkedDomainId) setSearchParams({}, { replace: true });
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setErrors({});
    setRequestError(null);
    setModal('create');
  }

  function openEdit(domain) {
    setForm({
      name: domain.name || '',
      registrar: domain.registrar || '',
      environment: domain.environment || '',
      expiryDate: localDate(domain.expiryDate),
      autoRenewal: Boolean(domain.autoRenewal),
      notes: domain.notes || '',
    });
    setErrors({});
    setRequestError(null);
    setModal({ type: 'edit', domain });
  }

  function openRenewal(domain) {
    setRenewalForm({ newExpiryDate: '', notes: '' });
    setRenewalErrors({});
    setRequestError(null);
    setModal({ type: 'renewal', domain });
  }

  async function saveDomain(event) {
    event.preventDefault();
    const validation = validateDomainForm(form);
    setErrors(validation);
    if (Object.keys(validation).length) return;

    setPending(true);
    setRequestError(null);
    try {
      const payload = toDomainPayload(form);
      if (modal?.type === 'edit') await api.updateDomain(modal.domain._id, payload);
      else await api.createDomain(payload);
      setModal(null);
      refreshWorkspace();
      notify(modal?.type === 'edit' ? 'Domain details updated.' : 'Domain added to inventory.');
    } catch (error) {
      setRequestError(error);
      notify(getApiErrorMessage(error), 'error');
    } finally {
      setPending(false);
    }
  }

  async function saveRenewal(event) {
    event.preventDefault();
    const validation = validateRenewalForm(renewalForm, modal.domain.expiryDate);
    setRenewalErrors(validation);
    if (Object.keys(validation).length) return;

    setPending(true);
    setRequestError(null);
    try {
      await api.renewDomain(modal.domain._id, toRenewalPayload(renewalForm));
      setModal(null);
      refreshWorkspace();
      notify('Confirmed renewal recorded. CertGuard does not contact the registrar.');
    } catch (error) {
      setRequestError(error);
      notify(getApiErrorMessage(error), 'error');
    } finally {
      setPending(false);
    }
  }

  async function deleteDomain() {
    setDeletePending(true);
    try {
      await api.deleteDomain(deleteTarget._id);
      setDeleteTarget(null);
      refreshWorkspace();
      notify('Domain removed from inventory.');
    } catch (error) {
      notify(getApiErrorMessage(error), 'error');
    } finally {
      setDeletePending(false);
    }
  }

  if (loading) return <LoadingSkeleton label="Loading domain inventory" rows={6} />;

  const rows = data?.data || [];
  return (
    <>
      <PageHeading
        eyebrow="INVENTORY / DOMAINS"
        title="Domains."
        description="A clear record of registration details and manually maintained renewal dates."
        actions={<><InlineRefresh busy={refreshing} onClick={refresh} /><Button onClick={openCreate}>Register domain</Button></>}
      />
      <div className="notice-strip"><strong>Manual expiry dates.</strong> Registration dates are entered by your team and are not retrieved from a registrar.</div>
      {loadError && <ErrorState error={getApiErrorMessage(loadError)} retry={refresh} />}
      <section className="filter-bar" aria-label="Domain filters">
        <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search domains or registrars" />
        <label className="filter-control"><span>Expiry</span><select value={expiryStatus} onChange={(event) => { setExpiryStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {['Expired', 'Critical', 'Warning', 'Expiring Soon', 'Healthy'].map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <label className="filter-control environment-filter"><span>Environment</span><input value={environment} onChange={(event) => { setEnvironment(event.target.value); setPage(1); }} placeholder="All environments" /></label>
        <label className="filter-control"><span>Sort by</span><select value={`${sort}:${order}`} onChange={(event) => { const [nextSort, nextOrder] = event.target.value.split(':'); setSort(nextSort); setOrder(nextOrder); }}>
          <option value="expiryDate:asc">Expiry · soonest</option><option value="expiryDate:desc">Expiry · latest</option><option value="name:asc">Name · A–Z</option><option value="name:desc">Name · Z–A</option><option value="registrar:asc">Registrar</option><option value="environment:asc">Environment</option>
        </select></label>
        <span className="result-count">{data?.pagination?.total ?? '—'} domains</span>
      </section>

      <section className="table-panel">
        {rows.length === 0 && !loadError ? (
          <EmptyState title={debouncedSearch || expiryStatus || environment ? 'No matching domains' : 'No domains registered'}>
            {debouncedSearch || expiryStatus || environment ? 'Adjust the search or filters to see other records.' : 'Add manually verified registration details to start tracking domain expiry.'}
            {!debouncedSearch && !expiryStatus && !environment && <Button onClick={openCreate}>Register first domain</Button>}
          </EmptyState>
        ) : (
          <div className="table-scroll" role="region" tabIndex="0" aria-label="Domain inventory table">
            <table className="data-table">
              <thead><tr><th>Domain</th><th>Registrar</th><th>Environment</th><th>Expires</th><th>Auto-renewal</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{rows.map((domain) => (
                <tr key={domain._id}>
                  <td><button className="table-primary" onClick={() => setModal({ type: 'detail', domain })}>{domain.name}</button><span className="table-sub mono">{remainingText(domain.expiryDate)}</span></td>
                  <td>{domain.registrar || <span className="muted-copy">Not recorded</span>}</td>
                  <td><span className="environment-tag">{domain.environment}</span></td>
                  <td className="mono">{formatDate(domain.expiryDate)}</td>
                  <td>{domain.autoRenewal ? 'Enabled' : 'No'}</td>
                  <td><StatusPill value={domain.expiryStatus} /></td>
                  <td className="row-actions">
                    <button className="text-button" onClick={() => openRenewal(domain)}>Record renewal</button>
                    <button className="text-button" onClick={() => openEdit(domain)}>Edit</button>
                    <button className="text-button text-danger" onClick={() => setDeleteTarget(domain)}>Delete</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {data?.pagination && <Pagination {...data.pagination} page={page} onPageChange={setPage} />}
      </section>

      <Modal open={modal === 'create' || modal?.type === 'edit'} onClose={() => !pending && setModal(null)} title={modal?.type === 'edit' ? 'Edit domain record' : 'Register a domain'}>
        <form className="form-stack" onSubmit={saveDomain} noValidate>
          <div className="form-grid">
            <label className="form-field form-full"><span>Domain name <b>*</b></span><input autoFocus data-autofocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="example.com" aria-invalid={Boolean(errors.name)} /> <FieldError>{errors.name}</FieldError></label>
            <label className="form-field"><span>Registrar</span><input value={form.registrar} onChange={(event) => setForm({ ...form, registrar: event.target.value })} placeholder="Registrar name" /><FieldError>{errors.registrar}</FieldError></label>
            <label className="form-field"><span>Environment <b>*</b></span><input value={form.environment} onChange={(event) => setForm({ ...form, environment: event.target.value })} placeholder="production" aria-invalid={Boolean(errors.environment)} /><FieldError>{errors.environment}</FieldError></label>
            <label className="form-field form-full"><span>Registration expires <b>*</b></span><input type="datetime-local" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} aria-invalid={Boolean(errors.expiryDate)} /><FieldError>{errors.expiryDate}</FieldError><small>Enter the expiry date from your registrar; CertGuard does not retrieve it automatically.</small></label>
            {modal?.type === 'edit' && <p className="form-note form-full">Changing this date corrects the stored record only. Use “Record confirmed renewal” to add a confirmed renewal to the history ledger.</p>}
            <label className="check-field form-full"><input type="checkbox" checked={form.autoRenewal} onChange={(event) => setForm({ ...form, autoRenewal: event.target.checked })} /><span>Auto-renewal is enabled</span></label>
            <label className="form-field form-full"><span>Notes</span><textarea rows="3" maxLength="2000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Internal renewal context" /><FieldError>{errors.notes}</FieldError></label>
          </div>
          {requestError && <><ApiFieldErrors error={requestError} /><p className="form-error" role="alert">{getApiErrorMessage(requestError)}</p></>}
          <div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setModal(null)} disabled={pending}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? 'Saving…' : modal?.type === 'edit' ? 'Save changes' : 'Add domain'}</Button></div>
        </form>
      </Modal>

      <Modal open={modal?.type === 'renewal'} onClose={() => !pending && setModal(null)} title="Record confirmed renewal">
        {modal?.domain && (
          <form className="form-stack" onSubmit={saveRenewal} noValidate>
            <p className="modal-copy">
              Record a renewal confirmed by your team for <strong>{modal.domain.name}</strong>.
              This does not purchase or renew the domain with its registrar.
            </p>
            <div className="form-grid">
              <label className="form-field form-full">
                <span>New registration expiry <b>*</b></span>
                <input
                  type="datetime-local"
                  data-autofocus
                  value={renewalForm.newExpiryDate}
                  onChange={(event) => setRenewalForm({ ...renewalForm, newExpiryDate: event.target.value })}
                  aria-invalid={Boolean(renewalErrors.newExpiryDate)}
                />
                <FieldError>{renewalErrors.newExpiryDate}</FieldError>
              </label>
              <label className="form-field form-full">
                <span>Notes</span>
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={renewalForm.notes}
                  onChange={(event) => setRenewalForm({ ...renewalForm, notes: event.target.value })}
                  placeholder="Confirmation reference or internal context"
                />
                <FieldError>{renewalErrors.notes}</FieldError>
              </label>
            </div>
            {requestError && <><ApiFieldErrors error={requestError} /><p className="form-error" role="alert">{getApiErrorMessage(requestError)}</p></>}
            <div className="modal-actions">
              <Button type="button" variant="quiet" onClick={() => setModal(null)} disabled={pending}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? 'Recording…' : 'Record renewal'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={modal?.type === 'detail'} onClose={closeDetails} title="Domain details">
        {modal?.domain && <div className="detail-stack">
          <div className="detail-lead"><span className="eyebrow">REGISTRATION RECORD</span><h3>{modal.domain.name}</h3><StatusPill value={modal.domain.expiryStatus} /></div>
          <dl className="detail-list">
            <div><dt>Registrar</dt><dd>{modal.domain.registrar || 'Not recorded'}</dd></div>
            <div><dt>Environment</dt><dd>{modal.domain.environment}</dd></div>
            <div><dt>Registration expires</dt><dd>{formatDate(modal.domain.expiryDate)} · {remainingText(modal.domain.expiryDate)}</dd></div>
            <div><dt>Auto-renewal</dt><dd>{modal.domain.autoRenewal ? 'Enabled' : 'Not enabled'}</dd></div>
            <div><dt>Notes</dt><dd>{modal.domain.notes || 'No notes recorded.'}</dd></div>
          </dl>
          <p className="fine-print">This date is maintained manually and is not verified against a registrar.</p>
          <div className="modal-actions"><Button type="button" onClick={() => openRenewal(modal.domain)}>Record confirmed renewal</Button></div>
        </div>}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete domain record?"
        message="This action cannot be undone. Domains with associated certificates or renewal history are protected by the server."
        onClose={() => !deletePending && setDeleteTarget(null)}
        onConfirm={deleteDomain}
        busy={deletePending}
      />
    </>
  );
}
