require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const scheduleAutoSave = require('./utils/autoSave');
const seedSuperadmin = require('./utils/seedSuperadmin');

// Initialize app
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Connect to database
connectDB();

// Seed superadmin on startup
seedSuperadmin();

// Initialize auto-save scheduler
scheduleAutoSave();

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/items', require('./routes/itemRoutes'));
app.use('/api/ingredients', require('./routes/ingredientRoutes'));
app.use('/api/recipes', require('./routes/recipeRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/superadmin', require('./routes/superadminRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/shopkeeper', require('./routes/shopkeeperRoutes'));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
