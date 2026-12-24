export function validateDomainForm(values) {
  const errors = {};
  const name = values.name?.trim().toLowerCase().replace(/\.$/, '');
  if (!name || name.length > 253 || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(name)) {
    errors.name = 'Enter a valid domain name, such as example.com.';
  }
  if (!values.environment?.trim()) errors.environment = 'Environment is required.';
  if (!values.expiryDate || Number.isNaN(new Date(values.expiryDate).getTime())) {
    errors.expiryDate = 'Enter a valid manually sourced expiry date.';
  }
  if (values.registrar?.length > 200) errors.registrar = 'Registrar must be 200 characters or fewer.';
  if (values.notes?.length > 2000) errors.notes = 'Notes must be 2000 characters or fewer.';
  return errors;
}

export function toDomainPayload(values) {
  const payload = {
    name: values.name.trim().toLowerCase().replace(/\.$/, ''),
    environment: values.environment.trim(),
    expiryDate: new Date(values.expiryDate).toISOString(),
    autoRenewal: Boolean(values.autoRenewal),
  };
  if (values.registrar?.trim()) payload.registrar = values.registrar.trim();
  if (values.notes?.trim()) payload.notes = values.notes.trim();
  return payload;
}
