# Developer Guide: Business Type System

## Overview

This guide explains how the business type system works and how to extends it for developers who want to add features or customize the system.

---

## Architecture

### High-Level Flow

```
SuperAdmin Creates/Updates Shop
    ↓
Selects Business Type (product|recipe|service|hybrid|wholesale)
    ↓
Backend Maps Business Type to Feature Flags
    ↓
enabledFeatures Object Created
    ↓
Shop Saved to Database with Both
    ↓
Frontend Reads enabledFeatures
    ↓
Conditionally Renders/Hides Features
    ↓
React Context Provides Config to All Components
    ↓
Components Use useShop Hook to Check Features
    ↓
API Services Check Feature Before Calling Endpoints
```

---

## File Structure

### Backend

```
backend/
├── models/
│   ├── Shop.js                 # businessType + enabledFeatures fields
│   ├── Item.js                 # Universal product model
│   ├── Ingredient.js           # For recipes
│   ├── Recipe.js               # Manufacturing
│   ├── Service.js              # Services
│   └── Expense.js              # Tracking
├── controllers/
│   ├── authController.js       # updateShopBusinessType function
│   ├── itemController.js       # Item operations
│   ├── ingredientController.js # Ingredient operations
│   ├── recipeController.js     # Recipe operations
│   ├── serviceController.js    # Service operations
│   └── expenseController.js    # Expense operations
└── routes/
    ├── authRoutes.js           # PUT /shop/:shopId/business-type
    ├── itemRoutes.js
    ├── ingredientRoutes.js
    ├── recipeRoutes.js
    ├── serviceRoutes.js
    └── expenseRoutes.js
```

### Frontend

```
frontend/src/
├── utils/
│   └── businessTypes.js        # Constants: BUSINESS_TYPES, FEATURES_BY_BUSINESS_TYPE
├── context/
│   └── ShopContext.jsx         # Global shop config (businessType, enabledFeatures)
├── hooks/
│   └── useShop.js              # Custom hook to access ShopContext
├── services/
│   └── apiServices.js          # API functions organized by feature
├── components/
│   ├── BusinessTypeSelector.jsx    # UI for selecting business type
│   ├── BusinessTypeManagement.jsx  # Modal to change business type
│   ├── ModuleManager.jsx           # Display enabled modules
│   └── SuperAdminDashboard.jsx     # Admin dashboard
└── App.jsx                    # Wrapped with ShopProvider
```

---

## Key Concepts

### 1. Business Type

An enumeration of 5 supported business models:

```javascript
// In businessTypes.js
export const BUSINESS_TYPES = {
  PRODUCT: 'product',
  RECIPE: 'recipe',
  SERVICE: 'service',
  HYBRID: 'hybrid',
  WHOLESALE: 'wholesale'
};
```

### 2. Feature Flags

Each shop has an `enabledFeatures` object determining what's available:

```javascript
enabledFeatures: {
  products: true,
  ingredients: false,
  recipes: false,
  services: false,
  wholesale: false,
  qrScanning: true,
  manualEntry: true,
  analytics: true,
  autoSave: true,
  expenseTracking: true
}
```

### 3. Feature Mapping

Business types automatically map to feature sets:

```javascript
// In businessTypes.js
export const FEATURES_BY_BUSINESS_TYPE = {
  product: {
    products: true,
    ingredients: false,
    recipes: false,
    services: false,
    wholesale: false
  },
  recipe: {
    products: true,
    ingredients: true,
    recipes: true,
    services: false,
    wholesale: false
  },
  // ... more types
};
```

### 4. Global Configuration Context

React Context provides shop config throughout the app:

```javascript
// In ShopContext.jsx
const ShopContext = createContext();

export const ShopProvider = ({ children }) => {
  const [shopConfig, setShopConfig] = useState(null);
  
  const isFeatureEnabled = (feature) => {
    return shopConfig?.enabledFeatures?.[feature] === true;
  };

  const value = {
    businessType: shopConfig?.businessType,
    enabledFeatures: shopConfig?.enabledFeatures,
    isFeatureEnabled,
    fetchShopConfig,
    // ...
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};
```

---

## How to Use in Components

### Example 1: Check if Feature is Enabled

```javascript
import { useShop } from '../hooks/useShop';

function ProductModule() {
  const shop = useShop();
  
  if (!shop.isFeatureEnabled('products')) {
    return <div>Product feature is not enabled for your shop</div>;
  }
  
  return <ProductManagement />;
}
```

### Example 2: Conditional Rendering Based on Business Type

```javascript
import { useShop } from '../hooks/useShop';

function Dashboard() {
  const shop = useShop();
  
  return (
    <div>
      {shop.isFeatureEnabled('products') && <ProductsSection />}
      {shop.isFeatureEnabled('recipes') && <RecipesSection />}
      {shop.isFeatureEnabled('services') && <ServicesSection />}
    </div>
  );
}
```

### Example 3: Dynamic Module Selection

```javascript
import { getAvailableModules } from '../utils/businessTypes';
import { useShop } from '../hooks/useShop';

function ModuleSelector() {
  const shop = useShop();
  const modules = getAvailableModules(shop.businessType);
  
  return (
    <div>
      {modules.map(module => (
        <button key={module.key}>
          {module.icon} {module.label}
        </button>
      ))}
    </div>
  );
}
```

### Example 4: API Service with Feature Check

```javascript
import { useShop } from '../hooks/useShop';
import { itemService } from '../services/apiServices';

function ItemManager() {
  const shop = useShop();
  
  const handleAddItem = async (itemData) => {
    // Check feature before calling API
    if (!shop.isFeatureEnabled('products')) {
      alert('Product feature not enabled for this shop');
      return;
    }
    
    try {
      const response = await itemService.addItem(itemData);
      console.log('Item added:', response);
    } catch (error) {
      console.error('Error adding item:', error);
    }
  };
  
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      handleAddItem(formData);
    }}>
      {/* form fields */}
    </form>
  );
}
```

---

## Backend Implementation

### Creating Business Type Dependent Routes

```javascript
// routes/itemRoutes.js
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const featureCheck = require('../middleware/featureCheck');

router.post('/items', authenticate, featureCheck('products'), itemController.addItem);
router.get('/items', authenticate, featureCheck('products'), itemController.getItems);
```

### Feature Check Middleware (Pseudo-code)

```javascript
// middleware/featureCheck.js
const featureCheck = (feature) => {
  return async (req, res, next) => {
    try {
      const shop = await Shop.findById(req.user.shopId);
      
      if (!shop.enabledFeatures?.[feature]) {
        return res.status(403).json({
          message: `Feature '${feature}' is not enabled for this shop`
        });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  };
};
```

### Updating Business Type

```javascript
// controllers/authController.js
exports.updateShopBusinessType = async (req, res) => {
  const { businessType } = req.body;
  
  if (!FEATURES_BY_BUSINESS_TYPE[businessType]) {
    return res.status(400).json({ message: 'Invalid business type' });
  }
  
  try {
    const shop = await Shop.findByIdAndUpdate(
      req.params.shopId,
      {
        businessType,
        enabledFeatures: getEnabledFeatures(businessType)
      },
      { new: true }
    );
    
    res.json(shop);
  } catch (error) {
    res.status(500).json({ message: 'Error updating business type' });
  }
};

// Helper function
const getEnabledFeatures = (businessType) => {
  const baseFeatures = FEATURES_BY_BUSINESS_TYPE[businessType];
  return {
    ...baseFeatures,
    qrScanning: true,
    manualEntry: true,
    analytics: true,
    autoSave: true,
    expenseTracking: true
  };
};
```

---

## Adding a New Feature

### Step 1: Add Feature Flag to businessTypes.js

```javascript
// Add to FEATURE_FLAGS
export const FEATURE_FLAGS = {
  // ... existing
  multiLanguage: 'multiLanguage', // NEW
};

// Add to mapping table
export const FEATURES_BY_BUSINESS_TYPE = {
  product: {
    // ... existing
    multiLanguage: false, // Disabled for product
  },
  recipe: {
    // ... existing
    multiLanguage: true, // Enabled for recipe
  },
  // ... update other types as needed
};
```

### Step 2: Update Backend (if needed)

```javascript
// If feature requires new API endpoints:
// 1. Create controller file
// 2. Create routes file
// 3. Add feature check middleware to routes
// 4. Register routes in server.js
```

### Step 3: Create Frontend Component

```javascript
// components/YourFeature.jsx
import { useShop } from '../hooks/useShop';

function YourFeature() {
  const shop = useShop();
  
  if (!shop.isFeatureEnabled('multiLanguage')) {
    return null;
  }
  
  return <div>Multi-language feature</div>;
}
```

### Step 4: Use Component Conditionally

```javascript
// In your dashboard or main page
function Dashboard() {
  const shop = useShop();
  
  return (
    <div>
      {/* ... other components*/}
      <YourFeature />
    </div>
  );
}
```

---

## Adding a New Business Type

### Step 1: Update Constants

```javascript
// In businessTypes.js
export const BUSINESS_TYPES = {
  // ... existing
  RETAIL: 'retail' // NEW
};

export const BUSINESS_TYPE_LABELS = {
  // ... existing
  retail: 'Retail'
};

export const BUSINESS_TYPE_DESCRIPTIONS = {
  // ... existing
  retail: 'Retail store with multiple locations...'
};
```

### Step 2: Add Feature Mapping

```javascript
export const FEATURES_BY_BUSINESS_TYPE = {
  // ... existing
  retail: {
    products: true,
    ingredients: false,
    recipes: false,
    services: false,
    wholesale: true, // Retail might have bulk options
    multiLocation: true // NEW feature
  }
};
```

### Step 3: Add UI Option

```javascript
// In BusinessTypeSelector or any form
<option value="retail">🏬 Retail (Multi-Location Store)</option>
```

### Step 4: Test Backend

```javascript
// Ensure backend can handle new business type
PUT /auth/shop/:shopId/business-type
{ "businessType": "retail" }

// Should return shop with enabledFeatures matching the FEATURES_BY_BUSINESS_TYPE mapping
```

---

## Testing Business Types

### Manual Testing Checklist

```
✓ Create shop with each business type
✓ Verify correct features are enabled for each type
✓ Change business type of existing shop
✓ Verify features update when business type changes
✓ Check that disabled features don't show in UI
✓ Verify API endpoints check feature flags
✓ Test conditional rendering with feature flags
✓ Test useShop hook in different components
✓ Test on different screen sizes
✓ Test with different user roles (superadmin, shopkeeper, admin)
```

### Unit Testing Example

```javascript
// __tests__/businessTypes.test.js
import { getFeatureConfig, getAvailableModules } from '../utils/businessTypes';

describe('businessTypes', () => {
  test('product type enables products but not recipes', () => {
    const config = getFeatureConfig('product');
    expect(config.products).toBe(true);
    expect(config.recipes).toBe(false);
  });
  
  test('recipe type enables products and recipes', () => {
    const config = getFeatureConfig('recipe');
    expect(config.products).toBe(true);
    expect(config.recipes).toBe(true);
  });
  
  test('getAvailableModules returns correct modules', () => {
    const modules = getAvailableModules('hybrid');
    const keys = modules.map(m => m.key);
    expect(keys).toContain('products');
    expect(keys).toContain('services');
  });
});
```

---

## API Reference

### GET /auth/shop/:shopId

Returns shop with businessType and enabledFeatures.

**Response:**
```json
{
  "_id": "shop123",
  "name": "My Shop",
  "businessType": "product",
  "enabledFeatures": {
    "products": true,
    "ingredients": false,
    "recipes": false,
    "services": false,
    "wholesale": false,
    "qrScanning": true,
    "manualEntry": true,
    "analytics": true,
    "autoSave": true,
    "expenseTracking": true
  }
}
```

### PUT /auth/shop/:shopId/business-type

Update business type and auto-generate features.

**Request:**
```json
{
  "businessType": "recipe"
}
```

**Response:**
```json
{
  "_id": "shop123",
  "businessType": "recipe",
  "enabledFeatures": {
    "products": true,
    "ingredients": true,
    "recipes": true,
    "services": false,
    "wholesale": false,
    // ... other features
  }
}
```

### PUT /auth/shop/:shopId/features

Manually override feature flags.

**Request:**
```json
{
  "enabledFeatures": {
    "products": true,
    "ingredients": true,
    "recipes": false,
    // ... customize as needed
  }
}
```

---

## Troubleshooting

### Problem: Feature check always returns false

**Causes:**
1. Shop context not initialized
2. Feature name misspelled
3. Features object not loaded

**Solution:**
```javascript
// Always wrap in ShopProvider
// In App.jsx
<ShopProvider>
  <YourComponent />
</ShopProvider>

// Verify feature name matches businessTypes.js
// Use browser DevTools to inspect context
```

### Problem: Business type doesn't update features

**Causes:**
1. Backend endpoint not called
2. Shop configuration not refreshed
3. Cache issue

**Solution:**
```javascript
// Refresh after update
await updateBusinessType(newType);
await fetchShopConfig(); // Reload config
window.location.reload(); // Force refresh if needed
```

### Problem: Components showing features that aren't enabled

**Causes:**
1. Feature check logic inverted
2. Conditional rendering incorrect
3. Context not provided

**Solution:**
```javascript
// Correct way to check
if (shop.isFeatureEnabled('products')) {
  // Show products module
}

// NOT this (wrong)
if (!shop.isFeatureEnabled('products')) {
  // Show products module - WRONG!
}
```

---

## Performance Considerations

1. **Shop Context Caching**
   - Load once on app startup
   - Store in localStorage for offline support
   - Refresh on shop update

2. **Feature Checks**
   - Use memoization for heavy checks
   - Cache enabled modules list
   - Avoid repeated API calls

3. **Conditional Rendering**
   - Use React.memo for feature-dependent components
   - Lazy load feature modules
   - Code split by business type

---

## Security Considerations

1. **Backend Validation**
   - Always verify shop's enabledFeatures on backend
   - Never trust frontend feature checks for authorization
   - Use feature check middleware on protected routes

2. **API Authorization**
   - Check user's role (superadmin, shopkeeper)
   - Check if user owns the shop
   - Check if feature is enabled for the shop
   - Check if feature is valid

3. **Data Access**
   - Shopkeeper should only see their own shop's features
   - Superadmin can manage all shops
   - Admin has limited shop management access

---

## Future Extensions

Planned features and extensions:

1. **Multi-location Support**
   - Extended 'retail' business type with multiple locations
   - Shared inventory across locations
   - Centralized management

2. **Custom Feature Bundles**
   - Allow superadmin to create custom feature sets
   - Save as templates for quick shop creation

3. **Feature Upgrade/Downgrade**
   - Payment-based feature access
   - Trial periods for premium features
   - Usage limits per business type

4. **Analytics by Business Type**
   - Business type-specific metrics
   - Benchmarking against similar shops
   - Recommendations based on business type

5. **Template Shops**
   - Pre-configured templates for each business type
   - Sample data and workflows
   - Quick start guides

---

## Resources

- **BUSINESS_TYPES_DOCUMENTATION.md** - Complete API reference
- **IMPLEMENTATION_GUIDE.md** - Real-world usage examples  
- **SUPERADMIN_QUICK_START.md** - User-facing guide
- **businessTypes.js** - Feature mapping constants
- **ShopContext.jsx** - Global state management
- **apiServices.js** - API service layer

