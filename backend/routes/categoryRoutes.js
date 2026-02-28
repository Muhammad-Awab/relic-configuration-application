const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { auth, authorize } = require('../middleware/auth');

// Get all categories
router.get('/', auth, categoryController.getCategories);

// Add category (Admin only)
router.post('/', auth, authorize('admin'), categoryController.addCategory);

// Update category (Admin only)
router.put('/:id', auth, authorize('admin'), categoryController.updateCategory);

// Delete category (Admin only)
router.delete('/:id', auth, authorize('admin'), categoryController.deleteCategory);

module.exports = router;
