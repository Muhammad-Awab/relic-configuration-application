import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ProductManagement.css';

const ProductManagement = ({ shopId }) => {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    barcode: '',
    sku: '',
    quantityPerBox: 1,
    boxesInStock: 0,
    reorderLevel: 10
  });
  const [versions, setVersions] = useState([{
    versionNumber: '',
    manufacturer: '',
    purchasePrice: '',
    sellingPrice: '',
    costPerUnit: ''
  }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products?shop=${shopId}`,
        { headers }
      );
      setProducts(response.data.products);
    } catch (err) {
      setError('Failed to fetch products');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'quantity' || name === 'quantityPerBox' || name === 'boxesInStock' || name === 'reorderLevel' 
        ? parseInt(value) 
        : value
    });
  };

  const handleVersionChange = (index, field, value) => {
    const newVersions = [...versions];
    if (!newVersions[index]) {
      newVersions[index] = {};
    }
    newVersions[index][field] = value;
    setVersions(newVersions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        ...formData,
        shop: shopId,
        versions
      };

      if (editingId) {
        await axios.put(
          `${process.env.REACT_APP_API_URL}/products/${editingId}`,
          data,
          { headers }
        );
      } else {
        await axios.post(
          `${process.env.REACT_APP_API_URL}/products`,
          data,
          { headers }
        );
      }

      fetchProducts();
      setShowForm(false);
      resetForm();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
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
        fetchProducts();
      } catch (err) {
        setError('Failed to delete product');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      description: '',
      barcode: '',
      sku: '',
      quantityPerBox: 1,
      boxesInStock: 0,
      reorderLevel: 10
    });
    setVersions([{
      versionNumber: '',
      manufacturer: '',
      purchasePrice: '',
      sellingPrice: '',
      costPerUnit: ''
    }]);
    setEditingId(null);
  };

  return (
    <div className="product-management">
      <div className="header">
        <h2>Product Management</h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? 'Cancel' : 'Add Product'}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="product-form">
          <div className="form-row">
            <div className="form-group">
              <label>Product Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Barcode</label>
              <input
                type="text"
                name="barcode"
                value={formData.barcode}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>SKU</label>
              <input
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Quantity Per Box *</label>
              <input
                type="number"
                name="quantityPerBox"
                value={formData.quantityPerBox}
                onChange={handleChange}
                min="1"
                required
              />
            </div>
            <div className="form-group">
              <label>Boxes In Stock *</label>
              <input
                type="number"
                name="boxesInStock"
                value={formData.boxesInStock}
                onChange={handleChange}
                min="0"
                required
              />
            </div>
            <div className="form-group">
              <label>Reorder Level</label>
              <input
                type="number"
                name="reorderLevel"
                value={formData.reorderLevel}
                onChange={handleChange}
                min="0"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Total Quantity (Calculated)</label>
              <input
                type="number"
                value={formData.quantityPerBox * formData.boxesInStock}
                disabled
                style={{ background: '#f5f5f5' }}
              />
              <small style={{ color: '#666' }}>Boxes × Quantity per box</small>
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
            />
          </div>

          <div className="versions-section">
            <h3>Product Versions (At least one required) *</h3>
            {versions.map((version, index) => (
              <div key={index} className="version-form">
                <h4>Version {index + 1}</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Version Number *</label>
                    <input
                      type="text"
                      value={version.versionNumber || ''}
                      onChange={(e) => handleVersionChange(index, 'versionNumber', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Manufacturer *</label>
                    <input
                      type="text"
                      value={version.manufacturer || ''}
                      onChange={(e) => handleVersionChange(index, 'manufacturer', e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Purchase Price *</label>
                    <input
                      type="number"
                      value={version.purchasePrice || ''}
                      onChange={(e) => handleVersionChange(index, 'purchasePrice', parseFloat(e.target.value))}
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Selling Price *</label>
                    <input
                      type="number"
                      value={version.sellingPrice || ''}
                      onChange={(e) => handleVersionChange(index, 'sellingPrice', parseFloat(e.target.value))}
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Cost Per Unit</label>
                    <input
                      type="number"
                      value={version.costPerUnit || ''}
                      onChange={(e) => handleVersionChange(index, 'costPerUnit', parseFloat(e.target.value))}
                      step="0.01"
                      min="0"
                      placeholder="Defaults to purchase price"
                    />
                  </div>
                </div>
                {versions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setVersions(versions.filter((_, i) => i !== index))}
                    className="btn-danger"
                  >
                    Remove Version
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setVersions([...versions, {
                versionNumber: '',
                manufacturer: '',
                purchasePrice: '',
                sellingPrice: '',
                costPerUnit: ''
              }])}
              className="btn-secondary"
            >
              Add Another Version
            </button>
          </div>

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Saving...' : 'Save Product'}
          </button>
        </form>
      )}

      <div className="products-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Barcode</th>
              <th>SKU</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{product.category}</td>
                <td>{product.quantity}</td>
                <td>{product.barcode || '-'}</td>
                <td>{product.sku || '-'}</td>
                <td>
                  <button
                    onClick={() => handleDelete(product._id)}
                    className="btn-danger"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProductManagement;
