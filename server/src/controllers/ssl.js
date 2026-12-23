import { inspectSslSchema } from '../schemas/ssl.js';
import { inspectSsl } from '../services/ssl.js';

export async function inspect(req, res) {
  const { hostname } = inspectSslSchema.parse(req.body);
  const data = await inspectSsl(hostname);
  res.status(200).json({ data });
}
