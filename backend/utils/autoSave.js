const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const Transaction = require('../models/Transaction');
const Product = require('../models/Product');

// Schedule automatic save at 12:00 PM daily
const scheduleAutoSave = () => {
  // Runs every day at 12:00 PM
  cron.schedule('0 12 * * *', async () => {
    try {
      console.log('Starting automatic daily save...');

      // Get all transactions and products data
      const transactions = await Transaction.find().populate('product shop soldBy');
      const products = await Product.find().populate('shop');

      // Create backup directory if it doesn't exist
      const backupDir = path.join(__dirname, '../backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir);
      }

      // Create backup file with timestamp
      const timestamp = new Date().toISOString().split('T')[0];
      const backupFileName = `backup_${timestamp}_${Date.now()}.json`;
      const backupPath = path.join(backupDir, backupFileName);

      // Prepare data
      const backupData = {
        timestamp: new Date(),
        transactions: transactions,
        products: products,
        summary: {
          totalTransactions: transactions.length,
          totalProducts: products.length,
          totalQuantity: products.reduce((sum, p) => sum + p.quantity, 0),
          totalSales: transactions
            .filter(t => t.type === 'sale')
            .reduce((sum, t) => sum + (t.totalAmount || 0), 0),
          totalProfit: transactions
            .filter(t => t.type === 'sale')
            .reduce((sum, t) => sum + (t.profit || 0), 0)
        }
      };

      // Write to file
      fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));

      console.log(`Backup saved successfully: ${backupPath}`);
    } catch (error) {
      console.error('Error during automatic save:', error);
    }
  });

  console.log('Auto-save scheduler initialized (runs daily at 12:00 PM)');
};

module.exports = scheduleAutoSave;
