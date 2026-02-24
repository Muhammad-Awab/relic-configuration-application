const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const WholesaleProduct = require('../models/WholesaleProduct');
const Clothing = require('../models/Clothing');
const Shop = require('../models/Shop');
const Transaction = require('../models/Transaction');
const transactionController = require('../controllers/transactionController');
const { auth, authorize } = require('../middleware/auth');

// Sell products (variant-based)
router.post('/sell', auth, authorize('shopkeeper', 'admin'), transactionController.recordSale);

// Search product by barcode
router.get('/search/barcode/:barcode', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { barcode } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!['product', 'wholesale', 'clothing'].includes(shopDoc.businessType)) {
      return res.status(400).json({ message: 'Barcode search not supported for this business type' });
    }

    if (shopDoc.businessType === 'clothing') {
      const product = await Clothing.findOne({
        shop,
        'variants.barcode': barcode
      });

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      const variant = (product.variants || []).find((v) => v.barcode === barcode);
      const totalStock = variant ? variant.stockQuantity || 0 : 0;

      return res.status(200).json({
        product: {
          id: product._id,
          name: product.name,
          sku: variant?.sku || null,
          barcode: variant?.barcode || barcode,
          sellingPrice: variant?.sellingPrice || 0,
          stockQuantity: totalStock,
          lowStockAlert: product.lowStockAlert,
          matchedVariant: variant || null
        }
      });
    }

    const Model = shopDoc.businessType === 'wholesale' ? WholesaleProduct : Product;
    const product = await Model.findOne({ barcode, shop });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const totalStock = shopDoc.businessType === 'wholesale'
      ? product.stockInUnits
      : product.stockQuantity;

    res.status(200).json({
      product: {
        id: product._id,
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        sellingPrice: shopDoc.businessType === 'wholesale'
          ? product.retailPricePerUnit
          : product.sellingPrice,
        stockQuantity: totalStock,
        lowStockAlert: product.lowStockAlert
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search product by internal code
router.get('/search/code/:code', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { code } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!['product', 'wholesale', 'clothing'].includes(shopDoc.businessType)) {
      return res.status(400).json({ message: 'Code search not supported for this business type' });
    }

    if (shopDoc.businessType === 'clothing') {
      const product = await Clothing.findOne({
        shop,
        'variants.sku': code
      });

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      const variant = (product.variants || []).find((v) => v.sku === code);
      const totalStock = variant ? variant.stockQuantity || 0 : 0;

      return res.status(200).json({
        product: {
          id: product._id,
          name: product.name,
          sku: variant?.sku || null,
          barcode: variant?.barcode || null,
          sellingPrice: variant?.sellingPrice || 0,
          stockQuantity: totalStock,
          lowStockAlert: product.lowStockAlert,
          matchedVariant: variant || null
        }
      });
    }

    const Model = shopDoc.businessType === 'wholesale' ? WholesaleProduct : Product;
    const product = await Model.findOne({ sku: code, shop });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const totalStock = shopDoc.businessType === 'wholesale'
      ? product.stockInUnits
      : product.stockQuantity;

    res.status(200).json({
      product: {
        id: product._id,
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        sellingPrice: shopDoc.businessType === 'wholesale'
          ? product.retailPricePerUnit
          : product.sellingPrice,
        stockQuantity: totalStock,
        lowStockAlert: product.lowStockAlert
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get shopkeeper dashboard
router.get('/dashboard/:shopId', auth, authorize('shopkeeper', 'admin'), async (req, res) => {
  try {
    const { shopId } = req.params;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop: shopId,
      soldBy: req.user.id,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ date: -1 });

    const totalAmount = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);

    const recentTransactions = await Transaction.find({
      shop: shopId,
      soldBy: req.user.id
    })
      .populate('items.itemId', 'name sku barcode')
      .sort({ date: -1 })
      .limit(10);

    res.status(200).json({
      todaySales: {
        count: transactions.length,
        totalAmount
      },
      recentTransactions
    });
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
      .populate('items.productId', 'name company barcode')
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
