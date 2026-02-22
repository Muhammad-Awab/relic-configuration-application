const Product = require('../models/Product');
const Transaction = require('../models/Transaction');

// Get Analytics Dashboard
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const { shop } = req.query;

    let filter = {};
    if (shop) filter.shop = shop;

    // Most sold products
    const topProducts = await Transaction.aggregate([
      { $match: { ...filter, type: 'sale' } },
      { $group: { _id: '$product', totalQty: { $sum: '$quantity' }, totalAmount: { $sum: '$totalAmount' } } },
      { $sort: { totalQty: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } }
    ]);

    // Sales by category
    const salesByCategory = await Product.aggregate([
      { $match: filter },
      { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } }
    ]);

    // Low stock alerts
    const lowStockProducts = await Product.find({
      ...filter,
      $expr: { $lte: ['$quantity', '$reorderLevel'] }
    });

    // Monthly sales trend (last 12 months)
    const monthlySalesTrend = await Transaction.aggregate([
      { $match: { ...filter, type: 'sale' } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' }
          },
          totalSales: { $sum: '$totalAmount' },
          totalProfit: { $sum: '$profit' },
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

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    let filter = {
      type: 'sale',
      date: { $gte: startDate }
    };

    if (shop) filter.shop = shop;

    const trends = await Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalSales: { $sum: '$totalAmount' },
          totalProfit: { $sum: '$profit' },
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

    let filter = {};
    if (shop) filter.shop = shop;

    const products = await Product.find(filter);

    const totalProducts = products.length;
    const totalQuantity = products.reduce((sum, p) => sum + p.quantity, 0);
    const lowStockCount = products.filter(p => p.quantity <= p.reorderLevel).length;
    const outOfStockCount = products.filter(p => p.quantity === 0).length;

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

    let filter = { type: 'sale' };
    if (shop) filter.shop = shop;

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
