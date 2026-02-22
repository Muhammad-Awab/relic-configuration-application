# Inventory Management System - MERN Stack

A comprehensive inventory management system for businesses with role-based access control, QR code scanning, real-time analytics, and dynamic schema management.

## Features

### 1. **Product Management**
- Add products with multiple versions (different manufacturers, prices)
- Categories, descriptions, and custom fields
- Barcode and SKU tracking
- Quantity management with box-based stock tracking
- Automatic QR code generation

### 2. **QR Code Scanning**
- Real-time QR code scanning via camera
- Barcode lookup support
- Manual search by product name or barcode
- Instant inventory updates on sale

### 3. **Point of Sale (POS)**
- Quick checkout with QR scanning
- Manual product search
- Discount application
- Payment method tracking (cash, card, check, transfer)
- Real-time profit calculation

### 4. **Analytics & Reporting**
- Sales trends visualization (30-day chart)
- Top-performing products
- Sales by category
- Profit tracking:
  - Daily profit
  - Monthly profit
  - Total profit (all-time)
- Low stock alerts
- Payment method reports
- Inventory reports

### 5. **Role-Based Access Control**
- **Shopkeeper**: Can scan/sell products, view daily stats
- **Admin (Shop Owner)**: Full access to product management, analytics, shop settings
- **Superadmin**: Manage multiple shops, users, and dynamic schema

### 6. **User Management**
- Create users with different roles
- Assign users to shops
- Activate/deactivate users
- Shop-specific feature enablement

### 7. **Automatic Data Backup**
- Daily automatic save at 12:00 PM
- Backup includes all transactions and products
- Summary statistics in backup file
- Local storage in `/backups` directory

### 8. **Dynamic Schema Management**
- Superadmin can customize shop schemas
- Enable/disable features per shop
- Custom fields per product

## System Architecture

```
frontend/                    # React application
├── src/
│   ├── components/         # Reusable components
│   │   ├── Auth.jsx        # Login & Registration
│   │   ├── ProductManagement.jsx
│   │   ├── QRScanner.jsx
│   │   ├── Analytics.jsx
│   │   ├── ShopkeeperDashboard.jsx
│   │   ├── AdminDashboard.jsx
│   │   └── SuperAdminDashboard.jsx
│   ├── App.jsx             # Main routing
│   ├── index.jsx
│   └── ...
├── package.json
└── public/

backend/                     # Node.js/Express API
├── models/                 # Mongoose schemas
│   ├── User.js
│   ├── Shop.js
│   ├── Product.js
│   └── Transaction.js
├── routes/                 # API routes
│   ├── authRoutes.js
│   ├── productRoutes.js
│   ├── transactionRoutes.js
│   ├── analyticsRoutes.js
│   ├── shopkeeperRoutes.js
│   └── superadminRoutes.js
├── controllers/            # Business logic
├── middleware/             # Auth & authorization
├── config/                 # Database config
├── utils/                  # Utilities (autoSave)
├── server.js              # Main server file
├── package.json
└── ...

backups/                    # Auto-generated daily backups
```

## Setup Instructions

### Prerequisites
- Node.js (v14+)
- MongoDB (running locally at `mongodb://localhost:27017`)
- npm or yarn

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
# Copy variables from .env.example
# Update these values:
MONGO_URL=mongodb://localhost:27017/inventory-management
JWT_SECRET=your_secret_key_here
PORT=5000

# Start backend server
npm run dev
# or for production
npm start
```

**Backend runs on:** `http://localhost:5000`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
REACT_APP_API_URL=http://localhost:5000/api

# Start development server
npm start
```

**Frontend runs on:** `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user (requires auth)

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Add new product
- `GET /api/products/:id` - Get product details
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `POST /api/products/:id/version` - Add product version
- `GET /api/products/search/barcode` - Search by barcode
- `GET /api/products/search/name` - Search by name

### Sales & Transactions
- `POST /api/transactions/sale` - Record sale
- `POST /api/transactions/purchase` - Record purchase
- `GET /api/transactions` - Get transactions
- `GET /api/transactions/profit/today` - Today's profit
- `GET /api/transactions/profit/monthly` - Monthly profit
- `GET /api/transactions/profit/total` - Total profit

### Shopkeeper (POS)
- `POST /api/shopkeeper/scan-and-sell` - Scan and sell product
- `POST /api/shopkeeper/manual-sell` - Manual sale entry
- `GET /api/shopkeeper/dashboard/:shopId` - Shopkeeper dashboard

### Analytics
- `GET /api/analytics/dashboard` - Dashboard analytics
- `GET /api/analytics/trends` - Sales trends
- `GET /api/analytics/inventory` - Inventory report
- `GET /api/analytics/payment-methods` - Payment methods report

### Superadmin
- `GET /api/superadmin/shops` - Get all shops
- `POST /api/superadmin/shops` - Create shop
- `GET /api/superadmin/shops/:shopId` - Shop details
- `PUT /api/superadmin/shops/:shopId/features` - Update features
- `PUT /api/superadmin/shops/:shopId/schema` - Update schema
- `GET /api/superadmin/users` - Get all users
- `POST /api/superadmin/users/assign` - Assign user to shop
- `PUT /api/superadmin/users/:userId/deactivate` - Deactivate user
- `PUT /api/superadmin/users/:userId/activate` - Activate user

## Database Schema

### User Schema
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: 'shopkeeper' | 'admin' | 'superadmin',
  shop: ObjectId (ref: Shop),
  isActive: Boolean,
  superadminId: ObjectId,
  timestamps
}
```

### Shop Schema
```javascript
{
  name: String,
  description: String,
  owner: ObjectId (ref: User),
  superadmin: ObjectId (ref: User),
  location: { address, city, state, zipCode },
  currency: String,
  enabledFeatures: {
    qrScanning: Boolean,
    manualEntry: Boolean,
    analytics: Boolean,
    autoSave: Boolean,
    dynamicSchema: Boolean
  },
  customSchema: Mixed,
  isActive: Boolean,
  timestamps
}
```

### Product Schema
```javascript
{
  name: String,
  category: String,
  description: String,
  shop: ObjectId (ref: Shop),
  versions: [{
    versionNumber: String,
    manufacturer: String,
    purchasePrice: Number,
    sellingPrice: Number,
    costPerUnit: Number,
    specifications: Mixed
  }],
  barcode: String (unique),
  qrCode: String (unique),
  sku: String,
  quantity: Number,
  quantityPerBox: Number,
  boxesInStock: Number,
  reorderLevel: Number,
  status: 'active' | 'inactive' | 'discontinued',
  customFields: Mixed,
  timestamps
}
```

### Transaction Schema
```javascript
{
  shop: ObjectId (ref: Shop),
  type: 'sale' | 'purchase' | 'adjustment' | 'return',
  product: ObjectId (ref: Product),
  quantity: Number,
  unitPrice: Number,
  totalAmount: Number,
  discount: Number,
  profit: Number,
  soldBy: ObjectId (ref: User),
  paymentMethod: 'cash' | 'card' | 'check' | 'transfer',
  notes: String,
  date: Date,
  timestamps
}
```

## User Workflows

### Shopkeeper Workflow
1. Login with credentials
2. Access Point of Sale (POS)
3. Scan product barcode with camera or search manually
4. Enter quantity and apply discount if needed
5. Complete sale
6. View today's stats and recent transactions
7. System automatically deducts inventory

### Admin Workflow
1. Login with credentials
2. View shop overview and enabled features
3. Manage products (add, edit, delete)
4. Add product versions (different manufacturers, prices)
5. Monitor real-time analytics
6. View sales trends and profit reports
7. Manage low-stock alerts

### Superadmin Workflow
1. Login with superadmin credentials
2. Create and manage multiple shops
3. Assign users to specific shops
4. Enable/disable features for each shop
5. Customize schemas per shop
6. Monitor all shops' performance
7. Activate/deactivate users and shops
8. View all transactions across shops

## Automatic Backup System

The system automatically saves complete inventory data daily at **12:00 PM** (noon).

**Backup includes:**
- All transactions
- All products with versions
- Summary statistics:
  - Total transactions count
  - Total products count
  - Total quantity in stock
  - Total sales amount
  - Total profit

**Backup location:** `/backend/backups/`
**Format:** JSON with timestamp

## Security Features

- JWT token-based authentication
- Bcrypt password hashing
- Role-based access control (RBAC)
- Protected API routes
- User activation/deactivation system
- Shop isolation (users can only see their shop data)

## Features by Role

### Shopkeeper
- ✅ Scan products and record sales
- ✅ Manual product search
- ✅ View daily stats
- ✅ See recent transactions
- ❌ Cannot manage products
- ❌ Cannot see analytics

### Admin (Shop Owner)
- ✅ Full product management
- ✅ View analytics and reports
- ✅ Monitor inventory
- ✅ View all transactions
- ✅ See profit reports
- ❌ Cannot manage users
- ❌ Cannot create new shops

### Superadmin
- ✅ Create and manage shops
- ✅ Manage all users
- ✅ Enable/disable shop features
- ✅ Customize schemas
- ✅ Activate/deactivate users and shops
- ✅ View all data across all shops
- ✅ Full system administration

## Technology Stack

**Frontend:**
- React 18
- React Router v6
- Axios
- Chart.js & React-ChartJS-2
- jsQR (QR code scanning)
- CSS3

**Backend:**
- Node.js & Express
- MongoDB & Mongoose
- JWT (jsonwebtoken)
- Bcryptjs
- QRCode (QR generation)
- node-cron (scheduled tasks)
- CORS
- dotenv

## Environment Variables

### Backend (.env)
```
PORT=5000
MONGO_URL=mongodb://localhost:27017/inventory-management
JWT_SECRET=your_secret_key_change_this_in_production
JWT_EXPIRE=7d
NODE_ENV=development
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
```

## Testing Credentials

### Superadmin
- Email: `superadmin@test.com`
- Password: `password123`
- Role: `superadmin`

### Admin
- Email: `admin@test.com`
- Password: `password123`
- Role: `admin`

### Shopkeeper
- Email: `shopkeeper@test.com`
- Password: `password123`
- Role: `shopkeeper`

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check `MONGO_URL` in `.env`
- Default: `mongodb://localhost:27017/inventory-management`

### Port Already in Use
- Change `PORT` in backend `.env` (default: 5000)
- Change port in frontend `package.json` if needed

### QR Scanner Not Working
- Allow camera permissions in browser
- Use HTTPS in production (browser requirement)
- Check browser console for errors

### Authentication Issues
- Clear browser localStorage
- Check JWT token expiry
- Verify `.env` JWT_SECRET is set correctly

## Future Enhancements

- Mobile app (React Native)
- Multiple warehouse support
- Advanced reporting (PDF, Excel export)
- Email notifications
- SMS alerts for low stock
- Integration with payment gateways
- Barcode label printing
- Supplier management
- Multi-language support
- Offline mode for POS

## License

Proprietary - All rights reserved

## Support

For issues or questions, please contact the development team.

---

**Version:** 1.0.0  
**Last Updated:** February 21, 2026  
**Created for:** Inventory Management System (For All Businesses)
