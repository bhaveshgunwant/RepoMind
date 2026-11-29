import { ApiError } from '../utils/ApiError.js';

export function requireFields(fields) {
  return (req, _res, next) => {
    const missing = fields.filter((f) => {
      const val = req.body?.[f];
      return val === undefined || val === null || (typeof val === 'string' && !val.trim());
    });
    if (missing.length > 0) {
      return next(new ApiError(400, `Missing required field(s): ${missing.join(', ')}`));
    }
    next();
  };
}
