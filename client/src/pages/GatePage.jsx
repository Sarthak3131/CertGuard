import { useState } from 'react';
import { api } from '../services/api.js';
import { Button, FieldError, PageHeading, StatusPill } from '../components/UI.jsx';
import { CopyValue } from '../components/CertificateMetadata.jsx';
import { formatDateTime } from '../utils/display.js';
import { deploymentGateReason, extractDeploymentGateResult, formatGateValidity } from '../utils/deploymentGate.js';

const curlExample = `curl.exe --fail-with-body --silent --show-error "$env:CERTGUARD_API_URL/api/gate/check" -H "X-API-Key: $env:CERTGUARD_GATE_API_KEY" -H "Content-Type: application/json" -d '{"hostname":"api.example.com","minValidityDays":15}'`;

const powershellExample = `$headers = @{ 'X-API-Key' = $env:CERTGUARD_GATE_API_KEY }
$body = @{ hostname = 'api.example.com'; minValidityDays = 15 } | ConvertTo-Json
try {
  $result = Invoke-RestMethod -Uri "$env:CERTGUARD_API_URL/api/gate/check" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
  if ($result.result -ne 'PASS') { exit 1 }
} catch {
  Write-Error 'CertGuard deployment gate failed.'
  exit 1
}`;

const githubActionsExample = `- name: CertGuard deployment gate
  env:
    CERTGUARD_API_URL: \${{ secrets.CERTGUARD_API_URL }}
    CERTGUARD_GATE_API_KEY: \${{ secrets.CERTGUARD_GATE_API_KEY }}
  shell: bash
  run: curl --fail-with-body --silent --show-error "\${CERTGUARD_API_URL%/}/api/gate/check" -H "X-API-Key: \${CERTGUARD_GATE_API_KEY}" -H "Content-Type: application/json" -d '{"hostname":"api.example.com","minValidityDays":15}'`;

function GateDecision({ result }) {
  if (!result) return null;
  const passed = result.result === 'PASS';
  return (
    <section className={`gate-decision ${passed ? 'gate-pass' : 'gate-fail'}`} aria-live="polite">
      <div className="gate-decision-heading">
        <div><p className="eyebrow">POLICY DECISION</p><h2>{passed ? 'Deployment check passed.' : 'Deployment check failed.'}</h2></div>
        <StatusPill value={passed ? 'healthy' : 'critical'} label={result.result} />
      </div>
      {!passed && (
        <ul className="gate-reasons">
          {result.reasonCodes.map((code) => <li key={code}><code>{code}</code><span>{deploymentGateReason(code)}</span></li>)}
        </ul>
      )}
      <dl className="gate-metadata">
        <div><dt>Hostname</dt><dd className="mono">{result.hostname || '—'}</dd></div>
        <div><dt>Minimum required</dt><dd>{result.minValidityDays ?? '—'} days</dd></div>
        <div><dt>Certificate expires</dt><dd>{result.expiresAt ? formatDateTime(result.expiresAt) : 'Unavailable'}</dd></div>
        <div><dt>Remaining validity</dt><dd>{formatGateValidity(result.remainingValidityMs)}</dd></div>
        <div><dt>Checked</dt><dd>{result.checkedAt ? formatDateTime(result.checkedAt) : 'Unavailable'}</dd></div>
      </dl>
    </section>
  );
}

function Example({ title, value }) {
  return (
    <section className="panel gate-example">
      <div className="panel-heading"><div><p className="eyebrow">INTEGRATION EXAMPLE</p><h3>{title}</h3></div><CopyValue value={value} label="Copy example" /></div>
      <pre><code>{value}</code></pre>
    </section>
  );
}

export default function GatePage() {
  const [hostname, setHostname] = useState('');
  const [minValidityDays, setMinValidityDays] = useState(15);
  const [apiKey, setApiKey] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function checkGate(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    if (!apiKey.trim()) {
      setError('Enter the deployment gate API key for this check.');
      return;
    }

    setPending(true);
    try {
      const response = await api.deploymentGate({
        hostname: hostname.trim(),
        minValidityDays: Number(minValidityDays),
      }, apiKey);
      const gateResult = extractDeploymentGateResult(response);
      if (gateResult) setResult(gateResult);
      else setError('The gate API returned an unexpected response. Treat the check as failed.');
    } catch (requestError) {
      const gateResult = extractDeploymentGateResult(requestError);
      if (gateResult) setResult(gateResult);
      else setError(requestError?.response?.data?.error || 'The gate request failed before a policy decision was returned.');
    } finally {
      setApiKey('');
      setPending(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="DELIVERY SAFETY / CI POLICY"
        title="Deployment gate."
        description="Evaluate a public TLS endpoint against an explicit certificate-trust and validity policy before deployment."
      />
      <div className="notice-strip">
        <strong>Policy decision, not a deployment lock.</strong>
        CertGuard returns PASS or FAIL; your CI pipeline must stop deployment when the check fails.
      </div>
      <section className="gate-layout">
        <form className="panel gate-form" onSubmit={checkGate}>
          <div className="panel-heading"><div><p className="eyebrow">ONE-TIME CHECK</p><h2>Check a public hostname</h2></div></div>
          <label className="form-field">
            <span>Hostname <b>*</b></span>
            <input value={hostname} onChange={(event) => setHostname(event.target.value)} placeholder="api.example.com" maxLength="253" required />
            <small>Public DNS names only; TLS uses TCP port 443.</small>
          </label>
          <label className="form-field">
            <span>Minimum remaining validity (days)</span>
            <input type="number" min="1" max="365" step="1" value={minValidityDays} onChange={(event) => setMinValidityDays(event.target.value)} required />
            <small>Whole days from the exact check timestamp; allowed range is 1–365.</small>
          </label>
          <label className="form-field">
            <span>Deployment gate API key <b>*</b></span>
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="Used for this request only"
              required
            />
            <small>Sent in the X-API-Key header for this check only; never saved in browser storage.</small>
          </label>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending}>{pending ? 'Checking public TLS…' : 'Evaluate deployment policy'}</Button>
        </form>
        <div className="gate-side-note">
          <p className="eyebrow">WHAT PASSES</p>
          <h2>Trusted. Matching. Valid.</h2>
          <p>The certificate chain and hostname must verify, the certificate must be within its validity window, and its remaining validity must meet the configured threshold.</p>
          <p>Every request uses CertGuard’s bounded public DNS resolution, public-IP checks, pinned TLS destination, SNI and handshake deadline. Invalid certificates remain inspectable in SSL Inspector but can never pass this gate.</p>
        </div>
      </section>
      <GateDecision result={result} />

      <section className="gate-examples">
        <div><p className="eyebrow">AUTOMATION</p><h2>Enforce the response in your pipeline.</h2></div>
        <p>Use a reachable HTTPS CertGuard API URL. A remote runner cannot reach the developer’s <code>localhost</code>; deploy CertGuard behind an appropriately secured, network-accessible endpoint.</p>
        <Example title="curl.exe · Windows PowerShell" value={curlExample} />
        <Example title="PowerShell script" value={powershellExample} />
        <Example title="GitHub Actions" value={githubActionsExample} />
        <p className="fine-print">Store the API URL and gate key as repository secrets. HTTP 200 means PASS; policy failures return a non-2xx status, and the curl command exits unsuccessfully so the job fails. CertGuard does not itself block deployments.</p>
      </section>
    </>
  );
}
