import { Resolver } from 'node:dns/promises';
import { isIP } from 'node:net';
import tls from 'node:tls';
import { getDnsServers } from '../config.js';
import { HttpError } from '../utils/HttpError.js';
import { classifyExpiry } from '../utils/expiryClassifier.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DNS_TIMEOUT_MS = 4000;
const DEFAULT_TLS_TIMEOUT_MS = 5000;
const NON_PUBLIC_IPV4_RANGES = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

function ipv4Number(address) {
  return address.split('.').reduce((value, octet) => (value * 256) + Number(octet), 0);
}

function inIpv4Range(address, network, prefix) {
  const size = 2 ** (32 - prefix);
  return Math.floor(ipv4Number(address) / size) === Math.floor(ipv4Number(network) / size);
}

function ipv6Number(address) {
  let normalized = address.toLowerCase();
  if (normalized.includes('.')) {
    const lastColon = normalized.lastIndexOf(':');
    const octets = normalized.slice(lastColon + 1).split('.').map(Number);
    normalized = `${normalized.slice(0, lastColon + 1)}${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
  }

  const halves = normalized.split('::');
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves[1] ? halves[1].split(':') : [];
  const groups = halves.length === 2
    ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right]
    : left;
  return BigInt(`0x${groups.map((group) => group.padStart(4, '0')).join('')}`);
}

function inIpv6Range(address, network, prefix) {
  return (ipv6Number(address) >> BigInt(128 - prefix))
    === (ipv6Number(network) >> BigInt(128 - prefix));
}

export function isPublicIp(address) {
  const version = isIP(address);
  if (version === 4) {
    return !NON_PUBLIC_IPV4_RANGES.some(([network, prefix]) => inIpv4Range(address, network, prefix));
  }

  if (version !== 6 || !inIpv6Range(address, '2000::', 3)) {
    return false;
  }

  const nonPublicIpv6Ranges = [
    ['2001::', 23],
    ['2002::', 16],
    ['3fff::', 20],
  ];
  return !nonPublicIpv6Ranges.some(([network, prefix]) => inIpv6Range(address, network, prefix));
}

async function resolveAddresses(hostname, timeoutMs) {
  const resolver = new Resolver();
  const dnsServers = getDnsServers();
  if (dnsServers) {
    resolver.setServers(dnsServers);
  }

  let timer;
  try {
    const answers = await new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        resolver.cancel();
        reject(new HttpError(504, 'DNS lookup timed out.', 'DNS_TIMEOUT'));
      }, timeoutMs);

      Promise.allSettled([
        resolver.resolve4(hostname),
        resolver.resolve6(hostname),
      ]).then(resolve, reject);
    });

    const addresses = answers.flatMap((answer, index) => (
      answer.status === 'fulfilled'
        ? answer.value.map((address) => ({ address, family: index === 0 ? 4 : 6 }))
        : []
    ));
    if (addresses.length === 0) {
      throw new HttpError(502, 'The hostname could not be resolved.', 'DNS_RESOLUTION_FAILED');
    }
    if (addresses.some(({ address }) => !isPublicIp(address))) {
      throw new HttpError(400, 'The hostname resolves to a non-public IP address.', 'HOSTNAME_NOT_PUBLIC');
    }
    return addresses;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw new HttpError(502, 'The hostname could not be resolved.', 'DNS_RESOLUTION_FAILED');
  } finally {
    clearTimeout(timer);
  }
}

function getSubjectAlternativeNames(certificate) {
  if (typeof certificate.subjectaltname !== 'string') {
    return [];
  }
  return certificate.subjectaltname
    .split(/,\s*(?=(?:DNS|IP Address|URI|email):)/)
    .map((entry) => entry.replace(/^[^:]+:/, '').trim());
}

function inspectTls(hostname, address, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer;
    let socket;
    try {
      socket = tls.connect({
        host: address.address,
        family: address.family,
        port: 443,
        servername: hostname,
        rejectUnauthorized: false,
      });
    } catch {
      reject(new HttpError(502, 'TLS inspection failed.', 'TLS_HANDSHAKE_FAILED'));
      return;
    }

    const cleanup = () => {
      clearTimeout(timer);
      socket.removeListener('secureConnect', onSecureConnect);
      socket.removeListener('error', onError);
      socket.destroy();
    };

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback(value);
    };

    const onError = () => finish(reject, new HttpError(502, 'TLS inspection failed.', 'TLS_HANDSHAKE_FAILED'));
    const onSecureConnect = () => {
      try {
        const certificate = socket.getPeerCertificate();
        if (!certificate || Object.keys(certificate).length === 0) {
          throw new HttpError(502, 'The server did not provide a certificate.', 'CERTIFICATE_UNAVAILABLE');
        }

        const validTo = new Date(certificate.valid_to);
        const now = new Date();
        if (!Number.isFinite(validTo.getTime())) {
          throw new HttpError(502, 'The server returned an invalid certificate.', 'CERTIFICATE_METADATA_INVALID');
        }
        const hostnameMatches = !tls.checkServerIdentity(hostname, certificate);
        const trusted = socket.authorized === true && hostnameMatches;
        finish(resolve, {
          hostname,
          port: 443,
          issuer: certificate.issuer || null,
          serial: certificate.serialNumber || null,
          fingerprint256: certificate.fingerprint256 || null,
          sans: getSubjectAlternativeNames(certificate),
          validFrom: new Date(certificate.valid_from).toISOString(),
          validTo: validTo.toISOString(),
          tlsProtocol: socket.getProtocol(),
          trusted,
          trustStatus: trusted ? 'trusted' : 'untrusted',
          hostnameMatches,
          remainingDays: Math.ceil((validTo.getTime() - now.getTime()) / DAY_MS),
          expiryClassification: classifyExpiry(validTo, now),
        });
      } catch (error) {
        finish(reject, error);
      }
    };

    socket.once('secureConnect', onSecureConnect);
    socket.once('error', onError);
    timer = setTimeout(() => {
      finish(reject, new HttpError(504, 'TLS handshake timed out.', 'TLS_TIMEOUT'));
    }, timeoutMs);
  });
}

export async function inspectSsl(hostname, {
  dnsTimeoutMs = DEFAULT_DNS_TIMEOUT_MS,
  tlsTimeoutMs = DEFAULT_TLS_TIMEOUT_MS,
} = {}) {
  const [address] = await resolveAddresses(hostname, dnsTimeoutMs);
  return inspectTls(hostname, address, tlsTimeoutMs);
}
