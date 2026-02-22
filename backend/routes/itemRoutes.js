const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');
const { authenticate, authorize } = require('../middleware/auth');

// All items routes require authentication
router.use(authenticate);

// ============ ITEM CRUD ============
router.post('/add', authorize(['shopkeeper', 'admin']), itemController.addItem);
router.get('/list', itemController.getItems);
router.get('/:id', itemController.getItem);
router.put('/:id', authorize(['shopkeeper', 'admin']), itemController.updateItem);
router.delete('/:id', authorize(['shopkeeper', 'admin']), itemController.deleteItem);

// ============ STOCK MANAGEMENT ============
router.post('/:id/stock', authorize(['shopkeeper', 'admin']), itemController.updateStock);

// ============ SEARCH ============
router.get('/search/barcode', itemController.searchByBarcode);
router.get('/search/code', itemController.searchByCode);
router.get('/search/low-stock', itemController.getLowStockItems);
router.get('/search/category', itemController.getItemsByCategory);

module.exports = router;
