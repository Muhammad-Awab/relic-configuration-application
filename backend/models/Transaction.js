const mongoose = require('mongoose');

// Sales Item in transaction - product, wholesale, clothing, recipe
const saleItemSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'items.itemType',
    required: [true, 'Item is required']
  },
  itemType: {
    type: String,
    enum: ['Product', 'WholesaleProduct', 'Clothing', 'RecipeProduct'],
    required: [true, 'Item type is required']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  costPriceAtSale: {///
    type: Number,
    required: [true, 'Cost price at sale is required'],
    min: [0, 'Cost price cannot be negative']
  },
  sellingPriceAtSale: {
    type: Number,
    required: [true, 'Selling price at sale is required'],
    min: [0, 'Selling price cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative']
  },
  profit: {
    type: Number,
    default: 0
  },
  variantSku: {
    type: String,
    default: null
  },
  variantSize: {
    type: String,
    default: null
  },
  variantColor: {
    type: String,
    default: null
  },
  // reserved for future extensions
});

const transactionSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    soldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Shopkeeper is required']
    },
    items: [saleItemSchema],
    
    // Total calculation
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative']
    },
    totalProfit: {
      type: Number,
      default: 0
    },
    totalDiscount: {
      type: Number,
      default: 0,
      min: [0, 'Total discount cannot be negative']
    },
    
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'check', 'transfer', 'easypaisa', 'jazzcash'],
      default: 'cash'
    },
    notes: {
      type: String,
      trim: true
    },
    date: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

// Indexes for performance
transactionSchema.index({ shop: 1, date: -1 });
transactionSchema.index({ soldBy: 1, date: -1 });
transactionSchema.index({ shop: 1, soldBy: 1, date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
