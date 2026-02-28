import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { getBusinessTypeProductFields, getFieldsBySection } from '../utils/productFieldConfig';
import Toast from './Toast';
import './ProductManagement.css';

const ProductManagement = ({ shopId, businessType: propBusinessType, onProductAdded }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [businessType, setBusinessType] = useState(propBusinessType || 'product');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({});
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const businessTypeConfig = getBusinessTypeProductFields(businessType);

  const numericFieldSet = useMemo(() => {
    const set = new Set();
    Object.values(businessTypeConfig.fields).forEach((fieldArray) => {
      fieldArray.forEach((field) => {
        if (field.type === 'number') set.add(field.name);
      });
    });
    return set;
  }, [businessTypeConfig]);

  const priceRequiredSet = useMemo(
    () => new Set(['costPrice', 'sellingPrice', 'costPricePerUnit', 'retailPricePerUnit']),
    []
  );

  const validateRequiredFields = () => {
    const requiredFields = [];
    Object.values(businessTypeConfig.fields).forEach((fieldArray) => {
      fieldArray.forEach((field) => {
        if (field.required) requiredFields.push(field);
      });
    });

    const missing = requiredFields.filter((field) => {
      const value = formData[field.name];

      if (value === undefined || value === null) return true;

      if (typeof value === 'string') return value.trim().length === 0;

      if (typeof value === 'number') {
        if (Number.isNaN(value)) return true;
        if (priceRequiredSet.has(field.name)) return value <= 0;
        return false;
      }

      return false;
    });

    // For clothing, ensure at least 1 variant is present
    if (businessType === 'clothing') {
      if (!formData.variants || formData.variants.length === 0) {
        missing.push({ label: 'At least one variant' });
      }
    }

    return missing;
  };

  const getDefaultFormData = (type) => {
    const base = {};
    const config = getBusinessTypeProductFields(type);

    Object.values(config.fields).forEach((fieldArray) => {
      fieldArray.forEach((field) => {
        base[field.name] = field.type === 'number' ? 0 : '';
      });
    });

    if (type === 'clothing') {
      base.variants = [];
    }

    if (type === 'recipe') {
      base.ingredients = [];
    }

    if (type === 'wholesale') {
      base.wholesaleTiers = [];
    }

    // Initialize supplier fields
    base.supplier = {
      name: '',
      phone: '',
      email: '',
      address: '',
      suppliesProducts: ''
    };

    return base;
  };

  useEffect(() => {
    if (propBusinessType && propBusinessType !== businessType) {
      setBusinessType(propBusinessType);
    } else if (!propBusinessType) {
      fetchShopDetails();
    }

    fetchProducts();
    fetchCategories();
    fetchSuppliers();
  }, [shopId, propBusinessType]);

  useEffect(() => {
    setFormData(getDefaultFormData(businessType));
  }, [businessType]);

  const fetchShopDetails = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/admin/shop`,
        { headers }
      );
      const shop = response.data.shop;
      if (shop && shop.businessType) {
        setBusinessType(shop.businessType);
        setFormData(getDefaultFormData(shop.businessType));
      }
    } catch (err) {
      console.error('Failed to fetch shop details:', err);
      setFormData(getDefaultFormData(businessType));
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products?shop=${shopId}`,
        { headers }
      );
      setProducts(response.data.products || []);
    } catch (err) {
      setError('Failed to fetch products');
      setToast({ type: 'error', message: 'Failed to fetch products' });
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/categories?shop=${shopId}`,
        { headers }
      );
      setCategories(response.data.categories || []);
    } catch (err) {
      console.log('Failed to fetch categories:', err);
      // Categories are optional, so don't show error to user
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/suppliers?shop=${shopId}`,
        { headers }
      );
      setSuppliers(response.data.suppliers || []);
    } catch (err) {
      console.log('Failed to fetch suppliers:', err);
      // Suppliers are optional
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      setToast({ type: 'warning', message: 'Please enter a category name' });
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/categories`,
        { shop: shopId, name: newCategoryName.trim(), businessType },
        { headers }
      );
      
      setCategories([...categories, response.data.category]);
      setFormData({ ...formData, category: newCategoryName.trim() });
      setNewCategoryName('');
      setShowCategoryInput(false);
      setToast({ type: 'success', message: 'Category added successfully' });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to add category' });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const isNumeric = numericFieldSet.has(name);
    setFormData({
      ...formData,
      [name]: isNumeric ? (value === '' ? 0 : parseFloat(value)) : value
    });
  };

  const handleSupplierChange = (field, value) => {
    setFormData({
      ...formData,
      supplier: {
        ...(formData.supplier || {}),
        [field]: value
      }
    });
  };

  const handleVariantChange = (index, field, value) => {
    const updated = [...(formData.variants || [])];
    const numericFields = ['costPrice', 'sellingPrice', 'stockQuantity'];
    
    // Handle colors as comma-separated values
    if (field === 'colors') {
      updated[index] = {
        ...updated[index],
        colors: typeof value === 'string' ? value.split(',').map(c => c.trim()).filter(Boolean) : []
      };
    } else {
      updated[index] = {
        ...updated[index],
        [field]: numericFields.includes(field) ? (value === '' ? 0 : parseFloat(value)) : value
      };
    }
    
    // Auto-calculate totalStockQuantity from all variants
    const totalStock = updated.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
    
    setFormData({ 
      ...formData, 
      variants: updated,
      totalStockQuantity: totalStock
    });
  };

  const addVariant = () => {
    const updated = [...(formData.variants || [])];
    const variantNumber = updated.length + 1;
    updated.push({
      variantId: `${formData.productId || 'V'}-VAR${variantNumber}`,
      size: '',
      colors: [],
      sku: '',
      barcode: '',
      costPrice: 0,
      sellingPrice: 0,
      stockQuantity: 0,
      images: []
    });
    
    // Auto-calculate totalStockQuantity
    const totalStock = updated.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
    
    setFormData({ 
      ...formData, 
      variants: updated,
      totalStockQuantity: totalStock
    });
  };

  const removeVariant = (index) => {
    const updated = [...(formData.variants || [])];
    updated.splice(index, 1);
    
    // Auto-calculate totalStockQuantity
    const totalStock = updated.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
    
    setFormData({ 
      ...formData, 
      variants: updated,
      totalStockQuantity: totalStock
    });
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = [...(formData.ingredients || [])];
    const numericFields = ['qty', 'costPerUnit', 'stockQuantity'];
    
    // Handle nested supplier fields
    if (field.startsWith('supplier.')) {
      const supplierField = field.split('.')[1];
      updated[index] = {
        ...updated[index],
        supplier: {
          ...(updated[index].supplier || {}),
          [supplierField]: value
        }
      };
    } else {
      updated[index] = {
        ...updated[index],
        [field]: numericFields.includes(field) ? (value === '' ? 0 : parseFloat(value)) : value
      };
    }
    
    setFormData({ ...formData, ingredients: updated });
  };

  const addIngredient = () => {
    const updated = [...(formData.ingredients || [])];
    updated.push({
      rawMaterialId: '',
      rawMaterialName: '',
      unit: 'kg',
      costPerUnit: 0,
      qty: 0,
      supplier: {
        name: '',
        phone: '',
        email: '',
        address: '',
        suppliesProducts: ''
      }
    });
    setFormData({ ...formData, ingredients: updated });
  };

  const removeIngredient = (index) => {
    const updated = [...(formData.ingredients || [])];
    updated.splice(index, 1);
    setFormData({ ...formData, ingredients: updated });
  };

  const handleTierChange = (index, field, value) => {
    const updated = [...(formData.wholesaleTiers || [])];
    updated[index] = {
      ...updated[index],
      [field]: value === '' ? 0 : parseFloat(value)
    };
    setFormData({ ...formData, wholesaleTiers: updated });
  };

  const addTier = () => {
    const updated = [...(formData.wholesaleTiers || [])];
    updated.push({ minQty: 1, pricePerUnit: 0 });
    setFormData({ ...formData, wholesaleTiers: updated });
  };

  const removeTier = (index) => {
    const updated = [...(formData.wholesaleTiers || [])];
    updated.splice(index, 1);
    setFormData({ ...formData, wholesaleTiers: updated });
  };

  const handleEdit = (product) => {
    const base = getDefaultFormData(businessType);
    setEditingId(product._id);

    // Extract supplier info from product
    const supplier = product.supplier ? {
      name: product.supplier.name || '',
      phone: product.supplier.phone || '',
      email: product.supplier.email || '',
      address: product.supplier.address || '',
      suppliesProducts: Array.isArray(product.supplier.suppliesProducts) 
        ? product.supplier.suppliesProducts.join(', ') 
        : (product.supplier.suppliesProducts || '')
    } : base.supplier;

    if (businessType === 'clothing') {
      setFormData({
        ...base,
        ...product,
        variants: (product.variants || []).map(v => ({
          ...v,
          colors: Array.isArray(v.colors) ? v.colors : (v.color ? [v.color] : []) // Handle both old and new schema
        })),
        supplier
      });
      return;
    }

    if (businessType === 'recipe') {
      setFormData({
        ...base,
        ...product,
        // Use the enriched ingredient data already returned by the API
        // (rawMaterialName, unit, costPerUnit are populated server-side)
        ingredients: (product.ingredients || []).map((ing) => ({
          rawMaterialId: ing.rawMaterialId || '',
          qty: ing.qty ?? 0,
          rawMaterialName: ing.rawMaterialName || '',
          unit: ing.unit || 'kg',
          costPerUnit: ing.costPerUnit ?? 0,
          supplier: ing.supplier || {
            name: '',
            phone: '',
            email: '',
            address: '',
            suppliesProducts: ''
          }
        })),
        supplier
      });
      return;
    }

    if (businessType === 'wholesale') {
      setFormData({
        ...base,
        ...product,
        wholesaleTiers: product.wholesaleTiers || [],
        supplier
      });
      return;
    }

    setFormData({ ...base, ...product, supplier });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const missingFields = validateRequiredFields();
    if (missingFields.length > 0) {
      const fieldLabels = missingFields.map((field) => field.label).join(', ');
      const errorMsg = `Please fill required fields: ${fieldLabels}`;
      setError(errorMsg);
      setToast({ type: 'warning', message: errorMsg });
      return;
    }

    // For clothing, validate that totalStockQuantity matches sum of variant stocks
    if (businessType === 'clothing' && formData.variants && formData.variants.length > 0) {
      const variantStockSum = formData.variants.reduce((sum, v) => sum + (v.stockQuantity || 0), 0);
      formData.totalStockQuantity = variantStockSum; // Auto-calculate
    }

    setLoading(true);

    try {
      // Prepare supplier data
      const supplierData = formData.supplier && formData.supplier.name ? {
        name: formData.supplier.name.trim(),
        phone: formData.supplier.phone.trim(),
        email: formData.supplier.email.trim(),
        address: formData.supplier.address.trim(),
        suppliesProducts: typeof formData.supplier.suppliesProducts === 'string'
          ? formData.supplier.suppliesProducts.split(',').map(s => s.trim()).filter(Boolean)
          : (formData.supplier.suppliesProducts || [])
      } : null;

      const submitData = {
        ...formData,
        shop: shopId,
        supplier: supplierData
      };

      if (editingId) {
        await axios.put(
          `${process.env.REACT_APP_API_URL}/products/${editingId}`,
          submitData,
          { headers }
        );
        setToast({ type: 'success', message: 'Product updated successfully' });
      } else {
        await axios.post(
          `${process.env.REACT_APP_API_URL}/products`,
          submitData,
          { headers }
        );
        setToast({ type: 'success', message: 'Product added successfully' });
      }

      fetchProducts();
      if (onProductAdded) {
        onProductAdded(); // Notify parent component to refresh
      }
      setFormData(getDefaultFormData(businessType));
      setEditingId(null);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to save product';
      setError(errorMsg);
      setToast({ type: 'error', message: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await axios.delete(
          `${process.env.REACT_APP_API_URL}/products/${id}`,
          { headers }
        );
        setToast({ type: 'success', message: 'Product deleted successfully' });
        fetchProducts();
        if (onProductAdded) {
          onProductAdded(); // Notify parent component to refresh
        }
      } catch (err) {
        const errorMsg = 'Failed to delete product';
        setError(errorMsg);
        setToast({ type: 'error', message: errorMsg });
      }
    }
  };

  const renderField = (field) => {
    const value = formData[field.name] ?? '';

    // Skip rendering read-only fields in forms - for clothing, show calculated value
    if (field.readOnly) {
      const displayValue = field.name === 'totalStockQuantity' && businessType === 'clothing'
        ? (formData.variants || []).reduce((sum, v) => sum + (v.stockQuantity || 0), 0)
        : value;
      
      return (
        <input
          key={field.name}
          type="text"
          name={field.name}
          value={displayValue}
          readOnly
          disabled
          style={{ backgroundColor: '#e8f5e9', cursor: 'not-allowed', fontWeight: '600', color: '#28a745' }}
          placeholder="Auto-calculated from variants"
        />
      );
    }

    // Special handling for category field
    if (field.name === 'category') {
      return (
        <div key={field.name}>
          {categories.length > 0 ? (
            <div className="category-dropdown-wrapper">
              <select
                name={field.name}
                value={value}
                onChange={handleChange}
                required={field.required}
              >
                <option value="">-- Select Category --</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                <option value="__ADD_NEW__">+ Add New Category</option>
              </select>
              {value === '__ADD_NEW__' && !showCategoryInput && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowCategoryInput(true);
                    setFormData({ ...formData, category: '' });
                  }}
                >
                  Add New
                </button>
              )}
            </div>
          ) : null}
          
          {(showCategoryInput || categories.length === 0) && (
            <div className="category-add-inline">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Enter new category name"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={handleAddCategory}
              >
                Save
              </button>
              {categories.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowCategoryInput(false);
                    setNewCategoryName('');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          )}
          
          {!showCategoryInput && categories.length === 0 && (
            <input
              type="text"
              name={field.name}
              value={value}
              onChange={handleChange}
              required={field.required}
              placeholder="Enter category name"
            />
          )}
        </div>
      );
    }

    // Special handling for supplier field
    if (field.name === 'supplier') {
      return (
        <select
          key={field.name}
          name={field.name}
          value={value}
          onChange={handleChange}
          required={field.required}
        >
          <option value="">-- Select Supplier --</option>
          {suppliers.map((supp) => (
            <option key={supp._id} value={supp.name}>
              {supp.name}
            </option>
          ))}
        </select>
      );
    }

    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            key={field.name}
            name={field.name}
            value={value}
            onChange={handleChange}
            rows="3"
            placeholder={field.label}
            required={field.required}
          />
        );
      case 'select':
        return (
          <select
            key={field.name}
            name={field.name}
            value={value}
            onChange={handleChange}
            required={field.required}
          >
            <option value="">-- Select {field.label} --</option>
            {field.options?.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      case 'number':
        return (
          <input
            key={field.name}
            type="number"
            name={field.name}
            value={value}
            onChange={handleChange}
            step={field.name.toLowerCase().includes('price') ? '0.01' : '1'}
            min="0"
            required={field.required}
            placeholder={field.label}
          />
        );
      case 'date':
        return (
          <input
            key={field.name}
            type="date"
            name={field.name}
            value={value}
            onChange={handleChange}
            required={field.required}
          />
        );
      default:
        return (
          <input
            key={field.name}
            type="text"
            name={field.name}
            value={value}
            onChange={handleChange}
            required={field.required}
            placeholder={field.label}
          />
        );
    }
  };

  const getStockDisplay = (product) => {
    if (businessType === 'clothing') {
      return (product.variants || []).reduce(
        (sum, variant) => sum + (variant.stockQuantity || 0),
        0
      );
    }

    if (businessType === 'wholesale') {
      return product.stockInUnits ?? 0;
    }

    if (businessType === 'recipe') {
      return '-';
    }

    return product.stockQuantity ?? 0;
  };

  const getPriceDisplay = (product) => {
    if (businessType === 'clothing') {
      const prices = (product.variants || []).map((v) => v.sellingPrice || 0);
      if (prices.length === 0) return '-';
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
    }

    if (businessType === 'wholesale') {
      return `Rs ${(product.retailPricePerUnit || 0).toFixed(2)}`;
    }

    if (businessType === 'recipe') {
      return `Rs ${(product.sellingPrice || 0).toFixed(2)}`;
    }

    return `Rs ${(product.sellingPrice || 0).toFixed(2)}`;
  };

  return (
    <div className="product-management">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="header">
        <div>
          <h2>Add Product</h2>
          {businessType && (
            <p style={{ color: '#666', marginTop: '5px', fontSize: '14px' }}>
              {businessTypeConfig.label} • {businessTypeConfig.description}
            </p>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} className="product-form">
          <div className="form-section">
            <h3>Basic Information</h3>
            <div className="form-row">
              {getFieldsBySection(businessType, 'basicInfo').map((field) => (
                <div key={field.name} className="form-group">
                  <label>{field.label} {field.required && '*'}</label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          </div>

          {getFieldsBySection(businessType, 'inventory').length > 0 && (
            <div className="form-section">
              <h3>Inventory</h3>
              <div className="form-row">
                {getFieldsBySection(businessType, 'inventory').map((field) => (
                  <div key={field.name} className="form-group">
                    <label>{field.label} {field.required && '*'}</label>
                    {renderField(field)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {businessType === 'clothing' && (
            <div className="form-section">
              <h3>Variants (At least 1 required) *</h3>
              <button type="button" className="btn-secondary" onClick={addVariant}>
                Add Variant
              </button>
              {(formData.variants || []).length === 0 ? (
                <p className="variant-warning">At least one variant is required for clothing products.</p>
              ) : (
                <>
                  <div className="variant-total-info">
                    <strong>Total Stock (All Variants): </strong>
                    <span className="stock-total">
                      {(formData.variants || []).reduce((sum, v) => sum + (v.stockQuantity || 0), 0)} units
                    </span>
                  </div>
                  {(formData.variants || []).map((variant, idx) => (
                    <div key={`variant-${idx}`} className="variant-card">
                      <h4>Variant #{idx + 1}</h4>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Variant ID *</label>
                          <input
                            type="text"
                            value={variant.variantId || ''}
                            onChange={(e) => handleVariantChange(idx, 'variantId', e.target.value)}
                            placeholder="V-001"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Size *</label>
                          <input
                            type="text"
                            value={variant.size || ''}
                            onChange={(e) => handleVariantChange(idx, 'size', e.target.value)}
                            placeholder="M, L, XL"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Colors (comma-separated) *</label>
                          <input
                            type="text"
                            value={Array.isArray(variant.colors) ? variant.colors.join(', ') : ''}
                            onChange={(e) => handleVariantChange(idx, 'colors', e.target.value)}
                            placeholder="Red, Blue, Green"
                            required
                          />
                          <small>Enter multiple colors separated by commas</small>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>SKU *</label>
                          <input
                            type="text"
                            value={variant.sku || ''}
                            onChange={(e) => handleVariantChange(idx, 'sku', e.target.value)}
                            placeholder="SKU-001"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Barcode</label>
                          <input
                            type="text"
                            value={variant.barcode || ''}
                            onChange={(e) => handleVariantChange(idx, 'barcode', e.target.value)}
                            placeholder="1234567890"
                          />
                        </div>
                        <div className="form-group">
                          <label>Cost Price *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={variant.costPrice || 0}
                            onChange={(e) => handleVariantChange(idx, 'costPrice', e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Selling Price *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={variant.sellingPrice || 0}
                            onChange={(e) => handleVariantChange(idx, 'sellingPrice', e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Stock Quantity *</label>
                          <input
                            type="number"
                            min="0"
                            value={variant.stockQuantity || 0}
                            onChange={(e) => handleVariantChange(idx, 'stockQuantity', e.target.value)}
                            required
                          />
                          <small>Total: {(formData.variants || []).reduce((sum, v) => sum + (v.stockQuantity || 0), 0)} units</small>
                        </div>
                        <div className="form-group" style={{ alignSelf: 'flex-end' }}>
                          <button type="button" className="btn-danger" onClick={() => removeVariant(idx)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}          {businessType === 'recipe' && (
            <div className="form-section">
              <h3>Ingredients</h3>
              <button type="button" className="btn-secondary" onClick={addIngredient}>
                Add Ingredient
              </button>
              {(formData.ingredients || []).length === 0 ? (
                <p style={{ color: '#666', marginTop: '10px' }}>No ingredients added yet.</p>
              ) : (
                (formData.ingredients || []).map((ingredient, idx) => (
                  <div key={`ingredient-${idx}`} style={{ marginTop: '15px', padding: '15px', border: '1px solid #ddd', borderRadius: '5px' }}>
                    <h4 style={{ marginBottom: '10px', color: '#333' }}>Ingredient #{idx + 1}</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Raw Material ID (optional)</label>
                        <input
                          type="text"
                          value={ingredient.rawMaterialId || ''}
                          onChange={(e) => handleIngredientChange(idx, 'rawMaterialId', e.target.value)}
                          placeholder="Existing raw material id"
                        />
                      </div>
                      <div className="form-group">
                        <label>Raw Material Name</label>
                        <input
                          type="text"
                          value={ingredient.rawMaterialName || ''}
                          onChange={(e) => handleIngredientChange(idx, 'rawMaterialName', e.target.value)}
                          placeholder="Flour"
                        />
                      </div>
                      <div className="form-group">
                        <label>Unit</label>
                        <select
                          value={ingredient.unit || 'kg'}
                          onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                        >
                          {['kg', 'gram', 'liter', 'ml', 'piece'].map((unit) => (
                            <option key={unit} value={unit}>{unit}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Cost Per Unit</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={ingredient.costPerUnit || 0}
                          onChange={(e) => handleIngredientChange(idx, 'costPerUnit', e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Qty Used</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={ingredient.qty || 0}
                          onChange={(e) => handleIngredientChange(idx, 'qty', e.target.value)}
                        />
                      </div>
                    </div>
                    
                    <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '5px' }}>
                      <h5 style={{ marginBottom: '10px', fontSize: '14px', color: '#555' }}>Supplier Info (for new raw materials)</h5>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Supplier Name</label>
                          <input
                            type="text"
                            value={ingredient.supplier?.name || ''}
                            onChange={(e) => handleIngredientChange(idx, 'supplier.name', e.target.value)}
                            placeholder="ABC Suppliers"
                          />
                        </div>
                        <div className="form-group">
                          <label>Phone</label>
                          <input
                            type="text"
                            value={ingredient.supplier?.phone || ''}
                            onChange={(e) => handleIngredientChange(idx, 'supplier.phone', e.target.value)}
                            placeholder="0300-1234567"
                          />
                        </div>
                        <div className="form-group">
                          <label>Email</label>
                          <input
                            type="email"
                            value={ingredient.supplier?.email || ''}
                            onChange={(e) => handleIngredientChange(idx, 'supplier.email', e.target.value)}
                            placeholder="supplier@example.com"
                          />
                        </div>
                        <div className="form-group">
                          <label>Address</label>
                          <input
                            type="text"
                            value={ingredient.supplier?.address || ''}
                            onChange={(e) => handleIngredientChange(idx, 'supplier.address', e.target.value)}
                            placeholder="123 Main St"
                          />
                        </div>
                        <div className="form-group">
                          <label>Products Supplied</label>
                          <input
                            type="text"
                            value={ingredient.supplier?.suppliesProducts || ''}
                            onChange={(e) => handleIngredientChange(idx, 'supplier.suppliesProducts', e.target.value)}
                            placeholder="Flour, Rice, Sugar"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ marginTop: '10px' }}>
                      <button type="button" className="btn-danger" onClick={() => removeIngredient(idx)}>
                        Remove Ingredient
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="form-section">
            <h3>Pricing</h3>
            <div className="form-row">
              {getFieldsBySection(businessType, 'pricing').map((field) => (
                <div key={field.name} className="form-group">
                  <label>{field.label} {field.required && '*'}</label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          </div>

          {getFieldsBySection(businessType, 'supplier').length > 0 && (
            <div className="form-section">
              <h3>Supplier Information</h3>
              <div className="form-row">
                {getFieldsBySection(businessType, 'supplier').map((field) => (
                  <div key={field.name} className="form-group">
                    <label>{field.label} {field.required && '*'}</label>
                    {renderField(field)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {businessType === 'wholesale' && (
            <div className="form-section">
              <h3>Wholesale Tiers</h3>
              <button type="button" className="btn-secondary" onClick={addTier}>
                Add Tier
              </button>
              {(formData.wholesaleTiers || []).length === 0 ? (
                <p style={{ color: '#666', marginTop: '10px' }}>No tiers added yet.</p>
              ) : (
                (formData.wholesaleTiers || []).map((tier, idx) => (
                  <div key={`tier-${idx}`} className="form-row" style={{ marginTop: '10px' }}>
                    <div className="form-group">
                      <label>Min Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={tier.minQty || 0}
                        onChange={(e) => handleTierChange(idx, 'minQty', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Price Per Unit</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={tier.pricePerUnit || 0}
                        onChange={(e) => handleTierChange(idx, 'pricePerUnit', e.target.value)}
                      />
                    </div>
                    <div className="form-group" style={{ alignSelf: 'flex-end' }}>
                      <button type="button" className="btn-danger" onClick={() => removeTier(idx)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {getFieldsBySection(businessType, 'additional').length > 0 && (
            <div className="form-section">
              <h3>Additional Information</h3>
              <div className="form-row">
                {getFieldsBySection(businessType, 'additional').map((field) => (
                  <div key={field.name} className="form-group">
                    <label>{field.label} {field.required && '*'}</label>
                    {renderField(field)}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="form-actions">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : editingId ? 'Update Product' : 'Save Product'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormData(getDefaultFormData(businessType));
                setEditingId(null);
              }}
              className="btn-secondary"
            >
              Reset Form
            </button>
          </div>
        </form>
    </div>
  );
};

export default ProductManagement;
