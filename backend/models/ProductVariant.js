const mongoose = require('mongoose');

// Product Variant Collection - Handles company, size, price, barcode, stock
const productVariantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
      index: true
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    company: {
      type: String,
      required: [true, 'Company/Brand name is required'],
      trim: true
    },
    variantName: {
      type: String,
      required: [true, 'Variant name (size/flavor/etc) is required'],
      trim: true
    },
    internalCode: {
      type: String,
      required: [true, 'Internal code is required'],
      trim: true
    },
    barcode: {
      type: String,
      trim: true,
      sparse: true
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price must be non-negative']
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price must be non-negative']
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      default: 0,
      min: [0, 'Stock cannot be negative']
    },
    unitType: {
      type: String,
      enum: ['piece', 'kg', 'liter', 'gram', 'ml', 'box', 'dozen'],
      default: 'piece',
      required: true
    },
    boxSize: {
      type: Number,
      min: [1, 'Box size must be at least 1'],
      help: 'e.g., 12 pieces per box'
    },
    lowStockAlert: {
      type: Number,
      required: [true, 'Low stock alert level is required'],
      default: 10,
      min: [0, 'Low stock alert must be non-negative']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes for performance and uniqueness
productVariantSchema.index({ shop: 1, product: 1 });
productVariantSchema.index({ shop: 1, internalCode: 1 }, { unique: true });
productVariantSchema.index({ barcode: 1 }, { sparse: true });
productVariantSchema.index({ shop: 1, isActive: 1 });

// Validate selling price > purchase price
productVariantSchema.pre('save', function(next) {
  if (this.sellingPrice < this.purchasePrice) {
    return next(new Error('Selling price must be greater than or equal to purchase price'));
  }
  next();
});

module.exports = mongoose.model('ProductVariant', productVariantSchema);
