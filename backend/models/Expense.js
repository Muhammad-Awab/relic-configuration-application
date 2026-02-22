const mongoose = require('mongoose');

// Expense Model - Track all business expenses
const expenseSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    
    // Expense details
    description: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true
    },
    
    category: {
      type: String,
      enum: [
        'rent',
        'utilities',
        'salary',
        'inventory',
        'maintenance',
        'advertising',
        'transport',
        'supplies',
        'other'
      ],
      required: [true, 'Category is required']
    },
    
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount must be non-negative']
    },
    
    // Payment details
    paymentMethod: {
      type: String,
      enum: ['cash', 'check', 'card', 'transfer', 'easypaisa', 'jazzcash'],
      default: 'cash'
    },
    
    paymentDate: {
      type: Date,
      required: [true, 'Payment date is required']
    },
    
    // Reference
    relatedItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      help: 'Reference to item if this is inventory expense'
    },
    
    attachmentUrl: {
      type: String,
      help: 'Receipt or bill attachment URL'
    },
    
    notes: {
      type: String,
      trim: true
    },
    
    // Tracking
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes
expenseSchema.index({ shop: 1, paymentDate: -1 });
expenseSchema.index({ shop: 1, category: 1 });
expenseSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
