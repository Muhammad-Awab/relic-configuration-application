import React, { createContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// Create context
export const ShopContext = createContext();

// Context provider component
export const ShopProvider = ({ children }) => {
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchShopConfig = useCallback(async (shopId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/auth/shop/config?shopId=${shopId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShop(response.data.shop);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching shop config:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const isFeatureEnabled = useCallback((featureName) => {
    if (!shop || !shop.enabledFeatures) return false;
    return shop.enabledFeatures[featureName] === true;
  }, [shop]);

  const value = {
    shop,
    loading,
    error,
    fetchShopConfig,
    isFeatureEnabled,
    businessType: shop?.businessType || null
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};

export default ShopProvider;
