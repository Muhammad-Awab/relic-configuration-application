const mongoose = require('mongoose');
const Product = require('../models/Product');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const WholesaleProduct = require('../models/WholesaleProduct');
const RawMaterial = require('../models/RawMaterial');
const Supplier = require('../models/Supplier');
const Shop = require('../models/Shop');
const { generateQrCodeFile } = require('../utils/qrCode');

const getBusinessModel = (businessType) => {
  switch (businessType) {
    case 'product':
      return Product;
    case 'clothing':
      return Clothing;
    case 'recipe':
      return RecipeProduct;
    case 'wholesale':
      return WholesaleProduct;
    default:
      return Product;
  }
};

const getBaseUrl = (req) => {
  return process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
};

const syncQrCodes = async ({ businessType, product, previousProduct, baseUrl }) => {
  let needsSave = false;

  if (businessType === 'clothing') {
    const prevVariants = new Map(
      (previousProduct?.variants || []).map((variant) => [variant.sku, variant])
    );
    let variantsUpdated = false;

    for (const variant of product.variants || []) {
      const previousVariant = prevVariants.get(variant.sku);
      const barcodeChanged = !previousVariant || previousVariant.barcode !== variant.barcode;

      if (variant.barcode && (!variant.qrCodeUrl || barcodeChanged)) {
        const fileName = await generateQrCodeFile(
          variant.barcode,
          `clothing_${product._id}_${variant.sku}`
        );
        variant.qrCodeUrl = `${baseUrl}/qrcodes/${fileName}`;
        variantsUpdated = true;
      }
    }

    if (product.barcode) {
      const barcodeChanged = !previousProduct || previousProduct.barcode !== product.barcode;
      if (!product.qrCodeUrl || barcodeChanged) {
        const fileName = await generateQrCodeFile(product.barcode, `clothing_${product._id}`);
        product.qrCodeUrl = `${baseUrl}/qrcodes/${fileName}`;
        needsSave = true;
      }
    }

    if (variantsUpdated) {
      product.markModified('variants');
      needsSave = true;
    }

    return needsSave;
  }

  // For recipe products, assign fallback barcode if needed
  if (businessType === 'recipe' && !product.barcode) {
    product.barcode = `RP-${product._id}`;
    needsSave = true;
  }

  const barcodeChanged = !previousProduct || previousProduct.barcode !== product.barcode;

  if (product.barcode && (!product.qrCodeUrl || barcodeChanged)) {
    const fileName = await generateQrCodeFile(product.barcode, `${businessType}_${product._id}`);
    product.qrCodeUrl = `${baseUrl}/qrcodes/${fileName}`;
    needsSave = true;
  }

  return needsSave;
};

const REQUIRED_FIELDS_BY_BUSINESS_TYPE = {
  product: ['name', 'brand', 'category', 'sku', 'costPrice', 'sellingPrice', 'stockQuantity'],
  clothing: ['name', 'category'],
  recipe: ['name', 'sellingPrice'],
  wholesale: ['name', 'brand', 'category', 'sku', 'stockInUnits', 'costPricePerUnit', 'retailPricePerUnit']
};

const PRICE_FIELDS_REQUIRE_POSITIVE = new Set([
  'costPrice',
  'sellingPrice',
  'costPricePerUnit',
  'retailPricePerUnit'
]);

const SUPPLIER_FIELD_ALIASES = [
  'supplierName',
  'supplierPhone',
  'supplierContactNumber',
  'supplierEmail',
  'supplierAddress',
  'supplierSuppliesProducts',
  'supplierProducts'
];

const isMissingRequiredField = (field, value) => {
  if (value === undefined || value === null) return true;

  if (typeof value === 'string') {
    return value.trim().length === 0;
  }

  if (typeof value === 'number') {
    if (Number.isNaN(value)) return true;
    if (PRICE_FIELDS_REQUIRE_POSITIVE.has(field)) return value <= 0;
    return false;
  }

  if (typeof value === 'object') {
    return Array.isArray(value) ? value.length === 0 : false;
  }

  return false;
};

const getMissingRequiredFields = (businessType, body) => {
  const requiredFields = REQUIRED_FIELDS_BY_BUSINESS_TYPE[businessType] || REQUIRED_FIELDS_BY_BUSINESS_TYPE.product;

  return requiredFields.filter((field) => isMissingRequiredField(field, body[field]));
};

const hasSupplierFields = (input) => {
  if (!input || typeof input !== 'object') return false;
  if (Object.prototype.hasOwnProperty.call(input, 'supplier')) return true;
  return SUPPLIER_FIELD_ALIASES.some((key) => Object.prototype.hasOwnProperty.call(input, key));
};

const normalizeSuppliesProducts = (value) => {
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return [];
};

const normalizeSupplierPayload = (input) => {
  const supplierObj = input?.supplier && typeof input.supplier === 'object' ? input.supplier : null;
  const name = supplierObj?.name ?? input?.supplierName ?? null;
  const phone = supplierObj?.phone ?? input?.supplierPhone ?? input?.supplierContactNumber ?? null;
  const email = supplierObj?.email ?? input?.supplierEmail ?? null;
  const address = supplierObj?.address ?? input?.supplierAddress ?? null;
  const suppliesProductsRaw =
    supplierObj?.suppliesProducts ?? input?.supplierSuppliesProducts ?? input?.supplierProducts ?? null;
  const suppliesProducts = normalizeSuppliesProducts(suppliesProductsRaw);

  return {
    name: typeof name === 'string' ? name.trim() : name,
    phone: typeof phone === 'string' ? phone.trim() : phone,
    email: typeof email === 'string' ? email.trim() : email,
    address: typeof address === 'string' ? address.trim() : address,
    suppliesProducts
  };
};

const validateSupplierPayload = (supplierInfo) => {
  if (!supplierInfo) {
    throw new Error('Supplier information is required');
  }
  const { name, phone, email, address, suppliesProducts } = supplierInfo;
  if (!name || !phone || !email || !address || !Array.isArray(suppliesProducts) || suppliesProducts.length === 0) {
    throw new Error('Supplier name, phone, email, address, and suppliesProducts are required');
  }
};

const getSupplierUpdate = (body) => {
  if (!hasSupplierFields(body)) {
    return { update: {}, supplierInfo: undefined };
  }

  if (body?.supplier === null) {
    return { update: { supplier: null }, supplierInfo: null };
  }

  const supplierInfo = normalizeSupplierPayload(body);
  validateSupplierPayload(supplierInfo);
  return { update: { supplier: supplierInfo }, supplierInfo };
};

const resolveSupplierId = async (shopId, supplierInfo) => {
  const supplierName = supplierInfo?.name;
  if (!supplierName) return null;
  const existing = await Supplier.findOne({ shop: shopId, name: supplierName });
  if (existing) {
    const updates = {
      phone: supplierInfo.phone,
      email: supplierInfo.email,
      address: supplierInfo.address,
      suppliesProducts: supplierInfo.suppliesProducts
    };
    let hasChanges = false;
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && value !== null && existing[key] !== value) {
        existing[key] = value;
        hasChanges = true;
      }
    });
    if (hasChanges) {
      await existing.save();
    }
    return existing._id;
  }
  const supplier = new Supplier({
    shop: shopId,
    name: supplierInfo.name,
    phone: supplierInfo.phone,
    email: supplierInfo.email,
    address: supplierInfo.address,
    suppliesProducts: supplierInfo.suppliesProducts
  });
  await supplier.save();
  return supplier._id;
};

const mapPayloadByBusinessType = async (businessType, shopId, body, options = {}) => {
  const { update: supplierUpdate, supplierInfo } = getSupplierUpdate(body);
  let supplierId;

  if (supplierInfo === null) {
    supplierId = null;
  } else if (supplierInfo) {
    supplierId = await resolveSupplierId(shopId, supplierInfo);
  }

  if (businessType === 'product') {
    // Assign fallback barcode: use SKU if no barcode provided
    const barcode = body.barcode || body.sku || null;
    
    return {
      shop: shopId,
      name: body.name,
      category: body.category,
      brand: body.brand || null,
      sku: body.sku,
      barcode,
      costPrice: body.costPrice,
      sellingPrice: body.sellingPrice,
      stockQuantity: body.stockQuantity || 0,
      unit: body.unit || 'piece',
      ...(supplierId !== undefined && { supplierId }),
      ...supplierUpdate,
      lowStockAlert: body.lowStockAlert ?? 5,
      expiryDate: body.expiryDate || null,
      batchNumber: body.batchNumber || null,
      taxPercentage: body.taxPercentage ?? 0,
      purchaseHistory: Array.isArray(body.purchaseHistory) ? body.purchaseHistory : []
    };
  }

  if (businessType === 'clothing') {
    // Process variants and assign fallback barcodes
    const variants = Array.isArray(body.variants) ? body.variants.map(variant => ({
      ...variant,
      // Use SKU as fallback barcode for variants if barcode not provided
      barcode: variant.barcode || variant.sku || null
    })) : [];
    
    return {
      shop: shopId,
      name: body.name,
      category: body.category,
      brand: body.brand || null,
      barcode: body.barcode || null,
      description: body.description || '',
      variants,
      defaultUnit: body.defaultUnit || 'piece',
      ...(supplierId !== undefined && { supplierId }),
      ...supplierUpdate,
      lowStockAlert: body.lowStockAlert ?? 2
    };
  }

  if (businessType === 'recipe') {
    const ingredients = Array.isArray(body.ingredients) ? body.ingredients : [];
    const normalizedIngredients = [];

    for (const ingredient of ingredients) {
      if (ingredient.rawMaterialId) {
        if (!mongoose.Types.ObjectId.isValid(ingredient.rawMaterialId)) {
          if (!ingredient.rawMaterialName) {
            throw new Error('Invalid raw material id provided');
          }
        } else {
          normalizedIngredients.push({
            rawMaterialId: ingredient.rawMaterialId,
            qty: ingredient.qty
          });
          continue;
        }
      }

      if (ingredient.rawMaterialName && ingredient.unit && ingredient.costPerUnit) {
        let rawMaterial = await RawMaterial.findOne({
          shop: shopId,
          name: ingredient.rawMaterialName
        });

        if (!rawMaterial) {
          const ingredientSupplierInfo = hasSupplierFields(ingredient)
            ? normalizeSupplierPayload(ingredient)
            : null;
          if (ingredientSupplierInfo) {
            validateSupplierPayload(ingredientSupplierInfo);
          }
          const ingredientSupplierId = ingredientSupplierInfo
            ? await resolveSupplierId(shopId, ingredientSupplierInfo)
            : null;

          rawMaterial = new RawMaterial({
            shop: shopId,
            name: ingredient.rawMaterialName,
            unit: ingredient.unit,
            costPerUnit: ingredient.costPerUnit,
            stockQuantity: ingredient.stockQuantity || 0,
            ...(ingredientSupplierId !== null && { supplierId: ingredientSupplierId }),
            ...(ingredientSupplierInfo && { supplier: ingredientSupplierInfo })
          });
          await rawMaterial.save();
        }

        if (!ingredient.qty && ingredient.qty !== 0) {
          throw new Error('Ingredient qty is required');
        }

        normalizedIngredients.push({
          rawMaterialId: rawMaterial._id,
          qty: ingredient.qty
        });
      }
    }

    return {
      shop: shopId,
      name: body.name,
      category: body.category || null,
      barcode: body.barcode || null,
      ingredients: normalizedIngredients,
      sellingPrice: body.sellingPrice,
      wastePercentage: body.wastePercentage ?? 0,
      yield: body.yield ?? 1,
      ...supplierUpdate
    };
  }

  if (businessType === 'wholesale') {
    // Assign fallback barcode: use SKU if no barcode provided
    const barcode = body.barcode || body.sku || null;
    
    return {
      shop: shopId,
      name: body.name,
      category: body.category,
      brand: body.brand || null,
      sku: body.sku,
      barcode,
      unit: body.unit || 'piece',
      bulkUnit: body.bulkUnit || 'carton',
      piecesPerBulk: body.piecesPerBulk ?? 24,
      costPricePerUnit: body.costPricePerUnit,
      retailPricePerUnit: body.retailPricePerUnit,
      wholesaleTiers: Array.isArray(body.wholesaleTiers) ? body.wholesaleTiers : [],
      stockInUnits: body.stockInUnits || 0,
      lowStockAlert: body.lowStockAlert ?? 10,
      minWholesaleQty: body.minWholesaleQty ?? 10,
      minBulkQty: body.minBulkQty ?? 1,
      ...(supplierId !== undefined && { supplierId }),
      ...supplierUpdate
    };
  }

  return { shop: shopId };
};

// ============ PRODUCT (BASE) OPERATIONS ============

// Add Product (Business-type aware)
exports.addProduct = async (req, res) => {
  try {
    const { shop } = req.body;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!hasSupplierFields(req.body) || req.body.supplier === null) {
      return res.status(400).json({
        message: 'Supplier name, phone, email, address, and suppliesProducts are required'
      });
    }

    try {
      getSupplierUpdate(req.body);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }

    const missingFields = getMissingRequiredFields(shopDoc.businessType, req.body);
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: 'Missing required fields',
        fields: missingFields
      });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    const payload = await mapPayloadByBusinessType(shopDoc.businessType, shop, req.body);

    const product = new Model(payload);

    await product.save();

    const baseUrl = getBaseUrl(req);
    const qrUpdated = await syncQrCodes({
      businessType: shopDoc.businessType,
      product,
      previousProduct: null,
      baseUrl
    });

    if (qrUpdated) {
      await product.save();
    }

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    const status = error.message && error.message.toLowerCase().includes('supplier') ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
};

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const { shop, category, page = 1, limit = 50, search } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop is required' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const Model = getBusinessModel(shopDoc.businessType);

    const filter = { shop };
    if (category) filter.category = category;
    
    // Add search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Execute queries
    const [products, totalCount] = await Promise.all([
      Model.find(filter)
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Model.countDocuments(filter)
    ]);

    // For recipe products, enrich with raw materials efficiently
    let enrichedProducts = products;
    if (shopDoc.businessType === 'recipe' && products.length > 0) {
      const allRawMaterialIds = products.flatMap(p => 
        (p.ingredients || []).map(ing => ing.rawMaterialId)
      ).filter(Boolean);
      
      const rawMaterials = await RawMaterial.find({
        _id: { $in: allRawMaterialIds }
      }).lean();
      
      const rawMaterialMap = new Map(rawMaterials.map(rm => [rm._id.toString(), rm]));
      
      enrichedProducts = products.map(product => {
        if (product.ingredients && product.ingredients.length > 0) {
          const enrichedIngredients = product.ingredients.map(ing => {
            const rawMaterial = rawMaterialMap.get(ing.rawMaterialId?.toString());
            return {
              rawMaterialId: ing.rawMaterialId,
              qty: ing.qty,
              rawMaterialName: rawMaterial?.name || '',
              unit: rawMaterial?.unit || 'kg',
              costPerUnit: rawMaterial?.costPerUnit || 0
            };
          });
          return {
            ...product,
            ingredients: enrichedIngredients
          };
        }
        return product;
      });
    }

    res.status(200).json({
      count: enrichedProducts.length,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(totalCount / limitNum),
      products: enrichedProducts
    });
  } catch (error) {
    const status = error.message && error.message.toLowerCase().includes('supplier') ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
};

// Get single product
exports.getProduct = async (req, res) => {
  try {
    const productId = req.params.id;

    const models = [Product, Clothing, RecipeProduct, WholesaleProduct];
    let found = null;
    let foundModel = null;

    for (const Model of models) {
      found = await Model.findById(productId).populate('shop', 'name businessType');
      if (found) {
        foundModel = Model;
        break;
      }
    }

    if (!found) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Populate raw materials for recipe products
    if (foundModel === RecipeProduct && found.ingredients && found.ingredients.length > 0) {
      const enrichedIngredients = [];
      for (const ing of found.ingredients) {
        const rawMaterial = await RawMaterial.findById(ing.rawMaterialId).lean();
        enrichedIngredients.push({
          rawMaterialId: ing.rawMaterialId,
          qty: ing.qty,
          rawMaterialName: rawMaterial?.name || '',
          unit: rawMaterial?.unit || 'kg',
          costPerUnit: rawMaterial?.costPerUnit || 0
        });
      }
      found = found.toObject();
      found.ingredients = enrichedIngredients;
    }

    res.status(200).json({ product: found });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const models = [Product, Clothing, RecipeProduct, WholesaleProduct];
    let currentProduct = null;
    let Model = null;

    for (const candidate of models) {
      currentProduct = await candidate.findById(productId);
      if (currentProduct) {
        Model = candidate;
        break;
      }
    }

    if (!currentProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const shopDoc = await Shop.findById(currentProduct.shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const payload = await mapPayloadByBusinessType(
      shopDoc.businessType,
      currentProduct.shop,
      req.body,
      { isUpdate: true }
    );

    // IMPORTANT: Never overwrite purchaseHistory via the edit form.
    // purchaseHistory is managed only by the dedicated addPurchase method.
    // Allowing it in updates was causing costPrice drift on every edit-save cycle.
    delete payload.purchaseHistory;

    const product = await Model.findByIdAndUpdate(productId, { $set: payload }, {
      new: true,
      runValidators: true
    });

    const baseUrl = getBaseUrl(req);
    const qrUpdated = await syncQrCodes({
      businessType: shopDoc.businessType,
      product,
      previousProduct: currentProduct,
      baseUrl
    });

    if (qrUpdated) {
      await product.save();
    }

    res.status(200).json({ message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const models = [Product, Clothing, RecipeProduct, WholesaleProduct];
    let deleted = null;

    for (const Model of models) {
      deleted = await Model.findByIdAndDelete(productId);
      if (deleted) break;
    }

    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json({ message: 'Product deleted successfully', product: deleted });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SEARCH OPERATIONS ============

// Search products by barcode
exports.searchByBarcode = async (req, res) => {
  try {
    const { barcode, shop } = req.query;

    if (!barcode || !shop) {
      return res.status(400).json({
        message: 'Barcode and shop are required'
      });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!['product', 'wholesale', 'clothing'].includes(shopDoc.businessType)) {
      return res.status(400).json({ message: 'Barcode search not supported for this business type' });
    }

    if (shopDoc.businessType === 'clothing') {
      const product = await Clothing.findOne({
        shop,
        'variants.barcode': barcode
      });

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      const variant = (product.variants || []).find((v) => v.barcode === barcode);

      return res.status(200).json({
        product: {
          ...product.toObject(),
          matchedVariant: variant || null
        }
      });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    const product = await Model.findOne({ barcode, shop });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json({ product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search products by SKU/code
exports.searchByCode = async (req, res) => {
  try {
    const { code, shop } = req.query;

    if (!code || !shop) {
      return res.status(400).json({
        message: 'Code and shop are required'
      });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    if (!['product', 'wholesale', 'clothing'].includes(shopDoc.businessType)) {
      return res.status(400).json({ message: 'Code search not supported for this business type' });
    }

    if (shopDoc.businessType === 'clothing') {
      const product = await Clothing.findOne({
        shop,
        'variants.sku': code
      });

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      const variant = (product.variants || []).find((v) => v.sku === code);

      return res.status(200).json({
        product: {
          ...product.toObject(),
          matchedVariant: variant || null
        }
      });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    const product = await Model.findOne({ sku: code, shop });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json({ product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Search products by name
exports.searchByName = async (req, res) => {
  try {
    const { name, shop, limit = 100 } = req.query;

    if (!name || !shop) {
      return res.status(400).json({ message: 'Name and shop are required' });
    }

    const shopDoc = await Shop.findById(shop).lean();
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const Model = getBusinessModel(shopDoc.businessType);
    const limitNum = Math.min(500, Math.max(1, parseInt(limit)));
    const products = await Model.find({
      shop,
      name: { $regex: name, $options: 'i' }
    })
      .sort({ createdAt: -1 })
      .limit(limitNum);

    res.status(200).json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
