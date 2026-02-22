const mongoose = require('mongoose');

// Universal Item Model - Flexible for all business types
const itemSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Please provide an item name'],
      trim: true
    },
    type: {
      type: String,
      enum: ['product', 'ingredient', 'service'],
      required: [true, 'Item type is required']
    },
    category: {
      type: String,
      required: [true, 'Please provide a category'],
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    
    // Pricing
    costPrice: {
      type: Number,
      required: [true, 'Cost price is required'],
      min: [0, 'Cost price must be non-negative']
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price must be non-negative']
    },
    
    // Stock fields (ignored for services)
    stockQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative']
    },
    unit: {
      type: String,
      enum: ['piece', 'kg', 'liter', 'gram', 'ml', 'box', 'box-pieces', 'dozen', 'pack'],
      default: 'piece'
    },
    
    // For wholesale/box-based businesses
    boxSize: {
      type: Number,
      help: 'Number of pieces in a box'
    },
    
    // Barcode for scanner
    barcode: {
      type: String,
      sparse: true
    },
    
    // Alerts
    lowStockAlert: {
      type: Number,
      default: 10,
      min: [0, 'Low stock alert must be non-negative']
    },
    
    // Service specific
    duration: {
      type: Number,
      help: 'Duration in minutes for services'
    },
    
    // Company/Brand info
    company: {
      type: String,
      trim: true
    },
    
    // Internal tracking
    internalCode: {
      type: String,
      trim: true
    },
    
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes
itemSchema.index({ shop: 1, name: 1 });
itemSchema.index({ shop: 1, type: 1 });
itemSchema.index({ shop: 1, category: 1 });
itemSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Item', itemSchema);
