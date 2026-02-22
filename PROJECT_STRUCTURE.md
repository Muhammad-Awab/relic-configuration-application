# Project Structure

```
Inventory/
└── Code Version 1/
    ├── README.md                      # Comprehensive documentation
    ├── QUICKSTART.md                  # Quick start guide
    ├── .env.example                   # Environment variables template
    │
    ├── backend/                       # Node.js/Express API
    │   ├── server.js                  # Main server entry point
    │   ├── package.json               # Backend dependencies
    │   │
    │   ├── config/
    │   │   └── database.js            # MongoDB connection
    │   │
    │   ├── models/                    # Mongoose schemas
    │   │   ├── User.js                # User model with roles
    │   │   ├── Shop.js                # Shop/Store model
    │   │   ├── Product.js             # Product with versions
    │   │   └── Transaction.js         # Sales/Purchase transactions
    │   │
    │   ├── controllers/               # Business logic
    │   │   ├── authController.js      # Login/Register
    │   │   ├── productController.js   # Product CRUD + QR
    │   │   ├── transactionController.js # Sales & Profit
    │   │   ├── analyticsController.js # Reports & Charts
    │   │   └── superadminController.js# Shop/User management
    │   │
    │   ├── routes/                    # API endpoints
    │   │   ├── authRoutes.js
    │   │   ├── productRoutes.js
    │   │   ├── transactionRoutes.js
    │   │   ├── analyticsRoutes.js
    │   │   ├── shopkeeperRoutes.js    # POS routes
    │   │   └── superadminRoutes.js
    │   │
    │   ├── middleware/
    │   │   └── auth.js                # JWT & Role verification
    │   │
    │   ├── utils/
    │   │   └── autoSave.js            # Daily automatic backup
    │   │
    │   ├── qrcodes/                   # Generated QR codes
    │   └── backups/                   # Auto-generated backups
    │
    ├── frontend/                      # React application
    │   ├── package.json
    │   │
    │   ├── public/
    │   │   └── index.html
    │   │
    │   ├── src/
    │   │   ├── App.jsx                # Main routing component
    │   │   ├── App.css
    │   │   ├── index.jsx              # React entry point
    │   │   ├── index.css
    │   │   │
    │   │   ├── components/
    │   │   │   ├── Auth.jsx           # Login & Register forms
    │   │   │   ├── Auth.css
    │   │   │   │
    │   │   │   ├── ProductManagement.jsx
    │   │   │   ├── ProductManagement.css
    │   │   │   │
    │   │   │   ├── QRScanner.jsx      # QR/Camera scanning
    │   │   │   ├── QRScanner.css
    │   │   │   │
    │   │   │   ├── Analytics.jsx      # Charts & Reports
    │   │   │   ├── Analytics.css
    │   │   │   │
    │   │   │   ├── ShopkeeperDashboard.jsx # Shopkeeper POS
    │   │   │   ├── ShopkeeperDashboard.css
    │   │   │   │
    │   │   │   ├── AdminDashboard.jsx # Shop Admin portal
    │   │   │   ├── AdminDashboard.css
    │   │   │   │
    │   │   │   ├── SuperAdminDashboard.jsx # System Admin
    │   │   │   └── SuperAdminDashboard.css
    │   │   │
    │   │   ├── pages/                 # Page components (optional)
    │   │   └── utils/                 # Helper functions
    │   │
    │   └── node_modules/              # npm packages
    │
    └── node_modules/                  # Root npm packages
```

## File Descriptions

### Backend Core Files

**server.js**
- Express app initialization
- Middleware setup (CORS, JSON parser)
- Route registration
- Auto-save scheduler initialization
- Server startup

**config/database.js**
- MongoDB connection function
- Error handling for DB connection
- Connection string from .env

### Models

**User.js**
```javascript
- name, email, password (hashed)
- role: shopkeeper | admin | superadmin
- shop reference
- isActive status
- superadminId reference
```

**Shop.js**
```javascript
- name, description, location
- owner & superadmin references
- enabledFeatures (toggle per shop)
- customSchema field
- isActive status
```

**Product.js**
```javascript
- name, category, description
- versions array (different manufacturers)
- barcode, qrCode, sku
- quantity, quantityPerBox, boxesInStock
- reorderLevel for low stock alerts
- customFields for flexibility
```

**Transaction.js**
```javascript
- type: sale | purchase | adjustment | return
- productId, quantity, unitPrice
- totalAmount, discount, profit
- soldBy user reference
- paymentMethod tracking
- date for reporting
```

### Controllers

**authController.js**
- User registration (password hashing)
- User login (JWT generation)
- Get current user info
- Logout handler

**productController.js**
- Add product with versions
- Get products (with filters)
- Update/ delete products
- QR code generation
- Barcode/name search

**transactionController.js**
- Record sales (with profit calculation)
- Record purchases
- Get transactions (with filters)
- Profit APIs (today, monthly, total)

**analyticsController.js**
- Dashboard analytics
- Sales trends (30-day chart)
- Inventory reports
- Payment method reports
- Top products, categories

**superadminController.js**
- Create/manage shops
- Assign users to shops
- Update shop features
- Update shop schemas
- User activation/deactivation

### Routes

**authRoutes.js**
- POST /register
- POST /login
- GET /me (protected)
- POST /logout (protected)

**productRoutes.js**
- CRUD operations
- Version management
- Search endpoints

**shopkeeperRoutes.js**
- POST /scan-and-sell (QR scanning)
- POST /manual-sell (manual entry)
- GET /dashboard/:shopId (stats)

**transactionRoutes.js**
- Sale & purchase recording
- Profit calculations (3 endpoints)

**analyticsRoutes.js**
- Dashboard data
- Sales trends
- Inventory & payment reports

**superadminRoutes.js**
- Shop management (CRUD)
- Feature management
- Schema updates
- User management

### Frontend Components

**Auth.jsx**
- Login form with email/password
- Register form with role selection
- Input validation
- Error handling
- Token storage

**ProductManagement.jsx**
- Add/edit/delete products
- Manage versions
- Form with multiple fields
- Product list table
- Real-time updates

**QRScanner.jsx**
- Camera integration (jsQR)
- QR code detection
- Manual backup search
- Sale completion
- Inventory update

**Analytics.jsx**
- Chart.js integration
- Sales trends visualization
- Top products chart
- Category breakdown
- Low stock alerts

**ShopkeeperDashboard.jsx**
- Layout with navigation
- Today's stats display
- QR Scanner tab
- Recent transactions tab
- Real-time updates

**AdminDashboard.jsx**
- Sidebar navigation
- Shop overview section
- Product management tab
- Analytics tab
- Feature management

**SuperAdminDashboard.jsx**
- Shop management grid
- Create shop form
- User management table
- Feature toggles
- Activation/deactivation

### Utilities & Config

**utils/autoSave.js**
- Uses node-cron scheduler
- Runs daily at 12:00 PM
- Creates backup JSON files
- Includes summary statistics
- Error handling & logging

**middleware/auth.js**
- JWT verification
- Role-based authorization
- Shop access validation
- Custom auth decorator

### Environment Files

**.env.example**
- Template for environment variables
- Instructions for setup

**.env (actual file - not in repo)**
- Real configuration values
- Database URL
- JWT secret
- Port settings

## API Response Format

### Success Response
```json
{
  "message": "Operation successful",
  "data": { ... },
  "count": 5
}
```

### Error Response
```json
{
  "message": "Error description"
}
```

## Data Flow

### Sales Transaction Flow
1. Shopkeeper scans QR → QRScanner.jsx
2. Frontend calls /api/shopkeeper/scan-and-sell
3. Backend validates stock → productController
4. Creates transaction → transactionController
5. Updates product quantity
6. Calculates profit
7. Returns success + profit info
8. Frontend updates UI + stats

### Analytics Data Flow
1. Admin requests analytics
2. Backend aggregates transactions → analyticsController
3. MongoDB aggregation pipeline calculates metrics
4. Frontend receives data
5. Chart.js visualizes with graphs
6. Real-time updates on new sales

### User Management Flow
1. Superadmin creates shop
2. Assigns users to shop
3. Users login with role
4. Routes check role & shop access
5. Frontend shows appropriate dashboard
6. All data filtered by shop/role

## Database Indexes (Recommended)

```javascript
// Performance optimization
db.users.createIndex({ email: 1 }, { unique: true })
db.products.createIndex({ shop: 1, category: 1 })
db.products.createIndex({ barcode: 1 }, { unique: true })
db.transactions.createIndex({ shop: 1, date: -1 })
db.transactions.createIndex({ type: 1 })
db.shops.createIndex({ superadmin: 1 })
```

---

This structure is scalable, maintainable, and follows industry best practices.
