import React, { useState, useEffect } from 'react';
import axios from 'axios';
import QRScanner from './QRScanner';
import './ShopkeeperDashboard.css';

const ShopkeeperDashboard = ({ user, shopId, onLogout }) => {
  const [activeTab, setActiveTab] = useState('sell');
  const [stats, setStats] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchId, setSearchId] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/shopkeeper/dashboard/${shopId}`,
        { headers }
      );
      setStats(response.data.todaySales);
      setRecentTransactions(response.data.recentTransactions || []);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaleComplete = () => {
    fetchDashboardData();
  };

  const handleIdSearch = async (e) => {
    e.preventDefault();
    if (!searchId.trim()) {
      setSearchError('Please enter a Product ID or Variant ID');
      return;
    }

    setSearchLoading(true);
    setSearchError('');
    setSearchResults([]);

    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products/search/id`,
        {
          params: { id: searchId.trim(), shop: shopId },
          headers
        }
      );

      setSearchResults(response.data.products || []);
      if (!response.data.products || response.data.products.length === 0) {
        setSearchError('No products found with this ID');
      }
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Failed to search products');
    } finally {
      setSearchLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchId('');
    setSearchResults([]);
    setSearchError('');
  };

  return (
    <div className="shopkeeper-dashboard">
      <div className="navbar">
        <div className="logo">
          <h1>Dashboard</h1>
        </div>
        <div className="user-info">
          <span>{user.name} ({user.role})</span>
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </div>

      <div className="content">
        <div className="stats-container">
          <div className="stat-card">
            <h3>Today's Sales</h3>
            <p className="stat-value">{stats?.count || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Today's Revenue</h3>
            <p className="stat-value">Rs {stats?.totalAmount?.toFixed(2) || 0}</p>
          </div>
        </div>

        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === 'sell' ? 'active' : ''}`}
            onClick={() => setActiveTab('sell')}
          >
            Point of Sale
          </button>
          <button
            className={`tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            Check Inventory
          </button>
          <button
            className={`tab-btn ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            Recent Transactions
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'sell' && (
            <QRScanner shopId={shopId} onSaleComplete={handleSaleComplete} />
          )}

          {activeTab === 'inventory' && (
            <div className="inventory-check-section">
              <h3>Check Product Stock</h3>
              <form onSubmit={handleIdSearch} className="search-form">
                <div className="search-form-group">
                  <div className="search-input-wrapper">
                    <label>Product ID or Variant ID</label>
                    <input
                      type="text"
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value)}
                      placeholder="Enter Product ID or Variant ID"
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="btn-search" 
                    disabled={searchLoading}
                  >
                    {searchLoading ? 'Searching...' : 'Search'}
                  </button>
                  {searchResults.length > 0 && (
                    <button 
                      type="button" 
                      className="btn-clear" 
                      onClick={clearSearch}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </form>

              {searchError && (
                <div className="search-error">
                  {searchError}
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="search-results">
                  {searchResults.map((product) => (
                    <div key={product._id} className="product-card">
                      <h4>{product.name}</h4>
                      <div className="product-details">
                        <div><strong>Product ID:</strong> {product.productId}</div>
                        <div><strong>Category:</strong> {product.category || '-'}</div>
                        <div><strong>Brand:</strong> {product.brand || '-'}</div>
                        
                        {product.variants && product.variants.length > 0 ? (
                          <div className="variants-container">
                            <strong>Variants:</strong>
                            <div className="variants-list">
                              {product.variants.map((variant, idx) => (
                                <div key={idx} className="variant-item">
                                  <div><strong>Variant ID</strong><span>{variant.variantId}</span></div>
                                  <div><strong>Size</strong><span>{variant.size}</span></div>
                                  <div><strong>Colors</strong><span>{Array.isArray(variant.colors) ? variant.colors.join(', ') : (variant.color || '-')}</span></div>
                                  <div>
                                    <strong>Stock</strong>
                                    <span className={variant.stockQuantity > 0 ? 'stock-in' : 'stock-out'}>
                                      {variant.stockQuantity || 0} units
                                      {variant.stockQuantity === 0 && <span className="stock-badge out">Out of Stock</span>}
                                    </span>
                                  </div>
                                  <div><strong>Price</strong><span>Rs {variant.sellingPrice?.toFixed(2) || '0.00'}</span></div>
                                </div>
                              ))}
                              <div className="total-stock-summary">
                                <strong>Total Stock (All Variants):</strong> {product.totalStockQuantity || product.variants.reduce((sum, v) => sum + (v.stockQuantity || 0), 0)} units
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <strong>Stock:</strong>
                              <span className={(product.stockQuantity || product.stockInUnits || 0) > 0 ? 'stock-in' : 'stock-out'}>
                                {product.stockQuantity || product.stockInUnits || 0} units
                                {(product.stockQuantity || product.stockInUnits || 0) === 0 && <span className="stock-badge out">Out of Stock</span>}
                              </span>
                            </div>
                            <div><strong>Price:</strong> Rs {(product.sellingPrice || product.retailPricePerUnit || 0).toFixed(2)}</div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="transactions-section">
              <h3>Recent Transactions</h3>
              <div className="transactions-list">
                {recentTransactions.length > 0 ? (
                  recentTransactions.map((transaction) => {
                    const firstItem = transaction.items?.[0];
                    const itemName = firstItem?.itemId?.name || 'Item';
                    const itemCount = transaction.items?.length || 0;
                    return (
                      <div key={transaction._id} className="transaction-item">
                        <div className="transaction-info">
                          <p><strong>{itemName}</strong></p>
                          <p>Items: {itemCount}</p>
                        </div>
                        <div className="transaction-amount">
                          <p>Rs {(transaction.totalAmount || 0).toFixed(2)}</p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p>No transactions yet</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopkeeperDashboard;
