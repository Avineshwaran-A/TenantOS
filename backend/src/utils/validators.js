'use strict';
const mongoose = require('mongoose');
const AppError = require('./AppError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USER_FIELDS = new Set(['name', 'email', 'status']);

function validateCreateUser(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object');
  }
  const errors = [];
  const unknown = Object.keys(body).filter((k) => !USER_FIELDS.has(k));
  // Explicitly reject tenant-routing fields so clients can't think they work.
  unknown.forEach((k) => errors.push({ field: k, message: 'Field is not allowed' }));

  const { name, email, status } = body;
  if (typeof name !== 'string' || !name.trim()) errors.push({ field: 'name', message: 'name is required' });
  else if (name.trim().length > 100) errors.push({ field: 'name', message: 'name must be at most 100 characters' });

  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()) || email.length > 254) {
    errors.push({ field: 'email', message: 'A valid email is required' });
  }
  if (status !== undefined && !['active', 'inactive'].includes(status)) {
    errors.push({ field: 'status', message: "status must be 'active' or 'inactive'" });
  }
  if (errors.length) throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', errors);

  const out = { name: name.trim(), email: email.trim().toLowerCase() };
  if (status) out.status = status;
  return out;
}

function validateObjectId(id) {
  if (!mongoose.isValidObjectId(id) || String(new mongoose.Types.ObjectId(id)) !== id) {
    throw new AppError(400, 'INVALID_ID', 'Invalid user id');
  }
  return id;
}

function validatePagination(query) {
  const limit = query.limit === undefined ? 50 : Number(query.limit);
  const skip = query.skip === undefined ? 0 : Number(query.skip);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(400, 'VALIDATION_ERROR', 'limit must be an integer between 1 and 100');
  }
  if (!Number.isInteger(skip) || skip < 0) throw new AppError(400, 'VALIDATION_ERROR', 'skip must be a non-negative integer');
  return { limit, skip };
}

module.exports = { validateCreateUser, validateObjectId, validatePagination };
