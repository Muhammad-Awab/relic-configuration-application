const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { authenticate, authorize } = require('../middleware/auth');

// All service routes require authentication
router.use(authenticate);

// ============ SERVICE CRUD ============
router.post('/create', authorize(['shopkeeper', 'admin']), serviceController.createService);
router.get('/list', serviceController.getServices);
router.get('/:id', serviceController.getService);
router.put('/:id', authorize(['shopkeeper', 'admin']), serviceController.updateService);
router.delete('/:id', authorize(['shopkeeper', 'admin']), serviceController.deleteService);

// ============ SERVICE VARIANTS ============
router.post('/:id/variant', authorize(['shopkeeper', 'admin']), serviceController.addVariant);
router.delete('/:id/variant/:variantIndex', authorize(['shopkeeper', 'admin']), serviceController.removeVariant);

// ============ STAFF ASSIGNMENT ============
router.post('/:id/staff', authorize(['shopkeeper', 'admin']), serviceController.addStaff);
router.delete('/:id/staff', authorize(['shopkeeper', 'admin']), serviceController.removeStaff);

// ============ SERVICE REQUIREMENTS ============
router.post('/:id/required-item', authorize(['shopkeeper', 'admin']), serviceController.addRequiredItem);
router.delete('/:id/required-item/:itemIndex', authorize(['shopkeeper', 'admin']), serviceController.removeRequiredItem);

// ============ SEARCH ============
router.get('/category/:category', serviceController.getServicesByCategory);

module.exports = router;
