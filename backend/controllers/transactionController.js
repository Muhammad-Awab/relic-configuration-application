const Transaction = require('../models/Transaction');
const ProductVariant = require('../models/ProductVariant');

// Record Sale (with variant-based items)
exports.recordSale = async (req, res) => {
  try {
    const { shop, items, paymentMethod = 'cash', notes } = req.body;

    // Validation
    if (!shop || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Shop and items array (at least 1 item) are required'
      });
    }

    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Validate and process each item
    let totalAmount = 0;
    let totalProfit = 0;
    const processedItems = [];

    for (const item of items) {
      const { variantId, quantity, discount = 0 } = item;

      // Validation
      if (!variantId || !quantity || quantity <= 0) {
        return res.status(400).json({
          message: 'Each item must have variantId and quantity > 0'
        });
      }

      // Get variant
      const variant = await ProductVariant.findById(variantId);
      if (!variant) {
        return res.status(404).json({
          message: `Variant ${variantId} not found`
        });
      }

      // Check stock
      if (variant.stockQuantity < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${variant.company} ${variant.variantName}. Available: ${variant.stockQuantity}`
        });
      }

      // Calculate profit
      const purchasePriceAtSale = variant.purchasePrice;
      const sellingPriceAtSale = variant.sellingPrice;
      const itemProfit = (sellingPriceAtSale - purchasePriceAtSale) * quantity;
      const itemTotal = (sellingPriceAtSale * quantity) - discount;

      // Store prices at time of sale for historical accuracy
      processedItems.push({
        variantId,
        quantity,
        purchasePriceAtSale,
        sellingPriceAtSale,
        discount: discount || 0,
        profit: itemProfit
      });

      totalAmount += itemTotal;
      totalProfit += itemProfit;

      // Update stock
      variant.stockQuantity -= quantity;
      await variant.save();
    }

    // Create transaction
    const transaction = new Transaction({
      shop,
      soldBy: req.user.id,
      items: processedItems,
      totalAmount,
      totalProfit,
      totalDiscount: processedItems.reduce((sum, item) => sum + (item.discount || 0), 0),
      paymentMethod,
      notes
    });

    await transaction.save();

    // Populate for response
    await transaction.populate('items.variantId', 'company variantName barcode');
    await transaction.populate('soldBy', 'name email');

    res.status(201).json({
      message: 'Sale recorded successfully',
      transaction,
      summary: {
        itemCount: processedItems.length,
        totalAmount,
        totalProfit,
        paymentMethod
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Transactions (with date filtering)
exports.getTransactions = async (req, res) => {
  try {
    const { shop, startDate, endDate, soldBy } = req.query;

    let filter = {};
    if (shop) filter.shop = shop;
    if (soldBy) filter.soldBy = soldBy;

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(filter)
      .populate('items.variantId', 'company variantName barcode')
      .populate('soldBy', 'name email')
      .sort({ date: -1 });

    res.status(200).json({ count: transactions.length, transactions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Today's Sales & Profit
exports.getTodayProfit = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop,
      date: { $gte: startOfDay, $lte: endOfDay }
    });

    const totalAmount = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalProfit = transactions.reduce((sum, t) => sum + (t.totalProfit || 0), 0);

    res.status(200).json({
      date: new Date().toDateString(),
      transactionCount: transactions.length,
      totalAmount,
      totalProfit,
      averageTransaction: transactions.length > 0 ? totalAmount / transactions.length : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Monthly Analysis
exports.getMonthlyProfit = async (req, res) => {
  try {
    const { shop, month, year } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const currentDate = new Date();
    const monthValue = month ? parseInt(month) - 1 : currentDate.getMonth();
    const yearValue = year ? parseInt(year) : currentDate.getFullYear();

    const startOfMonth = new Date(yearValue, monthValue, 1);
    const endOfMonth = new Date(yearValue, monthValue + 1, 0, 23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const totalAmount = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalProfit = transactions.reduce((sum, t) => sum + (t.totalProfit || 0), 0);

    res.status(200).json({
      month: startOfMonth.toLocaleString('default', { month: 'long', year: 'numeric' }),
      transactionCount: transactions.length,
      totalAmount,
      totalProfit,
      averageTransaction: transactions.length > 0 ? totalAmount / transactions.length : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Total Profit (All time)
exports.getTotalProfit = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const transactions = await Transaction.find({ shop });

    const totalAmount = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalProfit = transactions.reduce((sum, t) => sum + (t.totalProfit || 0), 0);

    res.status(200).json({
      totalAmount,
      totalProfit,
      transactionCount: transactions.length,
      averageTransaction: transactions.length > 0 ? totalAmount / transactions.length : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Monthly Profit
exports.getMonthlyProfit = async (req, res) => {
  try {
    const { shop, month, year } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const currentDate = new Date();
    const monthValue = month ? parseInt(month) - 1 : currentDate.getMonth();
    const yearValue = year ? parseInt(year) : currentDate.getFullYear();

    const startOfMonth = new Date(yearValue, monthValue, 1);
    const endOfMonth = new Date(yearValue, monthValue + 1, 0, 23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop,
      createdAt: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const totalAmount = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalProfit = transactions.reduce((sum, t) => sum + (t.totalProfit || 0), 0);

    res.status(200).json({
      month: startOfMonth.toLocaleString('default', { month: 'long', year: 'numeric' }),
      transactionCount: transactions.length,
      totalAmount,
      totalProfit,
      averageTransaction: transactions.length > 0 ? totalAmount / transactions.length : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
