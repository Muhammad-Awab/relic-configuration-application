const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { auth, authorize } = require('../middleware/auth');

// Dashboard analytics (Admin only)
router.get('/dashboard', auth, authorize('admin'), analyticsController.getDashboardAnalytics);

// Sales trends (Admin only)
router.get('/trends', auth, authorize('admin'), analyticsController.getSalesTrends);

// Inventory report (Admin only)
router.get('/inventory', auth, authorize('admin'), analyticsController.getInventoryReport);

// Payment method report (Admin only)
router.get('/payment-methods', auth, authorize('admin'), analyticsController.getPaymentMethodReport);

module.exports = router;
