/* Business Type Product Field Configuration */

export const PRODUCT_FIELDS_BY_BUSINESS_TYPE = {
  // 1. PRODUCT-BASED (General Store, Pharmacy)
  product: {
    label: 'Product-Based Business',
    description: 'General stores, pharmacies, packaged goods',
    fields: {
      basicInfo: [
        { name: 'productId', label: 'Product ID', type: 'text', required: true },
        { name: 'name', label: 'Product Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'brand', label: 'Brand', type: 'text', required: true },
        { name: 'sku', label: 'SKU', type: 'text', required: true },
        { name: 'barcode', label: 'Barcode', type: 'text', required: false }
      ],
      pricing: [
        { name: 'costPrice', label: 'Cost Price', type: 'number', required: true },
        { name: 'sellingPrice', label: 'Selling Price', type: 'number', required: true },
        { name: 'taxPercentage', label: 'Tax %', type: 'number', required: false }
      ],
      inventory: [
        { name: 'stockQuantity', label: 'Stock Quantity', type: 'number', required: true },
        {
          name: 'unit',
          label: 'Default Unit',
          type: 'select',
          options: ['piece', 'kg', 'liter', 'pack', 'box'],
          required: false
        },
        { name: 'lowStockAlert', label: 'Low Stock Alert', type: 'number', required: false },
        { name: 'expiryDate', label: 'Expiry Date', type: 'date', required: false },
        { name: 'batchNumber', label: 'Batch Number', type: 'text', required: false }
      ],
      supplier: [
        { name: 'supplier', label: 'Supplier', type: 'select', required: false },
        { name: 'supplierSKU', label: 'Supplier SKU', type: 'text', required: false },
        { name: 'minOrderQty', label: 'Min Order Quantity', type: 'number', required: false }
      ],
      additional: []
    }
  },

  // 2. CLOTHING / VARIANT-BASED
  clothing: {
    label: 'Clothing Business',
    description: 'Clothing items with size/color variants',
    fields: {
      basicInfo: [
        { name: 'productId', label: 'Product ID', type: 'text', required: true },
        { name: 'name', label: 'Item Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'brand', label: 'Brand', type: 'text', required: false },
        { name: 'barcode', label: 'Barcode (Item-level)', type: 'text', required: false },
        { name: 'description', label: 'Description', type: 'textarea', required: false }
      ],
      inventory: [
        { name: 'totalStockQuantity', label: 'Total Stock (All Variants)', type: 'number', required: false, readOnly: true },
        { name: 'defaultUnit', label: 'Default Unit', type: 'text', required: false },
        { name: 'lowStockAlert', label: 'Low Stock Alert', type: 'number', required: false }
      ],
      supplier: [
        { name: 'supplier', label: 'Supplier', type: 'select', required: false },
        { name: 'supplierSKU', label: 'Supplier SKU', type: 'text', required: false }
      ],
      additional: []
    }
  },

  // 3. RECIPE-BASED (Restaurant, Bakery)
  recipe: {
    label: 'Recipe-Based Business',
    description: 'Bakery, restaurant, prepared foods',
    fields: {
      basicInfo: [
        { name: 'productId', label: 'Product ID', type: 'text', required: true },
        { name: 'name', label: 'Recipe Product Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: false },
        { name: 'barcode', label: 'Barcode', type: 'text', required: false }
      ],
      pricing: [
        { name: 'sellingPrice', label: 'Selling Price', type: 'number', required: true },
        { name: 'wastePercentage', label: 'Waste %', type: 'number', required: false },
        { name: 'yield', label: 'Yield (units)', type: 'number', required: false }
      ],
      supplier: [
        { name: 'supplier', label: 'Supplier', type: 'select', required: false },
        { name: 'supplierSKU', label: 'Supplier SKU', type: 'text', required: false }
      ],
      additional: []
    }
  },

  // 4. WHOLESALE / BULK
  wholesale: {
    label: 'Wholesale Business',
    description: 'Bulk selling with tier pricing',
    fields: {
      basicInfo: [
        { name: 'productId', label: 'Product ID', type: 'text', required: true },
        { name: 'name', label: 'Product Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'brand', label: 'Brand', type: 'text', required: true },
        { name: 'sku', label: 'SKU', type: 'text', required: true },
        { name: 'barcode', label: 'Barcode', type: 'text', required: false }
      ],
      inventory: [
        { name: 'unit', label: 'Unit', type: 'text', required: false },
        { name: 'bulkUnit', label: 'Bulk Unit', type: 'text', required: false },
        { name: 'piecesPerBulk', label: 'Pieces Per Bulk', type: 'number', required: false },
        { name: 'stockInUnits', label: 'Stock In Units', type: 'number', required: true },
        { name: 'lowStockAlert', label: 'Low Stock Alert', type: 'number', required: false },
        { name: 'minWholesaleQty', label: 'Min Wholesale Qty', type: 'number', required: false },
        { name: 'minBulkQty', label: 'Min Bulk Qty', type: 'number', required: false }
      ],
      pricing: [
        { name: 'costPricePerUnit', label: 'Cost Price Per Unit', type: 'number', required: true },
        { name: 'retailPricePerUnit', label: 'Retail Price Per Unit', type: 'number', required: true }
      ],
      supplier: [
        { name: 'supplier', label: 'Supplier', type: 'select', required: false },
        { name: 'supplierSKU', label: 'Supplier SKU', type: 'text', required: false },
        { name: 'minOrderQty', label: 'Min Order Quantity', type: 'number', required: false }
      ],
      additional: []
    }
  }
};

export const getBusinessTypeProductFields = (businessType) => {
  return PRODUCT_FIELDS_BY_BUSINESS_TYPE[businessType] || PRODUCT_FIELDS_BY_BUSINESS_TYPE.product;
};

export const getFieldsBySection = (businessType, section) => {
  const config = getBusinessTypeProductFields(businessType);
  return config.fields[section] || [];
};

export const getAllFields = (businessType) => {
  const config = getBusinessTypeProductFields(businessType);
  let allFields = [];
  Object.values(config.fields).forEach(fieldArray => {
    allFields = allFields.concat(fieldArray);
  });
  return allFields;
};
