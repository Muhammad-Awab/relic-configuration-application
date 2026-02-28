const mongoose = require('mongoose');
const SupplierInfoSchema = require('./SupplierInfo');

const VariantSchema = new mongoose.Schema(
  {
    variantId: { type: String, required: true, trim: true },
    variantName: { type: String, required: true, trim: true },
    barcode: { type: String, default: null },
    sellingPrice: { type: Number, required: true, min: 0 },
    yield: { type: Number, default: 1, min: 0 },
    wastePercentage: { type: Number, default: 0, min: 0 }
  },
  { _id: false }
);

const RecipeProductSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    productId: { type: String, required: true, trim: true, index: true }, // Main product ID for search
    name: { type: String, required: true, trim: true },
    category: { type: String, default: null },
    barcode: { type: String, default: null },
    qrCodeUrl: { type: String, default: null },

    supplier: { type: SupplierInfoSchema, default: null },

    ingredients: {
      type: [
        {
          rawMaterialId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'RawMaterial',
            required: true
          },
          qty: { type: Number, required: true, min: 0 }
        }
      ],
      default: []
    },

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

    sellingPrice: { type: Number, required: true, min: 0 },
    wastePercentage: { type: Number, default: 0 },
    yield: { type: Number, default: 1 }
  },
  { timestamps: true }
);

RecipeProductSchema.index({ shop: 1, productId: 1 }, { unique: true });

RecipeProductSchema.methods.estimateCost = async function () {
  const RawMaterial = mongoose.model('RawMaterial');
  let total = 0;
  for (const ing of this.ingredients) {
    const raw = await RawMaterial.findById(ing.rawMaterialId).lean();
    if (!raw) continue;
    const ingredientCost = parseFloat(((raw.costPerUnit || 0) * ing.qty).toFixed(2));
    total = parseFloat((total + ingredientCost).toFixed(2));
  }
  // Apply waste percentage
  total = parseFloat((total * (1 + ((this.wastePercentage || 0) / 100))).toFixed(2));
  // Apply yield adjustment
  if (this.yield && this.yield > 0) {
    total = parseFloat((total / this.yield).toFixed(2));
  }
  return total;
};

module.exports = mongoose.model('RecipeProduct', RecipeProductSchema);
