import React, { useState } from 'react';
import axios from 'axios';
import {
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABELS,
  BUSINESS_TYPE_DESCRIPTIONS
} from '../utils/businessTypes';
import './BusinessTypeManagement.css';

const BusinessTypeManagement = ({ shop, onClose, onUpdate }) => {
  const [selectedType, setSelectedType] = useState(shop?.businessType || 'product');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const handleUpdateBusinessType = async () => {
    if (selectedType === shop.businessType) {
      setError('Please select a different business type');
      return;
    }

    if (!window.confirm(
      `Are you sure you want to change the business type from "${shop.businessType}" to "${selectedType}"?\n\nThis will update the enabled features for the shop.`
    )) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await axios.put(
        `/api/auth/shop/${shop._id}/business-type`,
        { businessType: selectedType },
        { headers }
      );

      setSuccess(true);
      
      setTimeout(() => {
        if (onUpdate) {
          onUpdate(selectedType);
        }
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update business type');
    } finally {
      setLoading(false);
    }
  };

  const businessTypeOptions = Object.values(BUSINESS_TYPES);

  return (
    <div className="business-type-modal-overlay">
      <div className="business-type-modal">
        <div className="modal-header">
          <h2>🏪 Manage Business Type</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body">
          <div className="current-type">
            <p><strong>Current Business Type:</strong></p>
            <div className="type-badge current">
              {BUSINESS_TYPE_LABELS[shop?.businessType]}
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">✅ Business type updated successfully!</div>}

          <div className="type-selection">
            <p><strong>Select New Business Type:</strong></p>
            <div className="types-list">
              {businessTypeOptions.map((type) => (
                <div
                  key={type}
                  className={`type-option ${selectedType === type ? 'selected' : ''}`}
                  onClick={() => setSelectedType(type)}
                >
                  <input
                    type="radio"
                    name="businessType"
                    value={type}
                    checked={selectedType === type}
                    onChange={(e) => setSelectedType(e.target.value)}
                  />
                  <div className="type-info">
                    <h4>{BUSINESS_TYPE_LABELS[type]}</h4>
                    <p>{BUSINESS_TYPE_DESCRIPTIONS[type]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="info-box">
            <h4>ℹ️ What happens when you change the business type?</h4>
            <ul>
              <li>✅ Features will be automatically updated</li>
              <li>✅ Enabled modules will adjust to match the new business type</li>
              <li>✅ Existing data is preserved</li>
              <li>✅ New features will be available immediately</li>
            </ul>
          </div>
        </div>

        <div className="modal-footer">
          <button
            onClick={onClose}
            className="btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleUpdateBusinessType}
            className="btn-primary"
            disabled={loading || selectedType === shop?.businessType}
          >
            {loading ? '⏳ Updating...' : '✅ Update Business Type'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BusinessTypeManagement;
