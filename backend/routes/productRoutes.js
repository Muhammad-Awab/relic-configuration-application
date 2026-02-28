const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { auth, authorize, checkShopAccess } = require('../middleware/auth');

// Add product (Admin only)
router.post('/', auth, authorize('admin'), productController.addProduct);

// Get all products
router.get('/', auth, productController.getAllProducts);

// ============ SEARCH OPERATIONS ============

// Search by barcode
router.get('/search/barcode', auth, productController.searchByBarcode);

// Search by SKU/code
router.get('/search/code', auth, productController.searchByCode);

// Search by name
router.get('/search/name', auth, productController.searchByName);

// Search by Product ID or Variant ID
router.get('/search/id', auth, productController.searchById);

// Get single product
router.get('/:id', auth, productController.getProduct);

// Update product (Admin only)
router.put('/:id', auth, authorize('admin'), productController.updateProduct);

// Delete product (Admin only)
router.delete('/:id', auth, authorize('admin'), productController.deleteProduct);

module.exports = router;
