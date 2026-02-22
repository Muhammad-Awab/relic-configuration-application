const mongoose = require('mongoose');

// Service Model - For service-based and hybrid businesses
const serviceSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    
    // Service pricing
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price must be non-negative']
    },
    
    // Variants with different pricing
    variants: [
      {
        name: String,
        price: Number,
        duration: Number
      }
    ],
    
    // Duration
    standardDuration: {
      type: Number,
      required: [true, 'Duration is required in minutes'],
      min: [1, 'Duration must be at least 1 minute']
    },
    
    // Parts/Products used in service
    requiredItems: [
      {
        item: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Item'
        },
        quantity: Number,
        unit: String
      }
    ],
    
    // Staff assignment
    assignedStaff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    
    // Planning
    maxConcurrentServices: {
      type: Number,
      default: 1
    },
    
    // Enable/disable
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes
serviceSchema.index({ shop: 1, name: 1 });
serviceSchema.index({ shop: 1, category: 1 });
serviceSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Service', serviceSchema);
