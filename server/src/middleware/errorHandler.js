import { ZodError } from 'zod';
import { HttpError } from '../utils/HttpError.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with the supplied unique fields already exists.' });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: err.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed.',
      details: Object.keys(err.errors || {}).map((path) => ({ path })),
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid value.' });
  }

  const status = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
    ? err.statusCode
    : Number.isInteger(err.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500;

  const isExpectedError = err instanceof HttpError;
  if (status >= 500 && !isExpectedError) {
    console.error('An internal server error occurred.');
  }

  res.status(status).json({
    error: status >= 500 && !isExpectedError ? 'Internal Server Error.' : err.message,
  });
}
