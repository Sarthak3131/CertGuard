import { fileURLToPath } from 'node:url';
import { isIP } from 'node:net';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
});

const databaseEnvSchema = z.object({
  MONGO_URI: z.string().trim().min(1).refine((value) => {
    try {
      const uri = new URL(value);
      return ['mongodb:', 'mongodb+srv:'].includes(uri.protocol) && Boolean(uri.hostname);
    } catch {
      return false;
    }
  }),
  MONGO_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map(({ path, message }) => `${path.join('.')}: ${message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const config = {
  port: result.data.PORT,
  corsOrigin: result.data.CORS_ORIGIN,
};

export function getGateApiKey() {
  const key = process.env.GATE_API_KEY;
  const normalized = typeof key === 'string' ? key.trim() : '';
  return normalized.length >= 32 ? normalized : null;
}

export function getDnsServers() {
  const configuredDnsServers = process.env.DNS_SERVERS?.trim();
  const dnsServers = configuredDnsServers
    ? configuredDnsServers.split(',').map((server) => server.trim())
    : undefined;

  if (dnsServers?.some((server) => !server || isIP(server) === 0)) {
    throw new Error('Invalid database environment configuration: DNS_SERVERS must be comma-separated IP addresses.');
  }

  return dnsServers;
}

export function getDatabaseConfig() {
  const databaseResult = databaseEnvSchema.safeParse({
    MONGO_URI: process.env.MONGO_URI,
    MONGO_CONNECT_TIMEOUT_MS: process.env.MONGO_CONNECT_TIMEOUT_MS,
  });

  if (!databaseResult.success) {
    const fields = [...new Set(databaseResult.error.issues.map(({ path }) => path.join('.')))];
    throw new Error(`Invalid database environment configuration: ${fields.join(', ')}`);
  }

  return {
    mongoUri: databaseResult.data.MONGO_URI,
    connectTimeoutMs: databaseResult.data.MONGO_CONNECT_TIMEOUT_MS,
    dnsServers: getDnsServers(),
  };
}
