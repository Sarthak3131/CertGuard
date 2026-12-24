import { useEffect, useId, useRef } from 'react';

export function Icon({ name, size = 18 }) {
  const common = {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="8" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="15" width="7" height="6" rx="1" /></>,
    domains: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    certificate: <><path d="M7 3h7l4 4v9" /><path d="M14 3v5h5M5 8H3v13h11v-2" /><circle cx="16" cy="16" r="3" /><path d="m14 19-1 3 3-1 3 1-1-3" /></>,
    inspect: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5M8 10.5l2 2 3.5-4" /></>,
    drift: <><path d="M4 5h16M4 12h11M4 19h8" /><path d="m17 10 3 2-3 2M14 17l3 2-3 2" /></>,
    alerts: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    runway: <><path d="M3 7h18M3 17h18" /><circle cx="8" cy="7" r="2" /><circle cx="16" cy="17" r="2" /><path d="M8 9v8m8-10v8" /></>,
    renewals: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.6-2L20 12M4 12l2.9 5a7 7 0 0 0 11.6-2" /><path d="M12 8v4l2.5 1.5" /></>,
    gate: <><path d="M12 3 20 6v6c0 5-3.3 8-8 10-4.7-2-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  };
  return <svg {...common}>{paths[name] || paths.overview}</svg>;
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <header className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </header>
  );
}

export function StatusPill({ value, label }) {
  const status = String(value || 'unknown').toLowerCase().replace(/[^a-z]+/g, '-');
  return <span className={`status-pill status-${status}`}>{label || value || 'Unknown'}</span>;
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">—</span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, retry }) {
  return (
    <div className="error-state" role="alert">
      <div><strong>Unable to load this view.</strong><p>{error}</p></div>
      {retry && <button className="button button-quiet" onClick={retry}>Try again</button>}
    </div>
  );
}

export function LoadingState({ label = 'Loading data' }) {
  return <div className="loading-state" role="status"><span className="spinner" />{label}…</div>;
}

export function LoadingSkeleton({ label = 'Loading records', rows = 4 }) {
  return (
    <div className="skeleton-list" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="skeleton-row" key={index}><span /><span /><span /></div>
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function Modal({ open, onClose, title, children, className = '' }) {
  const dialog = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return undefined;
    const handleCancel = (event) => {
      event.preventDefault();
      onClose();
    };
    element.addEventListener('cancel', handleCancel);
    return () => element.removeEventListener('cancel', handleCancel);
  }, [onClose]);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return undefined;
    if (open && !element.open) {
      element.showModal();
      element.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && element.open) element.close();
    return undefined;
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={`modal ${className}`}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      onClose={() => { if (open) onClose(); }}
    >
      <div className="modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </dialog>
  );
}

export function Pagination({ page, limit, total, onPageChange, rangeLabel }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="pagination">
      <span>{rangeLabel || (total ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total}` : '0 results')}</span>
      <div>
        <button className="button button-quiet" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
        <span className="mono pagination-number">{page} / {pages}</span>
        <button className="button button-quiet" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search inventory' }) {
  return (
    <label className="search-box">
      <Icon name="search" />
      <span className="sr-only">{placeholder}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onClose, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title} className="confirm-modal">
      <p className="modal-copy">{message}</p>
      <div className="modal-actions">
        <Button type="button" variant="quiet" onClick={onClose}>Cancel</Button>
        <Button type="button" variant="danger" disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function FieldError({ children }) {
  return children ? <span className="field-error" role="alert">{children}</span> : null;
}

export function Metric({ label, value, note, tone }) {
  return (
    <div className={`metric metric-${tone || 'default'}`}>
      <p>{label}</p>
      <strong className="metric-value">{value ?? '—'}</strong>
      {note && <span>{note}</span>}
    </div>
  );
}

export function InlineRefresh({ busy, onClick }) {
  return (
    <Button type="button" variant="quiet" className={busy ? 'is-busy' : ''} disabled={busy} onClick={onClick}>
      <Icon name="refresh" /> Refresh
    </Button>
  );
}
