/**
 * Frontend Template Utilities
 * Handles API calls for business type templates
 */

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const token = localStorage.getItem('token');
const headers = { Authorization: `Bearer ${token}` };

/**
 * Get template for a business type
 */
export const getTemplate = async (shopId, businessType) => {
  try {
    const response = await axios.get(
      `${API_URL}/templates/${shopId}/${businessType}`,
      { headers }
    );
    return response.data.template;
  } catch (error) {
    console.error('Failed to get template:', error);
    return null;
  }
};

/**
 * Add custom field to template
 */
export const addCustomField = async (shopId, businessType, fieldData) => {
  try {
    const response = await axios.post(
      `${API_URL}/templates/${shopId}/${businessType}/fields`,
      fieldData,
      { headers }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to add field:', error);
    throw error;
  }
};

/**
 * Update custom field
 */
export const updateCustomField = async (shopId, businessType, fieldName, fieldData) => {
  try {
    const response = await axios.put(
      `${API_URL}/templates/${shopId}/${businessType}/fields/${fieldName}`,
      fieldData,
      { headers }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to update field:', error);
    throw error;
  }
};

/**
 * Toggle field enabled/disabled
 */
export const toggleField = async (shopId, businessType, fieldName) => {
  try {
    const response = await axios.put(
      `${API_URL}/templates/${shopId}/${businessType}/fields/${fieldName}/toggle`,
      {},
      { headers }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to toggle field:', error);
    throw error;
  }
};

/**
 * Delete custom field
 */
export const deleteCustomField = async (shopId, businessType, fieldName) => {
  try {
    const response = await axios.delete(
      `${API_URL}/templates/${shopId}/${businessType}/fields/${fieldName}`,
      { headers }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to delete field:', error);
    throw error;
  }
};

/**
 * Reorder fields
 */
export const reorderFields = async (shopId, businessType, fieldOrder) => {
  try {
    const response = await axios.post(
      `${API_URL}/templates/${shopId}/${businessType}/reorder`,
      { fieldOrder },
      { headers }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to reorder fields:', error);
    throw error;
  }
};

/**
 * Validate template field value
 */
export const validateFieldValue = (field, value) => {
  if (!field.isEnabled) {
    return { valid: true };
  }

  if (field.isRequired && !value) {
    return {
      valid: false,
      error: `${field.label} is required`
    };
  }

  switch (field.fieldType) {
    case 'number':
      if (value && isNaN(parseFloat(value))) {
        return {
          valid: false,
          error: `${field.label} must be a number`
        };
      }
      break;

    case 'date':
      if (value && isNaN(Date.parse(value))) {
        return {
          valid: false,
          error: `${field.label} must be a valid date`
        };
      }
      break;

    case 'select':
      if (value && !field.options.find(opt => opt.value === value)) {
        return {
          valid: false,
          error: `${field.label} has an invalid option`
        };
      }
      break;

    case 'multi-select':
      if (Array.isArray(value)) {
        const validValues = field.options.map(opt => opt.value);
        for (const val of value) {
          if (!validValues.includes(val)) {
            return {
              valid: false,
              error: `${field.label} has an invalid option: ${val}`
            };
          }
        }
      }
      break;
  }

  return { valid: true };
};

/**
 * Render field input based on type
 */
export const renderTemplateField = (field, value, onChange) => {
  const baseProps = {
    value: value || '',
    onChange: onChange,
    placeholder: field.placeholder,
    disabled: !field.isEnabled
  };

  switch (field.fieldType) {
    case 'text':
      return (
        <input
          type="text"
          {...baseProps}
          className="template-field-text"
        />
      );

    case 'number':
      return (
        <input
          type="number"
          {...baseProps}
          className="template-field-number"
        />
      );

    case 'date':
      return (
        <input
          type="date"
          {...baseProps}
          className="template-field-date"
        />
      );

    case 'select':
      return (
        <select {...baseProps} className="template-field-select">
          <option value="">Select {field.label}</option>
          {field.options && field.options.map((option, idx) => (
            <option key={idx} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case 'multi-select':
      return (
        <select
          multiple
          {...baseProps}
          className="template-field-multiselect"
          value={Array.isArray(value) ? value : []}
        >
          {field.options && field.options.map((option, idx) => (
            <option key={idx} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case 'textarea':
      return (
        <textarea
          {...baseProps}
          className="template-field-textarea"
          rows="3"
        />
      );

    default:
      return (
        <input
          type="text"
          {...baseProps}
          className="template-field-text"
        />
      );
  }
};

/**
 * Build field section from template
 */
export const buildFieldsFromTemplate = (template) => {
  if (!template || !template.templateFields) {
    return {};
  }

  const fieldsBySection = {};
  
  template.templateFields
    .filter(f => f.isEnabled)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .forEach(field => {
      const section = field.section || 'additional';
      if (!fieldsBySection[section]) {
        fieldsBySection[section] = [];
      }
      fieldsBySection[section].push(field);
    });

  return fieldsBySection;
};
