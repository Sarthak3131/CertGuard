import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'A valid resource ID is required.');

export const domainRenewalSchema = z.object({
  newExpiryDate: z.string()
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .refine((value) => value > new Date(), 'The new expiry date must be in the future.'),
  notes: z.string().trim().max(2000).optional(),
}).strict();

export const listRenewalsSchema = z.object({
  resourceType: z.enum(['all', 'domain', 'certificate']).default('all'),
  resourceId: objectIdSchema.optional(),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict();
