import { z } from 'zod';
import { hostnameSchema } from './ssl.js';

export const deploymentGateSchema = z.object({
  hostname: hostnameSchema,
  minValidityDays: z.number().int().min(1).max(365).default(15),
}).strict();
