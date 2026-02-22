const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController');
const { authenticate, authorize } = require('../middleware/auth');

// All recipe routes require authentication
router.use(authenticate);

// ============ RECIPE CRUD ============
router.post('/create', authorize(['shopkeeper', 'admin']), recipeController.createRecipe);
router.get('/list', recipeController.getRecipes);
router.get('/:id', recipeController.getRecipe);
router.put('/:id', authorize(['shopkeeper', 'admin']), recipeController.updateRecipe);
router.delete('/:id', authorize(['shopkeeper', 'admin']), recipeController.deleteRecipe);

// ============ RECIPE USAGE ============
router.post('/:recipeId/produce', authorize(['shopkeeper', 'admin']), recipeController.produceProduct);
router.get('/:recipeId/ingredient-check', recipeController.getRecipeWithIngredientCheck);

module.exports = router;
