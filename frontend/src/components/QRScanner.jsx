import React, { useState, useRef, useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import axios from 'axios';
import './QRScanner.css';

const QRScanner = ({ shopId, onSaleComplete }) => {
  const html5QrCodeRef = useRef(null);
  const lastScannedRef = useRef('');
  const scannerId = 'qr-reader'; // Use constant string instead of ref
  
  const [scanning, setScanning] = useState(false);
  const [scannedQR, setScannedQR] = useState('');
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [manualSearch, setManualSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().then(() => {
          html5QrCodeRef.current.clear();
        }).catch(err => {
          console.log('Error stopping scanner on unmount:', err);
        });
      }
    };
  }, []);

  const startScanning = async () => {
    setError('');
    setSuccess('');
    setProduct(null);
    lastScannedRef.current = '';

    // Check if we're on a secure context (HTTPS or localhost)
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setError('Camera access requires HTTPS. Please use a secure connection or localhost for development.');
      return;
    }

    // Set scanning state first to show the DOM element
    setScanning(true);
    setLoading(false);

    // Wait for DOM to update
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      // Check if the DOM element exists
      const element = document.getElementById(scannerId);
      if (!element) {
        throw new Error('Scanner element not found in DOM');
      }

      // Stop and clear any existing scanner instance
      if (html5QrCodeRef.current) {
        try {
          const state = await html5QrCodeRef.current.getState();
          if (state === 2) { // Scanner is running
            await html5QrCodeRef.current.stop();
            await html5QrCodeRef.current.clear();
          }
        } catch (e) {
          console.log('Clearing previous scanner instance:', e);
        }
        html5QrCodeRef.current = null;
      }

      // Create new scanner instance
      html5QrCodeRef.current = new Html5Qrcode(scannerId);

      // Check for available cameras first
      const devices = await Html5Qrcode.getCameras();
      console.log('Available cameras:', devices);
      
      if (!devices || devices.length === 0) {
        throw new Error('No cameras found on this device');
      }

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
      };

      // Try to use back camera first, fallback to any camera
      let cameraId = { facingMode: "environment" };
      
      // If there are multiple cameras, prefer the back camera
      if (devices.length > 1) {
        const backCamera = devices.find(device => 
          device.label.toLowerCase().includes('back') || 
          device.label.toLowerCase().includes('rear')
        );
        if (backCamera) {
          cameraId = backCamera.id;
        }
      }

      // Start scanning
      await html5QrCodeRef.current.start(
        cameraId,
        config,
        onScanSuccess,
        onScanError
      );

      console.log('QR Scanner started successfully');
    } catch (err) {
      console.error('Failed to start scanner:', err);
      
      const errorMessage = err?.message || err?.toString() || '';
      let errorMsg = 'Failed to access camera. ';
      
      if (errorMessage.includes('Permission') || errorMessage.includes('permission')) {
        errorMsg += 'Please allow camera access in your browser settings.';
      } else if (errorMessage.includes('NotFoundError') || errorMessage.includes('not found')) {
        errorMsg += 'No camera found on this device.';
      } else if (errorMessage.includes('NotAllowedError') || errorMessage.includes('not allowed')) {
        errorMsg += 'Camera permission was denied. Please check your browser settings and allow camera access.';
      } else if (errorMessage.includes('NotReadableError') || errorMessage.includes('not readable')) {
        errorMsg += 'Camera is already in use by another application.';
      } else {
        errorMsg += errorMessage || 'Unknown error occurred.';
      }
      
      setError(errorMsg);
      setScanning(false);
      html5QrCodeRef.current = null;
    }
  };

  const buildBarcodeCandidates = (decodedText) => {
    const raw = String(decodedText || '').trim();
    const candidates = new Set();

    if (raw) {
      candidates.add(raw);
      candidates.add(raw.replace(/\s+/g, ''));
    }

    const keyMatch = raw.match(/(?:barcode|code|sku)\s*[:=]\s*([A-Za-z0-9_-]+)/i);
    if (keyMatch?.[1]) {
      candidates.add(keyMatch[1]);
    }

    if (raw.startsWith('{') && raw.endsWith('}')) {
      try {
        const parsed = JSON.parse(raw);
        const jsonValue = parsed?.barcode || parsed?.code || parsed?.sku;
        if (jsonValue) {
          candidates.add(String(jsonValue).trim());
        }
      } catch (e) {
        // Ignore invalid JSON
      }
    }

    if (/^https?:\/\//i.test(raw)) {
      try {
        const url = new URL(raw);
        const qpValue = url.searchParams.get('barcode') || url.searchParams.get('code') || url.searchParams.get('sku');
        if (qpValue) {
          candidates.add(String(qpValue).trim());
        }
      } catch (e) {
        // Ignore invalid URL
      }
    }

    const filtered = Array.from(candidates).map((value) => value.trim()).filter(Boolean);
    return {
      normalized: filtered[0] || '',
      candidates: filtered
    };
  };

  const onScanSuccess = (decodedText, decodedResult) => {
    const { normalized, candidates } = buildBarcodeCandidates(decodedText);

    // Prevent multiple scans of the same code
    if (normalized && !loading && normalized !== lastScannedRef.current) {
      console.log('✓ QR Code detected:', decodedText, 'Normalized:', normalized);
      lastScannedRef.current = normalized;
      setScannedQR(normalized);
      setLoading(true);
      searchProduct(candidates.length > 0 ? candidates : normalized);
    }
  };

  const onScanError = (errorMessage) => {
    // Ignore scan errors - they happen continuously while searching for QR codes
    // Only log unique errors to avoid console spam
  };

  const stopScanning = async () => {
    if (html5QrCodeRef.current) {
      try {
        const state = await html5QrCodeRef.current.getState();
        if (state === 2) { // Scanner is running
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
        console.log('Scanner stopped successfully');
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
      html5QrCodeRef.current = null;
    }
    setScanning(false);
    setLoading(false);
  };

  const searchProduct = async (barcodeCandidates) => {
    setLoading(true);
    setError('');
    setSuccess('');
    const candidates = Array.isArray(barcodeCandidates) ? barcodeCandidates : [barcodeCandidates];
    console.log('Searching for product with barcode candidates:', candidates, 'Shop ID:', shopId);
    
    try {
      const apiUrl = `${process.env.REACT_APP_API_URL}/products/search/barcode`;
      console.log('API URL:', apiUrl);
      console.log('Headers:', headers);
      
      let foundProduct = null;
      let lastError = null;

      for (const candidate of candidates) {
        const barcode = String(candidate || '').trim();
        if (!barcode) {
          continue;
        }

        try {
          const response = await axios.get(apiUrl, {
            params: { barcode, shop: shopId },
            headers
          });

          foundProduct = response.data.product;
          if (foundProduct) {
            console.log('Product found:', response.data, 'Barcode:', barcode);
            break;
          }
        } catch (err) {
          lastError = err;
          const status = err?.response?.status;
          const msg = err?.response?.data?.message || '';
          if (status === 404 || msg.toLowerCase().includes('not found')) {
            continue;
          }
          throw err;
        }
      }

      if (!foundProduct) {
        const errorMessage = lastError?.response?.data?.message || 'Product not found';
        setError(`❌ ${errorMessage}`);
        setLoading(false);
        // Restart scanning after 2 seconds
        setTimeout(() => {
          setError('');
          lastScannedRef.current = '';
          startScanning();
        }, 2000);
        return;
      }

      setProduct(foundProduct);
      setSelectedVariant(foundProduct?.matchedVariant || null);
      setQuantity(1);
      setDiscount(0);
      setSearchResults([]);
      
      // Automatically record sale after finding product
      console.log('✓ Product found! Processing auto-sale...');
      setTimeout(() => {
        recordAutoSale(foundProduct, foundProduct?.matchedVariant || null);
      }, 300);
    } catch (err) {
      console.error('Product search failed:', err);
      console.error('Error response:', err.response?.data);
      const errorMessage = err.response?.data?.message || err.message || 'Product not found';
      setError(`❌ ${errorMessage}`);
      setProduct(null);
      setLoading(false);
      
      // Restart scanning after 2.5 seconds
      setTimeout(() => {
        setError('');
        lastScannedRef.current = '';
        startScanning();
      }, 2500);
    }
  };

  const recordAutoSale = async (foundProduct, variant) => {
    console.log('Recording auto-sale for:', foundProduct.name, 'Variant:', variant);
    
    // Stop scanner while processing sale
    if (scanning) {
      await stopScanning();
    }
    
    try {
      const salePayload = {
        shop: shopId,
        items: [
          {
            itemId: foundProduct._id,
            quantity: 1,
            discount: 0,
            variantSku: variant?.sku || undefined
          }
        ],
        paymentMethod: 'cash'
      };
      
      console.log('Sale payload:', salePayload);
      const apiUrl = `${process.env.REACT_APP_API_URL}/shopkeeper/sell`;
      console.log('Auto-sale API URL:', apiUrl);
      
      const response = await axios.post(apiUrl, salePayload, { headers });

      console.log('Auto-sale response:', response.data);
      const productName = foundProduct.name;
      const productPrice = variant?.sellingPrice || variant?.retailPricePerUnit || foundProduct.sellingPrice || foundProduct.retailPricePerUnit || 0;
      const totalAmount = response.data.transaction.totalAmount.toFixed(2);
      
      setSuccess(`✓ SALE COMPLETE! ${productName} - Rs ${totalAmount}`);
      setLoading(false);
      
      // Show success message for 2.5 seconds, then keep scanner stopped
      setTimeout(() => {
        setProduct(null);
        setSelectedVariant(null);
        setQuantity(1);
        setDiscount(0);
        setScannedQR('');
        setSuccess('');
        setError('');
        lastScannedRef.current = ''; // Reset for next scan
      }, 2500);

      if (onSaleComplete) {
        onSaleComplete(response.data);
      }
    } catch (err) {
      console.error('Auto-sale failed:', err);
      console.error('Error response:', err.response?.data);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to record sale';
      setError(`❌ Sale failed: ${errorMsg}`);
      setLoading(false);
      setProduct(null);
      
      // Wait 3 seconds then restart scanning
      setTimeout(() => {
        setError('');
        setScannedQR('');
        lastScannedRef.current = '';
        console.log('Restarting camera after error...');
        startScanning();
      }, 3000);
    }
  };

  const handleManualSearch = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products/search/name`,
        {
          params: { name: manualSearch, shop: shopId },
          headers
        }
      );

      const products = response.data.products || [];
      setSearchResults(products);
      if (products.length === 1) {
        setProduct(products[0]);
        setSelectedVariant(products[0]?.matchedVariant || null);
      } else {
        setProduct(null);
        setSelectedVariant(null);
      }
      setError(products.length > 0 ? '' : 'No products found');
    } catch (err) {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const getProductPriceDisplay = (item) => {
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      const prices = item.variants.map((variant) => 
        variant.sellingPrice || variant.retailPricePerUnit || 0
      );
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      return min === max ? `Rs ${min.toFixed(2)}` : `Rs ${min.toFixed(2)} - Rs ${max.toFixed(2)}`;
    }

    if (item.retailPricePerUnit !== undefined && item.retailPricePerUnit !== null) {
      return `Rs ${(item.retailPricePerUnit || 0).toFixed(2)}`;
    }

    return `Rs ${(item.sellingPrice || 0).toFixed(2)}`;
  };

  const getProductStockDisplay = (item) => {
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      return item.variants.reduce((sum, variant) => 
        sum + (variant.stockQuantity || variant.stockInUnits || 0), 0
      );
    }

    if (item.stockInUnits !== undefined && item.stockInUnits !== null) {
      return item.stockInUnits || 0;
    }

    return item.stockQuantity || 0;
  };

  const getSelectedVariantLabel = (variant) => {
    if (!variant) return '-';
    if (variant.variantName) return variant.variantName;
    if (variant.size && Array.isArray(variant.colors) && variant.colors.length > 0) {
      return `${variant.size} / ${variant.colors.join(', ')}`;
    }
    if (variant.size) return variant.size;
    if (variant.sku) return variant.sku;
    return variant.variantId || '-';
  };

  const getSelectedVariantStock = () => {
    if (selectedVariant?.stockInUnits !== undefined && selectedVariant?.stockInUnits !== null) {
      return selectedVariant.stockInUnits;
    }
    return selectedVariant?.stockQuantity ?? product?.stockQuantity ?? product?.stockInUnits ?? 0;
  };

  const handleSale = async () => {
    if (!product || quantity <= 0) {
      setError('Please select product and enter valid quantity');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/shopkeeper/sell`,
        {
          shop: shopId,
          items: [
            {
              itemId: product._id,
              quantity: parseInt(quantity, 10),
              discount: parseFloat(discount) || 0,
              variantSku: selectedVariant?.sku || undefined
            }
          ],
          paymentMethod: 'cash'
        },
        { headers }
      );

      setSuccess(`Sale recorded! Total: Rs ${response.data.transaction.totalAmount.toFixed(2)}`);
      setProduct(null);
      setSelectedVariant(null);
      setQuantity(1);
      setDiscount(0);
      setManualSearch('');
      setSearchResults([]);

      if (onSaleComplete) {
        onSaleComplete(response.data);
      }

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Sale failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qr-scanner-container">
      <h2>Point of Sale - QR Scanner</h2>

      {error && (
        <>
          <div className="error-message scanner-message-strong">
            {error}
          </div>
          {error.includes('permission') || error.includes('Permission') || error.includes('denied') ? (
            <div className="camera-help-card">
              <strong>📱 How to Enable Camera Access:</strong>
              <ul>
                <li>Look for a camera icon in your browser's address bar</li>
                <li>Click it and select "Allow" for camera access</li>
                <li>If using Chrome: Settings → Privacy and Security → Site Settings → Camera</li>
                <li>If using Firefox: Click the lock icon → Permissions → Camera → Allow</li>
                <li>Make sure no other app is using the camera</li>
                <li>Try refreshing the page after allowing permissions</li>
              </ul>
            </div>
          ) : null}
        </>
      )}
      {success && <div className="success-message scanner-message-strong">{success}</div>}

      <div className="scanner-section">
        {!scanning && !loading ? (
          <div className="scanner-idle">
            <button onClick={startScanning} className="btn-primary scanner-start-btn">
              📷 Start QR Scanner
            </button>
            <p className="scanner-idle-help">Click to start camera and scan product QR codes</p>
          </div>
        ) : loading ? (
          <div className="scanner-processing">
            <div className="scanner-processing-icon">⏳</div>
            <div className="scanner-processing-title">Processing Sale...</div>
            <p className="scanner-processing-subtitle">Please wait</p>
          </div>
        ) : (
          <>
            <div id={scannerId} className="scanner-view" />
            <div className="scanner-active-note">
              <div className="scanner-active-title">
                🔍 SCANNING ACTIVE
              </div>
              <div className="scanner-active-subtitle">
                Point camera at product QR code
              </div>
            </div>
            <button onClick={stopScanning} className="btn-danger scanner-stop-btn">
              ⏹ Stop Scanner
            </button>
          </>
        )}
      </div>

      <div className="manual-search-section">
        <h3>Or Search Manually</h3>
        <form onSubmit={handleManualSearch}>
          <div className="search-row">
            <input
              type="text"
              value={manualSearch}
              onChange={(e) => setManualSearch(e.target.value)}
              placeholder="Enter product name or barcode"
            />
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>
        {searchResults.length > 0 && (
          <div className="search-results">
            <h4>Select a product</h4>
            <div className="results-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Price</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((item) => (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td>{item.category || '-'}</td>
                      <td>{getProductStockDisplay(item)}</td>
                      <td>{getProductPriceDisplay(item)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => {
                            setProduct(item);
                            setSelectedVariant(item.matchedVariant || null);
                          }}
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {product && (
        <div className={`product-details ${scannedQR ? 'sale-complete-card' : 'sale-active-card'}`}>
          <h3>{scannedQR ? '✓ Last Sale' : 'Product Selected'}: {product.name}</h3>
          <div className="product-info product-summary-grid">
            <div className="summary-row">
              <span className="summary-label">Category</span>
              <span className="summary-value">{product.category || '-'}</span>
            </div>
            {selectedVariant && (
              <div className="summary-row">
                <span className="summary-label">Variant</span>
                <span className="summary-value">{getSelectedVariantLabel(selectedVariant)}</span>
              </div>
            )}
            <div className="summary-row">
              <span className="summary-label">Price</span>
              <span className="summary-value">
                Rs {Number(selectedVariant?.sellingPrice || selectedVariant?.retailPricePerUnit || product.sellingPrice || product.retailPricePerUnit || 0).toFixed(2)}
              </span>
            </div>
          </div>

          {!scannedQR ? (
            <div className="sale-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Quantity</label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    min="1"
                    max={getSelectedVariantStock()}
                  />
                </div>
                <div className="form-group">
                  <label>Discount</label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              <button
                onClick={handleSale}
                disabled={loading}
                className="btn-primary btn-large"
              >
                {loading ? 'Processing...' : 'Complete Sale'}
              </button>
            </div>
          ) : (
            <div className="sale-recorded-note">
              <p className="sale-recorded-title">✓ Sale automatically recorded</p>
              <p className="sale-recorded-subtitle">Qty: 1 | Ready for next scan</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QRScanner;
