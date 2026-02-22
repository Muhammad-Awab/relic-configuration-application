# Testing & Demonstration Guide

## System Ready for Testing

You now have a complete Inventory Management System ready to test. Follow this guide to explore all features.

---

## Pre-Test Requirements

- ✅ Node.js installed
- ✅ MongoDB running locally
- ✅ Both backend and frontend servers started
- ✅ Browser: Chrome, Firefox, Edge, or Safari

---

## Test Scenario 1: User Registration & Login

### Test: Create New User (Admin)
```
1. Go to http://localhost:3000
2. Click "Register"
3. Fill form:
   - Name: John Admin
   - Email: admin@myshop.com
   - Password: password123123
   - Role: admin
4. Click Register
✓ User created & logged in
✓ Redirected to Admin Dashboard
```

### Test: Login with Existing Credentials
```
1. Click Logout
2. Login page appears
3. Fill form:
   - Email: admin@myshop.com
   - Password: password123123
4. Click Login
✓ Logged in successfully
✓ Dashboard displays
```

---

## Test Scenario 2: Product Management

### Test: Add New Product
```
Location: Admin Dashboard → Products Tab

1. Click "Add Product"
2. Fill Basic Info:
   - Product Name: Wireless Mouse
   - Category: Electronics
   - Description: Ergonomic wireless mouse
   - Quantity: 100
   - Quantity Per Box: 10
   - Reorder Level: 20
3. Enter Barcode: 1234567890
4. Add Version:
   - Version Number: v1.0
   - Manufacturer: Logitech
   - Purchase Price: 15.00
   - Selling Price: 29.99
   - Cost Per Unit: 18.00
5. Click "Save Product"

✓ Product appears in table
✓ Quantity shows 100
✓ Barcode saved
```

### Test: Add Second Product Version
```
Location: Products Table

1. Find "Wireless Mouse" product
2. Click Edit (or Add Version)
3. Add new version:
   - Version Number: v2.0
   - Manufacturer: Razer
   - Purchase Price: 20.00
   - Selling Price: 39.99
   - Cost Per Unit: 25.00
4. Save

✓ Product now has 2 versions
✓ Both can be used for different suppliers
```

### Test: Add Multiple Products
```
Repeat with:
- Product 2: USB Keyboard (Category: Electronics)
- Product 3: Monitor Stand (Category: Accessories)
- Product 4: HDMI Cable (Category: Cables)

✓ Products populate in list
```

---

## Test Scenario 3: QR Code Scanning & Sales

### Test: Register as Shopkeeper
```
1. Logout from admin account
2. Go to Register
3. Create Shopkeeper account:
   - Name: Sarah Store
   - Email: shopkeeper@myshop.com
   - Password: password123
   - Role: shopkeeper
4. Register

✓ Logged in as shopkeeper
✓ Point of Sale dashboard shows
```

### Test: QR Scan & Sale
```
Location: Shopkeeper Dashboard → Point of Sale

Option A - Manual Search:
1. Click "Point of Sale" tab
2. In manual search, type: "Wireless Mouse"
3. Click Search
4. Product appears with details:
   - Name: Wireless Mouse
   - Available Qty: 100
   - Price: $29.99
5. Enter Quantity: 5
6. Enter Discount: 0
7. Click "Complete Sale"

✓ Sale recorded
✓ Profit shown: $59.95 (5 × $11.99)
✓ Inventory updated: 95 remaining
✓ Transaction appears in history

Option B - Camera Scan:
1. Click "Start Camera"
2. A QR or barcode would be scanned (or enter manually)
3. Enter quantity and complete sale
```

### Test: Multiple Sales
```
Repeat 3-4 more sales:
- Sell 2 USB Keyboards
- Sell 10 HDMI Cables
- Sell 1 Monitor Stand

Check:
✓ Each sale updates stats
✓ Today's totals increase
✓ Transactions list updates
✓ Profit calculated for each
```

---

## Test Scenario 4: Analytics & Reports

### Test: View Analytics
```
Location: Admin Dashboard → Analytics Tab

Check visible:
1. Profit Cards:
   - Today's Profit: Should show sum of all sales profit
   - Monthly Profit: Current month total
   - Total Profit: All-time profit

2. Charts:
   - Sales Trends (30-day): Shows daily sales/profit graph
   - Top Products: Bar chart of best sellers

3. Category Sales:
   - Card for each category showing product count

4. Low Stock Alerts:
   - Shows products at/below reorder level
   
✓ All data is real-time
✓ Charts are interactive
✓ Numbers match transactions
```

### Test: Profit Calculations
```
Verify:
- Each sale → Profit = (Selling Price - Cost Per Unit) × Qty
- Example: Mouse (Qty: 5)
  - Selling Price: $29.99
  - Cost Per Unit: $18.00
  - Profit per unit: $11.99
  - Total: $59.95 ✓

- Check monthly profit matches sum of daily sales
- Check total profit includes all transactions
```

---

## Test Scenario 5: Low Stock Alerts

### Test: Trigger Low Stock Alert
```
Location: Admin Dashboard → Analytics

1. From Products table, update reorder level
2. Sell enough products to reach reorder level
3. Product appears in Low Stock Alerts section

Example:
- Product: HDMI Cable, Reorder Level: 20
- Current Stock: 15 (sold 10)
- Alert appears in yellow box ⚠️

Check:
✓ Product name shows
✓ Current stock: 15
✓ Reorder level: 20
✓ Easy visibility for admin
```

---

## Test Scenario 6: Auto-Backup System

### Test: Check Backup Files
```
Location: /backend/backups/

Check file structure:
- File exists: backup_YYYY-MM-DD_TIMESTAMP.json
- Contains:
  {
    "timestamp": "...",
    "transactions": [...],
    "products": [...],
    "summary": {
      "totalTransactions": 5,
      "totalProducts": 4,
      "totalQuantity": 185,
      "totalSales": 1573.65,
      "totalProfit": 392.35
    }
  }

Note: Automatic backup runs daily at 12:00 PM
You can manually trigger for testing in utils/autoSave.js
```

---

## Test Scenario 7: Role-Based Access Control

### Test: Access Restrictions
```
Shopkeeper Can:
✓ Access: http://localhost:3000/shopkeeper
✓ View: Point of Sale, Daily Stats
✓ Action: Scan & sell products

Shopkeeper Cannot:
✗ Access: http://localhost:3000/admin (redirects)
✗ Cannot: Add products, View analytics
✗ Cannot: Access superadmin panel

Admin Can:
✓ Access: http://localhost:3000/admin
✓ Manage: Products, View analytics
✓ View: All reports and statistics

Admin Cannot:
✗ Cannot: Create new shops
✗ Cannot: Manage users across shops
✗ Cannot: Access superadmin panel
```

---

## Test Scenario 8: Payment Methods

### Test: Different Payment Methods
```
During sale, change payment method:

1. Default: Cash
2. Test Card: Select "card" in sale form
3. Test Check: Select "check"
4. Test Transfer: Select "transfer"

View in Analytics:
- Go to Analytics
- See payment methods breakdown
- All methods tracked separately
```

---

## Test Scenario 9: Mobile Responsiveness

### Test: Mobile View
```
1. Open developer tools (F12)
2. Click device toggle (mobile view)
3. Test on:
   - iPhone (375px width)
   - iPad (768px width)
   - Android phone (360px)

Check:
✓ Forms are readable
✓ Buttons are clickable
✓ Charts responsive
✓ Navigation works
✓ QR scanner accessible
```

---

## Test Scenario 10: Error Handling

### Test: Error Scenarios
```
1. Invalid Login:
   - Wrong password
   - Non-existent email
   ✓ Error message appears

2. Product Quantity:
   - Try selling more than available
   ✓ Error: insufficient inventory

3. Network Error:
   - Stop backend server
   - Try operation
   ✓ Error message shown

4. Required Fields:
   - Try adding product without name
   ✓ Validation error shown
```

---

## Quick Test Checklist

Copy and paste this to track your testing:

```
FEATURE TESTING CHECKLIST
========================

Authentication
[ ] Register new user
[ ] Login with credentials
[ ] Logout functionality
[ ] Token persistence

Product Management
[ ] Add single product
[ ] Add multiple versions
[ ] Edit product details
[ ] Delete product
[ ] Search by name
[ ] Search by barcode

Sales & POS
[ ] Manual product search
[ ] Add product to cart
[ ] Enter quantity
[ ] Apply discount
[ ] Complete sale
[ ] View receipt/summary

Analytics
[ ] View today's profit
[ ] View monthly profit
[ ] View total profit
[ ] Check sales trends chart
[ ] Check top products chart
[ ] View category breakdown
[ ] Check low stock alerts

Data
[ ] Profit calculations correct
[ ] Inventory updates after sale
[ ] Transaction history recorded
[ ] Backup files created

Access Control
[ ] Shopkeeper access restrictions
[ ] Admin access permissions
[ ] Route redirects work
[ ] Role-based features work

Mobile
[ ] Forms responsive
[ ] Charts readable
[ ] Buttons clickable
[ ] QR scanner works

Performance
[ ] Pages load quickly
[ ] Charts render smoothly
[ ] No console errors
[ ] Data updates real-time
```

---

## Expected Test Results

### Sales Test
```
Starting Inventory: 100 Wireless Mice
Sales: 5 units at $29.99
Expected Profit: $59.95 (based on $18 cost)
Expected Remaining: 95 units
Result: ✓ PASS
```

### Analytics Test
```
If 5 sales of $29.99 each:
Total Sales: $149.95
Expected Profit: ~$59.95
Result: ✓ PASS if matches
```

### Backup Test
```
File created at: /backend/backups/
Contains all transactions: ✓
Contains all products: ✓
Summary calculations correct: ✓
Timestamp included: ✓
```

---

## Troubleshooting During Testing

### Products Not Showing
- Check MongoDB is running
- Verify shop ID is set
- Check browser console (F12)

### QR Scanner Not Working
- Check browser camera permissions
- Ensure using HTTPS for production
- Try restarting browser

### Profit Not Calculating
- Verify product has versions
- Check cost per unit is set
- Review transaction formula

### Backups Not Created
- Check /backend/backups/ folder exists
- Verify current time for 12 PM backup
- Check server logs for errors

---

## Sample Test Data

Use these values for consistent testing:

**Product 1: Laptop**
- Category: Electronics
- Barcode: 5901234123457
- Purchase Price: 600
- Selling Price: 1000
- Cost Per Unit: 700

**Product 2: Mouse**
- Category: Accessories
- Barcode: 5901234567890
- Purchase Price: 10
- Selling Price: 25
- Cost Per Unit: 15

**Product 3: Keyboard**
- Category: Peripherals
- Barcode: 5901234234598
- Purchase Price: 30
- Selling Price: 75
- Cost Per Unit: 45

---

## Key Metrics to Watch

During testing, monitor:

1. **Inventory Accuracy**
   - Added: 100 units
   - Sold: 25 units
   - Remaining should be: 75

2. **Profit Calculation**
   - Verify formula: (Price - Cost) × Qty
   - Check against displayed profits

3. **Response Times**
   - Product search: < 500ms
   - Sale completion: < 1s
   - Chart loading: < 2s

4. **Data Consistency**
   - Database matches UI
   - Backups include all data
   - No data loss on refresh

---

## Success Criteria

System is working correctly if:

✅ All CRUD operations work  
✅ Sales are recorded and profit calculated  
✅ Analytics display real-time data  
✅ Role-based access works  
✅ QR scanning functions  
✅ Backups create automatically  
✅ Mobile responsive  
✅ No JavaScript errors  
✅ Fast performance  
✅ Data persists after refresh  

---

## Next Steps After Testing

1. ✅ Verify all features work
2. Configure for production:
   - Change JWT_SECRET
   - Use HTTPS
   - Set proper MongoDB credentials
3. Deploy to server
4. Set up monitoring
5. Regular backups strategy
6. User training

---

**Happy Testing! 🚀**

If any issues arise, check browser console (F12) for error messages and server logs for debugging information.
