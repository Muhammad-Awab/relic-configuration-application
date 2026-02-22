const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { auth, authorize } = require('../middleware/auth');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected routes
router.get('/me', auth, authController.getCurrentUser);
router.post('/logout', auth, authController.logout);

// ============ SHOP MANAGEMENT WITH BUSINESS TYPE ============

// Superadmin creates a shop with business type
router.post('/shop/create-with-type', auth, authorize(['superadmin']), authController.createShopWithBusinessType);

// Update shop business type (Superadmin only)
router.put('/shop/:shopId/business-type', auth, authorize(['superadmin']), authController.updateShopBusinessType);

// Update shop features (Superadmin only)
router.put('/shop/:shopId/features', auth, authorize(['superadmin']), authController.updateShopFeatures);

// Get shop configuration (any authenticated user)
router.get('/shop/config', auth, authController.getShopConfiguration);

module.exports = router;
