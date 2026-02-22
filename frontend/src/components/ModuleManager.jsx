import React, { useState, useEffect } from 'react';
import { useShop } from '../hooks/useShop';
import { getAvailableModules } from '../utils/businessTypes';
import './ModuleManager.css';

const ModuleManager = ({ shopId }) => {
  const { shop, isFeatureEnabled } = useShop();
  const [availableModules, setAvailableModules] = useState([]);

  useEffect(() => {
    if (shop?.businessType) {
      const modules = getAvailableModules(shop.businessType);
      setAvailableModules(modules);
    }
  }, [shop?.businessType]);

  if (!shop) {
    return <div className="loading">Loading business configuration...</div>;
  }

  return (
    <div className="module-manager">
      <h2>Available Modules for {shop.businessType?.toUpperCase()} Business</h2>

      <div className="modules-grid">
        {availableModules.map((module) => (
          <div
            key={module.key}
            className={`module-card ${isFeatureEnabled(module.key) ? 'enabled' : 'disabled'}`}
          >
            <div className="module-icon">{module.icon}</div>
            <h3>{module.label}</h3>
            <p>{isFeatureEnabled(module.key) ? 'Enabled' : 'Disabled'}</p>
          </div>
        ))}
      </div>

      {availableModules.length === 0 && (
        <div className="no-modules">
          No modules available for this business type. Please update your business type settings.
        </div>
      )}
    </div>
  );
};

export default ModuleManager;
