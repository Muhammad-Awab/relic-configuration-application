import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, LineElement,
    PointElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale, LinearScale, BarElement, LineElement,
    PointElement, ArcElement, Title, Tooltip, Legend, Filler
);

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const COLORS = ['#36454f', '#2c3e50', '#95a5a6', '#7f8c8d', '#bdc3c7', '#ecf0f1', '#34495e', '#606060', '#5d6d7b', '#48525f'];

const fmtSecs = (s) => {
    if (s < 60) return `${s}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
    return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};

const MODULE_ICONS = {
    products: 'Prod', analytics: 'Anl', transactions: 'Trans',
    shopkeepers: 'Shop', overview: 'Main', pos: 'POS', settings: 'Set'
};

const SuperAdminAnalytics = () => {
    const [sysData, setSysData] = useState(null);
    const [activityData, setActivityData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeView, setActiveView] = useState('shops'); // 'shops' | 'activity'

    const token = localStorage.getItem('token');
    
    // Validate token exists
    if (!token) {
        console.error('[SuperAdmin Analytics] No auth token found');
    }
    
    const headers = { Authorization: `Bearer ${token}` };

    useEffect(() => {
        loadAll();
    }, []);

    const loadAll = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('[SuperAdmin Analytics] Loading data...');
            console.log('[SuperAdmin Analytics] API URL:', process.env.REACT_APP_API_URL);
            
            const [sysRes, actRes] = await Promise.allSettled([
                axios.get(`${process.env.REACT_APP_API_URL}/superadmin/analytics`, { headers }),
                axios.get(`${process.env.REACT_APP_API_URL}/superadmin/activity-report`, { headers })
            ]);
            
            // Log any failed requests for debugging
            const failures = [];
            if (sysRes.status === 'rejected') {
                const errorMsg = sysRes.reason?.response?.data?.message || sysRes.reason?.message || 'Unknown error';
                console.error('[SuperAdmin Analytics] System analytics request failed:', errorMsg);
                failures.push(`System Analytics: ${errorMsg}`);
            }
            if (actRes.status === 'rejected') {
                const errorMsg = actRes.reason?.response?.data?.message || actRes.reason?.message || 'Unknown error';
                console.error('[SuperAdmin Analytics] Activity report request failed:', errorMsg);
                failures.push(`Activity Report: ${errorMsg}`);
            }

            // Show warning if some requests failed
            if (failures.length > 0 && failures.length < 2) {
                console.warn(`[SuperAdmin Analytics] ${failures.length} requests failed:`, failures);
            }

            if (sysRes.status === 'fulfilled') {
                setSysData(sysRes.value.data);
                console.log('[SuperAdmin Analytics] System data loaded:', sysRes.value.data);
            }
            
            if (actRes.status === 'fulfilled') {
                setActivityData(actRes.value.data);
                console.log('[SuperAdmin Analytics] Activity data loaded:', actRes.value.data);
            }

            // Check if all requests failed
            if (sysRes.status === 'rejected' && actRes.status === 'rejected') {
                setError('Failed to load system analytics. Please check your connection and try again.');
            }
        } catch (err) {
            setError('Failed to load system analytics.');
            console.error('[SuperAdmin Analytics] Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#36454f' }}>Loading system analytics...</div>;
    if (error) return <div style={{ padding: 40, textAlign: 'center', color: '#36454f' }}>{error} <button onClick={loadAll} style={{ marginLeft: 10, padding: '6px 14px', cursor: 'pointer' }}>Retry</button></div>;

    // Ensure data is not null with safe defaults
    const safeData = sysData || {};
    const safeActivityData = activityData || {};
    const summary = safeData.summary || { totalShops: 0, totalAdmins: 0, totalShopkeepers: 0 };

    // ── Chart Data ──────────────────────────────────────────────────────────────

    // Shops over time
    const timeLabels = (safeData.shopsOverTime || []).map(
        d => `${MONTH_NAMES[((d._id?.month || 1) - 1)] || 'Jan'} ${d._id?.year || ''}`
    );
    const shopsOverTimeData = {
        labels: timeLabels,
        datasets: [{
            label: 'Shops Created',
            data: (safeData.shopsOverTime || []).map(d => d.count || 0),
            borderColor: '#36454f',
            backgroundColor: 'rgba(54,69,79,0.15)',
            tension: 0.4,
            fill: true,
            pointRadius: 5,
            pointHoverRadius: 8
        }]
    };

    // ── Business Type Pie ───────────────────────────────────────────────
    const bizTypeLabels = (safeData.businessTypeDistribution || []).map(b => b._id || 'Unknown');
    const bizTypePie = {
        labels: bizTypeLabels,
        datasets: [{
            data: (safeData.businessTypeDistribution || []).map(b => b.count || 0),
            backgroundColor: COLORS,
            borderWidth: 2,
            borderColor: '#fff'
        }]
    };

    // ── Active vs Inactive Shops Doughnut ───────────────────────────────
    const statusLabels = (safeData.shopStatusSummary || []).map(s => s._id ? 'Active' : 'Inactive');
    const statusDoughnut = {
        labels: statusLabels,
        datasets: [{
            data: (safeData.shopStatusSummary || []).map(s => s.count || 0),
            backgroundColor: ['#36454f', '#95a5a6'],
            borderWidth: 2,
            borderColor: '#fff'
        }]
    };

    // ── Module Usage Bar ────────────────────────────────────────────────
    const moduleLabels = (safeActivityData.moduleUsage || []).map(m => `${MODULE_ICONS[m._id] || '📌'} ${m._id}`);
    const moduleBar = {
        labels: moduleLabels,
        datasets: [
            {
                label: 'Time Spent (seconds)',
                data: (safeActivityData.moduleUsage || []).map(m => m.totalSeconds || 0),
                backgroundColor: COLORS,
                borderRadius: 5
            }
        ]
    };

    return (
        <div style={{ padding: 20, background: '#f0f2f5', minHeight: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
                <h2 style={{ margin: 0, color: '#2d3748', fontSize: 22, fontWeight: 700 }}>System Analytics</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button
                        onClick={() => setActiveView('shops')}
                        style={{
                            padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600,
                            background: activeView === 'shops' ? 'linear-gradient(135deg,#36454f,#2c3e50)' : '#e2e8f0',
                            color: activeView === 'shops' ? 'white' : '#4a5568'
                        }}
                    >Shop Analytics</button>
                    <button
                        onClick={() => setActiveView('activity')}
                        style={{
                            padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600,
                            background: activeView === 'activity' ? 'linear-gradient(135deg,#36454f,#2c3e50)' : '#e2e8f0',
                            color: activeView === 'activity' ? 'white' : '#4a5568'
                        }}
                    >Activity Tracker</button>
                    <button onClick={loadAll} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', background: '#36454f', color: 'white', fontWeight: 600 }}>Refresh</button>
                </div>
            </div>

            {/* ── Summary KPIs ─────────────────────────────────────────────── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14, marginBottom: 24 }}>
                {[
                    { label: 'Total Shops', value: summary.totalShops ?? 0, icon: '', color: '#36454f' },
                    { label: 'Total Admins', value: summary.totalAdmins ?? 0, icon: '', color: '#2c3e50' },
                    { label: 'Shopkeepers', value: summary.totalShopkeepers ?? 0, icon: '', color: '#95a5a6' },
                    { label: 'Business Types', value: (safeData.businessTypeDistribution || []).length, icon: '', color: '#7f8c8d' }
                ].map(card => (
                    <div key={card.label} style={{
                        background: 'white', borderRadius: 12, padding: '16px 20px',
                        borderLeft: `5px solid ${card.color}`, boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                        display: 'flex', alignItems: 'center', gap: 14
                    }}>
                        {card.icon && <span style={{ fontSize: 28 }}>{card.icon}</span>}
                        <div>
                            <p style={{ margin: 0, fontSize: 12, color: '#718096', textTransform: 'uppercase', letterSpacing: 0.4 }}>{card.label}</p>
                            <p style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#2d3748' }}>{card.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── SHOP VIEW ─────────────────────────────────────────────────── */}
            {activeView === 'shops' && (
                <>
                    {/* Shops over time */}
                    <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.07)', marginBottom: 20 }}>
                        <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                            Shops Created Over Time
                        </h3>
                        {timeLabels.length > 0 ? (
                            <Line
                                data={shopsOverTimeData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: true,
                                    plugins: { legend: { display: false } },
                                    scales: {
                                        y: { beginAtZero: true, ticks: { callback: v => `${Math.round(v)} shops`, stepSize: 1 } }
                                    }
                                }}
                            />
                        ) : (
                            <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a0aec0', background: '#f7fafc', borderRadius: 8, border: '2px dashed #e2e8f0' }}>
                                No shop creation history yet.
                            </div>
                        )}
                    </div>

                    {/* Business Type + Status side by side */}
                    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 20 }}>
                        <div style={{ background: 'white', borderRadius: 12, padding: 20, flex: 1, minWidth: 260, boxShadow: '0 2px 10px rgba(0,0,0,0.07)' }}>
                            <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                                Business Types
                            </h3>
                            {bizTypeLabels.length > 0 ? (
                                <Pie
                                    data={bizTypePie}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: true,
                                        plugins: {
                                            legend: { position: 'right' },
                                            tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} shops` } }
                                        }
                                    }}
                                />
                            ) : (
                                <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a0aec0' }}>No data yet.</div>
                            )}
                        </div>

                        <div style={{ background: 'white', borderRadius: 12, padding: 20, flex: 1, minWidth: 260, boxShadow: '0 2px 10px rgba(0,0,0,0.07)' }}>
                            <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                                Shop Status
                            </h3>
                            {statusLabels.length > 0 ? (
                                <Doughnut
                                    data={statusDoughnut}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: true,
                                        plugins: {
                                            legend: { position: 'right' },
                                            tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } }
                                        }
                                    }}
                                />
                            ) : (
                                <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a0aec0' }}>No data yet.</div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* ── ACTIVITY VIEW ─────────────────────────────────────────────── */}
            {activeView === 'activity' && (
                <>
                    {/* Module usage bar */}
                    {moduleLabels.length > 0 && (
                        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.07)', marginBottom: 20 }}>
                            <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                                Most Used Features (Total Time)
                            </h3>
                            <Bar
                                data={moduleBar}
                                options={{
                                    responsive: true,
                                    plugins: { legend: { display: false } },
                                    scales: {
                                        y: { beginAtZero: true, ticks: { callback: v => fmtSecs(v) } }
                                    }
                                }}
                            />
                        </div>
                    )}

                    {/* Most active users table */}
                    <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.07)', marginBottom: 20 }}>
                        <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                            🏆 Most Active Users
                        </h3>
                        {(safeActivityData.mostActiveUsers || []).length > 0 ? (
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                                <thead>
                                    <tr style={{ background: '#f7fafc' }}>
                                        {['#', 'Name', 'Email', 'Role', 'Time Spent', 'Total Visits'].map(h => (
                                            <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#718096', fontWeight: 600, borderBottom: '2px solid #e2e8f0' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {safeActivityData.mostActiveUsers.map((u, i) => (
                                        <tr key={i} style={{ borderBottom: '1px solid #f0f2f5' }}>
                                            <td style={{ padding: '10px 14px', color: '#a0aec0' }}>#{i + 1}</td>
                                            <td style={{ padding: '10px 14px', fontWeight: 600, color: '#2d3748' }}>{u.name || 'N/A'}</td>
                                            <td style={{ padding: '10px 14px', color: '#4a5568' }}>{u.email || 'N/A'}</td>
                                            <td style={{ padding: '10px 14px' }}>
                                                <span style={{
                                                    padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                                                    background: u.role === 'admin' ? '#f8f9fa' : '#ecf0f1',
                                                    color: u.role === 'admin' ? '#36454f' : '#2c3e50'
                                                }}>
                                                    {u.role || 'N/A'}
                                                </span>
                                            </td>
                                            <td style={{ padding: '10px 14px', color: '#36454f', fontWeight: 600 }}>{fmtSecs(u.totalSeconds || 0)}</td>
                                            <td style={{ padding: '10px 14px', color: '#4a5568' }}>{u.totalVisits || 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div style={{ padding: 30, textAlign: 'center', color: '#a0aec0', background: '#f7fafc', borderRadius: 8, border: '2px dashed #e2e8f0' }}>
                                No activity data yet. Activity is recorded as admins and shopkeepers use the system.
                            </div>
                        )}
                    </div>

                    {/* Per-user per-module breakdown */}
                    {(safeActivityData.activityByUser || []).length > 0 && (
                        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.07)', marginBottom: 20 }}>
                            <h3 style={{ margin: '0 0 16px 0', color: '#2d3748', fontSize: 15, fontWeight: 600, borderBottom: '2px solid #f0f2f5', paddingBottom: 10 }}>
                                🔍 Detailed Activity Breakdown (User × Feature)
                            </h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                                <thead>
                                    <tr style={{ background: '#f7fafc' }}>
                                        {['User', 'Module', 'Time Spent', 'Visits'].map(h => (
                                            <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#718096', fontWeight: 600, borderBottom: '2px solid #e2e8f0' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {safeActivityData.activityByUser.slice(0, 20).map((a, i) => (
                                        <tr key={i} style={{ borderBottom: '1px solid #f0f2f5' }}>
                                            <td style={{ padding: '9px 14px', color: '#2d3748', fontWeight: 500 }}>{a.userName || 'N/A'}</td>
                                            <td style={{ padding: '9px 14px' }}>
                                                <span style={{ padding: '3px 10px', borderRadius: 20, background: '#f8f9fa', color: '#36454f', fontSize: 12, fontWeight: 600 }}>
                                                    {MODULE_ICONS[a.module] || '📌'} {a.module}
                                                </span>
                                            </td>
                                            <td style={{ padding: '9px 14px', color: '#36454f', fontWeight: 600 }}>{fmtSecs(a.totalSeconds || 0)}</td>
                                            <td style={{ padding: '9px 14px', color: '#4a5568' }}>{a.visits}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default SuperAdminAnalytics;
