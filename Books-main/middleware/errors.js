import { STATUS_CODES } from 'node:http';

export function failure(status, message, details) {
  return Object.assign(new Error(message), { status, details });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status =
    err.code === 'MISSING' ? 404 : err.code === 'DUPLICATE' ? 409 : err.status || 500;
  let message = err.message;
  if (err.type === 'entity.parse.failed') message = 'Invalid JSON body';
  if (status >= 500) {
    console.error(req.requestId, err);
    message = 'Unable to process this request';
  }
  res.status(status).json({
    error: err.details ? 'Validation failed' : STATUS_CODES[status],
    message,
    details: err.details,
    requestId: req.requestId,
  });
}
