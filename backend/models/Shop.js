const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a shop name'],
      trim: true
    },
    description: String,
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false // Make optional so shop can be created first
    },
    superadmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    location: {
      address: String,
      city: String,
      state: String,
      zipCode: String
    },
    currency: {
      type: String,
      default: 'USD'
    },
    
    // Business Type Selection
    businessType: {
      type: String,
      enum: ['product', 'recipe', 'service', 'hybrid', 'wholesale'],
      required: [true, 'Business type is required']
    },
    
    // Feature Flags - Enable/disable modules based on business type
    enabledFeatures: {
      products: { type: Boolean, default: true },
      ingredients: { type: Boolean, default: false },
      recipes: { type: Boolean, default: false },
      services: { type: Boolean, default: false },
      wholesale: { type: Boolean, default: false },
      qrScanning: { type: Boolean, default: true },
      manualEntry: { type: Boolean, default: true },
      analytics: { type: Boolean, default: true },
      autoSave: { type: Boolean, default: true },
      expenseTracking: { type: Boolean, default: true }
    },
    
    subscription: {
      isActive: { type: Boolean, default: true },
      startDate: { type: Date, default: Date.now },
      expiryDate: { type: Date },
      plan: { type: String, enum: ['trial', 'basic', 'premium'], default: 'trial' }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Shop', shopSchema);
