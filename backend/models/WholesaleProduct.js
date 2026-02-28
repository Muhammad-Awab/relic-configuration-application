const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const TierPriceSchema = new mongoose.Schema(
  {
    minQty: { type: Number, required: true, min: 1 },
    pricePerUnit: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const VariantSchema = new mongoose.Schema(
  {
    variantId: { type: String, required: true, trim: true },
    sku: { type: String, required: true },
    barcode: { type: String, default: null },
    unit: { type: String, default: 'piece' },
    bulkUnit: { type: String, default: 'carton' },
    piecesPerBulk: { type: Number, default: 24, min: 0 },
    costPricePerUnit: { type: Number, required: true, min: 0 },
    retailPricePerUnit: { type: Number, required: true, min: 0 },
    stockInUnits: { type: Number, default: 0, min: 0 },
    minWholesaleQty: { type: Number, default: 10, min: 0 },
    minBulkQty: { type: Number, default: 1, min: 0 }
  },
  { _id: false }
);

const WholesaleSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    productId: { type: String, required: true, trim: true, index: true }, // Main product ID for search
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    brand: { type: String, default: null },

    sku: { type: String, required: true },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },

    unit: { type: String, default: 'piece' },
    bulkUnit: { type: String, default: 'carton' },
    piecesPerBulk: { type: Number, default: 24, min: 1 },

    costPricePerUnit: { type: Number, required: true, min: 0 },
    retailPricePerUnit: { type: Number, required: true, min: 0 },

    wholesaleTiers: { type: [TierPriceSchema], default: [] },

    variants: {
      type: [VariantSchema],
      default: [],
      validate: {
        validator: function (value) {
          return Array.isArray(value) && value.length >= 1;
        },
        message: 'At least one variant is required'
      }
    },

    stockInUnits: { type: Number, default: 0, min: 0 },
    lowStockAlert: { type: Number, default: 10 },

    minWholesaleQty: { type: Number, default: 10 },
    minBulkQty: { type: Number, default: 1 },

    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplier: { type: SupplierInfoSchema, default: null }
  },
  { timestamps: true }
);

WholesaleSchema.index({ shop: 1, sku: 1 }, { unique: true });
WholesaleSchema.index({ shop: 1, productId: 1 }, { unique: true });

WholesaleSchema.methods.priceForQty = function (qty) {
  const tiers = (this.wholesaleTiers || []).slice().sort((a, b) => b.minQty - a.minQty);
  for (const tier of tiers) {
    if (qty >= tier.minQty) return tier.pricePerUnit;
  }
  return this.retailPricePerUnit;
};

WholesaleSchema.methods.bulkToUnits = function (bulkQty) {
  return (bulkQty || 0) * (this.piecesPerBulk || 1);
};

module.exports = mongoose.model('WholesaleProduct', WholesaleSchema);
