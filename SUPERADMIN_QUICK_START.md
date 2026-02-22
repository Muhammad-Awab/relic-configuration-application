# SuperAdmin Quick Start Guide

## Overview

The SuperAdmin Dashboard allows you to manage shops and users. Shops are now created with a specific **business type** that automatically determines which features are available.

---

## Dashboard Tabs

### 1. **Manage Shops** Tab
View and manage all shops in the system.

**Actions:**
- **Create New Shop** - Button to add a new shop
- **⚙️ Business Type** - Change existing shop's business type
- **🔧 Features** - Fine-tune which features are enabled
- **Activate/Deactivate Subscription** - Control shop access
- **Deactivate Shop** - Remove a shop from the system

### 2. **Manage Users** Tab
View all users in the system and manage their status.

**Actions:**
- **Activate** - Reactivate a deactivated user
- **Deactivate** - Disable a user account

---

## Creating a Shop

### Step 1: Click "Create New Shop"
The form will expand with all necessary fields.

### Step 2: Select Business Type (REQUIRED - At Top)

Choose one of 5 business types:

#### 🛍️ **Product-Based**
For stores that sell ready-made products.
- **Examples**: General Store, Pharmacy, Clothing Shop, Electronics Store
- **Features Enabled**: Products, QR Scanning, Analytics
- **Best For**: Retail businesses with inventory management needs

#### 🍔 **Recipe-Based**
For businesses that manufacture products from raw materials.
- **Examples**: Restaurant, Bakery, Food Manufacturing, Juice Bar
- **Features Enabled**: Products, Ingredients, Recipes, Manufacturing
- **Best For**: Businesses that buy raw materials and create final products

#### ✂️ **Service-Based**
For service providers without physical products.
- **Examples**: Barber Shop, Salon, Repair Shop, Laundry
- **Features Enabled**: Services, Staff Management, Duration Pricing
- **Best For**: Time-based or task-based service businesses

#### 🔧 **Hybrid**
For businesses that offer both products AND services.
- **Examples**: Mobile Repair with Parts, Salon with Product Sales, Store with Services
- **Features Enabled**: Products, Services, Ingredients, Recipes
- **Best For**: Businesses with diverse revenue streams

#### 📦 **Wholesale**
For bulk distributors and warehouse operations.
- **Examples**: Wholesale Distributor, Warehouse, Bulk Seller
- **Features Enabled**: Products, Bulk Box Pricing, Wholesale Management
- **Best For**: Businesses selling in bulk quantities

### Step 3: Fill Shop Details
- **Shop Name** - The display name of the shop
- **Description** - What the shop does (optional)

### Step 4: Fill Location Information
- **Address** - Street address
- **City** - City name
- **State** - State/Province
- **Zip Code** - Postal code

### Step 5: Fill Owner Details
- **Owner Name** - Full name of the shop owner
- **Email** - Email address (used for login)
- **Password** - At least 6 characters

### Step 6: Click "✅ Create Shop with Business Type"
The shop will be created with:
- ✅ User account for the owner
- ✅ Shop with selected business type
- ✅ Automatically enabled features based on business type

Owner can now login with their email and password.

---

## Managing Existing Shops

### View Shop Information
Each shop card displays:
- **Shop Name** - Display name
- **Business Type Badge** - Current business type (e.g., "📊 PRODUCT")
- **Description** - What the shop does
- **Owner** - Owner name
- **Location** - City
- **Status** - Active/Inactive
- **Subscription** - Plan and status
- **Features** - Which modules are enabled with icons:
  - 📦 Products
  - 🥘 Ingredients
  - 📋 Recipes
  - ✨ Services
  - 💰 Expenses

### Change Business Type (New!)

1. **Click the "⚙️ Business Type" button** on any shop card
2. **A modal will open** showing:
   - Current business type (highlighted)
   - All 5 business types with descriptions
   - What will happen when changed

3. **Select a new business type**
   - Radio buttons let you choose
   - descriptions help you decide

4. **Review and confirm**
   - A dialog asks you to confirm the change
   - It warns that features will be updated

5. **Changes apply immediately**
   - Shop card updates with new business type
   - Features update automatically
   - Shop owner's dashboard reflects changes

### Fine-Tune Features (Advanced)

If you want to enable/disable specific features beyond what the business type provides:

1. **Click the "🔧 Features" button** on any shop card
2. **Toggle individual features**:
   - QR Scanning
   - Manual Entry
   - Analytics
   - Auto Save
3. **Changes apply immediately**

---

## Managing Subscriptions

### Activate Subscription
1. Click **"Activate Subscription"** button
2. Shop will have access to features (currently basic plan)
3. Note: All shops need active subscription to operate

### Deactivate Subscription
1. Click **"Deactivate Subscription"** button
2. Confirm you want to disable the shop
3. Shop will no longer be able to operate until reactivated

---

## Managing Users

Switch to the **"Manage Users"** tab to see all users.

**User Information Shown:**
- Name
- Email
- Role (superadmin, shopkeeper, admin)
- Shop (if assigned)
- Status (Active/Inactive)

### Activate User
Click **"Activate"** to reactivate a deactivated user account.

### Deactivate User
Click **"Deactivate"** to disable a user account.
- User cannot login
- Can be reactivated later

---

## Best Practices

1. **Select Correct Business Type First**
   - Once created, you can change it later
   - But it's better to choose right at creation
   - Changing might require shopkeeper to re-setup features

2. **Activate Subscription Immediately**
   - Shops need active subscription to operate
   - Do this right after creating a shop

3. **Set Location Details**
   - Helps organize shops by geography
   - Useful for reporting and analytics

4. **Inform Shopkeepers**
   - Share the owner email and password
   - Let them know their business type
   - They can view enabled features in their dashboard

5. **Monitor Shop Status**
   - Keep inactive shops in mind
   - Archive very old inactive shops

---

## Common Tasks

### I need to change a shop type from Product to Hybrid
1. Find the shop in the Manage Shops list
2. Click "⚙️ Business Type" button
3. Select "🔧 Hybrid" from options
4. Confirm when prompted
5. Shop now has products, services, ingredients, and recipes enabled

### I need to add a feature not normally available for this business type
1. Click "🔧 Features" button on the shop
2. Toggle the feature on
3. Feature is now available (overrides business type defaults)

### I need to deactivate a shop
1. Click "Deactivate Shop" button
2. Shop becomes inactive
3. Services stop (if subscription deactivated) or continue (if subscription active)

### I need to reactivate a closed shop
1. Click "Activate Subscription" on the shop
2. Shop is now active and ready to use

### A shopkeeper needs login credentials
1. Look at the shop in the Manage Shops list
2. Email shown is their login email
3. Original password was set during creation (if you don't have it, create new shop)

---

## Troubleshooting

### "Email already exists" when creating shop
- The email is already in use by another user
- Use a different email address
- Or deactivate the old user first

### Shop not appearing in list after creation
- Page may need refresh (press F5)
- Check if the subscription is activated
- Inactive shops may not show up

### Can't change business type
- Shop might be missing an ID
- Try refreshing the page
- Check browser console for errors

### Features not updating when I change business type
- Wait a moment for the change to process
- Refresh the page to confirm the update
- Check the shop card - features should now show new icons

### User can't login
- Verify the email and password are correct
- Check that the user is marked as "Active"
- Check that the shop has active subscription
- User might need to wait a few moments after creation

---

## Key Features by Business Type

### 🛍️ Product-Based Shops
- Sell ready-made products
- Track inventory by quantity
- Perfect for retail stores
- Simple and straightforward

### 🍔 Recipe-Based Shops
- Buy raw ingredients
- Create finished products using recipes
- Track ingredient costs
- Calculate product costs automatically
- Best for manufacturing/food businesses

### ✂️ Service-Based Shops
- Provide time-based or task-based services
- Set pricing by service variant
- Assign staff to services
- Track service duration
- No physical inventory needed

### 🔧 Hybrid Shops
- Sell products AND provide services
- Combine inventory with services
- Full featured system
- For complex businesses with multiple revenue streams

### 📦 Wholesale Shops
- Sell in bulk quantities
- Box/bulk pricing support
- Cater to other businesses
- High volume, lower margin model

---

## Getting More Help

For detailed technical information, see:
- **BUSINESS_TYPES_DOCUMENTATION.md** - Complete API reference
- **IMPLEMENTATION_GUIDE.md** - Code examples and examples
- **REFACTORING_SUMMARY.md** - Architecture overview
- **BUSINESS_TYPE_MANAGEMENT_UPDATE.md** - Technical implementation details

