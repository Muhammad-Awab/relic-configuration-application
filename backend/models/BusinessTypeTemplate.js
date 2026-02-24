const mongoose = require('mongoose');

/**
 * BusinessTypeTemplate Model
 * Stores customizable field templates per business type and shop
 * 
 * IMPORTANT: Core fields are FIXED and cannot be modified
 * Template fields are for INFORMATION ONLY - never used in profit/stock calculations
 */

const templateFieldSchema = new mongoose.Schema({
  fieldName: {
    type: String,
    required: true,
    trim: true
  },
  label: {
    type: String,
    required: true,
    trim: true
  },
  fieldType: {
    type: String,
    enum: ['text', 'number', 'date', 'select', 'multi-select', 'textarea'],
    required: true
  },
  isRequired: {
    type: Boolean,
    default: false
  },
  isEnabled: {
    type: Boolean,
    default: true
  },
  description: {
    type: String,
    trim: true
  },
  // For select and multi-select fields
  options: [{
    label: String,
    value: String
  }],
  // Placeholder or hint text
  placeholder: String,
  // Display order
  displayOrder: {
    type: Number,
    default: 0
  },
  // For grouping related fields
  section: {
    type: String,
    default: 'additional'
  }
});

const businessTypeTemplateSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    businessType: {
      type: String,
      enum: ['product', 'clothing', 'recipe', 'wholesale'],
      required: [true, 'Business type is required']
    },
    // Core fields that cannot be modified per business type
    // These are always present and used in calculations
    coreFields: {
      type: [String],
      default: [
        'name',
        'category',
        'costPrice',
        'sellingPrice',
        'stockQuantity',
        'reorderLevel',
        'barcode',
        'sku'
      ],
      immutable: true
    },
    // Custom template fields for this business type
    // These are information-only fields
    templateFields: [templateFieldSchema],
    
    // Metadata
    description: String,
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

// Ensure one template per shop + business type combination
businessTypeTemplateSchema.index({ shop: 1, businessType: 1 }, { unique: true });

module.exports = mongoose.model('BusinessTypeTemplate', businessTypeTemplateSchema);
