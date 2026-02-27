const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const RawMaterialSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    name: { type: String, required: true, trim: true },
    category: { type: String, default: null },
    unit: {
      type: String,
      enum: ['kg', 'gram', 'liter', 'ml', 'piece'],
      required: true
    },
    costPerUnit: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, default: 0, min: 0 },

    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplier: { type: SupplierInfoSchema, default: null },
    reorderLevel: { type: Number, default: 5 }
  },
  { timestamps: true }
);

RawMaterialSchema.index({ shop: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('RawMaterial', RawMaterialSchema);
