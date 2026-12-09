'use strict';
const express = require('express');
const mongoose = require('mongoose');
const tenantContext = require('../middleware/tenantContext');
const asyncHandler = require('../utils/asyncHandler');
const users = require('../controllers/users.controller');
const companies = require('../controllers/companies.controller');

const router = express.Router();

// Public, tenant-agnostic.
router.get('/health', (req, res) => {
  let db = 'disconnected';
  try {
    const { getMasterConnection } = require('../db/masterConnection');
    db = getMasterConnection().readyState === mongoose.STATES.connected ? 'connected' : 'disconnected';
  } catch { /* not connected */ }
  res.status(db === 'connected' ? 200 : 503).json({ success: db === 'connected', data: { status: db === 'connected' ? 'ok' : 'degraded', database: db } });
});

// Everything below requires a resolved, active tenant.
// Platform-level (no tenant context): creates a new tenant. Gated by ALLOW_TENANT_PROVISIONING.
router.post('/companies/register', asyncHandler(companies.registerCompany));

// Applied per route so unknown paths still return ROUTE_NOT_FOUND.
router.get('/tenant', tenantContext, (req, res) => res.json({ success: true, data: req.tenant }));
router.get('/users', tenantContext, asyncHandler(users.listUsers));
router.post('/users', tenantContext, asyncHandler(users.createUser));
router.get('/users/:id', tenantContext, asyncHandler(users.getUser));

module.exports = router;
