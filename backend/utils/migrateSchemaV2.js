/**
 * Migration Script for Schema Update v2.0
 * Run this script to update existing products with new required fields
 */

const mongoose = require('mongoose');
const Product = require('../models/Product');
const Clothing = require('../models/Clothing');
const RecipeProduct = require('../models/RecipeProduct');
const WholesaleProduct = require('../models/WholesaleProduct');

const migrateProducts = async () => {
  console.log('Starting migration...');

  try {
    // Migrate Product-based products
    console.log('\n1. Migrating Product-based products...');
    const products = await Product.find({ productId: { $exists: false } });
    console.log(`Found ${products.length} products to migrate`);
    
    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      product.productId = `PROD-${String(i + 1).padStart(4, '0')}`;
      await product.save({ validateBeforeSave: false });
      console.log(`  ✓ Migrated: ${product.name} → ${product.productId}`);
    }

    // Migrate Clothing products
    console.log('\n2. Migrating Clothing products...');
    const clothing = await Clothing.find({ $or: [
      { productId: { $exists: false } },
      { 'variants.variantId': { $exists: false } },
      { 'variants.colors': { $exists: false } }
    ]});
    console.log(`Found ${clothing.length} clothing products to migrate`);
    
    for (let i = 0; i < clothing.length; i++) {
      const item = clothing[i];
      
      // Add productId if missing
      if (!item.productId) {
        item.productId = `CLOTH-${String(i + 1).padStart(4, '0')}`;
      }
      
      // Update variants
      if (item.variants && item.variants.length > 0) {
        item.variants = item.variants.map((variant, idx) => {
          const updated = { ...variant.toObject() };
          
          // Add variantId if missing
          if (!updated.variantId) {
            updated.variantId = `${item.productId}-VAR${idx + 1}`;
          }
          
          // Migrate color to colors array
          if (!Array.isArray(updated.colors)) {
            if (updated.color) {
              updated.colors = [updated.color];
              delete updated.color;
            } else {
              updated.colors = [];
            }
          }
          
          return updated;
        });
      } else {
        // If no variants exist, create a default one
        console.log(`  ⚠️  ${item.name} has no variants, creating default variant...`);
        item.variants = [{
          variantId: `${item.productId}-VAR1`,
          size: 'Default',
          colors: ['Default'],
          sku: `${item.productId}-SKU1`,
          barcode: null,
          costPrice: 0,
          sellingPrice: 0,
          stockQuantity: 0,
          images: []
        }];
      }
      
      // Calculate totalStockQuantity
      item.totalStockQuantity = item.variants.reduce((sum, v) => sum + (v.stockQuantity || 0), 0);
      
      await item.save({ validateBeforeSave: false });
      console.log(`  ✓ Migrated: ${item.name} → ${item.productId} (${item.variants.length} variants)`);
    }

    // Migrate RecipeProduct
    console.log('\n3. Migrating Recipe products...');
    const recipes = await RecipeProduct.find({ productId: { $exists: false } });
    console.log(`Found ${recipes.length} recipe products to migrate`);
    
    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i];
      recipe.productId = `RECIPE-${String(i + 1).padStart(4, '0')}`;
      await recipe.save({ validateBeforeSave: false });
      console.log(`  ✓ Migrated: ${recipe.name} → ${recipe.productId}`);
    }

    // Migrate WholesaleProduct
    console.log('\n4. Migrating Wholesale products...');
    const wholesale = await WholesaleProduct.find({ productId: { $exists: false } });
    console.log(`Found ${wholesale.length} wholesale products to migrate`);
    
    for (let i = 0; i < wholesale.length; i++) {
      const item = wholesale[i];
      item.productId = `BULK-${String(i + 1).padStart(4, '0')}`;
      await item.save({ validateBeforeSave: false });
      console.log(`  ✓ Migrated: ${item.name} → ${item.productId}`);
    }

    console.log('\n✅ Migration completed successfully!');
    console.log('\nSummary:');
    console.log(`  - Products: ${products.length}`);
    console.log(`  - Clothing: ${clothing.length}`);
    console.log(`  - Recipes: ${recipes.length}`);
    console.log(`  - Wholesale: ${wholesale.length}`);
    console.log(`  - Total: ${products.length + clothing.length + recipes.length + wholesale.length}`);

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error(error.stack);
    throw error;
  }
};

// Run migration if this script is executed directly
if (require.main === module) {
  const dbConfig = require('../config/database');
  
  mongoose.connect(dbConfig.uri, dbConfig.options)
    .then(() => {
      console.log('Connected to MongoDB');
      return migrateProducts();
    })
    .then(() => {
      console.log('\nClosing database connection...');
      return mongoose.connection.close();
    })
    .then(() => {
      console.log('Migration completed. Database connection closed.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration error:', error);
      process.exit(1);
    });
}

module.exports = { migrateProducts };
