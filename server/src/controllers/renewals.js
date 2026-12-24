import { domainRenewalSchema, listRenewalsSchema } from '../schemas/renewals.js';
import * as renewalService from '../services/renewals.js';

export async function list(req, res) {
  const filters = listRenewalsSchema.parse(req.query);
  res.status(200).json(await renewalService.listRenewals(filters));
}

export async function renewDomain(req, res) {
  const fields = domainRenewalSchema.parse(req.body);
  res.status(201).json({ data: await renewalService.renewDomain(req.params.id, fields) });
}
