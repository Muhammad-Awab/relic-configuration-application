const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { auth, authorize } = require('../middleware/auth');

// Dashboard analytics (Admin and Shopkeeper)
router.get('/dashboard', auth, authorize(['admin', 'shopkeeper']), analyticsController.getDashboardAnalytics);

// Sales trends (Admin and Shopkeeper)
router.get('/trends', auth, authorize(['admin', 'shopkeeper']), analyticsController.getSalesTrends);

// Inventory report (Admin and Shopkeeper)
router.get('/inventory', auth, authorize(['admin', 'shopkeeper']), analyticsController.getInventoryReport);

// Payment method report (Admin and Shopkeeper)
router.get('/payment-methods', auth, authorize(['admin', 'shopkeeper']), analyticsController.getPaymentMethodReport);

module.exports = router;
