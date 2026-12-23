import { domainToASCII } from 'node:url';
import { isIP } from 'node:net';

export function normalizeDomainName(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return domainToASCII(value.trim().replace(/\.$/, '')).toLowerCase();
}

export function isValidDomainName(value) {
  const normalized = normalizeDomainName(value);
  if (!normalized || normalized.length > 253 || isIP(normalized)) {
    return false;
  }

  const labels = normalized.split('.');
  return labels.length >= 2 && labels.every((label) => (
    label.length <= 63
    && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  ));
}

export function normalizeHostname(value) {
  if (typeof value !== 'string') {
    return '';
  }

  const trimmed = value.trim();
  const wildcard = trimmed.startsWith('*.');
  const rawHostname = wildcard ? trimmed.slice(2) : trimmed;
  if (isIP(rawHostname)) {
    return wildcard ? '' : rawHostname.toLowerCase();
  }

  const hostname = normalizeDomainName(rawHostname);

  if (!hostname || (isIP(hostname) ? wildcard : !isValidDomainName(hostname))) {
    return '';
  }

  return wildcard ? `*.${hostname}` : hostname;
}

export function isValidHostname(value) {
  return Boolean(normalizeHostname(value));
}
