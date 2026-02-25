import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ProductManagement from './ProductManagement';
import Analytics from './Analytics';
import './AdminDashboard.css';

const AdminDashboard = ({ user, shopId, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [shopInfo, setShopInfo] = useState(null);
  const [shopkeepers, setShopkeepers] = useState([]);
  const [showNewShopkeeperForm, setShowNewShopkeeperForm] = useState(false);
  const [newShopkeeperData, setNewShopkeeperData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (shopId) {
      fetchShopInfo();
      fetchShopkeepers();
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
            className={`nav-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            Products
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

          {activeTab === 'products' && (
            <ProductManagement shopId={shopId} businessType={shopInfo?.businessType} />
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
