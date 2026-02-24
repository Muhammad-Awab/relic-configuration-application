import React, { useState, useEffect } from 'react';
import axios from 'axios';
import QRScanner from './QRScanner';
import './ShopkeeperDashboard.css';

const ShopkeeperDashboard = ({ user, shopId, onLogout }) => {
  const [activeTab, setActiveTab] = useState('sell');
  const [stats, setStats] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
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

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="shopkeeper-dashboard">
      <div className="navbar">
        <div className="logo">
          <h1>Inventory Management</h1>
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
