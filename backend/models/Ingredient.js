const mongoose = require('mongoose');

// Ingredient Model - For recipe-based businesses
const ingredientSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    costPrice: {
      type: Number,
      required: [true, 'Cost price is required'],
      min: [0, 'Cost price must be non-negative']
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      default: 0,
      min: [0, 'Stock cannot be negative']
    },
    unit: {
      type: String,
      enum: ['kg', 'gram', 'liter', 'ml', 'piece', 'spoon', 'cup'],
      required: [true, 'Unit is required']
    },
    
    // For bulk purchases
    bulkQuantity: {
      type: Number,
      help: 'How much to buy in bulk'
    },
    bulkCostPrice: {
      type: Number,
      help: 'Cost per unit when buying in bulk'
    },
    
    // supplier info
    supplier: {
      type: String,
      trim: true
    },
    supplierContact: {
      type: String,
      trim: true
    },
    
    lowStockAlert: {
      type: Number,
      default: 5,
      min: [0, 'Low stock alert must be non-negative']
    },
    
    barcode: {
      type: String,
      sparse: true
    },
    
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
ingredientSchema.index({ shop: 1, name: 1 });
ingredientSchema.index({ shop: 1, category: 1 });
ingredientSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Ingredient', ingredientSchema);
