const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');

// ============ PRODUCT (BASE) OPERATIONS ============

// Add Product (Base product)
exports.addProduct = async (req, res) => {
  try {
    const { name, category, description, shop } = req.body;

    // Validation
    if (!name || !category || !shop) {
      return res.status(400).json({ message: 'Product name, category, and shop are required' });
    }

    // Check if product with same name exists in shop
    const existingProduct = await Product.findOne({ name, shop });
    if (existingProduct) {
      return res.status(400).json({
        message: 'Product with this name already exists in this shop'
      });
    }

    const product = new Product({
      shop,
      name,
      category,
      description,
      isActive: true
    });

    await product.save();

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const { shop, category } = req.query;

    let filter = { isActive: true };
    if (shop) filter.shop = shop;
    if (category) filter.category = category;

    const products = await Product.find(filter)
      .populate('shop', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single product with variants
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('shop', 'name');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Get all variants for this product
    const variants = await ProductVariant.find({
      product: product._id,
      isActive: true
    });

    res.status(200).json({
      product,
      variants,
      variantCount: variants.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update product (base info only)
exports.updateProduct = async (req, res) => {
  try {
    const { name, category, description, isActive } = req.body;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        ...(name && { name }),
        ...(category && { category }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive })
      },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json({
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json({
      message: 'Product deleted successfully',
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ PRODUCT VARIANT OPERATIONS ============

// Add product variant
exports.addVariant = async (req, res) => {
  try {
    const { productId, shop } = req.params;
    const {
      company,
      variantName,
      internalCode,
      barcode,
      purchasePrice,
      sellingPrice,
      stockQuantity,
      unitType,
      boxSize,
      lowStockAlert
    } = req.body;

    // Validate required fields
    if (!company || !variantName || !internalCode || purchasePrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({
        message: 'Company, variant name, internal code, purchase price, and selling price are required'
      });
    }

    // Validate prices
    if (sellingPrice < purchasePrice) {
      return res.status(400).json({
        message: 'Selling price must be greater than or equal to purchase price'
      });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check for duplicate internal code in shop
    const existingVariant = await ProductVariant.findOne({
      shop,
      internalCode
    });
    if (existingVariant) {
      return res.status(400).json({
        message: 'A variant with this internal code already exists in this shop'
      });
    }

    const variant = new ProductVariant({
      product: productId,
      shop,
      company,
      variantName,
      internalCode,
      barcode,
      purchasePrice,
      sellingPrice,
      stockQuantity: stockQuantity || 0,
      unitType: unitType || 'piece',
      boxSize,
      lowStockAlert: lowStockAlert || 10,
      isActive: true
    });

    await variant.save();

    res.status(201).json({
      message: 'Product variant created successfully',
      variant
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all variants for a product
exports.getVariants = async (req, res) => {
  try {
    const { productId, shop } = req.params;

    const variants = await ProductVariant.find({
      product: productId,
      shop,
      isActive: true
    }).populate('product', 'name category');

    res.status(200).json({
      count: variants.length,
      variants
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single variant
exports.getVariant = async (req, res) => {
  try {
    const { variantId } = req.params;

    const variant = await ProductVariant.findById(variantId)
      .populate('product', 'name category')
      .populate('shop', 'name');

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({ variant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update variant
exports.updateVariant = async (req, res) => {
  try {
    const { variantId } = req.params;
    const {
      company,
      variantName,
      purchasePrice,
      sellingPrice,
      stockQuantity,
      lowStockAlert,
      isActive
    } = req.body;

    // Validate prices if provided
    if (purchasePrice !== undefined && sellingPrice !== undefined) {
      if (sellingPrice < purchasePrice) {
        return res.status(400).json({
          message: 'Selling price must be greater than or equal to purchase price'
        });
      }
    }

    const variant = await ProductVariant.findByIdAndUpdate(
      variantId,
      {
        ...(company && { company }),
        ...(variantName && { variantName }),
        ...(purchasePrice !== undefined && { purchasePrice }),
        ...(sellingPrice !== undefined && { sellingPrice }),
        ...(stockQuantity !== undefined && { stockQuantity }),
        ...(lowStockAlert !== undefined && { lowStockAlert }),
        ...(isActive !== undefined && { isActive })
      },
      { new: true, runValidators: true }
    );

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({
      message: 'Variant updated successfully',
      variant
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update variant stock
exports.updateVariantStock = async (req, res) => {
  try {
    const { variantId } = req.params;
    const { quantity, operation } = req.body; // operation: 'add', 'subtract', 'set'

    if (!quantity || !operation) {
      return res.status(400).json({
        message: 'Quantity and operation (add/subtract/set) are required'
      });
    }

    const variant = await ProductVariant.findById(variantId);
    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    let newStock;
    switch (operation) {
      case 'add':
        newStock = variant.stockQuantity + quantity;
        break;
      case 'subtract':
        newStock = variant.stockQuantity - quantity;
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

    variant.stockQuantity = newStock;
    await variant.save();

    res.status(200).json({
      message: 'Stock updated successfully',
      variant
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search variants by barcode
exports.searchByBarcode = async (req, res) => {
  try {
    const { barcode, shop } = req.query;

    if (!barcode || !shop) {
      return res.status(400).json({
        message: 'Barcode and shop are required'
      });
    }

    const variant = await ProductVariant.findOne({
      barcode,
      shop,
      isActive: true
    }).populate('product', 'name category');

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({ variant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search variants by internal code
exports.searchByCode = async (req, res) => {
  try {
    const { code, shop } = req.query;

    if (!code || !shop) {
      return res.status(400).json({
        message: 'Code and shop are required'
      });
    }

    const variant = await ProductVariant.findOne({
      internalCode: code,
      shop,
      isActive: true
    }).populate('product', 'name category');

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    res.status(200).json({ variant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
