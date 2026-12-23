import { listAlerts } from '../services/alerts.js';

export async function list(req, res) {
  res.status(200).json(await listAlerts());
}
