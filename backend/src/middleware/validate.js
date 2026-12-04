import { validationResult } from 'express-validator';
import { ApiError } from './errorHandler.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(new ApiError(400, errors[0]?.message || 'Validation failed', errors));
  }
  next();
}
