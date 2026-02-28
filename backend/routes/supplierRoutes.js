const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { auth, authorize } = require('../middleware/auth');

// Get all suppliers
router.get('/', auth, supplierController.getSuppliers);

// Add supplier (Admin only)
router.post('/', auth, authorize('admin'), supplierController.addSupplier);

// Update supplier (Admin only)
router.put('/:id', auth, authorize('admin'), supplierController.updateSupplier);

// Delete supplier (Admin only)
router.delete('/:id', auth, authorize('admin'), supplierController.deleteSupplier);

module.exports = router;
