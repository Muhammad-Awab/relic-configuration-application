# Implementation Guide - Business Types

This guide shows how to implement and use the new business type system in your application.

## Quick Start

### 1. Setup (Backend)

The backend is already prepared. Just ensure all routes are registered in `server.js`:

```javascript
app.use('/api/items', require('./routes/itemRoutes'));
app.use('/api/ingredients', require('./routes/ingredientRoutes'));
app.use('/api/recipes', require('./routes/recipeRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
```

### 2. Setup (Frontend)

Wrap your app with ShopProvider in `index.jsx`:

```jsx
import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';
import { ShopProvider } from './context/ShopContext';

ReactDOM.render(
  <React.StrictMode>
    <ShopProvider>
      <App />
    </ShopProvider>
  </React.StrictMode>,
  document.getElementById('root')
);
```

## Feature Implementation Examples

### Example 1: Product-Based Business

**Setup (Superadmin)**
```javascript
// Superadmin creates a product-based shop
const request = {
  shopName: 'General Store',
  businessType: 'product',
  ownerEmail: 'owner@generalstore.com'
};

POST /api/auth/shop/create-with-type
// Response includes:
// {
//   businessType: 'product',
//   enabledFeatures: {
//     products: true,
//     ingredients: false,
//     recipes: false,
//     services: false,
//     ...
//   }
// }
```

**Frontend Dashboard**
```jsx
import { useShop } from '../hooks/useShop';
import { itemService } from '../services/apiServices';

function ProductDashboard() {
  const { isFeatureEnabled, shop } = useShop();

  // Only show products module since it's enabled
  return (
    <div>
      {isFeatureEnabled('products') && (
        <ProductModule shopId={shop.id} />
      )}
      {isFeatureEnabled('recipes') && (
        <RecipeModule shopId={shop.id} />
      )}
      {/* services and recipes won't render */}
    </div>
  );
}

function ProductModule({ shopId }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    itemService.getItems(shopId, 'product')
      .then(res => setProducts(res.data.items));
  }, [shopId]);

  const addProduct = async (formData) => {
    const response = await itemService.addItem({
      shop: shopId,
      type: 'product',  // Important: specify type
      ...formData
    });
    setProducts([...products, response.data.item]);
  };

  return (
    <div>
      <h2>Products</h2>
      {/* Product list and management UI */}
    </div>
  );
}
```

---

### Example 2: Recipe-Based Business (Burger Shop)

**Setup (Superadmin)**
```javascript
const request = {
  shopName: 'Burger Paradise',
  businessType: 'recipe',
  ownerEmail: 'manager@burgerparadise.com'
};

POST /api/auth/shop/create-with-type
// enabledFeatures:
// {
//   products: true,
//   ingredients: true,
//   recipes: true,
//   services: false,
//   ...
// }
```

**Frontend Dashboard**
```jsx
import { useShop } from '../hooks/useShop';
import {
  ingredientService,
  recipeService,
  itemService
} from '../services/apiServices';

function RecipeBusinessDashboard() {
  const { isFeatureEnabled, shop } = useShop();

  return (
    <div>
      {isFeatureEnabled('ingredients') && <IngredientModule />}
      {isFeatureEnabled('recipes') && <RecipeModule />}
      {isFeatureEnabled('products') && <ProductModule />}
    </div>
  );
}

// Step 1: Create ingredients
async function createIngredient() {
  await ingredientService.addIngredient({
    shop: shopId,
    name: 'Beef Patty',
    category: 'Proteins',
    costPrice: 50,
    stockQuantity: 100,
    unit: 'piece'
  });
}

// Step 2: Create recipe
async function createBurgerRecipe() {
  const response = await recipeService.createRecipe({
    shop: shopId,
    productName: 'Deluxe Burger',
    ingredients: [
      {
        ingredient: beefPattyId,
        quantity: 1,
        unit: 'piece'
      },
      {
        ingredient: tomatoId,
        quantity: 2,
        unit: 'slice'
      },
      {
        ingredient: lettuceId,
        quantity: 1,
        unit: 'piece'
      }
    ],
    yieldQuantity: 1,
    yieldUnit: 'piece'
  });

  // Recipe auto-calculates: costPerUnit = total ingredient cost
  // e.g., 50 (beef) + 10 (tomato) + 5 (lettuce) = 65 per burger
}

// Step 3: When selling - produce from recipe
async function sellBurger(quantity = 1) {
  // This automatically:
  // 1. Checks if ingredients are available
  // 2. Deducts ingredients from inventory
  // 3. Records the production

  const response = await recipeService.produceProduct(recipeId, quantity);
  // Response: {
  //   message: 'Successfully produced 1 units of Deluxe Burger',
  //   totalCost: 65
  // }

  // Then create transaction
  await transactionService.createTransaction({
    shop: shopId,
    items: [{
      itemId: burgerId,
      itemType: 'product',
      quantity: 1,
      costPriceAtSale: 65,
      sellingPriceAtSale: 150,
      profit: 85
    }],
    totalAmount: 150,
    totalProfit: 85
  });
}
```

---

### Example 3: Service-Based Business (Barber Shop)

**Setup (Superadmin)**
```javascript
const request = {
  shopName: 'Style & Cut Salon',
  businessType: 'service',
  ownerEmail: 'manager@stylecut.com'
};

POST /api/auth/shop/create-with-type
// enabledFeatures:
// {
//   products: false,
//   ingredients: false,
//   recipes: false,
//   services: true,
//   expenseTracking: true,
//   ...
// }
```

**Frontend Dashboard**
```jsx
import { useShop } from '../hooks/useShop';
import { serviceService, expenseService } from '../services/apiServices';

function BarberShopDashboard() {
  const { isFeatureEnabled, shop } = useShop();

  return (
    <div>
      {isFeatureEnabled('services') && <ServiceModule />}
      {isFeatureEnabled('expenseTracking') && <ExpenseModule />}
      {/* No products/recipes will show */}
    </div>
  );
}

// Services are simple - no inventory
async function createHaircutService() {
  await serviceService.createService({
    shop: shopId,
    name: 'Haircut',
    category: 'Grooming',
    basePrice: 500,
    standardDuration: 30, // 30 minutes
    variants: [
      {
        name: 'Regular Haircut',
        price: 500,
        duration: 30
      },
      {
        name: 'Premium Haircut with Styling',
        price: 800,
        duration: 45
      }
    ]
  });
}

// Record service transaction
async function recordHaircutSale() {
  await transactionService.createTransaction({
    shop: shopId,
    items: [{
      itemId: haircutServiceId,
      itemType: 'service',
      quantity: 1,
      costPriceAtSale: 0,
      sellingPriceAtSale: 500,
      profit: 500
    }],
    totalAmount: 500,
    totalProfit: 500,
    serviceDetails: {
      serviceId: haircutServiceId,
      serviceName: 'Haircut',
      duration: 30,
      staffAssigned: barberUserId
    }
  });
}

// Track expenses
async function recordExpense() {
  await expenseService.recordExpense({
    shop: shopId,
    description: 'Monthly salon rent',
    category: 'rent',
    amount: 20000,
    paymentDate: new Date(),
    paymentMethod: 'bank_transfer'
  });
}
```

---

### Example 4: Hybrid Business (Mobile Repair Shop)

**Setup (Superadmin)**
```javascript
const request = {
  shopName: 'Tech Repair Plus',
  businessType: 'hybrid',
  ownerEmail: 'manager@techrepair.com'
};

POST /api/auth/shop/create-with-type
// enabledFeatures:
// {
//   products: true,
//   ingredients: true,
//   recipes: true,
//   services: true,
//   ...
// }
```

**Frontend Dashboard**
```jsx
import { useShop } from '../hooks/useShop';
import {
  itemService,
  serviceService,
  ingredientService,
  recipeService
} from '../services/apiServices';

function MobileRepairDashboard() {
  const { isFeatureEnabled, shop } = useShop();

  return (
    <div>
      {isFeatureEnabled('products') && <PartsInventory />}
      {isFeatureEnabled('services') && <RepairServices />}
      {isFeatureEnabled('expenseTracking') && <Expenses />}
    </div>
  );
}

// Create repair parts as items
async function createRepairPart(partName, partCost, partPrice) {
  await itemService.addItem({
    shop: shopId,
    type: 'product',
    name: partName,
    category: 'Mobile Parts',
    costPrice: partCost,
    sellingPrice: partPrice,
    stockQuantity: 50
  });
}

// Create repair service
async function createScreenReplacementService() {
  await serviceService.createService({
    shop: shopId,
    name: 'Screen Replacement',
    category: 'Repair',
    basePrice: 1000, // Service charge
    standardDuration: 60,
    requiredItems: [
      {
        item: screenPartId,
        quantity: 1,
        unit: 'piece'
      }
    ],
    assignedStaff: [technicianUserId]
  });
}

// Single transaction for hybrid service
// This includes both service charge AND parts cost
async function sellScreenReplacement(customerPartsChosen) {
  // Get screen part
  const screenPart = await itemService.getItem(screenPartId);

  // Create hybrid transaction
  const transaction = {
    shop: shopId,
    items: [
      // Service item
      {
        itemId: screenReplacementServiceId,
        itemType: 'service',
        quantity: 1,
        costPriceAtSale: 0,
        sellingPriceAtSale: 1000,
        duration: 60,
        serviceParts: [
          {
            partId: screenPartId,
            partName: screenPart.name,
            quantity: 1
          }
        ]
      }
    ],
    totalAmount: 1000 + screenPart.costPrice,
    totalProfit: 1000 + (screenPart.sellingPrice - screenPart.costPrice)
  };

  // Profit calculation:
  // Service Profit: 1000 (service charge)
  // Parts Profit: screenPart.sellingPrice - screenPart.costPrice
  // Total Profit: Service Profit + Parts Profit
}
```

---

### Example 5: Wholesale Business (Distributor)

**Setup (Superadmin)**
```javascript
const request = {
  shopName: 'Snacks Distributor',
  businessType: 'wholesale',
  ownerEmail: 'owner@snacksdist.com'
};

POST /api/auth/shop/create-with-type
// enabledFeatures:
// {
//   products: true,
//   wholesale: true,
//   ...
// }
```

**Frontend Dashboard**
```jsx
function SnacksDistributorDashboard() {
  const { isFeatureEnabled } = useShop();

  return (
    <div>
      {isFeatureEnabled('products') && <BulkProductsModule />}
      {isFeatureEnabled('wholesale') && <WholesaleConversion />}
    </div>
  );
}

// Create bulk product with box info
async function createBulkBiscuits() {
  await itemService.addItem({
    shop: shopId,
    type: 'product',
    name: 'Biscuits Pack',
    category: 'Snacks',
    costPrice: 240,
    sellingPrice: 300,
    stockQuantity: 100,
    unit: 'box',
    boxSize: 24, // 24 pieces per box
    barcode: 'BISCUIT001'
  });
  // Now 100 boxes = 2400 pieces total
}

// Sell by box or convert to pieces
async function sellBiscuits(quantity, unit) {
  // If selling by 'box', user sends quantity
  // If selling by 'piece', system converts using boxSize

  const item = await itemService.getItem(biscuitId);
  // unit='box': sell as is
  // unit='piece': actual stock = stockQuantity * boxSize
  //              auto-convert when selling
}
```

---

## Common Workflows

### Checking if Feature is Enabled
```jsx
import { useShop } from '../hooks/useShop';

function MyComponent() {
  const { isFeatureEnabled } = useShop();

  if (!isFeatureEnabled('recipes')) {
    return <div>Recipes are not enabled for your business</div>;
  }

  return <RecipeInterface />;
}
```

### Loading Shop Config
```jsx
function Dashboard({ shopId }) {
  const { fetchShopConfig, shop } = useShop();

  useEffect(() => {
    fetchShopConfig(shopId);
  }, [shopId, fetchShopConfig]);

  if (!shop) {
    return <div>Loading...</div>;
  }

  return <div>Business Type: {shop.businessType}</div>;
}
```

### Creating Items Based on Type
```jsx
async function handleAddItem(formData) {
  const { shop } = useShop();

  if (shop.businessType === 'recipe') {
    // For recipe business, might add as ingredient
    if (formData.isIngredient) {
      await ingredientService.addIngredient(formData);
    } else {
      await itemService.addItem({ type: 'product', ...formData });
    }
  } else if (shop.businessType === 'service') {
    // Service business only allows services
    await serviceService.createService(formData);
  } else {
    // Product or wholesale
    await itemService.addItem({ type: 'product', ...formData });
  }
}
```

---

## Error Handling

```jsx
async function addRecipe(recipeData) {
  try {
    const response = await recipeService.createRecipe(recipeData);
    setSuccess('Recipe created successfully!');
  } catch (error) {
    if (error.response?.status === 400) {
      setError(error.response.data.message);
    } else if (error.response?.status === 404) {
      setError('Ingredient not found');
    } else {
      setError('Failed to create recipe');
    }
  }
}
```

---

## Testing

```javascript
// Test: Verify recipe deducts ingredients
test('Recipe production deducts ingredients', async () => {
  // 1. Create ingredients with stock
  // 2. Create recipe with those ingredients
  // 3. Call produceProduct()
  // 4. Verify ingredient stock decreased
});

// Test: Verify hybrid transaction works
test('Hybrid transaction includes service and products', async () => {
  // 1. Create service and product
  // 2. Create transaction with both
  // 3. Verify profit calculation is correct
});

// Test: Verify feature flag works
test('Service feature cannot be used if disabled', async () => {
  // 1. Create product-based shop
  // 2. Try to call service endpoint
  // 3. Should fail or check enabledFeatures
});
```

---

## Performance Tips

1. **Cache shop config**
   ```javascript
   const { shop } = useShop(); // Already cached in context
   ```

2. **Conditional loading**
   ```javascript
   {isFeatureEnabled('recipes') && <LazyRecipeModule />}
   // Only loads RecipeModule if feature is enabled
   ```

3. **Batch requests**
   ```javascript
   // Load items and recipes together
   const [items, recipes] = await Promise.all([
     itemService.getItems(shopId),
     recipeService.getRecipes(shopId)
   ]);
   ```

---

That's it! Your business type system is ready to use!
