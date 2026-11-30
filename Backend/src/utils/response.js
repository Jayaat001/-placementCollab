// Uniform response helpers so every controller returns the contract envelope.

class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors && Object.keys(errors).length) this.errors = errors;
  }
}

const ok = (res, data = null, { status = 200, message } = {}) => {
  const body = { success: true, data };
  if (message) body.message = message;
  return res.status(status).json(body);
};

const paginated = (res, data, { total, page, limit }) =>
  res.status(200).json({ success: true, data, meta: { total, page, limit } });

const fail = (res, status, message, errors) => {
  const body = { success: false, message };
  if (errors && Object.keys(errors).length) body.errors = errors;
  return res.status(status).json(body);
};

// Express 5 already forwards rejected promises, but wrapping keeps intent explicit.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// page/limit parsing: defaults 1/20, max limit 100
const parsePagination = (query = {}) => {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = 20;
  if (limit > 100) limit = 100;
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { ApiError, ok, paginated, fail, asyncHandler, parsePagination };
