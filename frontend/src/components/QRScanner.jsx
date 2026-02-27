import React, { useState, useRef } from 'react';
import jsQR from 'jsqr';
import axios from 'axios';
import './QRScanner.css';

const QRScanner = ({ shopId, onSaleComplete }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const lastScannedRef = useRef('');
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
    setSuccess('');
    setProduct(null);
    setLoading(false);
    lastScannedRef.current = ''; // Reset last scanned code

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Wait for video to be ready before starting scan
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          console.log('Camera started, beginning QR scan...');
          scanQRCode();
        };
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Failed to access camera. Please check permissions.');
      setScanning(false);
    }
  };

  const scanQRCode = () => {
    if (!scanning) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      const ctx = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      // Use jsQR with inverted options for better detection
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });

      if (code && code.data && !loading && code.data !== lastScannedRef.current) {
        // QR Code detected and it's different from the last one!
        console.log('✓ QR Code detected:', code.data);
        lastScannedRef.current = code.data;
        setScannedQR(code.data);
        setLoading(true); // Prevent multiple detections
        stopScanning(); // Stop camera while processing
        searchProduct(code.data);
        // Don't return - let the frame complete
      }
    }

    // Continue scanning if still active
    if (scanning && !loading) {
      requestAnimationFrame(scanQRCode);
    }
  };

  const stopScanning = () => {
    setScanning(false);
    setLoading(false);
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const searchProduct = async (barcode) => {
    setLoading(true);
    setError('');
    setSuccess('');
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
        setError('❌ Product data not found');
        setLoading(false);
        // Restart scanning after 2 seconds
        setTimeout(() => {
          setError('');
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
        startScanning();
      }, 2500);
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
      const productName = foundProduct.name;
      const productPrice = variant?.sellingPrice || foundProduct.sellingPrice || foundProduct.retailPricePerUnit || 0;
      const totalAmount = response.data.transaction.totalAmount.toFixed(2);
      
      setSuccess(`✓ SALE COMPLETE! ${productName} - Rs ${totalAmount}`);
      setLoading(false);
      
      // Show success message for 2.5 seconds, then restart scanning
      setTimeout(() => {
        setProduct(null);
        setSelectedVariant(null);
        setQuantity(1);
        setDiscount(0);
        setScannedQR('');
        setSuccess('');
        setError('');
        
        // Restart scanning automatically
        console.log('✓ Restarting camera for next scan...');
        startScanning();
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

      {error && <div className="error-message" style={{fontSize: '16px', padding: '15px', fontWeight: 'bold'}}>{error}</div>}
      {success && <div className="success-message" style={{fontSize: '18px', padding: '15px', fontWeight: 'bold'}}>{success}</div>}

      <div className="scanner-section">
        {!scanning && !loading ? (
          <div style={{ textAlign: 'center' }}>
            <button onClick={startScanning} className="btn-primary" style={{ fontSize: '18px', padding: '15px 30px' }}>
              📷 Start QR Scanner
            </button>
            <p style={{ marginTop: '10px', color: '#666' }}>Click to start camera and scan product QR codes</p>
          </div>
        ) : loading ? (
          <div style={{ textAlign: 'center', padding: '30px' }}>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>⏳</div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#3498db' }}>Processing Sale...</div>
            <p style={{ color: '#666', marginTop: '10px' }}>Please wait</p>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative', display: 'inline-block', border: '4px solid #27ae60', borderRadius: '8px' }}>
              <video ref={videoRef} autoPlay playsInline className="video-feed" style={{ display: 'block', maxWidth: '100%', height: 'auto' }} />
            </div>
            <div style={{ 
              textAlign: 'center', 
              marginTop: '15px', 
              padding: '12px',
              backgroundColor: '#e8f5e9',
              borderRadius: '5px',
              border: '2px solid #27ae60'
            }}>
              <div style={{ fontSize: '20px', color: '#27ae60', fontWeight: 'bold' }}>
                🔍 SCANNING ACTIVE
              </div>
              <div style={{ fontSize: '14px', color: '#555', marginTop: '5px' }}>
                Point camera at product QR code
              </div>
            </div>
            <button onClick={stopScanning} className="btn-danger" style={{ marginTop: '15px', width: '100%', fontSize: '16px', padding: '12px' }}>
              ⏹ Stop Scanner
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
