import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Login, Register } from './components/Auth';
import ShopkeeperDashboard from './components/ShopkeeperDashboard';
import AdminDashboard from './components/AdminDashboard';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import { ShopProvider } from './context/ShopContext';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setShowRegister(false);
  };

  const handleRegisterSuccess = (userData) => {
    setUser(userData);
    setShowRegister(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <ShopProvider>
      <Router>
        <Routes>
          {/* Auth Routes */}
          {!user ? (
            <Route
              path="/*"
              element={
                <div className="auth-container">
                  {showRegister ? (
                    <>
                      <Register onRegisterSuccess={handleRegisterSuccess} />
                      <div className="auth-toggle">
                        Already have an account?{' '}
                        <button onClick={() => setShowRegister(false)}>Login</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Login onLoginSuccess={handleLoginSuccess} />
                      <div className="auth-toggle">
                        Don't have an account?{' '}
                        <button onClick={() => setShowRegister(true)}>Register</button>
                      </div>
                    </>
                  )}
                </div>
              }
            />
          ) : (
            <>
              {/* Shopkeeper Route */}
              <Route
                path="/shopkeeper"
                element={
                  user.role === 'shopkeeper' ? (
                    <ShopkeeperDashboard
                      user={user}
                      shopId={user.shop}
                      onLogout={handleLogout}
                    />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* Admin Route */}
              <Route
                path="/admin"
                element={
                  user.role === 'admin' ? (
                    <AdminDashboard
                      user={user}
                      shopId={user.shop}
                      onLogout={handleLogout}
                    />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* SuperAdmin Route */}
              <Route
                path="/superadmin"
                element={
                  user.role === 'superadmin' ? (
                    <SuperAdminDashboard user={user} onLogout={handleLogout} />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* Default redirect based on role */}
              <Route
                path="/"
                element={
                  user.role === 'shopkeeper' ? (
                    <Navigate to="/shopkeeper" replace />
                  ) : user.role === 'admin' ? (
                    <Navigate to="/admin" replace />
                  ) : user.role === 'superadmin' ? (
                    <Navigate to="/superadmin" replace />
                  ) : (
                    <Navigate to="/shopkeeper" replace />
                  )
                }
              />

              {/* Catch all - redirect to role-based route */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          )}
        </Routes>
      </Router>
    </ShopProvider>
  );
}

export default App;
