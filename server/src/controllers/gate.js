import { deploymentGateSchema } from '../schemas/gate.js';
import { checkDeploymentGate } from '../services/gate.js';

export async function check(req, res) {
  const input = deploymentGateSchema.parse(req.body);
  const result = await checkDeploymentGate(input);
  res.status(result.statusCode).json(result.body);
}
