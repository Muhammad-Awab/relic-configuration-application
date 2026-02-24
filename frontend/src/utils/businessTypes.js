/* Business Type Configuration */

export const BUSINESS_TYPES = {
  PRODUCT: 'product',
  CLOTHING: 'clothing',
  RECIPE: 'recipe',
  WHOLESALE: 'wholesale'
};

export const BUSINESS_TYPE_LABELS = {
  product: 'Product-Based',
  clothing: 'Clothing (Variant-Based)',
  recipe: 'Recipe-Based (Bakery/Restaurant)',
  wholesale: 'Wholesale'
};

export const BUSINESS_TYPE_DESCRIPTIONS = {
  product: 'General store, pharmacy, packaged goods',
  clothing: 'Clothing with size/color variants',
  recipe: 'Bakery/restaurant with ingredients-based costing',
  wholesale: 'Bulk/box selling with tier pricing'
};

export const FEATURE_FLAGS = {
  products: 'products',
  ingredients: 'ingredients',
  recipes: 'recipes',
  services: 'services',
  wholesale: 'wholesale',
  qrScanning: 'qrScanning',
  manualEntry: 'manualEntry',
  analytics: 'analytics',
  autoSave: 'autoSave',
  expenseTracking: 'expenseTracking'
};

/* Feature availability per business type */
export const FEATURES_BY_BUSINESS_TYPE = {
  product: {
    products: true,
    ingredients: false,
    recipes: false,
    services: false,
    wholesale: false
  },
  clothing: {
    products: true,
    ingredients: false,
    recipes: false,
    services: false,
    wholesale: false
  },
  recipe: {
    products: true,
    ingredients: true,
    recipes: true,
    services: false,
    wholesale: false
  },
  wholesale: {
    products: true,
    ingredients: false,
    recipes: false,
    services: false,
    wholesale: true
  }
};

/* Module visibility helper */
export const getFeatureConfig = (businessType) => {
  return FEATURES_BY_BUSINESS_TYPE[businessType] || FEATURES_BY_BUSINESS_TYPE.product;
};

/* Get display items for business type */
export const getAvailableModules = (businessType) => {
  const features = getFeatureConfig(businessType);
  const modules = [];

  if (features.products) modules.push({ key: 'products', label: 'Products', icon: '📦' });
  if (features.ingredients) modules.push({ key: 'ingredients', label: 'Ingredients', icon: '🥘' });
  if (features.recipes) modules.push({ key: 'recipes', label: 'Recipes', icon: '📋' });
  if (features.services) modules.push({ key: 'services', label: 'Services', icon: '✨' });
  if (features.wholesale) modules.push({ key: 'wholesale', label: 'Wholesale', icon: '📦' });
  
  return modules;
};
