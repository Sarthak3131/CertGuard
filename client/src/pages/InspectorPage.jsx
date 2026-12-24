import { useState } from 'react';
import { api, getApiErrorMessage } from '../services/api.js';
import { PageHeading, Button, StatusPill, EmptyState } from '../components/UI.jsx';
import { CopyValue, ValidityTimeline } from '../components/CertificateMetadata.jsx';
import { displayIssuer, formatDateTime, remainingText } from '../utils/display.js';

function InspectorResult({ result }) {
  const [sanSearch, setSanSearch] = useState('');
  const sans = (result.sans || []).filter((san) => san.toLowerCase().includes(sanSearch.toLowerCase()));
  return (
    <div className="inspect-result">
      <div className="inspect-result-heading">
        <div><p className="eyebrow">LIVE OBSERVATION · PORT {result.port}</p><h2 className="mono">{result.hostname}</h2></div>
        <StatusPill value={result.trustStatus} label={result.trusted ? 'Trusted' : 'Untrusted'} />
      </div>
      <div className="trust-explanation">
        <span className={`trust-emblem ${result.trusted ? 'emblem-trusted' : 'emblem-untrusted'}`} aria-hidden="true">{result.trusted ? '✓' : '!'}</span>
        <div><strong>{result.trusted ? 'Chain and hostname verified' : 'Certificate retrieved, but not trusted'}</strong>
          <p>{result.trusted
            ? 'The TLS chain is trusted and the certificate matches the requested hostname.'
            : 'The certificate was successfully retrieved, but the trust chain or hostname verification did not pass.'}</p>
        </div>
      </div>
      <section className="panel inspector-validity">
        <div className="panel-heading"><div><p className="eyebrow">VALIDITY WINDOW</p><h3>{result.expiryClassification} · {remainingText(result.validTo)}</h3></div><StatusPill value={result.expiryClassification} /></div>
        <ValidityTimeline validFrom={result.validFrom} validTo={result.validTo} />
        <div className="inspector-date-row"><span>Issued <b className="mono">{formatDateTime(result.validFrom)}</b></span><span>Expires <b className="mono">{formatDateTime(result.validTo)}</b></span></div>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">CERTIFICATE IDENTITY</p><h3>Technical details</h3></div></div>
        <div className="metadata-grid">
          <div className="metadata-item"><span>Hostname</span><strong className="mono">{result.hostname}</strong></div>
          <div className="metadata-item"><span>Issuer</span><strong>{displayIssuer(result.issuer)}</strong></div>
          <div className="metadata-item"><span>TLS protocol</span><strong className="mono">{result.tlsProtocol || 'Not reported'}</strong></div>
          <div className="metadata-item"><span>Serial number</span><div className="metadata-value-row"><strong className="mono break-all">{result.serial || 'Not reported'}</strong>{result.serial && <CopyValue value={result.serial} />}</div></div>
          <div className="metadata-item metadata-wide"><span>SHA-256 fingerprint</span><div className="metadata-value-row"><strong className="mono break-all">{result.fingerprint256 || 'Not reported'}</strong>{result.fingerprint256 && <CopyValue value={result.fingerprint256} />}</div></div>
          <div className="metadata-item"><span>Trust status</span><strong><StatusPill value={result.trustStatus} /></strong></div>
          <div className="metadata-item"><span>Hostname verification</span><strong>{typeof result.hostnameMatches === 'boolean' ? <StatusPill value={result.hostnameMatches ? 'trusted' : 'untrusted'} label={result.hostnameMatches ? 'Matches' : 'Mismatch'} /> : 'Not reported'}</strong></div>
          <div className="metadata-item"><span>Remaining days</span><strong className="mono">{result.remainingDays ?? 'Not reported'}</strong></div>
        </div>
      </section>
      <section className="panel san-panel">
        <div className="panel-heading"><div><p className="eyebrow">SUBJECT ALTERNATIVE NAMES</p><h3>{(result.sans || []).length} names</h3></div><label className="search-box san-search"><span className="sr-only">Filter SAN list</span><input value={sanSearch} onChange={(event) => setSanSearch(event.target.value)} placeholder="Filter names" /></label></div>
        {!sans.length ? <EmptyState title={result.sans?.length ? 'No names match' : 'No SANs returned'} /> : (
          <details className="san-details" open={sans.length <= 8}>
            <summary>{sans.length <= 8 ? 'Names in certificate' : `Show ${sans.length} matching names`}</summary>
            <ul className="san-grid">{sans.map((san) => <li className="mono" key={san}>{san}</li>)}</ul>
          </details>
        )}
      </section>
      <p className="fine-print">An untrusted certificate is still inspectable. Inspection is a point-in-time observation and does not imply continuous monitoring.</p>
    </div>
  );
}

export default function InspectorPage() {
  const [hostname, setHostname] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);

  async function inspect(event) {
    event.preventDefault();
    const target = hostname.trim();
    if (!target) {
      setError('Enter a public hostname to inspect.');
      return;
    }

    setError('');
    setScanning(true);
    try {
      setResult(await api.inspect({ hostname: target, port: 443 }));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setScanning(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="LIVE EXAMINATION / PUBLIC TLS"
        title="SSL inspector."
        description="Examine the certificate a public hostname presents right now. Invalid certificates remain visible for investigation."
      />
      <section className="inspector-hero">
        <div className="inspector-hero-copy">
          <p className="eyebrow">SERVER-SIDE TLS OBSERVATION</p>
          <h2>Look closer<br />at the connection.</h2>
          <p>CertGuard resolves the hostname, pins a public address and verifies the certificate identity on port 443.</p>
        </div>
        <form className="inspect-form" onSubmit={inspect}>
          <label htmlFor="inspect-hostname">Public hostname</label>
          <div className="inspect-input-wrap"><span className="mono">https://</span><input id="inspect-hostname" value={hostname} onChange={(event) => setHostname(event.target.value)} placeholder="www.example.com" maxLength="253" required /></div>
          <p>Public DNS names only. Private, local and non-public IP destinations are rejected.</p>
          {error && <div className="scan-error" role="alert"><strong>Could not complete the latest inspection.</strong><span>{error}</span>{result && <small>The last successful result remains visible below.</small>}</div>}
          <Button type="submit" disabled={scanning}>{scanning ? <><span className="spinner spinner-light" /> Resolving and inspecting…</> : 'Inspect certificate'}</Button>
          <span className="inspect-port mono">TLS · TCP/443</span>
        </form>
      </section>
      {scanning && <div className="scan-progress" role="status"><span className="spinner" /> Resolving public DNS and performing a bounded TLS handshake…</div>}
      {result ? <InspectorResult key={`${result.hostname}-${result.scannedAt || result.fingerprint256}`} result={result} />
        : !scanning && !error && <section className="inspector-empty"><EmptyState title="Ready for inspection">Enter a public hostname above to retrieve its current certificate and trust status.</EmptyState></section>}
    </>
  );
}
