const express = require('express');
const router = express.Router();
const superadminController = require('../controllers/superadminController');
const superadminAnalyticsController = require('../controllers/superadminAnalyticsController');
const { auth, authorize } = require('../middleware/auth');

// Apply superadmin authorization to all routes
router.use(auth, authorize(['superadmin']));

// Shop management
router.post('/shops', superadminController.createShop);
router.get('/shops', superadminController.getAllShops);
router.get('/shops/:shopId', superadminController.getShopDetails);
router.put('/shops/:shopId/features', superadminController.updateShopFeatures);
router.put('/shops/:shopId/subscription/activate', superadminController.activateSubscription);
router.put('/shops/:shopId/subscription/deactivate', superadminController.deactivateSubscription);
router.delete('/shops/:shopId/deactivate', superadminController.deactivateShop);
router.delete('/shops/:shopId', superadminController.deleteShop);

// User management
router.get('/users', superadminController.getAllUsers);
router.post('/users/assign', superadminController.assignUserToShop);
router.put('/users/:userId/deactivate', superadminController.deactivateUser);
router.put('/users/:userId/activate', superadminController.activateUser);

// Analytics & Activity Tracking
router.get('/analytics', superadminAnalyticsController.getSystemAnalytics);
router.post('/activity', superadminAnalyticsController.logActivity);
router.get('/activity-report', superadminAnalyticsController.getActivityReport);

module.exports = router;

