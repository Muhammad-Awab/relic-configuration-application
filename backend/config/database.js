const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURL =
      process.env.MONGO_URI ||
      process.env.MONGO_URL ||
      'mongodb://localhost:27017/inventory-management';
    
    // Connection options for production optimization
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: parseInt(process.env.MONGO_POOL_SIZE) || 20,
      minPoolSize: parseInt(process.env.MONGO_POOL_SIZE) / 2 || 10,
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      retryReads: true,
      w: 'majority',
      journal: true
    };

    // Remove w and journal options for single-node local development
    if (process.env.NODE_ENV !== 'production') {
      delete options.w;
      delete options.journal;
    }
    
    await mongoose.connect(mongoURL, options);
    
    // Connection event listeners for monitoring
    mongoose.connection.on('connected', () => {
      console.log('[DB] MongoDB Connected Successfully');
    });

    mongoose.connection.on('error', (err) => {
      console.error('[DB] MongoDB Connection Error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB Disconnected');
    });

    // Handle process termination
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('[DB] MongoDB Connection Closed');
      process.exit(0);
    });

    return mongoose.connection;
  } catch (error) {
    console.error('[DB] MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
