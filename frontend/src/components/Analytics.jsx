import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import './Analytics.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const Analytics = ({ shopId }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [salesTrends, setSalesTrends] = useState(null);
  const [profitData, setProfitData] = useState({ today: 0, monthly: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      // Get dashboard analytics
      const dashboardResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/analytics/dashboard?shop=${shopId}`,
        { headers }
      );

      // Get sales trends
      const trendsResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/analytics/trends?shop=${shopId}&days=30`,
        { headers }
      );

      // Get profit data
      const todayResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/transactions/profit/today?shop=${shopId}`,
        { headers }
      );

      const monthlyResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/transactions/profit/monthly?shop=${shopId}`,
        { headers }
      );

      const totalResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/transactions/profit/total?shop=${shopId}`,
        { headers }
      );

      setDashboardData(dashboardResponse.data);
      setSalesTrends(trendsResponse.data.trends);
      setProfitData({
        today: todayResponse.data.totalProfit,
        monthly: monthlyResponse.data.totalProfit,
        total: totalResponse.data.totalProfit
      });
    } catch (err) {
      setError('Failed to fetch analytics data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading analytics...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!dashboardData) return null;

  // Prepare chart data for sales trends
  const trendChartData = {
    labels: salesTrends?.map(t => t._id) || [],
    datasets: [
      {
        label: 'Daily Sales',
        data: salesTrends?.map(t => t.totalSales) || [],
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        tension: 0.4
      },
      {
        label: 'Daily Profit',
        data: salesTrends?.map(t => t.totalProfit) || [],
        borderColor: '#48bb78',
        backgroundColor: 'rgba(72, 187, 120, 0.1)',
        tension: 0.4
      }
    ]
  };

  // Prepare chart data for top products
  const topProductsData = {
    labels: dashboardData.topProducts?.map(p => p.name || 'Unknown') || [],
    datasets: [
      {
        label: 'Units Sold',
        data: dashboardData.topProducts?.map(p => p.totalQty) || [],
        backgroundColor: ['#667eea', '#764ba2', '#48bb78', '#f6b93b', '#e17055']
      }
    ]
  };

  return (
    <div className="analytics-container">
      <h2>Sales Analytics & Dashboard</h2>

      {/* Profit Summary */}
      <div className="profit-summary">
        <div className="profit-card">
          <h3>Today's Profit</h3>
          <p className="profit-amount">Rs {profitData.today.toFixed(2)}</p>
        </div>
        <div className="profit-card">
          <h3>This Month's Profit</h3>
          <p className="profit-amount">Rs {profitData.monthly.toFixed(2)}</p>
        </div>
        <div className="profit-card">
          <h3>Total Profit</h3>
          <p className="profit-amount">Rs {profitData.total.toFixed(2)}</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        <div className="chart-container">
          <h3>Sales & Profit Trends (Last 30 Days)</h3>
          <Line data={trendChartData} options={{ responsive: true }} />
        </div>

        <div className="chart-container">
          <h3>Top 5 Selling Products</h3>
          <Bar data={topProductsData} options={{ responsive: true }} />
        </div>
      </div>

      {/* Sales by Category */}
      <div className="category-section">
        <h3>Sales by Category</h3>
        <div className="category-grid">
          {dashboardData.salesByCategory?.map((cat, idx) => (
            <div key={idx} className="category-card">
              <h4>{cat._id}</h4>
              <p>Products: {cat.count}</p>
              <p>Total Quantity: {cat.totalQuantity}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Low Stock Alerts */}
      {dashboardData.lowStockProducts?.length > 0 && (
        <div className="alerts-section">
          <h3>Low Stock Alerts</h3>
          <div className="alerts-list">
            {dashboardData.lowStockProducts.map((product) => (
              <div key={product._id} className="alert-item">
                <span className="alert-icon">⚠️</span>
                <div className="alert-content">
                  <p><strong>{product.name}</strong></p>
                  <p>
                    Stock: {product.currentStock ?? product.stockQuantity ?? product.stockInUnits ?? 0}
                    {' '} (Alert Level: {product.lowStockAlert ?? 0})
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={fetchAnalyticsData} className="btn-refresh">
        Refresh Data
      </button>
    </div>
  );
};

export default Analytics;
