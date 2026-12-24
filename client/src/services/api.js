import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

export function getApiErrorMessage(error) {
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.error;
  if (typeof serverMessage === 'string') return serverMessage;

  if (status === 400) return 'Some submitted information is invalid. Review the fields and try again.';
  if (status === 404) return 'This resource could not be found. It may have been removed.';
  if (status === 409) return 'This change conflicts with existing records. Review the related history.';
  if (status === 429) return 'The request limit was reached. Wait a little before trying again.';
  if (status === 503) return 'The database is temporarily unavailable. Your saved data is unchanged.';
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Check the connection and try again.';
  if (!error?.response) return 'The backend could not be reached. Check the connection and try again.';
  return 'Something went wrong. Please try again.';
}

async function get(path, params) {
  const response = await client.get(path, { params });
  return response.data;
}

export const api = {
  health: () => get('/health'),
  ready: () => get('/ready'),
  domains: (params) => get('/domains', params),
  domain: async (id) => (await get(`/domains/${id}`)).data,
  createDomain: async (input) => (await client.post('/domains', input)).data.data,
  updateDomain: async (id, input) => (await client.patch(`/domains/${id}`, input)).data.data,
  renewDomain: async (id, input) => (await client.post(`/domains/${id}/renewals`, input)).data.data,
  deleteDomain: (id) => client.delete(`/domains/${id}`),
  renewals: (params) => get('/renewals', params),
  certificates: (params) => get('/certificates', params),
  certificate: async (id) => (await get(`/certificates/${id}`)).data,
  createCertificate: async (input) => (await client.post('/certificates', input)).data.data,
  deleteCertificate: (id) => client.delete(`/certificates/${id}`),
  scanCertificate: async (id) => (await client.post(`/certificates/${id}/scan`)).data,
  inspect: async (input) => (await client.post('/ssl/inspect', input)).data.data,
  deploymentGate: async (input, apiKey) => (
    await client.post('/gate/check', input, { headers: { 'X-API-Key': apiKey } })
  ).data,
  alerts: () => get('/alerts'),
};

async function getAllPages(fetchPage, pageSize = 100) {
  const rows = [];
  let page = 1;
  let total = Infinity;

  while (rows.length < total) {
    const result = await fetchPage({ page, limit: pageSize });
    const batch = result?.data;
    if (!Array.isArray(batch) || !result.pagination) {
      throw new Error('The inventory endpoint returned an unexpected response.');
    }

    rows.push(...batch);
    total = result.pagination.total;
    if (batch.length === 0 || page >= Math.ceil(total / pageSize)) break;
    page += 1;
  }

  return rows;
}

export const getAllDomains = () => getAllPages(api.domains);
export const getAllCertificates = () => getAllPages(api.certificates);
