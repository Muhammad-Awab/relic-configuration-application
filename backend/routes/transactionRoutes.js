const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { auth, authorize } = require('../middleware/auth');

// Record sale
router.post('/sale', auth, authorize(['shopkeeper', 'admin']), transactionController.recordSale);

// Get transactions
router.get('/', auth, transactionController.getTransactions);

// Get profit data (Admin and Shopkeeper)
router.get('/profit/today', auth, authorize(['admin', 'shopkeeper']), transactionController.getTodayProfit);
router.get('/profit/monthly', auth, authorize(['admin', 'shopkeeper']), transactionController.getMonthlyProfit);
router.get('/profit/total', auth, authorize(['admin', 'shopkeeper']), transactionController.getTotalProfit);

module.exports = router;
