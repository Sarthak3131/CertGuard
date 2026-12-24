import { z } from 'zod';
import { isValidDomainName, normalizeDomainName } from '../utils/domainName.js';

export const hostnameSchema = z.string()
  .trim()
  .min(1)
  .max(253)
  .transform(normalizeDomainName)
  .refine(isValidDomainName, 'A valid public hostname is required.');

export const inspectSslSchema = z.object({
  hostname: hostnameSchema,
  port: z.number().int().refine((value) => value === 443, 'Only port 443 is allowed.').default(443),
}).strict();
