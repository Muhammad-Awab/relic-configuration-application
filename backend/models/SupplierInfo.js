const mongoose = require('mongoose');

const SupplierInfoSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    suppliesProducts: { type: [String], required: true, default: [] }
  },
  { _id: false }
);

module.exports = SupplierInfoSchema;
