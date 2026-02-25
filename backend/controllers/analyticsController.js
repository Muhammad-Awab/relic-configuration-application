const Product = require('../models/Product');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const WholesaleProduct = require('../models/WholesaleProduct');
const Transaction = require('../models/Transaction');
const Shop = require('../models/Shop');

// Model mapping for business types
const BUSINESS_TYPE_MAP = {
  product: Product,
  clothing: Clothing,
  recipe: RecipeProduct,
  wholesale: WholesaleProduct
};

const getBusinessModel = (businessType) => BUSINESS_TYPE_MAP[businessType] || Product;

const getModelCollectionName = (Model) => Model.collection.name;

// Get Analytics Dashboard - Optimized with better aggregation
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    // Get shop with lean
    const shopDoc = await Shop.findById(shopId).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    const collectionName = getModelCollectionName(Model);

    // Use Promise.all to parallelize database queries
    const [topProducts, salesByCategory, lowStockProducts, monthlySalesTrend] = await Promise.all([
      // Top sold products with optimized aggregation
      Transaction.aggregate([
        { $match: { shop: shopId } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.itemId',
            totalQty: { $sum: '$items.quantity' },
            totalAmount: {
              $sum: {
                $subtract: [
                  { $multiply: ['$items.sellingPriceAtSale', '$items.quantity'] },
                  { $ifNull: ['$items.discount', 0] }
                ]
              }
            },
            totalProfit: { $sum: { $ifNull: ['$items.profit', 0] } }
          }
        },
        { $sort: { totalQty: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: collectionName,
            localField: '_id',
            foreignField: '_id',
            as: 'item'
          }
        },
        {
          $project: {
            _id: 1,
            totalQty: 1,
            totalAmount: 1,
            totalProfit: 1,
            name: { $arrayElemAt: ['$item.name', 0] }
          }
        }
      ]).maxTimeMS(5000),

      // Sales by category
      (async () => {
        if (shopDoc.businessType === 'clothing') {
          return await Clothing.aggregate([
            { $match: { shop: shopId } },
            { $unwind: { path: '$variants', preserveNullAndEmptyArrays: true } },
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
                totalQuantity: { $sum: { $ifNull: ['$variants.stockQuantity', 0] } }
              }
            },
            { $sort: { count: -1 } }
          ]).maxTimeMS(5000);
        } else if (shopDoc.businessType === 'recipe') {
          return await RecipeProduct.aggregate([
            { $match: { shop: shopId } },
            { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: 0 } } },
            { $sort: { count: -1 } }
          ]).maxTimeMS(5000);
        } else if (shopDoc.businessType === 'wholesale') {
          return await WholesaleProduct.aggregate([
            { $match: { shop: shopId } },
            { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$stockInUnits' } } },
            { $sort: { count: -1 } }
          ]).maxTimeMS(5000);
        } else {
          return await Product.aggregate([
            { $match: { shop: shopId } },
            { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$stockQuantity' } } },
            { $sort: { count: -1 } }
          ]).maxTimeMS(5000);
        }
      })(),

      // Low stock products - optimized
      (async () => {
        if (shopDoc.businessType === 'clothing') {
          const items = await Clothing.find({ shop: shopId }).select('name variants lowStockAlert').lean();
          return items
            .map(item => ({
              ...item,
              currentStock: (item.variants || []).reduce((sum, v) => sum + (v.stockQuantity || 0), 0)
            }))
            .filter(item => item.currentStock <= (item.lowStockAlert || 0));
        } else if (shopDoc.businessType === 'wholesale') {
          return await WholesaleProduct.find({
            shop: shopId,
            $expr: { $lte: ['$stockInUnits', '$lowStockAlert'] }
          }).select('name stockInUnits lowStockAlert').lean();
        } else if (shopDoc.businessType === 'recipe') {
          return [];
        } else {
          return await Product.find({
            shop: shopId,
            $expr: { $lte: ['$stockQuantity', '$lowStockAlert'] }
          }).select('name stockQuantity lowStockAlert').lean();
        }
      })(),

      // Monthly sales trend (last 12 months)
      Transaction.aggregate([
        { $match: { shop: shopId } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' }
            },
            totalSales: { $sum: '$totalAmount' },
            totalProfit: { $sum: '$totalProfit' },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 }
      ]).maxTimeMS(5000)
    ]);

    res.status(200).json({
      topProducts: topProducts || [],
      salesByCategory: salesByCategory || [],
      lowStockProducts: lowStockProducts || [],
      monthlySalesTrend: monthlySalesTrend || []
    });
  } catch (error) {
    console.error('[ANALYTICS] Dashboard error:', error.message);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
};

// Get Sales Trends - Optimized
exports.getSalesTrends = async (req, res) => {
  try {
    const { shop, days = 30 } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const daysInt = Math.min(parseInt(days) || 30, 365); // Cap at 365 days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysInt);

    const trends = await Transaction.aggregate([
      { $match: { shop: shopId, date: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalSales: { $sum: '$totalAmount' },
          totalProfit: { $sum: '$totalProfit' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 365 }
    ]).maxTimeMS(5000);

    res.status(200).json({ trends: trends || [] });
  } catch (error) {
    console.error('[ANALYTICS] Trends error:', error.message);
    res.status(500).json({ message: 'Failed to fetch trends' });
  }
};

// Get Inventory Report - Optimized
exports.getInventoryReport = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const shopDoc = await Shop.findById(shopId).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    
    // Use lean() for faster queries
    const products = await Model.find({ shop: shopId }).lean().limit(1000);

    let totalQuantity = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    // Use switch for cleaner type handling
    const businessType = shopDoc.businessType;
    
    if (businessType === 'clothing') {
      products.forEach((item) => {
        const stock = (item.variants || []).reduce(
          (sum, variant) => sum + (variant.stockQuantity || 0),
          0
        );
        totalQuantity += stock;
        const alert = item.lowStockAlert || 0;
        if (stock <= alert) lowStockCount++;
        if (stock === 0) outOfStockCount++;
      });
    } else if (businessType === 'wholesale') {
      products.forEach((item) => {
        const stock = item.stockInUnits || 0;
        totalQuantity += stock;
        const alert = item.lowStockAlert || 0;
        if (stock <= alert) lowStockCount++;
        if (stock === 0) outOfStockCount++;
      });
    } else {
      // Product and Recipe types
      products.forEach((item) => {
        const stock = item.stockQuantity || 0;
        totalQuantity += stock;
        const alert = item.lowStockAlert || 0;
        if (stock <= alert) lowStockCount++;
        if (stock === 0) outOfStockCount++;
      });
    }

    const totalProducts = products.length;

    res.status(200).json({
      totalProducts,
      totalQuantity: Math.round(totalQuantity * 100) / 100,
      lowStockCount,
      outOfStockCount,
      products: products.slice(0, 50) // Limit response size
    });
  } catch (error) {
    console.error('[ANALYTICS] Inventory report error:', error.message);
    res.status(500).json({ message: 'Failed to fetch inventory report' });
  }
};

// Get Payment Method Report
exports.getPaymentMethodReport = async (req, res) => {
  try {
    const { shop, startDate, endDate } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    let filter = { shop: shopId };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const report = await Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$paymentMethod',
          totalAmount: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({ report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
