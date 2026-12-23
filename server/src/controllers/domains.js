import {
  createDomainSchema,
  listDomainsSchema,
  patchDomainSchema,
} from '../schemas/domain.js';
import * as domainService from '../services/domains.js';

export async function list(req, res) {
  const filters = listDomainsSchema.parse(req.query);
  res.status(200).json(await domainService.listDomains(filters));
}

export async function create(req, res) {
  const fields = createDomainSchema.parse(req.body);
  res.status(201).json({ data: await domainService.createDomain(fields) });
}

export async function getById(req, res) {
  res.status(200).json({ data: await domainService.getDomain(req.params.id) });
}

export async function patch(req, res) {
  const fields = patchDomainSchema.parse(req.body);
  res.status(200).json({
    data: await domainService.updateDomain(req.params.id, fields),
  });
}

export async function remove(req, res) {
  await domainService.deleteDomain(req.params.id);
  res.status(200).json({ data: { id: req.params.id, deleted: true } });
}
