import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Pie, Doughnut } from 'react-chartjs-2';
import './Analytics.css';

// Register ALL needed Chart.js components including ArcElement for Pie/Doughnut
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const COLORS = {
  charcoal1: '#36454f',
  charcoal2: '#2c3e50',
  gray1: '#95a5a6',
  gray2: '#7f8c8d',
  gray3: '#bdc3c7',
  lightGray: '#ecf0f1',
  white: '#ffffff'
};

const PIE_PALETTE = Object.values(COLORS);

const chartOptions = (title) => ({
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: { position: 'top' },
    title: { display: !!title, text: title }
  }
});

const pieOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: { position: 'right' },
    tooltip: {
      callbacks: {
        label: (ctx) => ` ${ctx.label}: Rs ${(ctx.raw || 0).toFixed(2)}`
      }
    }
  }
};

const Analytics = ({ shopId }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [salesTrends, setSalesTrends] = useState([]);
  const [profitData, setProfitData] = useState({
    today: 0, monthly: 0, total: 0,
    todaySales: 0, monthlySales: 0, totalSales: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const activityStart = useRef(Date.now());

  const token = localStorage.getItem('token');
  
  // Validate token exists
  if (!token) {
    console.error('[Analytics] No auth token found');
  }
  
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!shopId) {
      console.error('[Analytics] No shopId provided');
      setError('Shop ID is missing. Please refresh the page and try again.');
      setLoading(false);
      return;
    }
    
    console.log('[Analytics] Initializing with shopId:', shopId);
    fetchAnalyticsData();
    activityStart.current = Date.now();

    // Log analytics page visit on unmount
    return () => {
      const secs = Math.round((Date.now() - activityStart.current) / 1000);
      if (secs > 2) {
        axios.post(
          `${process.env.REACT_APP_API_URL}/superadmin/activity`,
          { shopId, module: 'analytics', action: 'Viewed Analytics', durationSeconds: secs },
          { headers }
        ).catch(() => { });
      }
    };
  }, [shopId]);

  const fetchAnalyticsData = async () => {
    try {
      if (!shopId) {
        console.error('[Analytics] Cannot fetch data: shopId is missing');
        setError('Shop ID is missing. Please refresh the page.');
        setLoading(false);
        return;
      }

      console.log('[Analytics] Fetching data for shopId:', shopId);
      console.log('[Analytics] API URL:', process.env.REACT_APP_API_URL);

      setLoading(true);
      setError('');

      const [dashRes, trendsRes, todayRes, monthlyRes, totalRes] = await Promise.allSettled([
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/dashboard?shop=${shopId}`, { headers }),
        axios.get(`${process.env.REACT_APP_API_URL}/analytics/trends?shop=${shopId}&days=30`, { headers }),
        axios.get(`${process.env.REACT_APP_API_URL}/transactions/profit/today?shop=${shopId}`, { headers }),
        axios.get(`${process.env.REACT_APP_API_URL}/transactions/profit/monthly?shop=${shopId}`, { headers }),
        axios.get(`${process.env.REACT_APP_API_URL}/transactions/profit/total?shop=${shopId}`, { headers })
      ]);

      // Log any failed requests for debugging
      const requests = ['Dashboard', 'Trends', 'Today Profit', 'Monthly Profit', 'Total Profit'];
      const failures = [];
      [dashRes, trendsRes, todayRes, monthlyRes, totalRes].forEach((res, idx) => {
        if (res.status === 'rejected') {
          const errorMsg = res.reason?.response?.data?.message || res.reason?.message || 'Unknown error';
          console.error(`[Analytics] ${requests[idx]} request failed:`, errorMsg);
          failures.push(`${requests[idx]}: ${errorMsg}`);
        }
      });

      // Show warning if some requests failed but not all
      if (failures.length > 0 && failures.length < 5) {
        console.warn(`[Analytics] ${failures.length} requests failed:`, failures);
      }

      if (dashRes.status === 'fulfilled') {
        setDashboardData(dashRes.value.data);
        console.log('[Analytics] Dashboard data:', dashRes.value.data);
      }
      
      if (trendsRes.status === 'fulfilled') {
        setSalesTrends(trendsRes.value.data.trends || []);
        console.log('[Analytics] Trends data:', trendsRes.value.data.trends?.length || 0, 'days');
      }

      const todayD = todayRes.status === 'fulfilled' ? todayRes.value.data : {};
      const monthlyD = monthlyRes.status === 'fulfilled' ? monthlyRes.value.data : {};
      const totalD = totalRes.status === 'fulfilled' ? totalRes.value.data : {};

      setProfitData({
        today: todayD.totalProfit || 0,
        monthly: monthlyD.totalProfit || 0,
        total: totalD.totalProfit || 0,
        todaySales: todayD.totalAmount || 0,
        monthlySales: monthlyD.totalAmount || 0,
        totalSales: totalD.totalAmount || 0
      });

      console.log('[Analytics] Profit data:', {
        today: todayD.totalProfit || 0,
        monthly: monthlyD.totalProfit || 0,
        total: totalD.totalProfit || 0
      });

      // Check if all requests failed
      const allFailed = [dashRes, trendsRes, todayRes, monthlyRes, totalRes].every(r => r.status === 'rejected');
      if (allFailed) {
        setError('Failed to load analytics data. Please check your connection and try again.');
      }
    } catch (err) {
      setError('Failed to load analytics. Please try again.');
      console.error('[Analytics] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="analytics-loading">Loading analytics...</div>;
  if (error) return <div className="analytics-error">{error} <button onClick={fetchAnalyticsData} className="btn-refresh">Retry</button></div>;

  // ── Chart Data ──────────────────────────────────────────────────────────────

  // 1. Sales & Profit trend line
  const trendData = {
    labels: salesTrends.map(t => {
      const d = new Date(t._id);
      return isNaN(d) ? t._id : d.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
    }),
    datasets: [
      {
        label: 'Sales Revenue',
        data: salesTrends.map(t => t.totalSales || 0),
        borderColor: COLORS.charcoal1,
        backgroundColor: 'rgba(54,69,79,0.12)',
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointRadius: 6,
        pointBackgroundColor: COLORS.charcoal1,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointHoverRadius: 8,
        pointHoverBorderWidth: 3
      },
      {
        label: 'Profit',
        data: salesTrends.map(t => t.totalProfit || 0),
        borderColor: COLORS.charcoal2,
        backgroundColor: 'rgba(44,62,80,0.12)',
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointRadius: 6,
        pointBackgroundColor: COLORS.charcoal2,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointHoverRadius: 8,
        pointHoverBorderWidth: 3
      }
    ]
  };

  // 2. Top Products bar
  const topProductsData = {
    labels: (dashboardData?.topProducts || []).map(p => p.name || 'Unknown'),
    datasets: [
      {
        label: 'Units Sold',
        data: (dashboardData?.topProducts || []).map(p => p.totalQty || 0),
        backgroundColor: PIE_PALETTE.slice(0, 10),
        borderRadius: 6
      }
    ]
  };

  // 3. Profit Pie — Revenue vs Cost vs Profit (all-time)
  const totalCost = Math.max(0, profitData.totalSales - profitData.total);
  const profitPieData = {
    labels: ['Net Profit', 'Cost of Goods', 'Unrecorded (No Sales)'],
    datasets: [
      {
        data: [
          profitData.total > 0 ? profitData.total : 0,
          totalCost > 0 ? totalCost : 0,
          profitData.totalSales === 0 ? 1 : 0
        ],
        backgroundColor: [COLORS.charcoal1, COLORS.gray2, COLORS.gray3],
        borderWidth: 2,
        borderColor: '#fff'
      }
    ]
  };

  // 4. Category distribution doughnut
  const categoryData = {
    labels: (dashboardData?.salesByCategory || []).map(c => c._id || 'Uncategorized'),
    datasets: [
      {
        data: (dashboardData?.salesByCategory || []).map(c => c.count || 0),
        backgroundColor: PIE_PALETTE,
        borderWidth: 2,
        borderColor: '#fff'
      }
    ]
  };

  // 5. Top products revenue vs profit grouped bar
  const topProductsRevenueData = {
    labels: (dashboardData?.topProducts || []).map(p => p.name || 'Unknown'),
    datasets: [
      {
        label: 'Revenue (Rs)',
        data: (dashboardData?.topProducts || []).map(p => +(p.totalAmount || 0).toFixed(2)),
        backgroundColor: 'rgba(54,69,79,0.8)',
        borderRadius: 4
      },
      {
        label: 'Profit (Rs)',
        data: (dashboardData?.topProducts || []).map(p => +(p.totalProfit || 0).toFixed(2)),
        backgroundColor: 'rgba(44,62,80,0.8)',
        borderRadius: 4
      }
    ]
  };

  const hasTopProducts = (dashboardData?.topProducts || []).length > 0;
  const hasSalesTrend = salesTrends.length > 0;
  const hasCategories = (dashboardData?.salesByCategory || []).length > 0;
  const hasProfitData = profitData.totalSales > 0;

  return (
    <div className="analytics-container">
      <div className="analytics-header">
        <h2>Sales Analytics & Dashboard</h2>
        <button onClick={fetchAnalyticsData} className="btn-refresh">Refresh</button>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────── */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-blue">
          <div className="kpi-content">
            <p className="kpi-label">Today's Revenue</p>
            <p className="kpi-value">Rs {profitData.todaySales.toFixed(2)}</p>
            <p className="kpi-sub">Profit: Rs {profitData.today.toFixed(2)}</p>
          </div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-content">
            <p className="kpi-label">This Month's Revenue</p>
            <p className="kpi-value">Rs {profitData.monthlySales.toFixed(2)}</p>
            <p className="kpi-sub">Profit: Rs {profitData.monthly.toFixed(2)}</p>
          </div>
        </div>
        <div className="kpi-card kpi-purple">

          <div className="kpi-content">
            <p className="kpi-label">All-Time Revenue</p>
            <p className="kpi-value">Rs {profitData.totalSales.toFixed(2)}</p>
            <p className="kpi-sub">Profit: Rs {profitData.total.toFixed(2)}</p>
          </div>
        </div>
        <div className="kpi-card kpi-orange">

          <div className="kpi-content">
            <p className="kpi-label">Profit Margin</p>
            <p className="kpi-value">
              {profitData.totalSales > 0
                ? ((profitData.total / profitData.totalSales) * 100).toFixed(1)
                : '0.0'}%
            </p>
            <p className="kpi-sub">Overall margin</p>
          </div>
        </div>
      </div>

      {/* ── Row 1: Trend line + Profit Pie ─────────────────────────────── */}
      <div className="charts-row">
        <div className="chart-card chart-wide">
          <h3>Sales & Profit Trends (Last 30 Days)</h3>
          {hasSalesTrend ? (
            <Line
              data={trendData}
              options={{
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                  legend: { position: 'top', labels: { padding: 15, font: { size: 12, weight: 'bold' } } },
                  tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    padding: 12,
                    cornerRadius: 8,
                    callbacks: {
                      label: (ctx) => ` ${ctx.dataset.label}: Rs ${(ctx.raw || 0).toFixed(2)}`
                    }
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.1)', drawBorder: true },
                    ticks: { callback: v => `Rs ${v}`, padding: 8 }
                  },
                  x: {
                    grid: { display: true, color: 'rgba(0,0,0,0.05)' }
                  }
                }
              }}
            />
          ) : (
            <div className="no-data">No transaction data for the last 30 days yet.</div>
          )}
        </div>

        <div className="chart-card chart-narrow">
          <h3>Revenue Breakdown</h3>
          {hasProfitData ? (
            <Pie
              data={profitPieData}
              options={{
                ...pieOptions,
                plugins: {
                  ...pieOptions.plugins,
                  tooltip: {
                    callbacks: {
                      label: (ctx) => ` ${ctx.label}: Rs ${(ctx.raw || 0).toFixed(2)}`
                    }
                  }
                }
              }}
            />
          ) : (
            <div className="no-data">No sales recorded yet. Make a sale to see the profit breakdown.</div>
          )}
        </div>
      </div>

      {/* ── Row 2: Top Products Bar + Category Doughnut ─────────────────── */}
      <div className="charts-row">
        <div className="chart-card chart-wide">
          <h3>Top Products — Revenue vs Profit</h3>
          {hasTopProducts ? (
            <Bar
              data={topProductsRevenueData}
              options={{
                ...chartOptions(),
                scales: {
                  y: { beginAtZero: true, ticks: { callback: v => `Rs ${v}` } }
                }
              }}
            />
          ) : (
            <div className="no-data">No sales data yet. Sell products to see top performers.</div>
          )}
        </div>

        <div className="chart-card chart-narrow">
          <h3>Products by Category</h3>
          {hasCategories ? (
            <Doughnut
              data={categoryData}
              options={{
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                  legend: { position: 'right' },
                  tooltip: {
                    callbacks: {
                      label: (ctx) => ` ${ctx.label}: ${ctx.raw} products`
                    }
                  }
                }
              }}
            />
          ) : (
            <div className="no-data">No categories found. Add products with categories to see this chart.</div>
          )}
        </div>
      </div>

      {/* ── Row 3: Top 5 by Units Sold ──────────────────────────────────── */}
      {hasTopProducts && (
        <div className="charts-row">
          <div className="chart-card" style={{ flex: 1 }}>
            <h3>Top 5 Best-Selling Products (Units)</h3>
            <Bar
              data={topProductsData}
              options={{
                ...chartOptions(),
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                  x: { beginAtZero: true, ticks: { callback: v => `${v} units` } }
                }
              }}
            />
          </div>
        </div>
      )}

      {/* ── Low Stock Alerts ────────────────────────────────────────────── */}
      {(dashboardData?.lowStockProducts || []).length > 0 && (
        <div className="alerts-section">
          <h3>Low Stock Alerts</h3>
          <div className="alerts-list">
            {dashboardData.lowStockProducts.map((product) => (
              <div key={product._id} className="alert-item">
                <span className="alert-icon"></span>
                <div className="alert-content">
                  <p><strong>{product.name}</strong></p>
                  <p>
                    Stock: <strong style={{ color: '#36454f' }}>
                      {product.currentStock ?? product.stockQuantity ?? product.stockInUnits ?? 0}
                    </strong>
                    {' '}(Alert Level: {product.lowStockAlert ?? 0})
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
