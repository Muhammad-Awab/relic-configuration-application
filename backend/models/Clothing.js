const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const VariantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true },
    color: { type: String, required: true },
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
//
const ClothingSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    brand: { type: String, default: null },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },
    description: { type: String, default: '' },

    variants: { type: [VariantSchema], default: [] },

    defaultUnit: { type: String, default: 'piece' },

    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplier: { type: SupplierInfoSchema, default: null },
    lowStockAlert: { type: Number, default: 2 }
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

ClothingSchema.methods.totalStock = function () {
  return this.variants.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
};

ClothingSchema.methods.findVariant = function (size, color) {
  return this.variants.find((variant) => variant.size === size && variant.color === color);
};

module.exports = mongoose.model('Clothing', ClothingSchema);
