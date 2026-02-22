import React, { useState } from 'react';
import {
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABELS,
  BUSINESS_TYPE_DESCRIPTIONS
} from '../utils/businessTypes';
import { shopConfigService } from '../services/apiServices';
import './BusinessTypeSelector.css';

const BusinessTypeSelector = ({ shopId, currentBusinessType, onBusinessTypeChange }) => {
  const [selectedType, setSelectedType] = useState(currentBusinessType || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleBusinessTypeSelect = async (businessType) => {
    setSelectedType(businessType);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedType) {
      setError('Please select a business type');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      await shopConfigService.updateShopBusinessType(shopId, selectedType);

      setSuccess(true);
      if (onBusinessTypeChange) {
        onBusinessTypeChange(selectedType);
      }

      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const businessTypeOptions = Object.entries(BUSINESS_TYPES).map(([key, value]) => ({
    value,
    label: BUSINESS_TYPE_LABELS[value],
    description: BUSINESS_TYPE_DESCRIPTIONS[value]
  }));

  return (
    <div className="business-type-selector">
      <div className="selector-container">
        <h2>Select Business Type</h2>
        <p className="selector-subtitle">Choose the type that best fits your business</p>

        {error && <div className="selector-error">{error}</div>}
        {success && <div className="selector-success">Business type updated successfully!</div>}

        <form onSubmit={handleSubmit}>
          <div className="business-types-grid">
            {businessTypeOptions.map((option) => (
              <div key={option.value} className="business-type-card-wrapper">
                <label className={`business-type-card ${selectedType === option.value ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="businessType"
                    value={option.value}
                    checked={selectedType === option.value}
                    onChange={() => handleBusinessTypeSelect(option.value)}
                  />
                  <div className="card-content">
                    <h3>{option.label}</h3>
                    <p>{option.description}</p>
                  </div>
                </label>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || !selectedType}
            className="selector-submit-btn"
          >
            {loading ? 'Updating...' : 'Update Business Type'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BusinessTypeSelector;
