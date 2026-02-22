const Item = require('../models/Item');

// ============ ITEM CRUD OPERATIONS ============

// Add new Item (works for all business types)
exports.addItem = async (req, res) => {
  try {
    const {
      shop,
      name,
      type,
      category,
      description,
      costPrice,
      sellingPrice,
      stockQuantity,
      unit,
      boxSize,
      barcode,
      lowStockAlert,
      duration,
      company,
      internalCode
    } = req.body;

    // Validation
    if (!shop || !name || !type || !category || costPrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({
        message: 'Shop, name, type, category, costPrice, and sellingPrice are required'
      });
    }

    // Validate type
    if (!['product', 'ingredient', 'service'].includes(type)) {
      return res.status(400).json({
        message: 'Type must be one of: product, ingredient, service'
      });
    }

    // Validate prices
    if (type !== 'service' && sellingPrice < costPrice) {
      return res.status(400).json({
        message: 'Selling price must be greater than or equal to cost price'
      });
    }

    // Check if item with same name exists in shop
    const existingItem = await Item.findOne({ shop, name, type });
    if (existingItem) {
      return res.status(400).json({
        message: `${type.charAt(0).toUpperCase() + type.slice(1)} with this name already exists in this shop`
      });
    }

    const item = new Item({
      shop,
      name,
      type,
      category,
      description,
      costPrice,
      sellingPrice,
      stockQuantity: type === 'service' ? null : (stockQuantity || 0),
      unit: type === 'service' ? null : (unit || 'piece'),
      boxSize: type === 'service' ? null : boxSize,
      barcode: type === 'service' ? null : barcode,
      lowStockAlert: type === 'service' ? null : (lowStockAlert || 10),
      duration: type === 'service' ? duration : null,
      company: company || null,
      internalCode: internalCode || null,
      isActive: true
    });

    await item.save();

    res.status(201).json({
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} created successfully`,
      item
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all items for a shop with optional filters
exports.getItems = async (req, res) => {
  try {
    const { shop, type, category } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let filter = { shop, isActive: true };
    if (type) filter.type = type;
    if (category) filter.category = category;

    const items = await Item.find(filter)
      .populate('shop', 'name businessType')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: items.length,
      items
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single item
exports.getItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('shop', 'name businessType');

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.status(200).json({ item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update item
exports.updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    // Validate prices if provided
    if (updateData.costPrice !== undefined && updateData.sellingPrice !== undefined) {
      if (item.type !== 'service' && updateData.sellingPrice < updateData.costPrice) {
        return res.status(400).json({
          message: 'Selling price must be greater than or equal to cost price'
        });
      }
    }

    const updatedItem = await Item.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Item updated successfully',
      item: updatedItem
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete/Deactivate item
exports.deleteItem = async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.status(200).json({
      message: 'Item deleted successfully',
      item
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ STOCK MANAGEMENT ============

// Update stock for items (products, ingredients)
exports.updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation } = req.body; // operation: 'add', 'subtract', 'set'

    if (quantity === undefined || !operation) {
      return res.status(400).json({
        message: 'Quantity and operation (add/subtract/set) are required'
      });
    }

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (item.type === 'service') {
      return res.status(400).json({ message: 'Cannot update stock for services' });
    }

    let newStock;
    switch (operation) {
      case 'add':
        newStock = (item.stockQuantity || 0) + quantity;
        break;
      case 'subtract':
        newStock = (item.stockQuantity || 0) - quantity;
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

    item.stockQuantity = newStock;
    await item.save();

    res.status(200).json({
      message: 'Stock updated successfully',
      item
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SEARCH OPERATIONS ============

// Search items by barcode
exports.searchByBarcode = async (req, res) => {
  try {
    const { barcode, shop } = req.query;

    if (!barcode || !shop) {
      return res.status(400).json({
        message: 'Barcode and shop are required'
      });
    }

    const item = await Item.findOne({
      barcode,
      shop,
      isActive: true,
      type: { $in: ['product', 'ingredient'] }
    }).populate('shop', 'name');

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.status(200).json({ item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search items by internal code
exports.searchByCode = async (req, res) => {
  try {
    const { code, shop } = req.query;

    if (!code || !shop) {
      return res.status(400).json({
        message: 'Code and shop are required'
      });
    }

    const item = await Item.findOne({
      internalCode: code,
      shop,
      isActive: true
    }).populate('shop', 'name');

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.status(200).json({ item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get low stock items
exports.getLowStockItems = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const items = await Item.find({
      shop,
      isActive: true,
      type: { $in: ['product', 'ingredient'] },
      $expr: { $lt: ['$stockQuantity', '$lowStockAlert'] }
    }).sort({ stockQuantity: 1 });

    res.status(200).json({
      count: items.length,
      items
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get items by category
exports.getItemsByCategory = async (req, res) => {
  try {
    const { shop, category } = req.query;

    if (!shop || !category) {
      return res.status(400).json({
        message: 'Shop and category are required'
      });
    }

    const items = await Item.find({
      shop,
      category,
      isActive: true
    }).sort({ name: 1 });

    res.status(200).json({
      count: items.length,
      items
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
