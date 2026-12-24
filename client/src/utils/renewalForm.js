const DAY_MS = 24 * 60 * 60 * 1000;

export function validateRenewalForm(form, currentExpiry, now = new Date()) {
  const errors = {};
  const newExpiry = new Date(form.newExpiryDate);
  const currentDate = new Date(currentExpiry);
  const currentTime = new Date(now).getTime();

  if (!form.newExpiryDate || !Number.isFinite(newExpiry.getTime())) {
    errors.newExpiryDate = 'Enter a valid new expiry date.';
  } else {
    if (newExpiry.getTime() <= currentTime) {
      errors.newExpiryDate = 'The new expiry date must be in the future.';
    } else if (Number.isFinite(currentDate.getTime()) && newExpiry <= currentDate) {
      errors.newExpiryDate = 'The new expiry date must be later than the current expiry.';
    }
  }

  if (form.notes?.length > 2000) errors.notes = 'Notes must be 2000 characters or fewer.';
  return errors;
}

export function toRenewalPayload(form) {
  const notes = form.notes.trim();
  return {
    newExpiryDate: new Date(form.newExpiryDate).toISOString(),
    ...(notes ? { notes } : {}),
  };
}

export function validityExtensionDays(previousExpiry, newExpiry) {
  const difference = new Date(newExpiry).getTime() - new Date(previousExpiry).getTime();
  return Number.isFinite(difference) && difference > 0 ? Math.floor(difference / DAY_MS) : null;
}

export function formatValidityExtension(previousExpiry, newExpiry) {
  const days = validityExtensionDays(previousExpiry, newExpiry);
  if (days === null) return 'Unavailable';
  return days < 1 ? 'Less than 1 day' : `+${days} days`;
}
