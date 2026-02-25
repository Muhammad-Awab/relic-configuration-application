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

      if (code) {
        setScannedQR(code.data);
        stopScanning();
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
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/products/search/barcode`,
        {
          params: { barcode, shop: shopId },
          headers
        }
      );
      setProduct(response.data.product);
      setSelectedVariant(response.data.product?.matchedVariant || null);
      setSearchResults([]);
    } catch (err) {
      setError('Product not found');
      setProduct(null);
    } finally {
      setLoading(false);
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
            <button onClick={stopScanning} className="btn-danger">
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
        <div className="product-details">
          <h3>Product Selected: {product.name}</h3>
          <div className="product-info">
            <p><strong>Category:</strong> {product.category}</p>
            {selectedVariant && (
              <p>
                <strong>Variant:</strong> {selectedVariant.size} / {selectedVariant.color}
              </p>
            )}
            <p>
              <strong>Available Quantity:</strong>{' '}
              {selectedVariant?.stockQuantity ?? product.stockQuantity ?? product.stockInUnits ?? 0}
            </p>
            <p>
              <strong>Price:</strong> Rs{' '}
              {selectedVariant?.sellingPrice || product.sellingPrice || product.retailPricePerUnit || 0}
            </p>
          </div>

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
        </div>
      )}
    </div>
  );
};

export default QRScanner;
