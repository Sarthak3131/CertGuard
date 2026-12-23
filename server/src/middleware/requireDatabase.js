import mongoose from 'mongoose';
import { HttpError } from '../utils/HttpError.js';

export function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return next(new HttpError(503, 'Database is not ready.'));
  }

  next();
}
