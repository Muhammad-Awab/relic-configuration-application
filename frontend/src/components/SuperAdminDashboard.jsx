import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SuperAdminDashboard.css';
import BusinessTypeManagement from './BusinessTypeManagement';

const SuperAdminDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('shops');
  const [shops, setShops] = useState([]);
  const [users, setUsers] = useState([]);
  const [showNewShopForm, setShowNewShopForm] = useState(false);
  const [showFeaturesModal, setShowFeaturesModal] = useState(false);
  const [showBusinessTypeModal, setShowBusinessTypeModal] = useState(false);
  const [selectedShop, setSelectedShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newShopData, setNewShopData] = useState({
    shopName: '',
    shopDescription: '',
    businessType: 'product', // Default to product-based
    location: { address: '', city: '', state: '', zipCode: '' },
    ownerName: '',
    ownerEmail: '',
    ownerPassword: ''
  });
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const shopsRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/superadmin/shops`,
        { headers }
      );
      setShops(shopsRes.data.shops);

      const usersRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/superadmin/users`,
        { headers }
      );
      setUsers(usersRes.data.users);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShop = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!newShopData.shopName || !newShopData.businessType || !newShopData.ownerName || !newShopData.ownerEmail || !newShopData.ownerPassword) {
      alert('Please fill in all required fields');
      return;
    }

    // Validate email format
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(newShopData.ownerEmail)) {
      alert('Please enter a valid email address');
      return;
    }

    // Validate password length
    if (newShopData.ownerPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    try {
      setLoading(true);

      // Step 1: Create the user (shopkeeper) first
      const userResponse = await axios.post(
        `${process.env.REACT_APP_API_URL}/auth/register`,
        {
          name: newShopData.ownerName,
          email: newShopData.ownerEmail,
          password: newShopData.ownerPassword,
          role: 'shopkeeper'
        },
        { headers }
      );

      // Step 2: Create the shop with business type
      const shopResponse = await axios.post(
        `${process.env.REACT_APP_API_URL}/auth/shop/create-with-type`,
        {
          shopName: newShopData.shopName,
          shopDescription: newShopData.shopDescription,
          businessType: newShopData.businessType,
          ownerEmail: newShopData.ownerEmail,
          ownerName: newShopData.ownerName,
          location: newShopData.location,
          currency: 'USD'
        },
        { headers }
      );

      alert(`✅ Shop created successfully!\n\nBusiness Type: ${newShopData.businessType}\nOwner Email: ${newShopData.ownerEmail}\n\nThe owner can now login with their credentials.`);
      
      // Reset form
      setNewShopData({
        shopName: '',
        shopDescription: '',
        businessType: 'product',
        location: { address: '', city: '', state: '', zipCode: '' },
        ownerName: '',
        ownerEmail: '',
        ownerPassword: ''
      });
      setShowNewShopForm(false);
      fetchData();
    } catch (error) {
      console.error('Failed to create shop:', error);
      
      if (error.response?.data?.message?.includes('already exists')) {
        alert('Email already registered. Please use a different email.');
      } else {
        alert(error.response?.data?.message || 'Failed to create shop. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateUser = async (userId) => {
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/superadmin/users/${userId}/deactivate`,
        {},
        { headers }
      );
      fetchData();
    } catch (error) {
      console.error('Failed to deactivate user:', error);
    }
  };

  const handleActivateUser = async (userId) => {
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/superadmin/users/${userId}/activate`,
        {},
        { headers }
      );
      fetchData();
    } catch (error) {
      console.error('Failed to activate user:', error);
    }
  };

  const handleDeactivateShop = async (shopId) => {
    try {
      await axios.delete(
        `${process.env.REACT_APP_API_URL}/superadmin/shops/${shopId}/deactivate`,
        { headers }
      );
      fetchData();
    } catch (error) {
      console.error('Failed to deactivate shop:', error);
    }
  };

  const handleActivateSubscription = async (shopId) => {
    if (!window.confirm('Activate subscription for this shop?')) return;
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/superadmin/shops/${shopId}/subscription/activate`,
        { plan: 'basic' },
        { headers }
      );
      alert('Subscription activated successfully');
      fetchData();
    } catch (error) {
      console.error('Failed to activate subscription:', error);
      alert('Failed to activate subscription');
    }
  };

  const handleDeactivateSubscription = async (shopId) => {
    if (!window.confirm('Deactivate subscription for this shop? This will prevent the shop from operating.')) return;
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/superadmin/shops/${shopId}/subscription/deactivate`,
        {},
        { headers }
      );
      alert('Subscription deactivated successfully');
      fetchData();
    } catch (error) {
      console.error('Failed to deactivate subscription:', error);
      alert('Failed to deactivate subscription');
    }
  };

  const handleDeleteShop = async (shopId, shopName) => {
    // First confirmation
    if (!window.confirm(`Are you sure you want to delete "${shopName}"?`)) return;
    
    // Second confirmation for permanent deletion
    if (!window.confirm('This action is PERMANENT and cannot be undone. All users associated with this shop will be deleted. Continue?')) return;

    try {
      await axios.delete(
        `${process.env.REACT_APP_API_URL}/superadmin/shops/${shopId}`,
        { 
          headers,
          data: { confirmed: true }
        }
      );
      alert(`Shop "${shopName}" and all associated data have been permanently deleted.`);
      fetchData();
    } catch (error) {
      console.error('Failed to delete shop:', error);
      alert(error.response?.data?.message || 'Failed to delete shop');
    }
  };

  const handleOpenFeaturesModal = (shop) => {
    setSelectedShop(shop);
    setShowFeaturesModal(true);
  };

  const handleOpenBusinessTypeModal = (shop) => {
    setSelectedShop(shop);
    setShowBusinessTypeModal(true);
  };

  const handleBusinessTypeUpdate = (newBusinessType) => {
    // Update the shop in the list with new business type
    setShops(shops.map(s => 
      s._id === selectedShop._id 
        ? { ...s, businessType: newBusinessType }
        : s
    ));
  };

  const handleUpdateFeatures = async (features) => {
    try {
      await axios.put(
        `${process.env.REACT_APP_API_URL}/superadmin/shops/${selectedShop._id}/features`,
        { enabledFeatures: features },
        { headers }
      );
      alert('Features updated successfully');
      setShowFeaturesModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to update features:', error);
      alert('Failed to update features');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="superadmin-dashboard">
      <div className="navbar">
        <div className="logo">
          <h1>SuperAdmin Dashboard</h1>
        </div>
        <div className="user-info">
          <span>{user.name} (SuperAdmin)</span>
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </div>

      <div className="container">
        <div className="sidebar">
          <button
            className={`nav-btn ${activeTab === 'shops' ? 'active' : ''}`}
            onClick={() => setActiveTab('shops')}
          >
            Manage Shops
          </button>
          <button
            className={`nav-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Manage Users
          </button>
        </div>

        <div className="main-content">
          {activeTab === 'shops' && (
            <div className="shops-section">
              <div className="section-header">
                <h2>Manage Shops</h2>
                <button
                  onClick={() => setShowNewShopForm(!showNewShopForm)}
                  className="btn-primary"
                >
                  {showNewShopForm ? 'Cancel' : 'Create New Shop'}
                </button>
              </div>

              {showNewShopForm && (
                <form onSubmit={handleCreateShop} className="shop-form">
                  <h3>🏪 Business Type Selection</h3>
                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label>Business Type * (Required)</label>
                    <select
                      value={newShopData.businessType}
                      onChange={(e) => setNewShopData({ ...newShopData, businessType: e.target.value })}
                      required
                      style={{ width: '100%', padding: '10px', fontSize: '16px' }}
                    >
                      <option value="">-- Select Business Type --</option>
                      <option value="product">🛍️ Product-Based (General Store, Pharmacy, Shop)</option>
                      <option value="recipe">🍔 Recipe-Based (Restaurant, Bakery, Manufacturing)</option>
                      <option value="service">✂️ Service-Based (Barber, Salon, Repair Shop)</option>
                      <option value="hybrid">🔧 Hybrid (Mobile Repair, Salon with Products)</option>
                      <option value="wholesale">📦 Wholesale (Distributor, Warehouse)</option>
                    </select>
                    <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
                      This determines which features are enabled for your shop
                    </small>
                  </div>

                  <hr style={{ margin: '20px 0' }} />

                  <h3>📋 Shop Details</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Shop Name *</label>
                      <input
                        type="text"
                        value={newShopData.shopName}
                        onChange={(e) => setNewShopData({ ...newShopData, shopName: e.target.value })}
                        placeholder="Enter shop name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Description</label>
                      <textarea
                        value={newShopData.shopDescription}
                        onChange={(e) => setNewShopData({ ...newShopData, shopDescription: e.target.value })}
                        placeholder="Enter shop description"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Address</label>
                      <input
                        type="text"
                        value={newShopData.location.address}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          location: { ...newShopData.location, address: e.target.value }
                        })}
                        placeholder="Enter address"
                      />
                    </div>
                    <div className="form-group">
                      <label>City</label>
                      <input
                        type="text"
                        value={newShopData.location.city}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          location: { ...newShopData.location, city: e.target.value }
                        })}
                        placeholder="Enter city"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>State</label>
                      <input
                        type="text"
                        value={newShopData.location.state}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          location: { ...newShopData.location, state: e.target.value }
                        })}
                        placeholder="Enter state"
                      />
                    </div>
                    <div className="form-group">
                      <label>Zip Code</label>
                      <input
                        type="text"
                        value={newShopData.location.zipCode}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          location: { ...newShopData.location, zipCode: e.target.value }
                        })}
                        placeholder="Enter zip code"
                      />
                    </div>
                  </div>

                  <hr style={{ margin: '20px 0' }} />

                  <h3>👤 Shop Owner Details</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Owner Name *</label>
                      <input
                        type="text"
                        value={newShopData.ownerName}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          ownerName: e.target.value
                        })}
                        placeholder="Enter owner name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Email *</label>
                      <input
                        type="email"
                        value={newShopData.ownerEmail}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          ownerEmail: e.target.value
                        })}
                        placeholder="owner@example.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Password *</label>
                      <input
                        type="password"
                        value={newShopData.ownerPassword}
                        onChange={(e) => setNewShopData({
                          ...newShopData,
                          ownerPassword: e.target.value
                        })}
                        placeholder="Minimum 6 characters"
                        minLength="6"
                        required
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary">
                      ✅ Create Shop with Business Type
                    </button>
                    <button 
                      type="button" 
                      className="btn-secondary"
                      onClick={() => setShowNewShopForm(false)}
                      style={{ background: '#ccc', color: '#333' }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="shops-grid">
                {shops.map((shop) => (
                  <div key={shop._id} className="shop-card">
                    <div style={{ marginBottom: '10px' }}>
                      <h3>{shop.name}</h3>
                      {shop.businessType && (
                        <div style={{
                          display: 'inline-block',
                          backgroundColor: '#667eea',
                          color: 'white',
                          padding: '5px 10px',
                          borderRadius: '5px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          marginTop: '5px'
                        }}>
                          📊 {shop.businessType?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <p>{shop.description}</p>
                    <div className="shop-meta">
                      <p><strong>Owner:</strong> {shop.owner?.name}</p>
                      <p><strong>Location:</strong> {shop.location?.city || 'N/A'}</p>
                      <p><strong>Status:</strong> <span className={shop.isActive ? 'active' : 'inactive'}>
                        {shop.isActive ? 'Active' : 'Inactive'}
                      </span></p>
                      <p><strong>Subscription:</strong> <span className={shop.subscription?.isActive ? 'active' : 'inactive'}>
                        {shop.subscription?.isActive ? `Active (${shop.subscription?.plan || 'N/A'})` : 'Inactive'}
                      </span></p>
                      {shop.enabledFeatures && (
                        <p><strong>Features:</strong> 
                          <div style={{ marginTop: '5px', fontSize: '12px' }}>
                            {shop.enabledFeatures.products && <span style={{ marginRight: '10px' }}>📦 Products</span>}
                            {shop.enabledFeatures.ingredients && <span style={{ marginRight: '10px' }}>🥘 Ingredients</span>}
                            {shop.enabledFeatures.recipes && <span style={{ marginRight: '10px' }}>📋 Recipes</span>}
                            {shop.enabledFeatures.services && <span style={{ marginRight: '10px' }}>✨ Services</span>}
                            {shop.enabledFeatures.expenseTracking && <span style={{ marginRight: '10px' }}>💰 Expenses</span>}
                          </div>
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
                      <button
                        onClick={() => handleOpenBusinessTypeModal(shop)}
                        className="btn-primary"
                        style={{ background: '#667eea' }}
                      >
                        ⚙️ Business Type
                      </button>
                      <button
                        onClick={() => handleOpenFeaturesModal(shop)}
                        className="btn-primary"
                        style={{ background: '#764ba2' }}
                      >
                        🔧 Features
                      </button>
                      {shop.subscription?.isActive ? (
                        <button
                          onClick={() => handleDeactivateSubscription(shop._id)}
                          className="btn-danger"
                        >
                          Deactivate Subscription
                        </button>
                      ) : (
                        <button
                          onClick={() => handleActivateSubscription(shop._id)}
                          className="btn-primary"
                        >
                          Activate Subscription
                        </button>
                      )}
                      {shop.isActive && (
                        <button
                          onClick={() => handleDeactivateShop(shop._id)}
                          className="btn-danger"
                        >
                          Deactivate Shop
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteShop(shop._id, shop.name)}
                        className="btn-danger"
                        style={{ background: '#dc3545', fontWeight: 'bold' }}
                        title="Permanently delete this shop and all associated data"
                      >
                        🗑️ Delete Permanently
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="users-section">
              <h2>Manage Users</h2>
              <div className="users-table">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Shop</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>{user.role}</td>
                        <td>{user.shop?.name || '-'}</td>
                        <td>
                          <span className={user.isActive ? 'active' : 'inactive'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          {user.isActive ? (
                            <button
                              onClick={() => handleDeactivateUser(user._id)}
                              className="btn-danger"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivateUser(user._id)}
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
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Features Management Modal */}
      {showFeaturesModal && selectedShop && (
        <div className="modal-overlay" onClick={() => setShowFeaturesModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Manage Features for {selectedShop.name}</h2>
            <div className="features-list">
              <label>
                <input
                  type="checkbox"
                  defaultChecked={selectedShop.enabledFeatures?.qrScanning}
                  onChange={(e) => {
                    const features = { ...selectedShop.enabledFeatures, qrScanning: e.target.checked };
                    handleUpdateFeatures(features);
                  }}
                />
                QR Scanning
              </label>
              <label>
                <input
                  type="checkbox"
                  defaultChecked={selectedShop.enabledFeatures?.manualEntry}
                  onChange={(e) => {
                    const features = { ...selectedShop.enabledFeatures, manualEntry: e.target.checked };
                    handleUpdateFeatures(features);
                  }}
                />
                Manual Entry
              </label>
              <label>
                <input
                  type="checkbox"
                  defaultChecked={selectedShop.enabledFeatures?.analytics}
                  onChange={(e) => {
                    const features = { ...selectedShop.enabledFeatures, analytics: e.target.checked };
                    handleUpdateFeatures(features);
                  }}
                />
                Analytics
              </label>
              <label>
                <input
                  type="checkbox"
                  defaultChecked={selectedShop.enabledFeatures?.autoSave}
                  onChange={(e) => {
                    const features = { ...selectedShop.enabledFeatures, autoSave: e.target.checked };
                    handleUpdateFeatures(features);
                  }}
                />
                Auto Save
              </label>
            </div>
            <button onClick={() => setShowFeaturesModal(false)} className="btn-primary">Close</button>
          </div>
        </div>
      )}

      {/* Business Type Management Modal */}
      {showBusinessTypeModal && selectedShop && (
        <BusinessTypeManagement
          shop={selectedShop}
          onClose={() => setShowBusinessTypeModal(false)}
          onUpdate={(newBusinessType) => {
            handleBusinessTypeUpdate(newBusinessType);
            fetchData(); // Refresh data to get updated features
          }}
        />
      )}
    </div>
  );
};

export default SuperAdminDashboard;
