const express = require('express');
const router = express.Router();
const ingredientController = require('../controllers/ingredientController');
const { authenticate, authorize } = require('../middleware/auth');

// All ingredient routes require authentication
router.use(authenticate);

// ============ INGREDIENT CRUD ============
router.post('/add', authorize(['shopkeeper', 'admin']), ingredientController.addIngredient);
router.get('/list', ingredientController.getIngredients);
router.get('/:id', ingredientController.getIngredient);
router.put('/:id', authorize(['shopkeeper', 'admin']), ingredientController.updateIngredient);
router.delete('/:id', authorize(['shopkeeper', 'admin']), ingredientController.deleteIngredient);

// ============ STOCK MANAGEMENT ============
router.post('/:id/stock', authorize(['shopkeeper', 'admin']), ingredientController.updateStock);

// ============ SEARCH ============
router.get('/search/low-stock', ingredientController.getLowStockIngredients);
router.get('/search/barcode', ingredientController.searchByBarcode);

module.exports = router;
