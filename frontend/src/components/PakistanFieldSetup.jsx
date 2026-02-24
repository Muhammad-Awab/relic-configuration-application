import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PAKISTAN_PRODUCT_FIELDS } from '../utils/pakistaniFieldConfig';

const PakistanFieldSetup = () => {
  const [businessType, setBusinessType] = useState('product');
  const [shopId] = useState(localStorage.getItem('shopId'));
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const currentTypeFields = PAKISTAN_PRODUCT_FIELDS[businessType] || PAKISTAN_PRODUCT_FIELDS.product;

  useEffect(() => {
    fetchFieldsFromTemplate();
  }, [businessType]);

  const fetchFieldsFromTemplate = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `/api/templates/${shopId}/${businessType}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` }
        }
      );
      setFields(response.data.templateFields || []);
      setMessage('✅ فیلڈز لوڈ ہو گئے');
      setTimeout(() => setMessage(''), 2000);
    } catch (error) {
      console.log('Creating default template...');
    } finally {
      setLoading(false);
    }
  };

  const quickAddPakistaniFields = async () => {
    try {
      setLoading(true);
      const fieldsToAdd = [];

      Object.values(currentTypeFields.fields).forEach(fieldGroup => {
        fieldGroup.forEach(field => {
          fieldsToAdd.push({
            fieldName: field.name,
            label: field.label,
            fieldType: field.type,
            isRequired: field.required || false,
            section: Object.keys(currentTypeFields.fields).find(
              key => currentTypeFields.fields[key].includes(field)
            )
          });
        });
      });

      for (const field of fieldsToAdd) {
        await axios.post(
          `/api/templates/${shopId}/${businessType}/add-field`,
          field,
          {
            headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` }
          }
        );
      }

      setMessage(`✅ ${fieldsToAdd.length} فیلڈز شامل ہو گئے`);
      fetchFieldsFromTemplate();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(`❌ خرابی: ${error.response?.data?.message || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const removeAllFields = async () => {
    if (!window.confirm('کیا تمام فیلڈز ہٹانے ہیں؟ Are you sure?')) return;
    try {
      setLoading(true);
      for (const field of fields) {
        await axios.delete(
          `/api/templates/${shopId}/${businessType}/${field._id}`,
          {
            headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` }
          }
        );
      }
      setFields([]);
      setMessage('✅ تمام فیلڈز ہٹا دیے گئے');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(`خرابی: ${error.response?.data?.message}`);
    } finally {
      setLoading(false);
    }
  };

  const businessTypeOptions = {
    product: { urdu: '🏪 دکان', english: 'Retail Store' },
    recipe: { urdu: '🥘 بیکری', english: 'Bakery' },
    service: { urdu: '✂️ سیلون', english: 'Salon' },
    pharmacy: { urdu: '💊 دواخانہ', english: 'Pharmacy' },
    tailor: { urdu: '👔 درزی', english: 'Tailor' },
    rental: { urdu: '🚗 کرائہ', english: 'Rental' },
    wholesale: { urdu: '📦 تھوک', english: 'Wholesale' }
  };

  return (
    <div className="pakistan-field-setup">
      <h2>🇵🇰 فیلڈز سیٹ اپ کریں / Setup Fields</h2>
      <p style={{ color: '#666', fontSize: '14px' }}>اپنے کاروبار کی قسم منتخب کریں / Select your business type</p>

      {/* Business Type Selector */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>
          کاروبار کی قسم / Business Type:
        </label>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {Object.entries(businessTypeOptions).map(([key, labels]) => (
            <button
              key={key}
              onClick={() => setBusinessType(key)}
              style={{
                padding: '10px 15px',
                border: businessType === key ? '2px solid #667eea' : '1px solid #ddd',
                background: businessType === key ? '#f0f4ff' : '#fff',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: businessType === key ? 'bold' : 'normal',
                color: businessType === key ? '#667eea' : '#333',
                transition: 'all 0.3s'
              }}
            >
              {labels.urdu} <br /> <small>{labels.english}</small>
            </button>
          ))}
        </div>
      </div>

      {/* Info Box */}
      <div style={{
        background: '#f9f9f9',
        border: '1px solid #ddd',
        borderRadius: '5px',
        padding: '15px',
        marginBottom: '20px'
      }}>
        <p style={{ margin: '0', color: '#333' }}>
          <strong>{currentTypeFields.label}</strong>
          <br />
          {currentTypeFields.description}
        </p>
      </div>

      {/* Message */}
      {message && (
        <div style={{
          padding: '10px 15px',
          marginBottom: '15px',
          borderRadius: '5px',
          background: message.includes('❌') ? '#fee' : '#efe',
          border: `1px solid ${message.includes('❌') ? '#fcc' : '#cfc'}`,
          color: message.includes('❌') ? '#c33' : '#3a3'
        }}>
          {message}
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={quickAddPakistaniFields}
          disabled={loading}
          style={{
            padding: '10px 20px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? '⏳ شامل ہو رہے ہیں...' : '✅ فیلڈز شامل کریں / Add Fields'}
        </button>
        {fields.length > 0 && (
          <button
            onClick={removeAllFields}
            disabled={loading}
            style={{
              padding: '10px 20px',
              background: '#ff6b6b',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              opacity: loading ? 0.6 : 1
            }}
          >
            🗑️ تمام ہٹائیں / Remove All
          </button>
        )}
      </div>

      {/* Fields List */}
      <div style={{
        background: '#white',
        border: '1px solid #eee',
        borderRadius: '5px',
        padding: '15px'
      }}>
        <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>
          موجودہ فیلڈز / Current Fields ({fields.length})
        </h3>
        {fields.length === 0 ? (
          <p style={{ color: '#999', fontStyle: 'italic', margin: '0' }}>
            کوئی فیلڈ نہیں / No fields yet. اوپر والا بٹن دبائیں / Click the button above!
          </p>
        ) : (
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '14px'
          }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '10px', textAlign: 'left', fontWeight: 'bold' }}>
                  فیلڈ کا نام / Field Name
                </th>
                <th style={{ padding: '10px', textAlign: 'left', fontWeight: 'bold' }}>
                  قسم / Type
                </th>
                <th style={{ padding: '10px', textAlign: 'left', fontWeight: 'bold' }}>
                  ضروری / Required
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <tr key={field._id} style={{
                  borderBottom: '1px solid #eee',
                  background: index % 2 === 0 ? '#f9f9f9' : '#fff'
                }}>
                  <td style={{ padding: '10px' }}>
                    <strong>{field.label}</strong>
                  </td>
                  <td style={{ padding: '10px' }}>
                    <small style={{ color: '#666' }}>{field.fieldType}</small>
                  </td>
                  <td style={{ padding: '10px' }}>
                    <small style={{
                      color: field.isRequired ? '#ff6b6b' : '#999',
                      background: field.isRequired ? '#fee' : '#f9f9f9',
                      padding: '3px 6px',
                      borderRadius: '3px'
                    }}>
                      {field.isRequired ? 'ہاں / Yes' : 'نہیں / No'}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Instructions */}
      <div style={{
        background: '#f0f4ff',
        border: '1px solid #ddd',
        borderRadius: '5px',
        padding: '15px',
        marginTop: '20px',
        fontSize: '13px',
        color: '#333'
      }}>
        <strong> کیسے کام کرتا ہے / How it works:</strong>
        <ol style={{ margin: '10px 0', paddingLeft: '20px' }}>
          <li>اپنے کاروبار کی قسم منتخب کریں / Select your business type</li>
          <li>"فیلڈز شامل کریں" بٹن دبائیں / Click the "Add Fields" button</li>
          <li>سسٹم خود تمام فیلڈز شامل کر دے گا / System will add all fields automatically</li>
          <li>اب Shopkeeper کو یہ فیلڈز نظر آئیں گے / Shopkeepers will see these fields</li>
        </ol>
      </div>
    </div>
  );
};

export default PakistanFieldSetup;