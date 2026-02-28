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
      console.error('[ANALYTICS] Dashboard: Shop parameter missing');
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    // Get shop with lean
    const shopDoc = await Shop.findById(shopId).lean();
    if (!shopDoc) {
      console.error('[ANALYTICS] Dashboard: Shop not found:', shop);
      return res.status(404).json({ message: 'Shop not found' });
    }

    console.log(`[ANALYTICS] Dashboard: Fetching data for shop ${shopId} (${shopDoc.businessType})`);

    const Model = getBusinessModel(shopDoc.businessType);
    const collectionName = getModelCollectionName(Model);

    // Use Promise.allSettled to handle individual failures gracefully
    const [topProductsRes, salesByCategoryRes, lowStockProductsRes, monthlySalesTrendRes] = await Promise.allSettled([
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
            name: { 
              $ifNull: [
                { $arrayElemAt: ['$item.name', 0] }, 
                { $concat: ['Product ID: ', { $toString: '$_id' }] }
              ] 
            }
          }
        }
      ]).maxTimeMS(10000),

      // Sales by category
      (async () => {
        try {
          if (shopDoc.businessType === 'clothing') {
            const results = await Clothing.aggregate([
              { $match: { shop: shopId } },
              { $unwind: { path: '$variants', preserveNullAndEmptyArrays: true } },
              {
                $group: {
                  _id: { $ifNull: ['$category', 'Uncategorized'] },
                  count: { $sum: 1 },
                  totalQuantity: { $sum: { $ifNull: ['$variants.stockQuantity', 0] } }
                }
              },
              { $sort: { count: -1 } }
            ]).maxTimeMS(10000);
            return results;
          } else if (shopDoc.businessType === 'recipe') {
            const results = await RecipeProduct.aggregate([
              { $match: { shop: shopId } },
              { 
                $group: { 
                  _id: { $ifNull: ['$category', 'Uncategorized'] }, 
                  count: { $sum: 1 }, 
                  totalQuantity: { $sum: 0 } 
                } 
              },
              { $sort: { count: -1 } }
            ]).maxTimeMS(10000);
            return results;
          } else if (shopDoc.businessType === 'wholesale') {
            const results = await WholesaleProduct.aggregate([
              { $match: { shop: shopId } },
              { 
                $group: { 
                  _id: { $ifNull: ['$category', 'Uncategorized'] }, 
                  count: { $sum: 1 }, 
                  totalQuantity: { $sum: '$stockInUnits' } 
                } 
              },
              { $sort: { count: -1 } }
            ]).maxTimeMS(10000);
            return results;
          } else {
            const results = await Product.aggregate([
              { $match: { shop: shopId } },
              { 
                $group: { 
                  _id: { $ifNull: ['$category', 'Uncategorized'] }, 
                  count: { $sum: 1 }, 
                  totalQuantity: { $sum: '$stockQuantity' } 
                } 
              },
              { $sort: { count: -1 } }
            ]).maxTimeMS(10000);
            return results;
          }
        } catch (error) {
          console.error('[ANALYTICS] Sales by category error:', error.message);
          return [];
        }
      })(),

      // Low stock products - optimized
      (async () => {
        try {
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
        } catch (error) {
          console.error('[ANALYTICS] Low stock products error:', error.message);
          return [];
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
      ]).maxTimeMS(10000)
    ]);

    // Extract results with proper error handling
    const topProducts = topProductsRes.status === 'fulfilled' ? topProductsRes.value : [];
    const salesByCategory = salesByCategoryRes.status === 'fulfilled' ? salesByCategoryRes.value : [];
    const lowStockProducts = lowStockProductsRes.status === 'fulfilled' ? lowStockProductsRes.value : [];
    const monthlySalesTrend = monthlySalesTrendRes.status === 'fulfilled' ? monthlySalesTrendRes.value : [];

    // Log any failures
    if (topProductsRes.status === 'rejected') {
      console.error('[ANALYTICS] Top products query failed:', topProductsRes.reason?.message);
    }
    if (salesByCategoryRes.status === 'rejected') {
      console.error('[ANALYTICS] Sales by category query failed:', salesByCategoryRes.reason?.message);
    }
    if (lowStockProductsRes.status === 'rejected') {
      console.error('[ANALYTICS] Low stock products query failed:', lowStockProductsRes.reason?.message);
    }
    if (monthlySalesTrendRes.status === 'rejected') {
      console.error('[ANALYTICS] Monthly sales trend query failed:', monthlySalesTrendRes.reason?.message);
    }

    console.log(`[ANALYTICS] Dashboard results: topProducts=${topProducts.length}, categories=${salesByCategory.length}, lowStock=${lowStockProducts.length}, trends=${monthlySalesTrend.length}`);

    res.status(200).json({
      topProducts: topProducts || [],
      salesByCategory: salesByCategory || [],
      lowStockProducts: lowStockProducts || [],
      monthlySalesTrend: monthlySalesTrend || []
    });
  } catch (error) {
    console.error('[ANALYTICS] Dashboard error:', error.message, error.stack);
    res.status(500).json({ message: 'Failed to fetch analytics', error: error.message });
  }
};

// Get Sales Trends - Optimized
exports.getSalesTrends = async (req, res) => {
  try {
    const { shop, days = 30 } = req.query;

    if (!shop) {
      console.error('[ANALYTICS] Trends: Shop parameter missing');
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const daysInt = Math.min(parseInt(days) || 30, 365); // Cap at 365 days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysInt);

    console.log(`[ANALYTICS] Trends: Fetching ${daysInt} days of data for shop ${shopId}`);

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
    ]).maxTimeMS(10000);

    console.log(`[ANALYTICS] Trends: Found ${trends.length} days with data`);

    res.status(200).json({ trends: trends || [] });
  } catch (error) {
    console.error('[ANALYTICS] Trends error:', error.message, error.stack);
    res.status(500).json({ message: 'Failed to fetch trends', error: error.message });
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
