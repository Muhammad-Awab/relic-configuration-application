const mongoose = require('mongoose');

const RecipeProductSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: [true, 'Shop is required'],
      index: true
    },

    name: { type: String, required: true, trim: true },
    category: { type: String, default: null },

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

    sellingPrice: { type: Number, required: true, min: 0 },
    wastePercentage: { type: Number, default: 0 },
    yield: { type: Number, default: 1 }
  },
  { timestamps: true }
);

RecipeProductSchema.methods.estimateCost = async function () {
  const RawMaterial = mongoose.model('RawMaterial');
  let total = 0;
  for (const ing of this.ingredients) {
    const raw = await RawMaterial.findById(ing.rawMaterialId).lean();
    if (!raw) continue;
    total += (raw.costPerUnit || 0) * ing.qty;
  }
  total = total * (1 + (this.wastePercentage || 0) / 100);
  if (this.yield && this.yield > 0) total = total / this.yield;
  return total;
};

module.exports = mongoose.model('RecipeProduct', RecipeProductSchema);
