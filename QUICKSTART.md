# Quick Start Guide

## Installation & Running (5 minutes)

### Step 1: Setup Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
✅ Backend starts on: `http://localhost:5000`

### Step 2: Setup Frontend
In a new terminal:
```bash
cd frontend
npm install
npm start
```
✅ Frontend opens on: `http://localhost:3000`

### Step 3: Access System
- **For Shopkeeper:** Login with shopkeeper credentials → `/shopkeeper`
- **For Admin:** Login with admin credentials → `/admin`
- **For Superadmin:** Login with superadmin credentials → `/superadmin`

---

## Key Features Quick Reference

| Feature | Shopkeeper | Admin | Superadmin |
|---------|-----------|-------|-----------|
| Product Scanning (QR) | ✅ | ✅ | ❌ |
| Record Sales | ✅ | ✅ | ❌ |
| Product Management | ❌ | ✅ | ✅ |
| Analytics Dashboard | ❌ | ✅ | ❌ |
| Manage Shops | ❌ | ❌ | ✅ |
| Manage Users | ❌ | ❌ | ✅ |
| Dynamic Schemas | ❌ | ❌ | ✅ |
| View Statistics | ✅ | ✅ | ✅ |

---

## Sample Workflow: Adding & Selling a Product

### Step 1: Create Product (Admin)
1. Go to Admin Dashboard → Products
2. Click "Add Product"
3. Fill in:
   - Product Name: "Laptop"
   - Category: "Electronics"
   - Barcode: "123456789"
   - Quantity: 50
   - Quantity Per Box: 5
4. Add Version:
   - Version: "v1.0"
   - Manufacturer: "Dell"
   - Purchase Price: $400
   - Selling Price: $600
   - Cost Per Unit: $450
5. Save

### Step 2: Sell Product (Shopkeeper)
1. Go to Shopkeeper Dashboard → Point of Sale
2. Click "Start Camera"
3. Scan barcode or click "Search" and type "Laptop"
4. Enter Quantity: 2
5. Apply discount if needed
6. Click "Complete Sale"
7. ✅ Sale recorded! Profit calculated automatically

### Step 3: View Analytics (Admin)
1. Go to Admin Dashboard → Analytics
2. See real-time charts:
   - Daily Sales & Profit
   - Top Products
   - Sales by Category
   - Low Stock Alerts

---

## Database Initialization

MongoDB automatically creates collections on first use. To manually set up:

```bash
# Connect to MongoDB
mongo

# Select database
use inventory-management

# Create indexes (optional)
db.users.createIndex({ email: 1 }, { unique: true })
db.products.createIndex({ barcode: 1 }, { unique: true })
db.products.createIndex({ sku: 1 }, { unique: true, sparse: true })
db.transactions.createIndex({ shop: 1, date: 1 })
```

---

## Daily Automatic Backup

**Backup Time:** 12:00 PM (Noon) every day

**Backup Location:** `/backend/backups/`

**Backup File Format:**
```
backup_YYYY-MM-DD_TIMESTAMP.json
```

**Contents:**
- All transactions
- All products with versions
- Summary statistics

To restore from backup:
```javascript
// Read backup file and import data manually into MongoDB
// Or use MongoDB import tools for bulk restore
```

---

## Common Commands

### Backend
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start

# Install new package
npm install package-name
```

### Frontend
```bash
# Start development server
npm start

# Build for production
npm build

# Install new package
npm install package-name
```

---

## API Testing with curl

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "password123"
  }'
```

### Get Products
```bash
curl -X GET "http://localhost:5000/api/products?shop=SHOP_ID" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Record Sale
```bash
curl -X POST http://localhost:5000/api/transactions/sale \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "PRODUCT_ID",
    "quantity": 5,
    "shop": "SHOP_ID",
    "discount": 0,
    "paymentMethod": "cash"
  }'
```

---

## Camera/QR Permissions (IMPORTANT)

**Browser Permission Required:**
1. When accessing QR Scanner, browser will ask for camera access
2. Click "Allow" to enable camera
3. If denied, reset browser permissions

**In Production (HTTPS Required):**
- QR scanning only works on HTTPS
- Use a reverse proxy (nginx) or cloud hosting

---

## Troubleshooting

### "Cannot find module" Error
```bash
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Port 5000/3000 Already in Use
```bash
# Find process using port
lsof -i :5000  # macOS/Linux
netstat -ano | findstr :5000  # Windows

# Kill process
kill -9 PID  # macOS/Linux
taskkill /PID PID /F  # Windows

# Or change port in .env
```

### MongoDB Connection Failed
```bash
# Start MongoDB
mongod

# Verify with
mongo --version
mongo
```

### QR Scanner Not Working
- Check browser console (F12)
- Ensure HTTPS in production
- Allow camera permissions
- Check camera is not in use by another app

---

## Performance Tips

### For Large Inventories (1000+ products)
1. Add pagination to product list
2. Use database indexes
3. Implement caching
4. Optimize chart queries

### For Multiple Users
1. Use read replicas for MongoDB
2. Implement rate limiting
3. Add Redis for session management
4. Use CDN for frontend assets

---

## Security Checklist

- [ ] Change `JWT_SECRET` in production
- [ ] Use HTTPS in production
- [ ] Set secure MongoDB passwords
- [ ] Enable MongoDB authentication
- [ ] Implement rate limiting
- [ ] Add CSRF protection
- [ ] Use environment variables for secrets
- [ ] Enable CORS only for trusted origins

---

## File Backup

**Manual Backup Command:**
```bash
# Backup MongoDB
mongodump --uri="mongodb://localhost:27017/inventory-management" --out=backup_dir

# Restore from backup
mongorestore --uri="mongodb://localhost:27017/inventory-management" backup_dir
```

---

## Next Steps

1. ✅ Install and run both servers
2. ✅ Create first product
3. ✅ Test QR scanning
4. ✅ Record a sale
5. ✅ Check analytics
6. ✅ Review daily backups
7. ✅ Customize for your business

---

## Need Help?

- Check README.md for detailed documentation
- Review API endpoints in README.md
- Check browser console (F12) for errors
- Review server logs in terminal

**Happy Inventory Management! 🎉**
