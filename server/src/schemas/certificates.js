import { z } from 'zod';
import { EXPIRY_STATUSES } from '../utils/expiryClassifier.js';
import { isValidDomainName, normalizeDomainName } from '../utils/domainName.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'A valid ID is required.');

const hostnameSchema = z.string()
  .trim()
  .min(1)
  .max(253)
  .transform(normalizeDomainName)
  .refine(isValidDomainName, 'A valid certificate hostname is required.');

export const createCertificateSchema = z.object({
  domainId: objectIdSchema,
  hostname: hostnameSchema,
}).strict();

export const certificateIdSchema = objectIdSchema;

const queryDateSchema = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const listCertificatesSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  domainId: objectIdSchema.optional(),
  trustStatus: z.enum(['trusted', 'untrusted', 'unknown']).optional(),
  expiryStatus: z.enum(EXPIRY_STATUSES).optional(),
  expiryAfter: queryDateSchema.optional(),
  expiryBefore: queryDateSchema.optional(),
  sort: z.enum(['hostname', 'issuer', 'validTo', 'scannedAt', 'trustStatus'])
    .default('hostname'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict().refine(
  ({ expiryAfter, expiryBefore }) => !expiryAfter || !expiryBefore || expiryAfter <= expiryBefore,
  { path: ['expiryBefore'], message: 'expiryBefore must be on or after expiryAfter.' },
);
