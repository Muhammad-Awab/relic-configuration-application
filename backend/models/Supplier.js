const mongoose = require('mongoose');

const SupplierSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },
    name: { type: String, required: [true, 'Name is required'], trim: true },
    contactNumber: { type: String, required: [true, 'Contact number is required'], trim: true },
    email: { type: String, default: null, trim: true },
    address: { type: String, default: null, trim: true },
    suppliesProducts: { type: [String], default: [], trim: true },
    notes: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

SupplierSchema.index({ shop: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Supplier', SupplierSchema);
