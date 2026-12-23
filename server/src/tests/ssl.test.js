import { EventEmitter } from 'node:events';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  checkServerIdentity: vi.fn(),
  resolve4: vi.fn(),
  resolve6: vi.fn(),
  setServers: vi.fn(),
  cancel: vi.fn(),
  sockets: [],
}));

vi.mock('node:dns/promises', () => ({
  Resolver: class {
    constructor() {
      this.resolve4 = mocks.resolve4;
      this.resolve6 = mocks.resolve6;
      this.setServers = mocks.setServers;
      this.cancel = mocks.cancel;
    }
  },
}));

vi.mock('node:tls', () => ({
  default: {
    connect: mocks.connect,
    checkServerIdentity: mocks.checkServerIdentity,
  },
}));

import { inspectSsl } from '../services/ssl.js';

const app = createApp();
const validCertificate = {
  issuer: { O: 'Example CA', CN: 'Example Issuing CA' },
  serialNumber: '01A2',
  fingerprint256: 'AA:BB:CC',
  subjectaltname: 'DNS:example.com, DNS:www.example.com',
  valid_from: 'Jan 1 00:00:00 2030 GMT',
  valid_to: 'Jan 1 00:00:00 2035 GMT',
};

function createSocket({
  certificate = validCertificate,
  authorized = true,
  protocol = 'TLSv1.3',
  emitSecureConnect = true,
} = {}) {
  const socket = new EventEmitter();
  socket.authorized = authorized;
  socket.destroy = vi.fn();
  socket.getPeerCertificate = vi.fn(() => certificate);
  socket.getProtocol = vi.fn(() => protocol);
  mocks.sockets.push(socket);
  if (emitSecureConnect) {
    queueMicrotask(() => socket.emit('secureConnect'));
  }
  return socket;
}

describe('POST /api/ssl/inspect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sockets.length = 0;
    mocks.resolve4.mockResolvedValue(['93.184.216.34']);
    mocks.resolve6.mockRejectedValue(Object.assign(new Error('No IPv6 record'), { code: 'ENODATA' }));
    mocks.checkServerIdentity.mockReturnValue(undefined);
    mocks.connect.mockImplementation(() => createSocket());
  });

  test('returns live certificate metadata while pinning the public address and preserving SNI', async () => {
    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'EXAMPLE.com.' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      hostname: 'example.com',
      port: 443,
      issuer: validCertificate.issuer,
      serial: validCertificate.serialNumber,
      fingerprint256: validCertificate.fingerprint256,
      sans: ['example.com', 'www.example.com'],
      tlsProtocol: 'TLSv1.3',
      trusted: true,
      trustStatus: 'trusted',
      hostnameMatches: true,
      expiryClassification: 'Healthy',
    });
    expect(mocks.connect).toHaveBeenCalledWith(expect.objectContaining({
      host: '93.184.216.34',
      family: 4,
      port: 443,
      servername: 'example.com',
      rejectUnauthorized: false,
    }));
    expect(mocks.checkServerIdentity).toHaveBeenCalledWith('example.com', validCertificate);
    expect(mocks.sockets[0].destroy).toHaveBeenCalled();
  });

  test('rejects private DNS answers before opening a TLS connection', async () => {
    mocks.resolve4.mockResolvedValue(['10.0.0.8']);

    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('The hostname resolves to a non-public IP address.');
    expect(mocks.connect).not.toHaveBeenCalled();
  });

  test('rejects private IPv6 DNS answers before opening a TLS connection', async () => {
    mocks.resolve4.mockRejectedValue(Object.assign(new Error('No IPv4 record'), { code: 'ENODATA' }));
    mocks.resolve6.mockResolvedValue(['fd00::8']);

    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('The hostname resolves to a non-public IP address.');
    expect(mocks.connect).not.toHaveBeenCalled();
  });

  test('pins a public IPv6 answer while retaining the hostname for SNI', async () => {
    mocks.resolve4.mockRejectedValue(Object.assign(new Error('No IPv4 record'), { code: 'ENODATA' }));
    mocks.resolve6.mockResolvedValue(['2606:4700:4700::1111']);

    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com' });

    expect(response.status).toBe(200);
    expect(mocks.connect).toHaveBeenCalledWith(expect.objectContaining({
      host: '2606:4700:4700::1111',
      family: 6,
      servername: 'example.com',
    }));
  });

  test('rejects invalid hostnames and ports', async () => {
    const invalidHostname = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'not a hostname' });
    const invalidPort = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com', port: 8443 });

    expect(invalidHostname.status).toBe(400);
    expect(invalidPort.status).toBe(400);
    expect(mocks.resolve4).not.toHaveBeenCalled();
  });

  test('returns expired certificate details without trusting the certificate', async () => {
    mocks.connect.mockImplementation(() => createSocket({
      certificate: { ...validCertificate, valid_to: 'Jan 1 00:00:00 2020 GMT' },
      authorized: false,
    }));

    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      trusted: false,
      trustStatus: 'untrusted',
      expiryClassification: 'Expired',
    });
    expect(response.body.data.remainingDays).toBeLessThan(0);
  });

  test('reports hostname mismatch while still returning the certificate', async () => {
    mocks.checkServerIdentity.mockReturnValue(new Error('Hostname mismatch'));

    const response = await request(app)
      .post('/api/ssl/inspect')
      .send({ hostname: 'example.com' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      trusted: false,
      trustStatus: 'untrusted',
      hostnameMatches: false,
    });
  });

  test('enforces DNS and TLS deadlines and cleans up resolver and socket', async () => {
    mocks.resolve4.mockReturnValue(new Promise(() => {}));
    mocks.resolve6.mockReturnValue(new Promise(() => {}));

    await expect(inspectSsl('example.com', { dnsTimeoutMs: 5 }))
      .rejects.toMatchObject({ statusCode: 504, message: 'DNS lookup timed out.' });
    expect(mocks.cancel).toHaveBeenCalled();

    mocks.resolve4.mockResolvedValue(['93.184.216.34']);
    mocks.resolve6.mockRejectedValue(Object.assign(new Error('No IPv6 record'), { code: 'ENODATA' }));
    mocks.connect.mockImplementation(() => createSocket({ emitSecureConnect: false }));

    await expect(inspectSsl('example.com', { tlsTimeoutMs: 5 }))
      .rejects.toMatchObject({ statusCode: 504, message: 'TLS handshake timed out.' });
    expect(mocks.sockets[0].destroy).toHaveBeenCalled();
  });
});

afterAll(() => {
  vi.restoreAllMocks();
});
