# Business Type Architecture Documentation

## Overview

The inventory system has been redesigned to support **5 core business models** with a flexible, modular architecture. Instead of a one-size-fits-all approach, the system now automatically enables features based on the business type selected by the superadmin.

## 5 Business Types

### 1. Product-Based Selling
**For**: General stores, pharmacies, clothing shops, electronics shops
- **What they do**: Buy finished products, sell individual pieces
- **Enabled Features**: Products, QR Scanning, Manual Entry, Analytics
- **Storage**: Uses the universal `Item` model with type='product'

### 2. Recipe-Based / Manufacturing
**For**: Burger shops, bakeries, restaurants, juice bars
- **What they do**: Buy raw materials, convert to final products, sell final items
- **Enabled Features**: Products, Ingredients, Recipes, Analytics
- **Storage**: 
  - Raw materials in `Ingredient` model
  - Recipes in `Recipe` model (defines ingredient → product conversion)
  - Final products as `Item` entries

### 3. Service-Based Business
**For**: Barber shops, salons, car wash, repair shops, tuition centers
- **What they do**: Sell services (no physical inventory tracking)
- **Enabled Features**: Services, Expense Tracking, Analytics
- **Storage**: Services in `Service` model
- **Notes**: Only sales records, expense tracking, and profit tracking (no inventory)

### 4. Hybrid Business
**For**: Mobile repair shops, salons selling cosmetics, auto workshops
- **What they do**: Sell products AND provide services
- **Enabled Features**: Products, Ingredients, Recipes, Services, Analytics
- **Storage**: Both `Item` and `Service` models are used
- **Transactions**: Single invoice can include products and services

### 5. Wholesale / Box-Based
**For**: Distributors, warehouses, supermarkets
- **What they do**: Buy boxes/cartons, sell boxes OR individual pieces
- **Enabled Features**: Products (with wholesale flag), Analytics
- **Storage**: Uses `Item` model with `boxSize` field for bulk conversions

## Database Schema Changes

### New Models

#### 1. **Item** (Universal Product Model)
Replaces the Product + ProductVariant paradigm with a single, flexible model.

```javascript
{
  shop: ObjectId,
  name: String,
  type: 'product' | 'ingredient' | 'service',
  category: String,
  description: String,
  costPrice: Number,
  sellingPrice: Number,
  stockQuantity: Number (null for services),
  unit: String,
  boxSize: Number (for wholesale),
  barcode: String,
  lowStockAlert: Number,
  duration: Number (for services in minutes),
  company: String,
  internalCode: String,
  isActive: Boolean
}
```

#### 2. **Ingredient** (For Recipe-Based Businesses)
```javascript
{
  shop: ObjectId,
  name: String,
  category: String,
  description: String,
  costPrice: Number,
  stockQuantity: Number,
  unit: 'kg' | 'gram' | 'liter' | 'ml' | 'piece' | 'spoon' | 'cup',
  bulkQuantity: Number,
  bulkCostPrice: Number,
  supplier: String,
  supplierContact: String,
  lowStockAlert: Number,
  barcode: String,
  internalCode: String,
  isActive: Boolean
}
```

#### 3. **Recipe** (For Recipe-Based Businesses)
```javascript
{
  shop: ObjectId,
  productName: String,
  description: String,
  ingredients: [{
    ingredient: ObjectId,
    quantity: Number,
    unit: String
  }],
  yieldQuantity: Number,
  yieldUnit: String,
  totalIngredientCost: Number (auto-calculated),
  costPerUnit: Number (auto-calculated),
  preparationSteps: [{
    step: Number,
    description: String,
    duration: Number
  }],
  totalPreparationTime: Number,
  version: Number,
  isActive: Boolean
}
```

#### 4. **Service** (For Service-Based Businesses)
```javascript
{
  shop: ObjectId,
  name: String,
  category: String,
  description: String,
  basePrice: Number,
  variants: [{
    name: String,
    price: Number,
    duration: Number
  }],
  standardDuration: Number (in minutes),
  requiredItems: [{
    item: ObjectId,
    quantity: Number,
    unit: String
  }],
  assignedStaff: [ObjectId],
  maxConcurrentServices: Number,
  isActive: Boolean
}
```

#### 5. **Expense** (For All Business Types)
```javascript
{
  shop: ObjectId,
  description: String,
  category: 'rent' | 'utilities' | 'salary' | 'inventory' | 'maintenance' | 'advertising' | 'transport' | 'supplies' | 'other',
  amount: Number,
  paymentMethod: 'cash' | 'check' | 'card' | 'transfer' | 'easypaisa' | 'jazzcash',
  paymentDate: Date,
  relatedItem: ObjectId (optional),
  attachmentUrl: String,
  notes: String,
  recordedBy: ObjectId,
  isActive: Boolean
}
```

### Updated Models

#### **Shop** (Updated)
Added business type and feature flags:
```javascript
{
  // ... existing fields
  businessType: 'product' | 'recipe' | 'service' | 'hybrid' | 'wholesale',
  enabledFeatures: {
    products: Boolean,
    ingredients: Boolean,
    recipes: Boolean,
    services: Boolean,
    wholesale: Boolean,
    qrScanning: Boolean,
    manualEntry: Boolean,
    analytics: Boolean,
    autoSave: Boolean,
    expenseTracking: Boolean
  }
}
```

#### **Transaction** (Updated)
Now supports hybrid businesses (products + services in one transaction):
```javascript
{
  shop: ObjectId,
  soldBy: ObjectId,
  items: [{
    itemId: ObjectId,
    itemType: 'product' | 'ingredient' | 'service',
    quantity: Number,
    costPriceAtSale: Number,
    sellingPriceAtSale: Number,
    discount: Number,
    profit: Number,
    duration: Number (for services),
    serviceParts: [{
      partId: ObjectId,
      partName: String,
      quantity: Number
    }]
  }],
  totalAmount: Number,
  totalProfit: Number,
  totalDiscount: Number,
  serviceDetails: {
    serviceId: ObjectId,
    serviceName: String,
    duration: Number,
    staffAssigned: ObjectId
  },
  paymentMethod: String,
  notes: String,
  date: Date
}
```

## Backend API Endpoints

### Item Management
- `POST /api/items/add` - Create item (product/ingredient/service)
- `GET /api/items/list` - Get all items for shop
- `GET /api/items/:id` - Get single item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Deactivate item
- `POST /api/items/:id/stock` - Update stock (add/subtract/set)
- `GET /api/items/search/barcode` - Search by barcode
- `GET /api/items/search/code` - Search by internal code
- `GET /api/items/search/low-stock` - Get low stock items

### Ingredient Management (Recipe-Based)
- `POST /api/ingredients/add` - Create ingredient
- `GET /api/ingredients/list` - Get all ingredients
- `GET /api/ingredients/:id` - Get single ingredient
- `PUT /api/ingredients/:id` - Update ingredient
- `DELETE /api/ingredients/:id` - Deactivate ingredient
- `POST /api/ingredients/:id/stock` - Update ingredient stock
- `GET /api/ingredients/search/low-stock` - Get low stock ingredients

### Recipe Management (Recipe-Based)
- `POST /api/recipes/create` - Create recipe
- `GET /api/recipes/list` - Get all recipes
- `GET /api/recipes/:id` - Get single recipe
- `PUT /api/recipes/:id` - Update recipe
- `DELETE /api/recipes/:id` - Deactivate recipe
- `POST /api/recipes/:recipeId/produce` - Produce product from recipe
- `GET /api/recipes/:recipeId/ingredient-check` - Check ingredient availability

### Service Management (Service-Based)
- `POST /api/services/create` - Create service
- `GET /api/services/list` - Get all services
- `GET /api/services/:id` - Get single service
- `PUT /api/services/:id` - Update service
- `DELETE /api/services/:id` - Deactivate service
- `POST /api/services/:id/variant` - Add service variant
- `DELETE /api/services/:id/variant/:variantIndex` - Remove variant
- `POST /api/services/:id/staff` - Add staff to service
- `DELETE /api/services/:id/staff` - Remove staff
- `POST /api/services/:id/required-item` - Add required item/part
- `DELETE /api/services/:id/required-item/:itemIndex` - Remove required item

### Expense Management (All Business Types)
- `POST /api/expenses/record` - Record new expense
- `GET /api/expenses/list` - Get all expenses
- `GET /api/expenses/:id` - Get single expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Deactivate expense
- `GET /api/expenses/analytics/by-category` - Expenses by category
- `GET /api/expenses/analytics/daily-summary` - Daily expense summary
- `GET /api/expenses/analytics/total` - Total expenses for period

### Business Type Configuration (Superadmin)
- `POST /api/auth/shop/create-with-type` - Create shop with business type
- `PUT /api/auth/shop/:shopId/business-type` - Update shop business type
- `PUT /api/auth/shop/:shopId/features` - Update enabled features
- `GET /api/auth/shop/config` - Get shop configuration

## Frontend Components

### New Components
- **BusinessTypeSelector** - Component for superadmin to select/change business type
- **ModuleManager** - Shows enabled modules based on business type
- **ShopContext** - React Context for global shop configuration
- **useShop Hook** - Custom hook to access shop context

### Usage Example: Conditional Rendering
```jsx
import { useShop } from '../hooks/useShop';

function Dashboard() {
  const { isFeatureEnabled } = useShop();

  return (
    <div>
      {isFeatureEnabled('products') && <ProductModule />}
      {isFeatureEnabled('recipes') && <RecipeModule />}
      {isFeatureEnabled('services') && <ServiceModule />}
      {isFeatureEnabled('expenseTracking') && <ExpenseModule />}
    </div>
  );
}
```

## How to Use

### 1. Superadmin Setup
1. Log in as superadmin
2. Create a new shop with business type selection
3. Features are automatically enabled based on business type
4. Can update business type anytime from dashboard

### 2. Shop Owner/Admin Setup
1. Login with your admin/shopkeeper account
2. System automatically loads enabled features for your shop
3. Only see modules enabled for your business type
4. Can manage items/ingredients/services/expenses as needed

### 3. Developer Integration
```javascript
// Import necessary services
import {
  itemService,
  ingredientService,
  recipeService,
  serviceService,
  expenseService
} from './services/apiServices';

// Check if feature is enabled
const { isFeatureEnabled } = useShop();

if (isFeatureEnabled('recipes')) {
  // Use recipe functionality
}

// Use API services
const items = await itemService.getItems(shopId, 'product');
const ingredients = await ingredientService.getIngredients(shopId);
const recipes = await recipeService.getRecipes(shopId);
```

## Feature Matrix

| Feature | Product | Recipe | Service | Hybrid | Wholesale |
|---------|---------|--------|---------|--------|-----------|
| Products | ✅ | ✅ | ❌ | ✅ | ✅ |
| Ingredients | ❌ | ✅ | ❌ | ✅ | ❌ |
| Recipes | ❌ | ✅ | ❌ | ✅ | ❌ |
| Services | ❌ | ❌ | ✅ | ✅ | ❌ |
| Wholesale | ❌ | ❌ | ❌ | ❌ | ✅ |
| QR Scanning | ✅ | ✅ | ✅ | ✅ | ✅ |
| Expense Tracking | ✅ | ✅ | ✅ | ✅ | ✅ |
| Analytics | ✅ | ✅ | ✅ | ✅ | ✅ |

## Migration from Old System

The old Product/ProductVariant system is still supported for backward compatibility, but new shops should use the unified Item model.

### Converting Old Data
If migrating from Product/ProductVariant:
1. Products become Items with type='product'
2. ProductVariants become Items with detailed variant info
3. All stock and pricing information is preserved
4. Old routes still work for compatibility

## Best Practices

1. **Always check features before rendering**
   ```jsx
   if (isFeatureEnabled('recipes')) {
     // Show recipe components
   }
   ```

2. **Use correct item types when creating**
   ```javascript
   // For product-based business
   itemService.addItem({ type: 'product', ... })
   
   // For recipe-based business
   ingredientService.addIngredient({ ... })
   itemService.addItem({ type: 'product', ... })
   ```

3. **Handle dynamic transactions**
   - For hybrid businesses, allow both products and services in one transaction
   - Calculate profit correctly (service charge + product margins)

4. **Track expenses for all types**
   - Auto-deduct ingredient usage
   - Record service charges and product costs
   - Generate expense reports

## Profit Formula

```
Profit = Revenue - Total Cost

For Products:
  Profit = Selling Price - Cost Price

For Services:
  Profit = Service Charge - Service Parts Cost

For Hybrid:
  Profit = (Service Charge - Service Parts Cost) + (Product Selling Price - Product Cost)
```

## Support

For issues or questions about the business type system, please refer to the project documentation or contact support.
