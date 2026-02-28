# Inventory System Database & Models Guide

This guide explains your backend database in **simple words**.

- Database: **MongoDB**
- ORM/ODM: **Mongoose**
- Backend folder: `backend/`
- Models folder: `backend/models/`

---

## 1) Big Picture: How Data Is Stored

MongoDB stores data in **collections** (like tables), and each record is a **document** (JSON-like object).

In your project, each Mongoose model creates one main collection:

- `User`
- `Shop`
- `Category`
- `Supplier`
- `Product`
- `Clothing`
- `RecipeProduct`
- `WholesaleProduct`
- `RawMaterial`
- `Transaction`
- `Expense`
- `ActivityLog`
- `BusinessTypeTemplate`

You also use an embedded reusable schema:

- `SupplierInfo` (stored inside other documents, not its own collection)

---

## 2) Database Connection (How App Connects)

From `backend/config/database.js`:

- Reads Mongo URL from `MONGO_URI` or `MONGO_URL`
- Falls back to local DB: `mongodb://localhost:27017/inventory-management`
- Uses connection pool options (`maxPoolSize`, `minPoolSize`, timeouts, retries)
- In production, uses stronger write guarantees (`w: 'majority'`, `journal: true`)
- Handles connect/error/disconnect events
- Closes DB safely on app shutdown

From `backend/server.js`:

- Connects DB on startup
- Retries connection on failure (non-serverless)
- Exposes `/health` endpoint with DB status (`dbConnected`)

---

## 3) Core Relationships

### Main relationships

- One `Shop` has many users, products, categories, suppliers, expenses, transactions
- `User.shop` links a user to one shop (except superadmin)
- Every inventory model has `shop` reference for tenant isolation
- `Transaction.items[]` can point to different product models (`Product`, `Clothing`, `RecipeProduct`, `WholesaleProduct`) using `refPath`

### Multi-tenant pattern

Almost every important model stores:

- `shop: ObjectId`

This ensures each shop’s data stays separate.

---

## 4) Model-by-Model Explanation

## 4.1 `User`

Purpose: login users and roles.

Main fields:

- `name`, `email`, `password`
- `role`: `shopkeeper | admin | superadmin`
- `shop`: required for non-superadmin users
- `isActive`
- `superadminId` (who created/controls this user)

Notes:

- `password` has `select: false` (hidden by default in queries)
- `email` is unique

---

## 4.2 `Shop`

Purpose: top-level business account.

Main fields:

- `name`, `description`
- `owner` (optional at creation)
- `superadmin` (required)
- `businessType`: `product | clothing | recipe | wholesale`
- `enabledFeatures` flags (modules toggles)
- `subscription` details (plan, dates)
- `isActive`

This model controls what type of inventory logic is used.

---

## 4.3 `Category`

Purpose: category list per shop.

Main fields:

- `shop`
- `name`
- `description`
- `businessType`

Important index:

- Unique: `{ shop, name }` (same category name cannot repeat in same shop)

---

## 4.4 `Supplier`

Purpose: supplier master records.

Main fields:

- `shop`
- `name`
- `contactNumber`, `email`, `address`
- `suppliesProducts[]`
- `notes`, `isActive`

Important index:

- Unique: `{ shop, name }`

---

## 4.5 `SupplierInfo` (Embedded)

Purpose: snapshot supplier details inside product/material docs.

Fields:

- `name`, `phone`, `email`, `address`, `suppliesProducts[]`

Why embedded?

- Keeps a local copy at time of save
- Helps when supplier master changes later

---

## 4.6 `Product` (General/Product business)

Purpose: regular product inventory.

Main top-level fields:

- `shop`, `productId`, `name`, `category`, `brand`, `sku`, `barcode`
- `costPrice`, `sellingPrice`, `stockQuantity`
- `unit`, `lowStockAlert`, `expiryDate`, `batchNumber`, `taxPercentage`
- `supplierId`, `supplier`
- `purchaseHistory[]`
- `variants[]` (**at least 1 required**)

`variants[]` for product type now stores:

- `variantId`
- `sku`, `barcode`
- `costPrice`, `sellingPrice`, `stockQuantity`
- `images[]`

Important indexes:

- Unique `{ shop, sku }`
- Unique `{ shop, productId }`
- Unique `{ shop, barcode }` (partial index)

Important behavior:

- App can derive top-level stock/price from variants while still keeping top-level fields for compatibility.

---

## 4.7 `Clothing`

Purpose: clothing with size/color variants.

Top-level fields:

- `shop`, `productId`, `name`, `category`, `brand`, `barcode`, `description`
- `totalStockQuantity`, `defaultUnit`, `lowStockAlert`
- `supplierId`, `supplier`
- `variants[]` (**required**)

Clothing `variants[]` fields:

- `variantId`, `size`, `colors[]`, `sku`, `barcode`
- `costPrice`, `sellingPrice`, `stockQuantity`, `images[]`

Behavior:

- `pre('save')` hook recalculates `totalStockQuantity` from all variants

Indexes:

- Unique `{ shop, productId }`
- Unique variant SKU per shop
- Variant lookup index on `variants.variantId`

---

## 4.8 `RecipeProduct`

Purpose: finished goods made from raw materials.

Top-level fields:

- `shop`, `productId`, `name`, `category`, `barcode`
- `supplier`
- `ingredients[]`
- `variants[]` (**required**)
- `sellingPrice`, `wastePercentage`, `yield`

`ingredients[]` fields:

- `rawMaterialId` (ref `RawMaterial`)
- `qty`

Recipe `variants[]` now stores business-specific fields:

- `variantId`
- `variantName`
- `barcode`
- `sellingPrice`
- `yield`
- `wastePercentage`

Method:

- `estimateCost()` calculates recipe cost from linked raw materials

Index:

- Unique `{ shop, productId }`

---

## 4.9 `WholesaleProduct`

Purpose: wholesale/bulk selling.

Top-level fields:

- `shop`, `productId`, `name`, `category`, `brand`, `sku`, `barcode`
- `unit`, `bulkUnit`, `piecesPerBulk`
- `costPricePerUnit`, `retailPricePerUnit`
- `wholesaleTiers[]`
- `variants[]` (**required**)
- `stockInUnits`, `lowStockAlert`, `minWholesaleQty`, `minBulkQty`
- `supplierId`, `supplier`

`wholesaleTiers[]` fields:

- `minQty`, `pricePerUnit`

Wholesale `variants[]` now stores business-specific fields:

- `variantId`, `sku`, `barcode`
- `unit`, `bulkUnit`, `piecesPerBulk`
- `costPricePerUnit`, `retailPricePerUnit`
- `stockInUnits`, `minWholesaleQty`, `minBulkQty`

Methods:

- `priceForQty(qty)` returns tier price or retail price
- `bulkToUnits(bulkQty)` converts bulk quantity to units

Indexes:

- Unique `{ shop, sku }`
- Unique `{ shop, productId }`

---

## 4.10 `RawMaterial`

Purpose: ingredient stock used by recipes.

Fields:

- `shop`, `name`, `category`
- `unit` (`kg | gram | liter | ml | piece`)
- `costPerUnit`, `stockQuantity`
- `supplierId`, `supplier`
- `reorderLevel`

Index:

- Unique `{ shop, name }`

---

## 4.11 `Transaction`

Purpose: sales history.

Top-level fields:

- `shop`, `soldBy`
- `items[]`
- `totalAmount`, `totalProfit`, `totalDiscount`
- `paymentMethod`, `notes`, `date`

`items[]` (sale item) fields:

- `itemId` + `itemType` (dynamic reference)
- `quantity`
- `costPriceAtSale`, `sellingPriceAtSale`
- `discount`, `profit`
- optional variant details: `variantSku`, `variantSize`, `variantColor`

Indexes for reporting:

- `{ shop, date }`
- `{ soldBy, date }`
- `{ shop, soldBy, date }`

---

## 4.12 `Expense`

Purpose: non-sales expenses.

Fields:

- `shop`
- `description`, `category`, `amount`
- `paymentMethod`, `paymentDate`
- `relatedItem`, `attachmentUrl`, `notes`
- `recordedBy`, `isActive`

Indexes:

- `{ shop, paymentDate }`
- `{ shop, category }`
- `{ shop, isActive }`

---

## 4.13 `ActivityLog`

Purpose: track user activity/time by module.

Fields:

- `user`, `shop`
- `module` (products/analytics/transactions/...)
- `action`
- `durationSeconds`
- `timestamp`

Indexes:

- `{ shop, user, timestamp }`
- `{ user, module }`

---

## 4.14 `BusinessTypeTemplate`

Purpose: custom template fields per business type.

Fields:

- `shop`, `businessType`
- `coreFields[]` (immutable list of fixed system fields)
- `templateFields[]` (custom extra fields)
- `description`, `isActive`, `createdBy`

Template field supports:

- label, type, required/enabled
- options (for select)
- placeholder
- displayOrder
- section grouping

Index:

- Unique `{ shop, businessType }`

---

## 5) How Save Flow Usually Works

When a product-like item is saved:

1. API identifies shop’s `businessType`
2. Chooses correct model (`Product`, `Clothing`, `RecipeProduct`, `WholesaleProduct`)
3. Validates required fields
4. Validates at least 1 variant
5. Normalizes payload and variants by business type
6. Saves document
7. Returns saved document to frontend

---

## 6) Important Design Notes

- Variants are now required for all business types
- Clothing model remains clothing-specific (size/color logic)
- Non-clothing business types use variant fields relevant to their own domain
- Some top-level price/stock fields are still stored for compatibility/reporting, often derived from variants
- Shop-level isolation is strong because almost every record is keyed by `shop`

---

## 7) Example: What a Stored Document Looks Like (Simple)

### Product (general)

```json
{
  "shop": "...",
  "productId": "P-100",
  "name": "Shampoo",
  "category": "Personal Care",
  "brand": "ABC",
  "sku": "SH-100",
  "costPrice": 120,
  "sellingPrice": 160,
  "stockQuantity": 55,
  "variants": [
    {
      "variantId": "P-100-VAR1",
      "sku": "SH-100-250ML",
      "costPrice": 120,
      "sellingPrice": 160,
      "stockQuantity": 55
    }
  ]
}
```

### Wholesale

```json
{
  "shop": "...",
  "productId": "W-200",
  "name": "Rice Bag",
  "sku": "RICE-25KG",
  "costPricePerUnit": 2800,
  "retailPricePerUnit": 3200,
  "stockInUnits": 100,
  "variants": [
    {
      "variantId": "W-200-VAR1",
      "sku": "RICE-25KG-A",
      "costPricePerUnit": 2800,
      "retailPricePerUnit": 3200,
      "stockInUnits": 100
    }
  ]
}
```

---

## 8) If You Want to Improve Further

Easy next improvements you can add later:

- Add a schema diagram (ER-style) in markdown
- Add migration notes whenever model structure changes
- Add data validation docs per API endpoint
- Add sample payloads for each business type (create/update)

---

## 9) File Map (Quick Reference)

- DB connect: `backend/config/database.js`
- Server startup: `backend/server.js`
- Models: `backend/models/*.js`
- Main business logic mapping: `backend/controllers/productController.js`

---

If you keep this file updated after every schema change, onboarding new developers becomes much easier.
