const mongoose = require('mongoose');

// Base Product Collection - General product type
const productSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Please provide a product name'],
      trim: true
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
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes for performance
productSchema.index({ shop: 1, name: 1 });
productSchema.index({ shop: 1, category: 1 });
productSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Product', productSchema);
