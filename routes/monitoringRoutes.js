/**
 * Monitoring Routes
 * Mendaftarkan endpoint observabilitas `/health`, `/ready`, dan `/api/metrics`.
 * @module routes/monitoringRoutes
 */

const express = require('express');
const router = express.Router();
const monitoringController = require('../controllers/monitoringController');

router.get('/health', monitoringController.getHealth);
router.get('/ready', monitoringController.getReady);
router.get('/api/metrics', monitoringController.getMetrics);

module.exports = router;
