import { z } from 'zod';
import { EXPIRY_STATUSES } from '../utils/expiryClassifier.js';
import { isValidDomainName, normalizeDomainName } from '../utils/domainName.js';

const domainNameSchema = z.string()
  .trim()
  .min(1)
  .max(253)
  .transform(normalizeDomainName)
  .refine(isValidDomainName, 'A valid domain name is required.');

const expiryDateSchema = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const domainFields = {
  name: domainNameSchema,
  registrar: z.string().trim().max(200).optional(),
  expiryDate: expiryDateSchema,
  environment: z.string().trim().min(1).max(100),
  autoRenewal: z.boolean().default(false),
  notes: z.string().trim().max(2000).optional(),
};

export const createDomainSchema = z.object(domainFields).strict();

export const patchDomainSchema = z.object({
  ...domainFields,
  autoRenewal: z.boolean().optional(),
}).partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

const listDomainsBaseSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  environment: z.string().trim().min(1).max(100).optional(),
  autoRenewal: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  expiryStatus: z.enum(EXPIRY_STATUSES).optional(),
  expiryAfter: expiryDateSchema.optional(),
  expiryBefore: expiryDateSchema.optional(),
  sort: z.enum(['name', 'expiryDate', 'createdAt', 'updatedAt', 'registrar', 'environment', 'autoRenewal'])
    .default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict();

export const listDomainsSchema = listDomainsBaseSchema.refine(
  ({ expiryAfter, expiryBefore }) => !expiryAfter || !expiryBefore || expiryAfter <= expiryBefore,
  {
    path: ['expiryBefore'],
    message: 'expiryBefore must be on or after expiryAfter.',
  },
);
