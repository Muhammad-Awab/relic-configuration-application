const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const PurchaseHistorySchema = new mongoose.Schema(
  {
    price: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    qty: { type: Number, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' }
  },
  { _id: false }
);

const VariantSchema = new mongoose.Schema(
  {
    variantId: { type: String, required: true, trim: true },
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

const ProductSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    productId: { type: String, required: true, trim: true, index: true }, // Main product ID for search
    name: { type: String, required: true, trim: true },
    category: { type: String, index: true, required: true },
    brand: { type: String, default: null },
    sku: { type: String, required: true },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },

    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },

    stockQuantity: { type: Number, default: 0, min: 0 },
    unit: {
      type: String,
      enum: ['piece', 'kg', 'liter', 'pack', 'box'],
      default: 'piece'
    },

    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplier: { type: SupplierInfoSchema, default: null },
    lowStockAlert: { type: Number, default: 5 },

    expiryDate: { type: Date, default: null },
    batchNumber: { type: String, default: null },

    taxPercentage: { type: Number, default: 0 },

    purchaseHistory: { type: [PurchaseHistorySchema], default: [] }
    ,
    variants: {
      type: [VariantSchema],
      default: [],
      validate: {
        validator: function (value) {
          return Array.isArray(value) && value.length >= 1;
        },
        message: 'At least one variant is required'
      }
    }
  },
  { timestamps: true }
);

ProductSchema.index({ shop: 1, sku: 1 }, { unique: true });
ProductSchema.index({ shop: 1, productId: 1 }, { unique: true });
ProductSchema.index(
  { shop: 1, barcode: 1 },
  {
    unique: true,
    partialFilterExpression: { barcode: { $type: 'string' } }
  }
);

ProductSchema.virtual('profitPerUnit').get(function () {
  return (this.sellingPrice || 0) - (this.costPrice || 0);
});

ProductSchema.methods.addPurchase = function ({ price, qty, supplierId }) {
  this.purchaseHistory.push({ price, qty, supplierId });
  // Use Math.round to avoid floating-point drift that accumulates with parseFloat/toFixed
  const round2 = (n) => Math.round(n * 100) / 100;
  const totalCost = round2((this.costPrice * this.stockQuantity) + (price * qty));
  this.stockQuantity = (this.stockQuantity || 0) + qty;
  // Recalculate weighted average cost price with stable rounding
  this.costPrice = this.stockQuantity > 0
    ? round2(totalCost / this.stockQuantity)
    : this.costPrice;
  return this.save();
};

module.exports = mongoose.model('Product', ProductSchema);
