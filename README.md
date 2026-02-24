# 🏪 Simple Inventory Management System
**Multi-Business Type System for Pakistani Markets**

---

## 📋 What is This?

A clean, easy-to-use inventory system for **Pakistani small businesses**. Works for 6 different types of businesses.

**Interface:** Urdu + English

---

## 🎯 6 Business Types:

1. **🏪 دکان** - Retail stores, pharmacies
2. **🥘 بیکری** - Restaurants, bakeries (with recipe support)
3. **✂️ سیلون** - Salons, repair services
4. **📦 تھوک** - Wholesale, distributors
5. **🚗 کرائہ** - Rental services
6. **🔧 Hybrid** - Product + Service mix

---

## ✨ Features

- ✅ Add products with **automatic profit calculation**
- ✅ Track inventory & get low stock alerts
- ✅ Sales transactions
- ✅ Expense tracking
- ✅ Analytics (profit, top products)
- ✅ QR code support
- ✅ Recipe/ingredient tracking
- ✅ Multi-user (Superadmin → Admin → Shopkeeper)

---

## 🚀 Installation

### Requirements:
- Node.js (v14+)
- MongoDB

### Backend:
```bash
cd backend
npm install
```

Create `.env` file:
```
MONGO_URI=your_mongodb_url
JWT_SECRET=your_secret
PORT=5000
```

```bash
npm start
```

### Frontend:
```bash
cd frontend
npm install
npm start
```

Opens at: `http://localhost:3000`

---

## 👥 Users

### Superadmin
- Create shops & admins
- **Login:** `superadmin@system.com` / `superadmin123`

### Admin (Shop Owner)
- Manage shop
- Setup fields
- Add shopkeepers
- Full analytics

### Shopkeeper
- Add products
- Process sales
- Check stock

---

## 📱 Quick Start

### Admin - First Time:
1. Login as Admin
2. Click "🇵🇰 Setup Fields"
3. Select business type
4. Click "فیلڈز شامل کریں"
5. Done!

### Shopkeeper - Add Product:
1. Go to "Products"
2. Click "Add Product"
3. Fill: Name, Category, Purchase Price, Selling Price, Stock
4. Save (profit auto-calculated!)

---

## 🇵🇰 Examples

### Retail Shop:
```
Name: Nokia Headphones
Category: Electronics
Purchase: 500 Rs
Selling: 1500 Rs
Stock: 20
→ Profit: 1000 Rs per piece
```

### Bakery:
```
Name: Shawarma
Ingredients:
  - Meat (60 Rs)
  - Paratha (15 Rs)
  - Sauce (20 Rs)
Cost: 95 Rs
Selling: 250 Rs
→ Profit: 155 Rs
```

### Salon:
```
Service: Haircut
Price: 300 Rs
Duration: 30 min
→ Earning: 300 Rs
```

---

## 📦 Structure

```
backend/
  ├── models/          (User, Shop, Product, Transaction, Expense)
  ├── routes/          (API endpoints)
  └── controllers/     (Business logic)

frontend/
  ├── components/
  │   ├── Auth.jsx
  │   ├── AdminDashboard.jsx
  │   ├── ShopkeeperDashboard.jsx
  │   ├── ProductManagement.jsx
  │   ├── PakistanFieldSetup.jsx
  │   └── Analytics.jsx
  └── utils/
      └── pakistaniFieldConfig.js
```

---

## 📊 Reports

- Daily/Weekly/Monthly profit
- Low stock alerts
- Top selling products
- Expense tracking
- Inventory value

---

## 🐛 Troubleshooting

**Backend won't start?**
- Check MongoDB is running
- Verify `.env` file

**Fields not showing?**
- Admin must setup fields first via "🇵🇰 Setup Fields"

**Can't login?**
- Superadmin: `superadmin@system.com` / `superadmin123`

---

## 🔒 Security

- Password encryption
- JWT authentication
- Role-based access
- Shop data isolation

---

## 🇵🇰 Built for Pakistan

Simple, bilingual, practical - designed for Pakistani small businesses.

**Made with ❤️ for Pakistani Entrepreneurs**

---

**Status:** Ready to Use ✅  
**Date:** February 2026
