const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const WholesaleProduct = require('../models/WholesaleProduct');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const Shop = require('../models/Shop');

// Record Sale
exports.recordSale = async (req, res) => {
  try {
    const { shop, items, paymentMethod = 'cash', notes } = req.body;

    if (!shop || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Shop and items array (at least 1 item) are required'
      });
    }

    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!['product', 'wholesale', 'clothing', 'recipe'].includes(shopDoc.businessType)) {
      return res.status(400).json({
        message: 'Sales are only supported for product, clothing, recipe, and wholesale businesses'
      });
    }

    const isWholesale = shopDoc.businessType === 'wholesale';
    const isClothing = shopDoc.businessType === 'clothing';
    const isRecipe = shopDoc.businessType === 'recipe';

    let Model = Product;
    let itemType = 'Product';

    if (isWholesale) {
      Model = WholesaleProduct;
      itemType = 'WholesaleProduct';
    } else if (isClothing) {
      Model = Clothing;
      itemType = 'Clothing';
    } else if (isRecipe) {
      Model = RecipeProduct;
      itemType = 'RecipeProduct';
    }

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
      .populate('soldBy', 'name email')
      .populate('items.itemId', 'name sku barcode')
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

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop: shopId,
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

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const currentDate = new Date();
    const monthValue = month ? parseInt(month) - 1 : currentDate.getMonth();
    const yearValue = year ? parseInt(year) : currentDate.getFullYear();

    const startOfMonth = new Date(yearValue, monthValue, 1);
    const endOfMonth = new Date(yearValue, monthValue + 1, 0, 23, 59, 59, 999);

    const transactions = await Transaction.find({
      shop: shopId,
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

    const mongoose = require('mongoose');
    const shopId = mongoose.Types.ObjectId.isValid(shop) ? new mongoose.Types.ObjectId(shop) : shop;

    const transactions = await Transaction.find({ shop: shopId });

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

