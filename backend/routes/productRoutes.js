const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { auth, authorize, checkShopAccess } = require('../middleware/auth');

// Add product (Admin only)
router.post('/', auth, authorize('admin'), productController.addProduct);

// Get all products
router.get('/', auth, productController.getAllProducts);

// Get single product with variants
router.get('/:id', auth, productController.getProduct);

// Update product (Admin only)
router.put('/:id', auth, authorize('admin'), productController.updateProduct);

// Delete product (Admin only)
router.delete('/:id', auth, authorize('admin'), productController.deleteProduct);

// ============ VARIANT OPERATIONS ============

// Add product variant (Admin only)
router.post('/:productId/variants', auth, authorize('admin'), productController.addVariant);

// Get all variants for a product
router.get('/:productId/variants', auth, productController.getVariants);

// Get single variant
router.get('/:productId/variants/:variantId', auth, productController.getVariant);

// Update variant (Admin only)
router.put('/:productId/variants/:variantId', auth, authorize('admin'), productController.updateVariant);

// Update variant stock (Shopkeeper/Admin)
router.patch('/:productId/variants/:variantId/stock', auth, authorize('shopkeeper', 'admin'), productController.updateVariantStock);

// ============ SEARCH OPERATIONS ============

// Search by barcode
router.get('/search/barcode/:barcode', auth, productController.searchByBarcode);

// Search by internal code
router.get('/search/code/:code', auth, productController.searchByCode);

module.exports = router;
