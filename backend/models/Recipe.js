const mongoose = require('mongoose');

// Recipe Schema - Defines how ingredients combine to create products
const recipeIngredientSchema = new mongoose.Schema({
  ingredient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ingredient',
    required: [true, 'Ingredient is required']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0.01, 'Quantity must be greater than 0']
  },
  unit: {
    type: String,
    enum: ['kg', 'gram', 'liter', 'ml', 'piece', 'spoon', 'cup'],
    required: [true, 'Unit is required']
  }
});

const recipeSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    
    // Final product details
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    
    // Recipe ingredients
    ingredients: [recipeIngredientSchema],
    
    // Output
    yieldQuantity: {
      type: Number,
      required: [true, 'Yield quantity is required'],
      min: [0.01, 'Yield must be greater than 0']
    },
    yieldUnit: {
      type: String,
      enum: ['kg', 'gram', 'liter', 'ml', 'piece', 'dozen', 'batch'],
      required: [true, 'Yield unit is required']
    },
    
    // Cost calculation
    totalIngredientCost: {
      type: Number,
      default: 0
    },
    costPerUnit: {
      type: Number,
      default: 0
    },
    
    // Steps for preparation
    preparationSteps: [
      {
        step: Number,
        description: String,
        duration: Number // in minutes
      }
    ],
    
    totalPreparationTime: {
      type: Number,
      help: 'Total time in minutes to prepare'
    },
    
    version: {
      type: Number,
      default: 1,
      help: 'Recipe version for tracking changes'
    },
    
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Indexes
recipeSchema.index({ shop: 1, productName: 1 });
recipeSchema.index({ shop: 1, isActive: 1 });

module.exports = mongoose.model('Recipe', recipeSchema);
