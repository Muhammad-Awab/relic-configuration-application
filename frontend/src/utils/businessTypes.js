/* Business Type Configuration */

export const BUSINESS_TYPES = {
  PRODUCT: 'product',           // Ready-made goods selling
  RECIPE: 'recipe',             // Manufacturing/cooking
  SERVICE: 'service',           // Service-based (no inventory)
  HYBRID: 'hybrid',             // Products + Services
  WHOLESALE: 'wholesale'        // Box/bulk selling
};

export const BUSINESS_TYPE_LABELS = {
  product: 'Product-Based',
  recipe: 'Recipe-Based (Manufacturing)',
  service: 'Service-Based',
  hybrid: 'Hybrid (Products + Services)',
  wholesale: 'Wholesale'
};

export const BUSINESS_TYPE_DESCRIPTIONS = {
  product: 'Sell ready-made products (general store, pharmacy, clothing shop)',
  recipe: 'Buy raw materials and create final products (burger shop, bakery, restaurant)',
  service: 'Provide services without physical inventory (barber, salon, repair shop)',
  hybrid: 'Sell products AND provide services (mobile repair, salon with products)',
  wholesale: 'Buy in bulk/boxes and sell as boxes or individual pieces'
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
  recipe: {
    products: true,
    ingredients: true,
    recipes: true,
    services: false,
    wholesale: false
  },
  service: {
    products: false,
    ingredients: false,
    recipes: false,
    services: true,
    wholesale: false
  },
  hybrid: {
    products: true,
    ingredients: true,
    recipes: true,
    services: true,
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
