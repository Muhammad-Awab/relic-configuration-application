const Product = require('../models/Product');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const WholesaleProduct = require('../models/WholesaleProduct');
const Transaction = require('../models/Transaction');
const Shop = require('../models/Shop');

const getBusinessModel = (businessType) => {
  switch (businessType) {
    case 'product':
      return Product;
    case 'clothing':
      return Clothing;
    case 'recipe':
      return RecipeProduct;
    case 'wholesale':
      return WholesaleProduct;
    default:
      return Product;
  }
};

const getModelCollectionName = (Model) => Model.collection.name;

// Get Analytics Dashboard
exports.getDashboardAnalytics = async (req, res) => {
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

    const filter = { shop: shopId };

    // Most sold products — extended to all business types
    let topProducts = [];
    const Model = getBusinessModel(shopDoc.businessType);
    const collectionName = getModelCollectionName(Model);
    topProducts = await Transaction.aggregate([
      { $match: { shop: shopId } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.itemId',
          totalQty: { $sum: '$items.quantity' },
          // Revenue per item = (sellingPrice × qty) − discount
          totalAmount: {
            $sum: {
              $subtract: [
                { $multiply: ['$items.sellingPriceAtSale', '$items.quantity'] },
                { $ifNull: ['$items.discount', 0] }
              ]
            }
          },
          // Use pre-computed profit stored on each item
          totalProfit: { $sum: { $ifNull: ['$items.profit', 0] } }
        }
      },
      { $sort: { totalQty: -1 } },
      { $limit: 10 },
      { $lookup: { from: collectionName, localField: '_id', foreignField: '_id', as: 'item' } },
      {
        $project: {
          totalQty: 1,
          totalAmount: 1,
          totalProfit: 1,
          name: { $arrayElemAt: ['$item.name', 0] }
        }
      }
    ]);


    // Sales by category
    let salesByCategory = [];
    if (shopDoc.businessType === 'clothing') {
      salesByCategory = await Clothing.aggregate([
        { $match: filter },
        { $unwind: { path: '$variants', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            totalQuantity: { $sum: { $ifNull: ['$variants.stockQuantity', 0] } }
          }
        }
      ]);
    } else if (shopDoc.businessType === 'recipe') {
      salesByCategory = await RecipeProduct.aggregate([
        { $match: filter },
        { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: 0 } } }
      ]);
    } else if (shopDoc.businessType === 'wholesale') {
      salesByCategory = await WholesaleProduct.aggregate([
        { $match: filter },
        { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$stockInUnits' } } }
      ]);
    } else {
      salesByCategory = await Product.aggregate([
        { $match: filter },
        { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$stockQuantity' } } }
      ]);
    }

    // Low stock alerts
    let lowStockProducts = [];
    if (shopDoc.businessType === 'clothing') {
      const clothingItems = await Clothing.find(filter).lean();
      lowStockProducts = clothingItems
        .map((item) => ({
          ...item,
          currentStock: (item.variants || []).reduce(
            (sum, variant) => sum + (variant.stockQuantity || 0),
            0
          )
        }))
        .filter((item) => item.currentStock <= (item.lowStockAlert || 0));
    } else if (shopDoc.businessType === 'wholesale') {
      lowStockProducts = await WholesaleProduct.find({
        ...filter,
        $expr: { $lte: ['$stockInUnits', '$lowStockAlert'] }
      }).lean();
      lowStockProducts = lowStockProducts.map((item) => ({
        ...item,
        currentStock: item.stockInUnits
      }));
    } else if (shopDoc.businessType === 'product') {
      lowStockProducts = await Product.find({
        ...filter,
        $expr: { $lte: ['$stockQuantity', '$lowStockAlert'] }
      }).lean();
      lowStockProducts = lowStockProducts.map((item) => ({
        ...item,
        currentStock: item.stockQuantity
      }));
    }

    // Monthly sales trend (last 12 months)
    const monthlySalesTrend = await Transaction.aggregate([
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
    ]);

    res.status(200).json({
      topProducts,
      salesByCategory,
      lowStockProducts,
      monthlySalesTrend
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Sales Trends
exports.getSalesTrends = async (req, res) => {
  try {
    const { shop, days = 30 } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    let filter = {
      shop: shopId,
      date: { $gte: startDate }
    };

    const trends = await Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalSales: { $sum: '$totalAmount' },
          totalProfit: { $sum: '$totalProfit' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({ trends });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Inventory Report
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
    const products = await Model.find({ shop: shopId });

    let totalQuantity = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    if (shopDoc.businessType === 'clothing') {
      products.forEach((item) => {
        const stock = (item.variants || []).reduce(
          (sum, variant) => sum + (variant.stockQuantity || 0),
          0
        );
        totalQuantity += stock;
        if (stock <= (item.lowStockAlert || 0)) lowStockCount += 1;
        if (stock === 0) outOfStockCount += 1;
      });
    } else if (shopDoc.businessType === 'wholesale') {
      products.forEach((item) => {
        totalQuantity += item.stockInUnits || 0;
        if ((item.stockInUnits || 0) <= (item.lowStockAlert || 0)) lowStockCount += 1;
        if ((item.stockInUnits || 0) === 0) outOfStockCount += 1;
      });
    } else if (shopDoc.businessType === 'product') {
      products.forEach((item) => {
        totalQuantity += item.stockQuantity || 0;
        if ((item.stockQuantity || 0) <= (item.lowStockAlert || 0)) lowStockCount += 1;
        if ((item.stockQuantity || 0) === 0) outOfStockCount += 1;
      });
    }

    const totalProducts = products.length;

    res.status(200).json({
      totalProducts,
      totalQuantity,
      lowStockCount,
      outOfStockCount,
      products
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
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
