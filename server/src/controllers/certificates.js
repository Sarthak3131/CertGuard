import {
  certificateIdSchema,
  createCertificateSchema,
  listCertificatesSchema,
} from '../schemas/certificates.js';
import * as certificateService from '../services/certificates.js';

export async function list(req, res) {
  const filters = listCertificatesSchema.parse(req.query);
  res.status(200).json(await certificateService.listCertificates(filters));
}

export async function create(req, res) {
  const input = createCertificateSchema.parse(req.body);
  res.status(201).json({ data: await certificateService.createCertificate(input) });
}

export async function getById(req, res) {
  const id = certificateIdSchema.parse(req.params.id);
  res.status(200).json({ data: await certificateService.getCertificate(id) });
}

export async function remove(req, res) {
  const id = certificateIdSchema.parse(req.params.id);
  await certificateService.deleteCertificate(id);
  res.status(200).json({ data: { id, deleted: true } });
}

export async function scan(req, res) {
  const id = certificateIdSchema.parse(req.params.id);
  res.status(200).json(await certificateService.scanCertificate(id));
}
