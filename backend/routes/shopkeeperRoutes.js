const express = require('express');
const router = express.Router();
const ProductVariant = require('../models/ProductVariant');
const Transaction = require('../models/Transaction');
const transactionController = require('../controllers/transactionController');
const { auth, authorize } = require('../middleware/auth');

// Sell products (variant-based)
router.post('/sell', auth, authorize('shopkeeper', 'admin'), transactionController.recordSale);

// Search variant by barcode
router.get('/search/barcode/:barcode', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { barcode } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const variant = await ProductVariant.findOne({
      barcode,
      shop,
      isActive: true
    }).populate('product', 'name category');

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({
      variant: {
        id: variant._id,
        product: variant.product.name,
        company: variant.company,
        variantName: variant.variantName,
        internalCode: variant.internalCode,
        barcode: variant.barcode,
        sellingPrice: variant.sellingPrice,
        stockQuantity: variant.stockQuantity,
        lowStockAlert: variant.lowStockAlert
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search variant by internal code
router.get('/search/code/:code', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { code } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const variant = await ProductVariant.findOne({
      internalCode: code,
      shop,
      isActive: true
    }).populate('product', 'name category');

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({
      variant: {
        id: variant._id,
        product: variant.product.name,
        company: variant.company,
        variantName: variant.variantName,
        internalCode: variant.internalCode,
        barcode: variant.barcode,
        sellingPrice: variant.sellingPrice,
        stockQuantity: variant.stockQuantity,
        lowStockAlert: variant.lowStockAlert
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get shopkeeper dashboard
router.get('/dashboard/:shopId', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const transactionController = require('../controllers/transactionController');
    
    const { shopId } = req.params;

    // Get today's profit using the transaction controller
    req.query.shop = shopId;
    await transactionController.getTodayProfit(req, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get recent transactions
router.get('/transactions', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const transactions = await Transaction.find({ shop, soldBy: req.user.id })
      .populate('items.variantId', 'company variantName barcode')
      .sort({ date: -1 })
      .limit(20);

    res.status(200).json({
      count: transactions.length,
      transactions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
