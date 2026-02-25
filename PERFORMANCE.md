# Performance Optimization Summary

## Database Optimizations

### 1. Connection Pooling
- **Pool Size**: 20 connections (configurable via MONGO_POOL_SIZE)
- **Min Pool Size**: 10 connections
- **Benefits**: Reuses connections, reduces connection overhead

### 2. Query Optimizations

#### Lean Queries
All read-only operations use `.lean()` to return plain JavaScript objects instead of Mongoose documents.
```javascript
// Before
const users = await User.find({ shop: shopId });

// After (25-50% faster)
const users = await User.find({ shop: shopId }).lean();
```

#### Selective Field Projection
Queries only fetch needed fields:
```javascript
User.findById(id).select('name email role').lean();
```

#### Pagination
All list endpoints support pagination to limit result sets:
```javascript
// Default: page=1, limit=20
// Max limit: 100
GET /api/products?shop=xxx&page=1&limit=50
```

### 3. Aggregation Pipeline Optimizations

#### Parallel Queries
Multiple independent database queries run in parallel using `Promise.all()`:
```javascript
const [topProducts, salesByCategory, lowStock] = await Promise.all([
  Transaction.aggregate([...]),
  Product.aggregate([...]),
  Product.find({ ... })
]);
```

#### Query Timeouts
All aggregation pipelines have 5-second timeouts:
```javascript
.aggregate(pipeline).maxTimeMS(5000)
```

### 4. Indexes
The following indexes are automatically created:

**User Model**
- `email` (unique)
- `shop`

**Product Models**
- `shop`
- `shop + sku` (compound, unique)
- `shop + barcode` (compound, partial unique)
- `category` (for filtering)

**Transaction Model**
- `shop + date` (compound)
- `soldBy + date` (compound)
- `shop + soldBy + date` (compound)

**Shop Model**
- `superadmin`

## API Optimizations

### 1. Rate Limiting
Prevents abuse and ensures fair resource distribution:

- **Global**: 100 requests per 15 minutes per IP
- **Auth endpoints**: 5 attempts per 15 minutes per IP
- **API endpoints**: 50 requests per minute per IP

### 2. Response Compression
All responses are compressed using gzip/deflate (threshold: 1KB):
```javascript
app.use(compression({ threshold: 1024 }));
```

### 3. Security Headers
Helmet.js adds secure HTTP headers to prevent common vulnerabilities.

### 4. Request Size Limits
- JSON body: 10MB limit
- URL-encoded body: 10MB limit

## Code Optimizations

### 1. Error Handling
- Uses `express-async-errors` to catch async errors automatically
- Centralized error handler for consistent responses
- Proper error logging without exposing sensitive details

### 2. Constants and Helpers
Reusable constants and helper functions reduce code duplication:
- `utils/constants.js` - Business types, roles, payment methods
- `utils/dbHelpers.js` - Database operation helpers
- `utils/validators.js` - Input validation helpers
- `utils/logger.js` - Structured logging

### 3. Efficient Data Processing

#### Bulk Raw Material Fetching (Recipe Products)
```javascript
// Before: N+1 query problem
for (const product of products) {
  for (const ingredient of product.ingredients) {
    const rawMaterial = await RawMaterial.findById(ingredient.rawMaterialId);
  }
}

// After: Single query + Map lookup
const allRawMaterialIds = products.flatMap(p => 
  p.ingredients.map(ing => ing.rawMaterialId)
);
const rawMaterials = await RawMaterial.find({ _id: { $in: allRawMaterialIds } });
const rawMaterialMap = new Map(rawMaterials.map(rm => [rm._id.toString(), rm]));
```

#### BCrypt Optimization
- Reduced rounds from 10-12 to 10 (faster while still secure)
- Password hashing is still slow by design (security)

## Memory Optimization

### 1. Lean Queries
Reduces memory usage by 30-40% for read operations.

### 2. Result Limiting
- Inventory reports limited to 1000 items
- Aggregation results limited to prevent memory overflow
- Response payloads limited to 50 items for large datasets

### 3. Graceful Shutdown
Proper cleanup on process termination:
```javascript
process.on('SIGTERM', async () => {
  await mongoose.connection.close();
  await server.close();
  process.exit(0);
});
```

## Caching Strategy (Optional)

### Redis Integration (Prepare for future)
```javascript
// Cache frequently accessed data
const cacheKey = `shop:${shopId}:products`;
let products = await redis.get(cacheKey);

if (!products) {
  products = await Product.find({ shop: shopId }).lean();
  await redis.setex(cacheKey, 300, JSON.stringify(products)); // 5 minutes
}
```

### Cache Invalidation
- Clear cache on product creation/update/deletion
- Use TTL (Time To Live) for automatic expiration
- Clear shop cache when shop settings change

## Monitoring Recommendations

### 1. Performance Metrics to Track
- Average response time per endpoint
- Database query execution time
- Memory usage
- CPU usage
- Error rate
- Request rate

### 2. Database Metrics
```bash
# MongoDB statistics
mongostat --host localhost:27017

# Top operations
mongotop --host localhost:27017
```

### 3. Application Monitoring
```bash
# With PM2
pm2 monit
pm2 logs

# Memory usage
pm2 status
```

## Load Testing

### Recommended Tools
1. **Apache Bench (ab)**
```bash
ab -n 1000 -c 100 http://localhost:5000/api/products?shop=xxx
```

2. **Artillery**
```bash
npm install -g artillery
artillery quick --count 100 --num 10 http://localhost:5000/health
```

3. **k6**
```javascript
import http from 'k6/http';
export default function() {
  http.get('http://localhost:5000/api/products?shop=xxx');
}
```

### Expected Performance

With optimizations, the API should handle:
- **Simple queries**: 100-200 requests/second
- **Complex aggregations**: 20-50 requests/second
- **Avg response time**: < 100ms for simple queries
- **P95 response time**: < 500ms for complex queries

## Production Checklist

✅ Database connection pooling enabled
✅ Indexes created on all frequently queried fields
✅ Lean queries for read operations
✅ Pagination implemented on all list endpoints
✅ Rate limiting configured
✅ Response compression enabled
✅ Error handling centralized
✅ Logging configured
✅ Security headers added (Helmet)
✅ CORS properly configured
✅ Graceful shutdown implemented
✅ Environment variables used for configuration
✅ Aggregation timeouts set
✅ Query result limiting in place
✅ BCrypt rounds optimized

## Next Steps for Further Optimization

1. **Add Redis caching** for frequently accessed data
2. **Implement CDN** for frontend static assets
3. **Use MongoDB views** for complex recurring aggregations
4. **Add database replicas** for read scaling
5. **Implement horizontal scaling** with load balancer
6. **Use worker threads** for CPU-intensive operations
7. **Add APM tool** (New Relic, DataDog) for monitoring
8. **Implement request queuing** for high-load scenarios
9. **Add database connection retry logic**
10. **Optimize images** with compression and lazy loading

## Troubleshooting Performance Issues

### Slow Queries
1. Check MongoDB slow query log
2. Use `.explain()` to analyze query execution
3. Ensure indexes are being used
4. Consider adding compound indexes

### High Memory Usage
1. Check for memory leaks with `node --inspect`
2. Reduce result set sizes
3. Use streams for large datasets
4. Implement pagination

### Connection Pool Exhaustion
1. Increase pool size
2. Check for unclosed connections
3. Implement connection timeout
4. Monitor active connections

### High CPU Usage
1. Profile with Node.js profiler
2. Optimize synchronous operations
3. Use worker threads for CPU-bound tasks
4. Scale horizontally
