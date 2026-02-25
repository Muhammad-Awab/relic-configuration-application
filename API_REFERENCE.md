# API Quick Reference

## Base URL
```
http://localhost:5000/api
```

## Authentication
All authenticated endpoints require JWT token in header:
```
Authorization: Bearer <token>
```

## Rate Limits
- Global: 100 requests per 15 minutes
- Auth: 5 requests per 15 minutes
- API: 50 requests per minute

## Common Query Parameters
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `search` - Search text
- `category` - Filter by category
- `shop` - Shop ID (required for most endpoints)

## Response Format

### Success Response
```json
{
  "message": "Operation successful",
  "data": { ... },
  "count": 10,
  "page": 1,
  "totalPages": 5
}
```

### Error Response
```json
{
  "message": "Error description"
}
```

## Endpoints

### Authentication (`/api/auth`)

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "shopkeeper",
  "shopId": "64xxx..."
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response: {
  "token": "eyJhbGc...",
  "user": { ... }
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

#### Create Shop (Superadmin only)
```http
POST /api/auth/shop
Authorization: Bearer <token>

{
  "shopName": "My Shop",
  "businessType": "product",
  "ownerEmail": "owner@shop.com",
  "ownerName": "Owner Name",
  "ownerPassword": "password123"
}
```

### Products (`/api/products`)

#### Get All Products (Paginated)
```http
GET /api/products?shop=64xxx&page=1&limit=20&category=Electronics&search=phone
Authorization: Bearer <token>
```

#### Get Product by ID
```http
GET /api/products/:id
Authorization: Bearer <token>
```

#### Search by Barcode
```http
GET /api/products/search/barcode?shop=64xxx&barcode=123456
Authorization: Bearer <token>
```

#### Search by SKU
```http
GET /api/products/search/code?shop=64xxx&code=SKU123
Authorization: Bearer <token>
```

#### Search by Name
```http
GET /api/products/search/name?shop=64xxx&name=laptop
Authorization: Bearer <token>
```

#### Add Product (Admin only)
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

# For Product business type:
{
  "shop": "64xxx...",
  "name": "Laptop",
  "category": "Electronics",
  "sku": "LAP001",
  "costPrice": 1000,
  "sellingPrice": 1500,
  "stockQuantity": 10
}

# For Clothing business type:
{
  "shop": "64xxx...",
  "name": "T-Shirt",
  "category": "Clothing",
  "variants": [
    {
      "size": "M",
      "color": "Red",
      "sku": "TSHIRT-M-RED",
      "costPrice": 10,
      "sellingPrice": 20,
      "stockQuantity": 50
    }
  ]
}

# For Wholesale business type:
{
  "shop": "64xxx...",
  "name": "Carton of Chips",
  "category": "Food",
  "sku": "CHIPS001",
  "costPricePerUnit": 1,
  "retailPricePerUnit": 2,
  "stockInUnits": 1000,
  "piecesPerBulk": 24
}

# For Recipe business type:
{
  "shop": "64xxx...",
  "name": "Burger",
  "category": "Food",
  "sellingPrice": 5,
  "ingredients": [
    {
      "rawMaterialId": "64xxx...",
      "qty": 1
    }
  ]
}
```

#### Update Product (Admin only)
```http
PUT /api/products/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "sellingPrice": 1600,
  "stockQuantity": 15
}
```

#### Delete Product (Admin only)
```http
DELETE /api/products/:id
Authorization: Bearer <token>
```

### Transactions (`/api/transactions`)

#### Record Sale
```http
POST /api/transactions/sale
Authorization: Bearer <token>
Content-Type: application/json

{
  "shop": "64xxx...",
  "items": [
    {
      "itemId": "64xxx...",
      "quantity": 2,
      "discount": 10,
      "variantSku": "TSHIRT-M-RED" // For clothing only
    }
  ],
  "paymentMethod": "cash",
  "notes": "Customer paid in full"
}
```

#### Get Transactions (Paginated)
```http
GET /api/transactions?shop=64xxx&page=1&limit=20&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

#### Get Today's Profit
```http
GET /api/transactions/profit/today?shop=64xxx
Authorization: Bearer <token>
```

#### Get Monthly Profit
```http
GET /api/transactions/profit/monthly?shop=64xxx&month=12&year=2024
Authorization: Bearer <token>
```

#### Get Total Profit
```http
GET /api/transactions/profit/total?shop=64xxx
Authorization: Bearer <token>
```

### Analytics (`/api/analytics`)

#### Get Dashboard Analytics
```http
GET /api/analytics/dashboard?shop=64xxx
Authorization: Bearer <token>

Response: {
  "topProducts": [...],
  "salesByCategory": [...],
  "lowStockProducts": [...],
  "monthlySalesTrend": [...]
}
```

#### Get Sales Trends
```http
GET /api/analytics/trends?shop=64xxx&days=30
Authorization: Bearer <token>

Response: {
  "trends": [
    {
      "_id": "2024-01-01",
      "totalSales": 1000,
      "totalProfit": 200,
      "count": 10
    }
  ]
}
```

#### Get Inventory Report
```http
GET /api/analytics/inventory?shop=64xxx
Authorization: Bearer <token>

Response: {
  "totalProducts": 100,
  "totalQuantity": 5000,
  "lowStockCount": 5,
  "outOfStockCount": 2,
  "products": [...]
}
```

#### Get Payment Method Report
```http
GET /api/analytics/payment-methods?shop=64xxx&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### Admin (`/api/admin`)

#### Get Shop Info
```http
GET /api/admin/shop
Authorization: Bearer <token>
```

#### Get Shopkeepers
```http
GET /api/admin/shopkeepers
Authorization: Bearer <token>
```

#### Create Shopkeeper
```http
POST /api/admin/shopkeepers
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Shopkeeper",
  "email": "shopkeeper@shop.com",
  "password": "password123"
}
```

#### Activate/Deactivate Shopkeeper
```http
PUT /api/admin/shopkeepers/:id/activate
PUT /api/admin/shopkeepers/:id/deactivate
Authorization: Bearer <token>
```

### Superadmin (`/api/superadmin`)

#### Get All Shops
```http
GET /api/superadmin/shops
Authorization: Bearer <token>
```

#### Get Shop Analytics
```http
GET /api/superadmin/shops/:shopId/analytics
Authorization: Bearer <token>
```

#### Get Activity Logs
```http
GET /api/superadmin/activity?shop=64xxx&module=products&limit=50
Authorization: Bearer <token>
```

#### Log Activity
```http
POST /api/superadmin/activity
Authorization: Bearer <token>
Content-Type: application/json

{
  "shopId": "64xxx...",
  "module": "products",
  "action": "Created new product",
  "durationSeconds": 5
}
```

### Expenses (`/api/expenses`)

#### Get Expenses
```http
GET /api/expenses?shop=64xxx&page=1&limit=20
Authorization: Bearer <token>
```

#### Add Expense
```http
POST /api/expenses
Authorization: Bearer <token>
Content-Type: application/json

{
  "shop": "64xxx...",
  "category": "Rent",
  "amount": 1000,
  "description": "Monthly rent",
  "date": "2024-01-01"
}
```

#### Update Expense
```http
PUT /api/expenses/:id
Authorization: Bearer <token>
```

#### Delete Expense
```http
DELETE /api/expenses/:id
Authorization: Bearer <token>
```

## Business Types

### Product
Simple inventory with cost/selling price and stock quantity.

### Clothing
Variants with size, color, SKU per variant.

### Recipe
Products made from raw materials with ingredients and waste percentage.

### Wholesale
Bulk and unit pricing with tiered pricing support.

## User Roles

### Superadmin
- Create shops
- View all shops
- Access all analytics
- Manage system

### Admin (Shop Owner)
- Manage shop settings
- Create/manage shopkeepers
- Manage products
- View analytics
- Record transactions

### Shopkeeper
- View products
- Record transactions
- View basic analytics

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (invalid/missing token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |

## Payment Methods

- `cash`
- `card`
- `check`
- `transfer`
- `easypaisa`
- `jazzcash`

## Tips for Optimal Performance

1. **Use Pagination**: Always use `page` and `limit` parameters for lists
2. **Filter Results**: Use `category`, `search` to reduce result size
3. **Lean Queries**: Already optimized on backend
4. **Batch Operations**: Group similar operations together
5. **Cache on Frontend**: Cache frequently accessed data (shop info, categories)

## Testing with cURL

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@shop.com","password":"password123"}'

# Get products
curl -X GET "http://localhost:5000/api/products?shop=64xxx&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Record sale
curl -X POST http://localhost:5000/api/transactions/sale \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "shop": "64xxx...",
    "items": [{"itemId": "64xxx...", "quantity": 1}],
    "paymentMethod": "cash"
  }'
```

## Testing with JavaScript

```javascript
const API_URL = 'http://localhost:5000/api';
const token = localStorage.getItem('token');

// Get products
const response = await fetch(`${API_URL}/products?shop=${shopId}&page=1&limit=20`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
const data = await response.json();

// Record sale
const saleResponse = await fetch(`${API_URL}/transactions/sale`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    shop: shopId,
    items: [{ itemId: productId, quantity: 1 }],
    paymentMethod: 'cash'
  })
});
```
