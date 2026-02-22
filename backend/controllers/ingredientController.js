const Ingredient = require('../models/Ingredient');

// ============ INGREDIENT CRUD OPERATIONS ============

// Add new ingredient
exports.addIngredient = async (req, res) => {
  try {
    const {
      shop,
      name,
      category,
      description,
      costPrice,
      stockQuantity,
      unit,
      bulkQuantity,
      bulkCostPrice,
      supplier,
      supplierContact,
      lowStockAlert,
      barcode,
      internalCode
    } = req.body;

    // Validation
    if (!shop || !name || !category || !costPrice || !unit) {
      return res.status(400).json({
        message: 'Shop, name, category, costPrice, and unit are required'
      });
    }

    // Check if ingredient with same name exists in shop
    const existingIngredient = await Ingredient.findOne({ shop, name });
    if (existingIngredient) {
      return res.status(400).json({
        message: 'Ingredient with this name already exists in this shop'
      });
    }

    const ingredient = new Ingredient({
      shop,
      name,
      category,
      description,
      costPrice,
      stockQuantity: stockQuantity || 0,
      unit,
      bulkQuantity,
      bulkCostPrice,
      supplier,
      supplierContact,
      lowStockAlert: lowStockAlert || 5,
      barcode,
      internalCode,
      isActive: true
    });

    await ingredient.save();

    res.status(201).json({
      message: 'Ingredient created successfully',
      ingredient
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all ingredients for a shop
exports.getIngredients = async (req, res) => {
  try {
    const { shop, category } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let filter = { shop, isActive: true };
    if (category) filter.category = category;

    const ingredients = await Ingredient.find(filter)
      .populate('shop', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: ingredients.length,
      ingredients
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single ingredient
exports.getIngredient = async (req, res) => {
  try {
    const ingredient = await Ingredient.findById(req.params.id)
      .populate('shop', 'name');

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    res.status(200).json({ ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update ingredient
exports.updateIngredient = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const ingredient = await Ingredient.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    res.status(200).json({
      message: 'Ingredient updated successfully',
      ingredient
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete/Deactivate ingredient
exports.deleteIngredient = async (req, res) => {
  try {
    const ingredient = await Ingredient.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    res.status(200).json({
      message: 'Ingredient deleted successfully',
      ingredient
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ STOCK MANAGEMENT ============

// Update ingredient stock
exports.updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation } = req.body; // operation: 'add', 'subtract', 'set'

    if (quantity === undefined || !operation) {
      return res.status(400).json({
        message: 'Quantity and operation (add/subtract/set) are required'
      });
    }

    const ingredient = await Ingredient.findById(id);
    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    let newStock;
    switch (operation) {
      case 'add':
        newStock = (ingredient.stockQuantity || 0) + quantity;
        break;
      case 'subtract':
        newStock = (ingredient.stockQuantity || 0) - quantity;
        if (newStock < 0) {
          return res.status(400).json({ message: 'Insufficient stock' });
        }
        break;
      case 'set':
        newStock = quantity;
        if (newStock < 0) {
          return res.status(400).json({ message: 'Stock cannot be negative' });
        }
        break;
      default:
        return res.status(400).json({ message: 'Invalid operation' });
    }

    ingredient.stockQuantity = newStock;
    await ingredient.save();

    res.status(200).json({
      message: 'Stock updated successfully',
      ingredient
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SEARCH OPERATIONS ============

// Get low stock ingredients
exports.getLowStockIngredients = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const ingredients = await Ingredient.find({
      shop,
      isActive: true,
      $expr: { $lt: ['$stockQuantity', '$lowStockAlert'] }
    }).sort({ stockQuantity: 1 });

    res.status(200).json({
      count: ingredients.length,
      ingredients
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search by barcode
exports.searchByBarcode = async (req, res) => {
  try {
    const { barcode, shop } = req.query;

    if (!barcode || !shop) {
      return res.status(400).json({
        message: 'Barcode and shop are required'
      });
    }

    const ingredient = await Ingredient.findOne({
      barcode,
      shop,
      isActive: true
    });

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    res.status(200).json({ ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
