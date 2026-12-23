import dns from 'node:dns';
import mongoose from 'mongoose';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { getDatabaseConfig } from '../config.js';
import { connect } from '../utils/connect.js';

const originalMongoUri = process.env.MONGO_URI;
const originalTimeout = process.env.MONGO_CONNECT_TIMEOUT_MS;
const originalDnsServers = process.env.DNS_SERVERS;

afterEach(() => {
  if (originalMongoUri === undefined) {
    delete process.env.MONGO_URI;
  } else {
    process.env.MONGO_URI = originalMongoUri;
  }

  if (originalTimeout === undefined) {
    delete process.env.MONGO_CONNECT_TIMEOUT_MS;
  } else {
    process.env.MONGO_CONNECT_TIMEOUT_MS = originalTimeout;
  }

  if (originalDnsServers === undefined) {
    delete process.env.DNS_SERVERS;
  } else {
    process.env.DNS_SERVERS = originalDnsServers;
  }
});

describe('database configuration', () => {
  test('accepts MongoDB URI schemes and a configured timeout', () => {
    process.env.MONGO_URI = 'mongodb+srv://test-user:test-password@cluster.example.mongodb.net/certguard';
    process.env.MONGO_CONNECT_TIMEOUT_MS = '5000';

    expect(getDatabaseConfig().connectTimeoutMs).toBe(5000);
  });

  test('requires a valid MongoDB URI only when database access is requested', () => {
    delete process.env.MONGO_URI;

    expect(() => getDatabaseConfig()).toThrow('MONGO_URI');
  });

  test('rejects non-MongoDB connection strings without echoing their value', () => {
    process.env.MONGO_URI = 'https://not-a-mongodb-uri.invalid/secret';

    expect(() => getDatabaseConfig()).toThrow('MONGO_URI');
  });

  test('parses optional DNS server IPs', () => {
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/certguard-test';
    process.env.DNS_SERVERS = '8.8.8.8, 1.1.1.1';

    expect(getDatabaseConfig().dnsServers).toEqual(['8.8.8.8', '1.1.1.1']);
  });

  test('rejects invalid DNS server values without echoing them', () => {
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/certguard-test';
    process.env.DNS_SERVERS = 'not-an-ip';

    expect(() => getDatabaseConfig()).toThrow('DNS_SERVERS');
  });

  test('sets configured DNS servers before initializing MongoDB', async () => {
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/certguard-test';
    process.env.MONGO_CONNECT_TIMEOUT_MS = '5000';
    process.env.DNS_SERVERS = '8.8.8.8,1.1.1.1';
    const dnsSpy = vi.spyOn(dns, 'setServers').mockImplementation(() => {});
    const connectSpy = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);

    try {
      await connect();
      expect(dnsSpy).toHaveBeenCalledWith(['8.8.8.8', '1.1.1.1']);
      expect(dnsSpy.mock.invocationCallOrder[0]).toBeLessThan(connectSpy.mock.invocationCallOrder[0]);
      expect(connectSpy).toHaveBeenCalledTimes(1);
      expect(connectSpy.mock.calls[0][1]).toMatchObject({
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      });
    } finally {
      dnsSpy.mockRestore();
      connectSpy.mockRestore();
    }
  });

  test('preserves Node default DNS behavior when DNS_SERVERS is unset', async () => {
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/certguard-test';
    delete process.env.DNS_SERVERS;
    const dnsSpy = vi.spyOn(dns, 'setServers').mockImplementation(() => {});
    const connectSpy = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);

    try {
      await connect();
      expect(dnsSpy).not.toHaveBeenCalled();
      expect(connectSpy).toHaveBeenCalledTimes(1);
    } finally {
      dnsSpy.mockRestore();
      connectSpy.mockRestore();
    }
  });
});
