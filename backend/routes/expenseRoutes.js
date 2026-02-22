const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { authenticate, authorize } = require('../middleware/auth');

// All expense routes require authentication
router.use(authenticate);

// ============ EXPENSE CRUD ============
router.post('/record', authorize(['shopkeeper', 'admin']), expenseController.recordExpense);
router.get('/list', expenseController.getExpenses);
router.get('/:id', expenseController.getExpense);
router.put('/:id', authorize(['shopkeeper', 'admin']), expenseController.updateExpense);
router.delete('/:id', authorize(['shopkeeper', 'admin']), expenseController.deleteExpense);

// ============ ANALYTICS ============
router.get('/analytics/by-category', expenseController.getExpensesByCategory);
router.get('/analytics/daily-summary', expenseController.getDailyExpenseSummary);
router.get('/analytics/total', expenseController.getTotalExpenses);
router.get('/analytics/by-date', expenseController.getExpensesByDate);

module.exports = router;
