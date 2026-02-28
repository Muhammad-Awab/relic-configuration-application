import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ProductManagement from './ProductManagement';
import Analytics from './Analytics';
import './AdminDashboard.css';

const AdminDashboard = ({ user, shopId, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [shopInfo, setShopInfo] = useState(null);
  const [shopkeepers, setShopkeepers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showNewShopkeeperForm, setShowNewShopkeeperForm] = useState(false);
  const [newShopkeeperData, setNewShopkeeperData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierFormData, setSupplierFormData] = useState({
    name: '',
    contactNumber: '',
    email: '',
    address: '',
    notes: '',
    isActive: true
  });
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (shopId) {
      fetchShopInfo();
      fetchShopkeepers();
      fetchCategories();
      fetchSuppliers();
      fetchProducts();
    }
  }, []);

  const fetchShopInfo = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/admin/shop`,
        { headers }
      );
      setShopInfo(response.data.shop);
    } catch (error) {
      console.error('Failed to fetch shop info:', error);
    }
  };

  const fetchShopkeepers = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/admin/shopkeepers`,
        { headers }
      );
      setShopkeepers(response.data.shopkeepers);
    } catch (error) {
      console.error('Failed to fetch shopkeepers:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/categories?shop=${shopId}`,
        { headers }
      );
      setCategories(response.data.categories || []);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/suppliers?shop=${shopId}`,
        { headers }
      );
      setSuppliers(response.data.suppliers || []);
    } catch (error) {
      console.error('Failed to fetch suppliers:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products?shop=${shopId}`,
        { headers }
      );
      setProducts(response.data.products || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const getStockDisplay = (product) => {
    const businessType = shopInfo?.businessType;
    
    if (businessType === 'clothing') {
      return (product.variants || []).reduce(
        (sum, variant) => sum + (variant.stockQuantity || 0),
        0
      );
    }

    if (businessType === 'wholesale') {
      if (Array.isArray(product.variants) && product.variants.length > 0) {
        return product.variants.reduce(
          (sum, variant) => sum + (variant.stockInUnits || 0),
          0
        );
      }
      return product.stockInUnits ?? 0;
    }

    if (businessType === 'recipe') {
      return '-';
    }

    // Product business type
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants.reduce(
        (sum, variant) => sum + (variant.stockQuantity || 0),
        0
      );
    }
    return product.stockQuantity ?? 0;
  };

  const getPriceDisplay = (product) => {
    const businessType = shopInfo?.businessType;
    
    if (businessType === 'clothing') {
      const prices = (product.variants || []).map((v) => v.sellingPrice || 0);
      if (prices.length === 0) return '-';
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
    }

    if (businessType === 'wholesale') {
      if (Array.isArray(product.variants) && product.variants.length > 0) {
        const prices = product.variants.map((v) => v.retailPricePerUnit || 0);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
      }
      return `Rs ${(product.retailPricePerUnit || 0).toFixed(2)}`;
    }

    if (businessType === 'recipe') {
      if (Array.isArray(product.variants) && product.variants.length > 0) {
        const prices = product.variants.map((v) => v.sellingPrice || 0);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
      }
      return `Rs ${(product.sellingPrice || 0).toFixed(2)}`;
    }

    // Product business type
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      const prices = product.variants.map((v) => v.sellingPrice || 0);
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
    }
    return `Rs ${(product.sellingPrice || 0).toFixed(2)}`;
  };

  const handleCreateShopkeeper = async (e) => {
    e.preventDefault();
    if (!newShopkeeperData.name || !newShopkeeperData.email || !newShopkeeperData.password) {
      alert('Please fill in all fields');
      return;
    }

    if (newShopkeeperData.password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/admin/shopkeepers`,
        newShopkeeperData,
        { headers }
      );
      alert(`Shopkeeper created successfully!\nEmail: ${response.data.shopkeeper.email}`);
      setNewShopkeeperData({ name: '', email: '', password: '' });
      setShowNewShopkeeperForm(false);
      fetchShopkeepers();
    } catch (error) {
      console.error('Failed to create shopkeeper:', error);
      alert(error.response?.data?.message || 'Failed to create shopkeeper');
    }
  };

  const handleDeactivateShopkeeper = async (shopkeeperId) => {
    if (!window.confirm('Are you sure you want to deactivate this shopkeeper?')) return;
    
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/admin/shopkeepers/${shopkeeperId}/deactivate`,
        {},
        { headers }
      );
      fetchShopkeepers();
    } catch (error) {
      console.error('Failed to deactivate shopkeeper:', error);
      alert('Failed to deactivate shopkeeper');
    }
  };

  const handleActivateShopkeeper = async (shopkeeperId) => {
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/admin/shopkeepers/${shopkeeperId}/activate`,
        {},
        { headers }
      );
      fetchShopkeepers();
    } catch (error) {
      console.error('Failed to activate shopkeeper:', error);
      alert('Failed to activate shopkeeper');
    }
  };

  const handleSupplierFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSupplierFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    if (!supplierFormData.name) {
      alert('Supplier name is required');
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/suppliers`,
        { ...supplierFormData, shop: shopId },
        { headers }
      );
      
      setSuppliers([...suppliers, response.data.supplier]);
      setSupplierFormData({
        name: '',
        contactNumber: '',
        email: '',
        address: '',
        notes: '',
        isActive: true
      });
      setShowSupplierForm(false);
      alert('Supplier added successfully');
    } catch (error) {
      console.error('Failed to add supplier:', error);
      alert(error.response?.data?.message || 'Failed to add supplier');
    }
  };

  const handleEditSupplier = (supplier) => {
    setEditingSupplier(supplier);
    setSupplierFormData({
      name: supplier.name,
      contactNumber: supplier.contactNumber || '',
      email: supplier.email || '',
      address: supplier.address || '',
      notes: supplier.notes || '',
      isActive: supplier.isActive
    });
    setShowSupplierForm(true);
    setActiveTab('add-supplier');
  };

  const handleUpdateSupplier = async (e) => {
    e.preventDefault();
    if (!supplierFormData.name) {
      alert('Supplier name is required');
      return;
    }

    try {
      const response = await axios.put(
        `${process.env.REACT_APP_API_URL}/suppliers/${editingSupplier._id}`,
        { ...supplierFormData, shop: shopId },
        { headers }
      );
      
      setSuppliers(suppliers.map((s) => 
        s._id === editingSupplier._id ? response.data.supplier : s
      ));
      setSupplierFormData({
        name: '',
        contactNumber: '',
        email: '',
        address: '',
        notes: '',
        isActive: true
      });
      setEditingSupplier(null);
      setShowSupplierForm(false);
      alert('Supplier updated successfully');
    } catch (error) {
      console.error('Failed to update supplier:', error);
      alert(error.response?.data?.message || 'Failed to update supplier');
    }
  };

  const handleDeleteSupplier = async (supplierId) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) {
      return;
    }

    try {
      await axios.delete(
        `${process.env.REACT_APP_API_URL}/suppliers/${supplierId}`,
        { headers }
      );
      setSuppliers(suppliers.filter((s) => s._id !== supplierId));
      alert('Supplier deleted successfully');
    } catch (error) {
      console.error('Failed to delete supplier:', error);
      alert(error.response?.data?.message || 'Failed to delete supplier');
    }
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setActiveTab('add-product');
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(
        `${process.env.REACT_APP_API_URL}/products/${productId}`,
        { headers }
      );
      setProducts(products.filter((p) => p._id !== productId));
      alert('Product deleted successfully');
    } catch (error) {
      console.error('Failed to delete product:', error);
      alert(error.response?.data?.message || 'Failed to delete product');
    }
  };

  const handleProductEditComplete = () => {
    setEditingProduct(null);
    fetchProducts();
  };

  const handleToggleSupplierStatus = async (supplierId, currentStatus) => {
    try {
      const response = await axios.put(
        `${process.env.REACT_APP_API_URL}/suppliers/${supplierId}`,
        { isActive: !currentStatus, shop: shopId },
        { headers }
      );
      setSuppliers(suppliers.map((s) => 
        s._id === supplierId ? response.data.supplier : s
      ));
    } catch (error) {
      console.error('Failed to update supplier status:', error);
      alert('Failed to update supplier status');
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="navbar">
        <div className="logo">
          <h1>Admin Dashboard</h1>
        </div>
        <div className="user-info">
          <span>{user.name}</span>
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </div>

      <div className="container">
        <div className="sidebar">
          <button
            className={`nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`nav-btn ${activeTab === 'shopkeepers' ? 'active' : ''}`}
            onClick={() => setActiveTab('shopkeepers')}
          >
            Shopkeepers
          </button>
          <button
            className={`nav-btn ${activeTab === 'add-product' ? 'active' : ''}`}
            onClick={() => setActiveTab('add-product')}
          >
            Add Product
          </button>
          <button
            className={`nav-btn ${activeTab === 'all-products' ? 'active' : ''}`}
            onClick={() => setActiveTab('all-products')}
          >
            All Products
          </button>
          <button
            className={`nav-btn ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            Categories
          </button>
          <button
            className={`nav-btn ${activeTab === 'add-supplier' ? 'active' : ''}`}
            onClick={() => setActiveTab('add-supplier')}
          >
            Add Supplier
          </button>
          <button
            className={`nav-btn ${activeTab === 'all-suppliers' ? 'active' : ''}`}
            onClick={() => setActiveTab('all-suppliers')}
          >
            All Suppliers
          </button>
          <button
            className={`nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
        </div>

        <div className="main-content">
          {activeTab === 'overview' && (
            <div className="overview-section">
              <h2>Shop Overview</h2>
              {shopInfo && (
                <div className="shop-info-card">
                  <h3>{shopInfo.name}</h3>
                  <p>{shopInfo.description}</p>
                  <div className="shop-details">
                    <div className="detail-row">
                      <span>Location:</span>
                      <span>{shopInfo.location?.city || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <span>Status:</span>
                      <span className={shopInfo.isActive ? 'active' : 'inactive'}>
                        {shopInfo.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <h4>Enabled Features</h4>
                  <div className="features-grid">
                    {shopInfo.enabledFeatures && Object.entries(shopInfo.enabledFeatures).map(([key, value]) => (
                      <div key={key} className="feature-item">
                        <span className={value ? 'enabled' : 'disabled'}>
                          {value ? 'Enabled' : 'Disabled'} - {key}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'shopkeepers' && (
            <div className="shopkeepers-section">
              <div className="section-header">
                <h2>Manage Shopkeepers</h2>
                <button
                  onClick={() => setShowNewShopkeeperForm(!showNewShopkeeperForm)}
                  className="btn-primary"
                >
                  {showNewShopkeeperForm ? 'Cancel' : 'Add New Shopkeeper'}
                </button>
              </div>

              {showNewShopkeeperForm && (
                <form onSubmit={handleCreateShopkeeper} className="shopkeeper-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Name *</label>
                      <input
                        type="text"
                        value={newShopkeeperData.name}
                        onChange={(e) => setNewShopkeeperData({ ...newShopkeeperData, name: e.target.value })}
                        placeholder="Enter shopkeeper name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Email *</label>
                      <input
                        type="email"
                        value={newShopkeeperData.email}
                        onChange={(e) => setNewShopkeeperData({ ...newShopkeeperData, email: e.target.value })}
                        placeholder="shopkeeper@example.com"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={newShopkeeperData.password}
                      onChange={(e) => setNewShopkeeperData({ ...newShopkeeperData, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                      minLength="6"
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary">Create Shopkeeper</button>
                </form>
              )}

              <div className="shopkeepers-table">
                <h3>All Shopkeepers ({shopkeepers.length})</h3>
                {shopkeepers.length === 0 ? (
                  <p>No shopkeepers yet. Create one to get started!</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shopkeepers.map((shopkeeper) => (
                        <tr key={shopkeeper._id}>
                          <td>{shopkeeper.name}</td>
                          <td>{shopkeeper.email}</td>
                          <td>
                            <span className={shopkeeper.isActive ? 'active' : 'inactive'}>
                              {shopkeeper.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            {shopkeeper.isActive ? (
                              <button
                                onClick={() => handleDeactivateShopkeeper(shopkeeper._id)}
                                className="btn-danger"
                              >
                                Deactivate
                              </button>
                            ) : (
                              <button
                                onClick={() => handleActivateShopkeeper(shopkeeper._id)}
                                className="btn-primary"
                              >
                                Activate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'add-product' && (
            <ProductManagement 
              shopId={shopId} 
              businessType={shopInfo?.businessType}
              onProductAdded={fetchProducts}
              productToEdit={editingProduct}
              onEditComplete={handleProductEditComplete}
            />
          )}

          {activeTab === 'all-products' && (
            <div className="content-section">
              <h2>All Products</h2>
              <div className="data-table">
                {products.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
                    No products found. Click "Add Product" to get started.
                  </p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Product ID</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Stock</th>
                        <th>Price</th>
                        <th>Supplier</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product._id}>
                          <td><strong>{product.productId || '-'}</strong></td>
                          <td>{product.name}</td>
                          <td>{product.category || '-'}</td>
                          <td>{getStockDisplay(product)}</td>
                          <td>{getPriceDisplay(product)}</td>
                          <td>
                            {product.supplier?.name ? (
                              <div style={{ fontSize: '12px' }}>
                                <div style={{ fontWeight: '500' }}>{product.supplier.name}</div>
                                <div style={{ color: '#666' }}>{product.supplier.contactNumber}</div>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                className="btn-edit"
                                onClick={() => handleEditProduct(product)}
                                title="Edit Product"
                              >
                                Edit
                              </button>
                              <button
                                className="btn-delete"
                                onClick={() => handleDeleteProduct(product._id)}
                                title="Delete Product"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="content-section">
              <h2>Categories</h2>
              <div className="data-table">
                {categories.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Products Count</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((category) => (
                        <tr key={category._id}>
                          <td>{category.name}</td>
                          <td>{category.products ? category.products.length : 0}</td>
                          <td>
                            <span className="badge">Active</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>No categories found</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'add-supplier' && (
            <div className="content-section">
              <h2>{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</h2>
              
              {!showSupplierForm && !editingSupplier && (
                <button
                  onClick={() => setShowSupplierForm(true)}
                  className="btn-primary"
                  style={{ marginBottom: '20px' }}
                >
                  + Create Supplier
                </button>
              )}

              {(showSupplierForm || editingSupplier) && (
                <form onSubmit={editingSupplier ? handleUpdateSupplier : handleAddSupplier} className="supplier-form">
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Supplier Name *</label>
                      <input
                        type="text"
                        name="name"
                        value={supplierFormData.name}
                        onChange={handleSupplierFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Contact Number *</label>
                      <input
                        type="text"
                        name="contactNumber"
                        value={supplierFormData.contactNumber}
                        onChange={handleSupplierFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        name="email"
                        value={supplierFormData.email}
                        onChange={handleSupplierFormChange}
                      />
                    </div>

                    <div className="form-group">
                      <label>Address</label>
                      <input
                        type="text"
                        name="address"
                        value={supplierFormData.address}
                        onChange={handleSupplierFormChange}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Notes</label>
                    <textarea
                      name="notes"
                      value={supplierFormData.notes}
                      onChange={handleSupplierFormChange}
                      rows="3"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={supplierFormData.isActive}
                        onChange={handleSupplierFormChange}
                        style={{ marginRight: '8px' }}
                      />
                      Active Status
                    </label>
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="btn-primary">
                      {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSupplierForm(false);
                        setEditingSupplier(null);
                        setSupplierFormData({
                          name: '',
                          contactNumber: '',
                          email: '',
                          address: '',
                          notes: '',
                          isActive: true
                        });
                      }}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'all-suppliers' && (
            <div className="content-section">
              <h2>All Suppliers</h2>
              <div className="data-table">
                {suppliers.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Contact Number</th>
                        <th>Email</th>
                        <th>Address</th>
                        <th>Products Supplied</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suppliers.map((supplier) => (
                        <tr key={supplier._id}>
                          <td><strong>{supplier.name}</strong></td>
                          <td>{supplier.contactNumber || '-'}</td>
                          <td>{supplier.email || '-'}</td>
                          <td>{supplier.address || '-'}</td>
                          <td>{supplier.suppliesProducts ? supplier.suppliesProducts.length : 0}</td>
                          <td>
                            <span className={`badge ${supplier.isActive ? 'active' : 'inactive'}`}>
                              {supplier.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => handleEditSupplier(supplier)}
                              className="btn-secondary"
                              style={{ fontSize: '12px', padding: '5px 10px', marginRight: '6px' }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleToggleSupplierStatus(supplier._id, supplier.isActive)}
                              className={supplier.isActive ? 'btn-warning' : 'btn-primary'}
                              style={{ fontSize: '12px', padding: '5px 10px', marginRight: '6px' }}
                            >
                              {supplier.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              onClick={() => handleDeleteSupplier(supplier._id)}
                              className="btn-danger"
                              style={{ fontSize: '12px', padding: '5px 10px' }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
                    No suppliers found. Click "Add Supplier" to get started.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <Analytics shopId={shopId} />
          )}

        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
