const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const VariantSchema = new mongoose.Schema(
  {
    variantId: { type: String, required: true, trim: true }, // Unique variant ID for search
    size: { type: String, required: true },
    colors: { type: [String], required: true, default: [] }, // Multiple colors support
    sku: { type: String, required: true },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, default: 0, min: 0 },
    images: { type: [String], default: [] }
  },
  { _id: false }
);

const ClothingSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    productId: { type: String, required: true, trim: true, index: true }, // Main product ID for search
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    brand: { type: String, default: null },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },
    description: { type: String, default: '' },

    variants: { 
      type: [VariantSchema], 
      default: [],
      validate: {
        validator: function(v) {
          return v && v.length >= 1; // At least 1 variant required
        },
        message: 'At least one variant is required'
      }
    },

    totalStockQuantity: { type: Number, default: 0, min: 0 }, // Overall inventory
    defaultUnit: { type: String, default: 'piece' },
    lowStockAlert: { type: Number, default: 2 },

    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplier: { type: SupplierInfoSchema, default: null }
  },
  { timestamps: true }
);

ClothingSchema.index(
  { shop: 1, 'variants.sku': 1 },
  {
    unique: true,
    partialFilterExpression: { 'variants.sku': { $type: 'string' } }
  }
);

ClothingSchema.index({ shop: 1, productId: 1 }, { unique: true });
ClothingSchema.index({ shop: 1, 'variants.variantId': 1 });

// Validate that total stock equals sum of variant stocks  
ClothingSchema.pre('save', function(next) {
  const variantStockSum = this.variants.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
  
  // Auto-sync totalStockQuantity with variant stocks
  this.totalStockQuantity = variantStockSum;
  
  next();
});

ClothingSchema.methods.totalStock = function () {
  return this.variants.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
};

ClothingSchema.methods.findVariant = function (variantId) {
  return this.variants.find((variant) => variant.variantId === variantId);
};

ClothingSchema.methods.findVariantBySizeColor = function (size, color) {
  return this.variants.find((variant) => 
    variant.size === size && variant.colors.includes(color)
  );
};

module.exports = mongoose.model('Clothing', ClothingSchema);

