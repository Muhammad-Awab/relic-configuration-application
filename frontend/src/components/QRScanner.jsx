import React, { useState, useRef } from 'react';
import jsQR from 'jsqr';
import axios from 'axios';
import './QRScanner.css';

const QRScanner = ({ shopId, onSaleComplete }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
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

  const startScanning = async () => {
    setScanning(true);
    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        scanQRCode();
      }
    } catch (err) {
      setError('Failed to access camera. Please check permissions.');
      setScanning(false);
    }
  };

  const scanQRCode = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      const ctx = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code && code.data && !loading) {
        // Only process if not already loading a product
        console.log('QR Code detected:', code.data);
        setScannedQR(code.data);
        searchProduct(code.data);
        return;
      }
    }

    if (scanning) {
      requestAnimationFrame(scanQRCode);
    }
  };

  const stopScanning = () => {
    setScanning(false);
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  const searchProduct = async (barcode) => {
    setLoading(true);
    setError('');
    console.log('Searching for product with barcode:', barcode, 'Shop ID:', shopId);
    
    try {
      const apiUrl = `${process.env.REACT_APP_API_URL}/products/search/barcode`;
      console.log('API URL:', apiUrl);
      console.log('Headers:', headers);
      
      const response = await axios.get(apiUrl, {
        params: { barcode, shop: shopId },
        headers
      });
      
      console.log('Product found:', response.data);
      const foundProduct = response.data.product;
      
      if (!foundProduct) {
        setError('Product data not found in response');
        setLoading(false);
        return;
      }
      
      setProduct(foundProduct);
      setSelectedVariant(foundProduct?.matchedVariant || null);
      setQuantity(1);
      setDiscount(0);
      setSearchResults([]);
      
      // Automatically record sale after finding product
      console.log('Product found, preparing auto-sale...');
      setTimeout(() => {
        recordAutoSale(foundProduct, foundProduct?.matchedVariant || null);
      }, 300);
    } catch (err) {
      console.error('Product search failed:', err);
      console.error('Error response:', err.response?.data);
      setError(`Product not found: ${err.response?.data?.message || err.message}`);
      setProduct(null);
      setLoading(false);
    }
  };

  const recordAutoSale = async (foundProduct, variant) => {
    console.log('Recording auto-sale for:', foundProduct.name, 'Variant:', variant);
    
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
      setSuccess(`✓ Sale recorded! Product: ${foundProduct.name} | Total: Rs ${response.data.transaction.totalAmount.toFixed(2)}`);
      setLoading(false); // Reset loading state after successful sale
      
      // Clear product and reset for next scan
      setTimeout(() => {
        setProduct(null);
        setSelectedVariant(null);
        setQuantity(1);
        setDiscount(0);
        setScannedQR('');
        setSuccess('');
        // Auto-resume scanning
        if (scanning) {
          console.log('Resuming QR scanning...');
          scanQRCode();
        }
      }, 2000);

      if (onSaleComplete) {
        onSaleComplete(response.data);
      }
    } catch (err) {
      console.error('Auto-sale failed:', err);
      console.error('Error response:', err.response?.data);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to record sale';
      setError(`Sale failed: ${errorMsg}`);
      setLoading(false);
      // Resume scanning even on error so user can try again
      setTimeout(() => {
        if (scanning) {
          console.log('Resuming QR scanning after error...');
          scanQRCode();
        }
      }, 2000);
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
      const prices = item.variants.map((variant) => variant.sellingPrice || 0);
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
      return item.variants.reduce((sum, variant) => sum + (variant.stockQuantity || 0), 0);
    }

    if (item.stockInUnits !== undefined && item.stockInUnits !== null) {
      return item.stockInUnits || 0;
    }

    return item.stockQuantity || 0;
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

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="scanner-section">
        {!scanning ? (
          <button onClick={startScanning} className="btn-primary">
            Start Camera
          </button>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline className="video-feed" />
            <div style={{ textAlign: 'center', marginTop: '10px', color: '#27ae60', fontWeight: 'bold' }}>
              🔍 Scanning... Point camera at QR code
            </div>
            <button onClick={stopScanning} className="btn-danger" style={{ marginTop: '10px' }}>
              Stop Camera
            </button>
          </>
        )}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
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
        <div className="product-details" style={{ backgroundColor: scannedQR ? '#f0f8f0' : '#fff9e6' }}>
          <h3>{scannedQR ? '✓ Last Sale' : 'Product Selected'}: {product.name}</h3>
          <div className="product-info">
            <p><strong>Category:</strong> {product.category}</p>
            {selectedVariant && (
              <p>
                <strong>Variant:</strong> {selectedVariant.size} / {selectedVariant.color}
              </p>
            )}
            <p>
              <strong>Price:</strong> Rs{' '}
              {selectedVariant?.sellingPrice || product.sellingPrice || product.retailPricePerUnit || 0}
            </p>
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
                    max={selectedVariant?.stockQuantity ?? product.stockQuantity ?? product.stockInUnits ?? 0}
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
            <div style={{ textAlign: 'center', padding: '15px', backgroundColor: '#e8f5e9', borderRadius: '5px', marginTop: '10px' }}>
              <p style={{ color: '#27ae60', fontSize: '14px', margin: '0' }}>✓ Sale automatically recorded</p>
              <p style={{ color: '#666', fontSize: '12px', margin: '5px 0 0 0' }}>Qty: 1 | Ready for next scan</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QRScanner;
