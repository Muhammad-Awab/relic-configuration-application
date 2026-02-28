const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const WholesaleProduct = require('../models/WholesaleProduct');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const Shop = require('../models/Shop');

// Map business type to model and item type
const BUSINESS_TYPE_MAP = {
  product: { Model: Product, itemType: 'Product' },
  wholesale: { Model: WholesaleProduct, itemType: 'WholesaleProduct' },
  clothing: { Model: Clothing, itemType: 'Clothing' },
  recipe: { Model: RecipeProduct, itemType: 'RecipeProduct' }
};

const VALID_PAYMENT_METHODS = ['cash', 'card', 'check', 'transfer', 'easypaisa', 'jazzcash'];

// Record Sale - Optimized
exports.recordSale = async (req, res) => {
  try {
    const { shop, items, paymentMethod = 'cash', notes } = req.body;

    // Input validation
    if (!shop || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Shop ID and items array are required'
      });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        message: `Payment method must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`
      });
    }

    // Get shop with lean query (faster)
    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!BUSINESS_TYPE_MAP[shopDoc.businessType]) {
      return res.status(400).json({
        message: 'Unsupported business type for sales'
      });
    }

    const { Model, itemType } = BUSINESS_TYPE_MAP[shopDoc.businessType];
    const isWholesale = shopDoc.businessType === 'wholesale';
    const isClothing = shopDoc.businessType === 'clothing';
    const isRecipe = shopDoc.businessType === 'recipe';

    let totalAmount = 0;
    let totalProfit = 0;
    const processedItems = [];

    for (const item of items) {
      const { itemId, quantity, discount = 0, variantSku } = item;

      if (!itemId || !quantity || quantity <= 0) {
        return res.status(400).json({
          message: 'Each item must have itemId and quantity > 0'
        });
      }

      const product = await Model.findById(itemId);
      if (!product) {
        return res.status(404).json({ message: `Item ${itemId} not found` });
      }

      let availableStock = null;
      let costPriceAtSale = 0;
      let sellingPriceAtSale = 0;
      let variantDetails = {};

      if (isWholesale) {
        availableStock = product.stockInUnits;
        costPriceAtSale = product.costPricePerUnit;
        sellingPriceAtSale = product.priceForQty(quantity);
      } else if (isClothing) {
        const variant = (product.variants || []).find((v) => v.sku === variantSku);
        if (!variant) {
          return res.status(400).json({
            message: 'Variant SKU is required for clothing sales'
          });
        }
        availableStock = variant.stockQuantity || 0;
        costPriceAtSale = variant.costPrice;
        sellingPriceAtSale = variant.sellingPrice;
        variantDetails = {
          variantSku: variant.sku,
          variantSize: variant.size,
          variantColor: variant.color
        };
      } else if (isRecipe) {
        costPriceAtSale = await product.estimateCost();
        sellingPriceAtSale = product.sellingPrice;
      } else {
        availableStock = product.stockQuantity;
        costPriceAtSale = product.costPrice;
        sellingPriceAtSale = product.sellingPrice;
      }

      if (availableStock !== null && availableStock < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${availableStock}`
        });
      }

      const discountAmount = parseFloat(discount) || 0;
      const itemTotal = parseFloat(((sellingPriceAtSale * quantity) - discountAmount).toFixed(2));
      // Profit = (Revenue - Cost)
      // Revenue = (SellingPrice * Qty) - Discount
      // Cost = CostPrice * Qty
      // Profit = Revenue - Cost = (SellingPrice * Qty - Discount) - (CostPrice * Qty)
      //        = (SellingPrice - CostPrice) * Qty - Discount
      const itemProfit = parseFloat((((sellingPriceAtSale - costPriceAtSale) * quantity) - discountAmount).toFixed(2));

      processedItems.push({
        itemId,
        itemType,
        quantity,
        costPriceAtSale: parseFloat(costPriceAtSale.toFixed(2)),
        sellingPriceAtSale: parseFloat(sellingPriceAtSale.toFixed(2)),
        discount: discountAmount,
        profit: itemProfit,
        ...variantDetails
      });

      totalAmount = parseFloat((totalAmount + itemTotal).toFixed(2));
      totalProfit = parseFloat((totalProfit + itemProfit).toFixed(2));

      if (isWholesale) {
        product.stockInUnits = Math.max(0, product.stockInUnits - quantity);
        await product.save();
      } else if (isClothing) {
        const variantIndex = (product.variants || []).findIndex((v) => v.sku === variantSku);
        if (variantIndex >= 0) {
          product.variants[variantIndex].stockQuantity = Math.max(
            0,
            (product.variants[variantIndex].stockQuantity || 0) - quantity
          );
        }
        await product.save();
      } else if (!isRecipe) {
        product.stockQuantity = Math.max(0, product.stockQuantity - quantity);
        await product.save();
      }
    }

    const totalDiscountAmount = parseFloat(
      processedItems.reduce((sum, item) => sum + (item.discount || 0), 0).toFixed(2)
    );

    const transaction = new Transaction({
      shop,
      soldBy: req.user.id,
      items: processedItems,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      totalProfit: parseFloat(totalProfit.toFixed(2)),
      totalDiscount: totalDiscountAmount,
      paymentMethod,
      notes
    });

    await transaction.save();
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

// Get Transactions (with date filtering and pagination) - Optimized
exports.getTransactions = async (req, res) => {
  try {
    const { shop, startDate, endDate, soldBy, page = 1, limit = 20 } = req.query;

    // Build filter
    const filter = {};
    if (shop) filter.shop = shop;
    if (soldBy) filter.soldBy = soldBy;

    // Date filter
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Execute queries in parallel
    const [transactions, totalCount] = await Promise.all([
      Transaction.find(filter)
        .populate('soldBy', 'name email')
        .select('-__v')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Transaction.countDocuments(filter)
    ]);

    res.status(200).json({
      count: transactions.length,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      transactions
    });
  } catch (error) {
    console.error('[TRANSACTION] Get transactions error:', error.message);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
};

// Get Today's Sales & Profit
exports.getTodayProfit = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      console.error('[TRANSACTION] Today profit: Shop parameter missing');
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    console.log(`[TRANSACTION] Fetching today's profit for shop ${shopId}`);

    const transactions = await Transaction.find({
      shop: shopId,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).lean();

    let totalAmount = 0;
    let totalProfit = 0;

    // Calculate from transactions, with fallback to recalculate from items
    for (const transaction of transactions) {
      let txnAmount = transaction.totalAmount || 0;
      let txnProfit = transaction.totalProfit || 0;

      // If totalAmount is 0 or missing, recalculate from items
      if (!txnAmount && transaction.items && transaction.items.length > 0) {
        txnAmount = transaction.items.reduce((sum, item) => {
          return sum + (((item.sellingPriceAtSale || 0) * (item.quantity || 0)) - (item.discount || 0));
        }, 0);
      }

      // If totalProfit is 0 or missing, recalculate from items
      if (txnProfit === 0 && transaction.items && transaction.items.length > 0) {
        txnProfit = transaction.items.reduce((sum, item) => {
          return sum + (((((item.sellingPriceAtSale || 0) - (item.costPriceAtSale || 0)) * (item.quantity || 0)) - (item.discount || 0)));
        }, 0);
      }

      totalAmount += txnAmount;
      totalProfit += txnProfit;
    }

    totalAmount = parseFloat(totalAmount.toFixed(2));
    totalProfit = parseFloat(totalProfit.toFixed(2));

    console.log(`[TRANSACTION] Today result: transactions=${transactions.length}, amount=${totalAmount}, profit=${totalProfit}`);

    res.status(200).json({
      date: new Date().toDateString(),
      transactionCount: transactions.length,
      totalAmount,
      totalProfit,
      averageTransaction: transactions.length > 0 ? parseFloat((totalAmount / transactions.length).toFixed(2)) : 0
    });
  } catch (error) {
    console.error('[TRANSACTION] Today profit error:', error.message, error.stack);
    res.status(500).json({ message: error.message });
  }
};

// Get Monthly Analysis
exports.getMonthlyProfit = async (req, res) => {
  try {
    const { shop, month, year } = req.query;

    if (!shop) {
      console.error('[TRANSACTION] Monthly profit: Shop parameter missing');
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const currentDate = new Date();
    const monthValue = month ? parseInt(month) - 1 : currentDate.getMonth();
    const yearValue = year ? parseInt(year) : currentDate.getFullYear();

    const startOfMonth = new Date(yearValue, monthValue, 1);
    const endOfMonth = new Date(yearValue, monthValue + 1, 0, 23, 59, 59, 999);

    console.log(`[TRANSACTION] Fetching monthly profit for shop ${shopId}, period: ${startOfMonth.toDateString()} to ${endOfMonth.toDateString()}`);

    const transactions = await Transaction.find({
      shop: shopId,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    }).lean();

    let totalAmount = 0;
    let totalProfit = 0;

    // Calculate from transactions, with fallback to recalculate from items
    for (const transaction of transactions) {
      let txnAmount = transaction.totalAmount || 0;
      let txnProfit = transaction.totalProfit || 0;

      // If totalAmount is 0 or missing, recalculate from items
      if (!txnAmount && transaction.items && transaction.items.length > 0) {
        txnAmount = transaction.items.reduce((sum, item) => {
          return sum + (((item.sellingPriceAtSale || 0) * (item.quantity || 0)) - (item.discount || 0));
        }, 0);
      }

      // If totalProfit is 0 or missing, recalculate from items
      if (txnProfit === 0 && transaction.items && transaction.items.length > 0) {
        txnProfit = transaction.items.reduce((sum, item) => {
          return sum + (((((item.sellingPriceAtSale || 0) - (item.costPriceAtSale || 0)) * (item.quantity || 0)) - (item.discount || 0)));
        }, 0);
      }

      totalAmount += txnAmount;
      totalProfit += txnProfit;
    }

    totalAmount = parseFloat(totalAmount.toFixed(2));
    totalProfit = parseFloat(totalProfit.toFixed(2));

    console.log(`[TRANSACTION] Monthly result: transactions=${transactions.length}, amount=${totalAmount}, profit=${totalProfit}`);

    res.status(200).json({
      month: startOfMonth.toLocaleString('default', { month: 'long', year: 'numeric' }),
      transactionCount: transactions.length,
      totalAmount,
      totalProfit,
      averageTransaction: transactions.length > 0 ? parseFloat((totalAmount / transactions.length).toFixed(2)) : 0
    });
  } catch (error) {
    console.error('[TRANSACTION] Monthly profit error:', error.message, error.stack);
    res.status(500).json({ message: error.message });
  }
};

// Get Total Profit (All time)
exports.getTotalProfit = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      console.error('[TRANSACTION] Total profit: Shop parameter missing');
      return res.status(400).json({ message: 'Shop is required' });
    }

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    console.log(`[TRANSACTION] Fetching total profit for shop ${shopId}`);

    const transactions = await Transaction.find({ shop: shopId }).lean();

    let totalAmount = 0;
    let totalProfit = 0;

    // Calculate from transactions, with fallback to recalculate from items if totalAmount is 0
    for (const transaction of transactions) {
      let txnAmount = transaction.totalAmount || 0;
      let txnProfit = transaction.totalProfit || 0;

      // If totalAmount is 0 or missing, recalculate from items
      if (!txnAmount && transaction.items && transaction.items.length > 0) {
        txnAmount = transaction.items.reduce((sum, item) => {
          return sum + (((item.sellingPriceAtSale || 0) * (item.quantity || 0)) - (item.discount || 0));
        }, 0);
      }

      // If totalProfit is 0 or missing, recalculate from items
      if (txnProfit === 0 && transaction.items && transaction.items.length > 0) {
        txnProfit = transaction.items.reduce((sum, item) => {
          return sum + (((((item.sellingPriceAtSale || 0) - (item.costPriceAtSale || 0)) * (item.quantity || 0)) - (item.discount || 0)));
        }, 0);
      }

      totalAmount += txnAmount;
      totalProfit += txnProfit;
    }

    totalAmount = parseFloat(totalAmount.toFixed(2));
    totalProfit = parseFloat(totalProfit.toFixed(2));

    console.log(`[TRANSACTION] Total result: transactions=${transactions.length}, amount=${totalAmount}, profit=${totalProfit}`);

    res.status(200).json({
      totalAmount,
      totalProfit,
      transactionCount: transactions.length,
      averageTransaction: transactions.length > 0 ? parseFloat((totalAmount / transactions.length).toFixed(2)) : 0
    });
  } catch (error) {
    console.error('[TRANSACTION] Total profit error:', error.message, error.stack);
    res.status(500).json({ message: error.message });
  }
};

