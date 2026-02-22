const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { auth, authorize } = require('../middleware/auth');

// Apply admin authorization to all routes
router.use(auth, authorize('admin'));

// Shopkeeper management
router.post('/shopkeepers', adminController.createShopkeeper);
router.get('/shopkeepers', adminController.getShopkeepers);
router.put('/shopkeepers/:shopkeeperId/deactivate', adminController.deactivateShopkeeper);
router.put('/shopkeepers/:shopkeeperId/activate', adminController.activateShopkeeper);

// Shop details
router.get('/shop', adminController.getShopDetails);

module.exports = router;
