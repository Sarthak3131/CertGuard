import { useState } from 'react';
import { useToast } from './ToastProvider.jsx';
import { formatDateTime, displayIssuer, remainingText } from '../utils/display.js';
import { Button, StatusPill } from './UI.jsx';

export function CopyValue({ value, label = 'Copy value' }) {
  const [copied, setCopied] = useState(false);
  const notify = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      notify('Clipboard access is unavailable in this browser.', 'error');
    }
  }

  return (
    <Button type="button" variant="copy" onClick={copy} disabled={!value}>
      {copied ? 'Copied' : label}
    </Button>
  );
}

function MetadataItem({ label, value, technical = false, copyable = false }) {
  return (
    <div className="metadata-item">
      <span>{label}</span>
      <div className="metadata-value-row">
        <strong className={technical ? 'mono break-all' : ''}>{value || '—'}</strong>
        {copyable && value && <CopyValue value={value} />}
      </div>
    </div>
  );
}

export function CertificateMetadata({ certificate }) {
  return (
    <div className="metadata-grid">
      <MetadataItem label="Hostname" value={certificate.hostname} technical />
      <MetadataItem label="Issuer" value={displayIssuer(certificate.issuer)} />
      <MetadataItem label="Trust" value={<StatusPill value={certificate.trustStatus} />} />
      <MetadataItem label="Serial number" value={certificate.serial} technical copyable />
      <MetadataItem label="SHA-256 fingerprint" value={certificate.fingerprint} technical copyable />
      <MetadataItem label="Valid from" value={formatDateTime(certificate.validFrom)} />
      <MetadataItem label="Expires" value={`${formatDateTime(certificate.validTo)} · ${remainingText(certificate.validTo)}`} />
      <MetadataItem label="Last scanned" value={formatDateTime(certificate.scannedAt)} />
      <MetadataItem label="Latest drift" value={<StatusPill value={certificate.drift?.severity || 'none'} label={certificate.drift?.category || 'baseline'} />} />
      <div className="metadata-item metadata-wide">
        <span>Subject Alternative Names ({certificate.sans?.length || 0})</span>
        <div className="san-list">
          {(certificate.sans || []).length
            ? certificate.sans.map((san) => <code key={san}>{san}</code>)
            : <strong>No SAN data returned</strong>}
        </div>
      </div>
    </div>
  );
}

export function ValidityTimeline({ validFrom, validTo }) {
  const start = new Date(validFrom).getTime();
  const end = new Date(validTo).getTime();
  const now = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  const position = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
  return (
    <div className="validity-block" aria-label="Certificate validity timeline">
      <div className="validity-labels"><span>Issued {formatDateTime(validFrom)}</span><span>Expires {formatDateTime(validTo)}</span></div>
      <div className="validity-track">
        <div className="validity-fill" style={{ width: `${position}%` }} />
        <span className="validity-marker" style={{ left: `${position}%` }} aria-label="Current time" />
      </div>
      <div className="validity-now">Now <span className="mono">{remainingText(validTo)}</span></div>
    </div>
  );
}

export function ScanLedger({ entries = [] }) {
  if (!entries.length) return <p className="muted-copy">No successful scan observations yet.</p>;
  return (
    <ol className="scan-ledger">
      {entries.map((entry) => (
        <li key={entry._id || `${entry.scannedAt}-${entry.normalizedSnapshot?.fingerprint}`}>
          <span className="ledger-stem" />
          <div className="ledger-entry">
            <div className="ledger-topline">
              <strong>{formatDateTime(entry.scannedAt)}</strong>
              <StatusPill value={entry.drift?.severity || 'none'} label={entry.drift?.category || 'baseline'} />
            </div>
            <p className="mono ledger-fingerprint">{entry.normalizedSnapshot?.fingerprint || 'Fingerprint unavailable'}</p>
            {!!entry.drift?.changedFields?.length && (
              <p className="ledger-changes">Changed: {entry.drift.changedFields.join(', ')}</p>
            )}
            {entry.normalizedSnapshot?.trustStatus && (
              <p className="ledger-trust">Trust observed: <StatusPill value={entry.normalizedSnapshot.trustStatus} /></p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
