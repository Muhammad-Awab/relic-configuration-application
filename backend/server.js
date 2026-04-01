require('newrelic');
require('dotenv').config();
require('express-async-errors');
const express = require('express');
const path = require('path');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/database');
const scheduleAutoSave = require('./utils/autoSave');
const seedSuperadmin = require('./utils/seedSuperadmin');
const errorHandler = require('./middleware/errorHandler');
const { globalLimiter, authLimiter } = require('./middleware/rateLimiter');

// Initialize app
const app = express();

// ==================== MIDDLEWARE SETUP ====================

// Security middleware
app.use(helmet());

// Logging middleware (use 'combined' in production for detailed logs)
const logLevel = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(logLevel));

// Request parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware - compress responses > 1KB
app.use(compression({ threshold: 1024 }));

// CORS configuration
const getAllowedOrigins = () => {
  const defaultOrigins = ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'];
  
  if (process.env.CORS_ORIGIN) {
    // Split comma-separated origins and trim whitespace
    const envOrigins = process.env.CORS_ORIGIN.split(',').map(origin => origin.trim());
    return [...defaultOrigins, ...envOrigins];
  }
  
  return defaultOrigins;
};

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = getAllowedOrigins();
    
    // Allow requests with no origin (like mobile apps, Postman, or same-origin)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log(`CORS blocked origin: ${origin}`);
      console.log(`Allowed origins: ${allowedOrigins.join(', ')}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
};
app.use(cors(corsOptions));

// Handle preflight requests explicitly
app.options('*', cors(corsOptions));

// Serve QR code images
app.use('/qrcodes', express.static(path.join(__dirname, 'qrcodes')));

// Global rate limiter (applied to all routes)
if (process.env.NODE_ENV === 'production') {
  app.use(globalLimiter);
}

// ==================== DATABASE CONNECTION ====================

const isServerless = Boolean(process.env.VERCEL);
let isDBConnected = false;
let dbInitPromise = null;

const scheduleDbRetry = (attempt) => {
  const delayMs = Math.min(30000, 2000 * attempt);
  console.warn(`[SERVER] DB retry in ${delayMs}ms (attempt ${attempt})`);
  setTimeout(() => {
    dbInitPromise = initializeDB(attempt + 1);
  }, delayMs);
};

const initializeDB = async (attempt = 1) => {
  try {
    await connectDB();
    isDBConnected = true;
    seedSuperadmin();
    scheduleAutoSave();
    console.log('[SERVER] Database connection initialized');
  } catch (error) {
    isDBConnected = false;
    console.error('[SERVER] Database initialization error:', error.message);
    if (isServerless) {
      throw error;
    }
    scheduleDbRetry(attempt);
  }
};

const ensureDBConnection = async (req, res, next) => {
  try {
    if (!dbInitPromise) {
      dbInitPromise = initializeDB();
    }
    await dbInitPromise;
    return next();
  } catch (error) {
    return next(error);
  }
};

// Ensure DB connection in serverless environments before handling routes
if (isServerless) {
  app.use(ensureDBConnection);
}

// ==================== ROUTES ====================

// Health check endpoint (no rate limit)
app.get('/health', (req, res) => {
  res.status(200).json({
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    dbConnected: isDBConnected
  });
});

// Root endpoint for testing
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Advance Inventory System API',
    version: '1.0.0',
    status: 'active',
    routes: {
      health: '/health',
      auth: '/api/auth/*',
      products: '/api/products/*',
      admin: '/api/admin/*',
      shopkeeper: '/api/shopkeeper/*',
      analytics: '/api/analytics/*',
      transactions: '/api/transactions/*',
      expenses: '/api/expenses/*'
    },
    note: 'All API routes are prefixed with /api'
  });
});

// Auth routes redirect helper (for debugging)
app.all('/auth/*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: 'Authentication routes are at /api/auth/* (note the /api prefix)',
    yourRequest: req.originalUrl,
    correctUrl: `/api${req.originalUrl}`,
    hint: 'Make sure your frontend REACT_APP_API_URL includes /api at the end'
  });
});

// API Routes with rate limiting
app.use('/api/auth', authLimiter, require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/superadmin', require('./routes/superadminRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/shopkeeper', require('./routes/shopkeeperRoutes'));
app.use('/api/templates', require('./routes/businessTypeTemplateRoutes'));
app.use("/test" , (req , res) => {
  res.status(200).json({
    message: "Welcome to the Advance Inventory System API",
    version: "1.0.0"
  });
});

// ==================== 404 HANDLER ====================

app.use((req, res) => {
  res.status(404).json({
    message: `Route ${req.originalUrl} not found`,
    method: req.method
  });
});

// ==================== ERROR HANDLING MIDDLEWARE ====================

app.use(errorHandler);

// ==================== SERVER STARTUP ====================

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

let server = null;

if (!isServerless) {
  server = app.listen(PORT, async () => {
    await initializeDB();
    console.log(`[SERVER] Running in ${NODE_ENV} mode on port ${PORT}`);
  });
} else {
  console.log('[SERVER] Running in serverless mode');
}

// ==================== GRACEFUL SHUTDOWN ====================

const gracefulShutdown = async (signal) => {
  console.log(`\n[SERVER] ${signal} received, shutting down gracefully...`);
  
  if (!server) {
    process.exit(0);
  }

  server.close(async () => {
    console.log('[SERVER] HTTP server closed');
    
    // Close database connection
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('[SERVER] Database connection closed');
    }
    
    process.exit(0);
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    console.error('[SERVER] Forced shutdown after 30 seconds');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[FATAL] Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL] Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

module.exports = app;
