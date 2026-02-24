/**
 * Pakistan-Specific Product Field Configuration
 * Simplified for Pakistani small businesses
 * No complexity, practical fields only
 */

export const PAKISTAN_PRODUCT_FIELDS = {
  // 1. RETAIL STORE / GENERAL SHOP
  product: {
    label: '🏪 دکان / General Store',
    description: 'کپڑے، الیکٹرانکس، گھر کی چیزیں',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Product Name / پروڈکٹ کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true },
        { name: 'brand', label: 'Brand / برانڈ', type: 'text', required: false }
      ],
      pricing: [
        { name: 'purchasePrice', label: 'خریدنے کی قیمت (Cost Price)', type: 'number', required: true },
        { name: 'sellingPrice', label: 'بیچنے کی قیمت (Selling Price)', type: 'number', required: true }
      ],
      inventory: [
        { name: 'boxesInStock', label: 'اسٹاک میں کتنے (Quantity in Stock)', type: 'number', required: true },
        { name: 'reorderLevel', label: 'دوبارہ آرڈر کریں جب (Reorder at)', type: 'number', required: false }
      ],
      additional: [
        { name: 'barcode', label: 'Barcode / بار کوڈ', type: 'text', required: false },
        { name: 'supplier', label: 'Supplier / فروخت کرنے والا', type: 'text', required: false }
      ]
    }
  },

  // 2. BAKERY / RESTAURANT / FOOD BUSINESS
  recipe: {
    label: '🥘 بیکری / ریستوران / کھانے کا کاروبار',
    description: 'روٹی، کیک، شاورما، چٹنی وغیرہ',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Product Name / پروڈکٹ کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true }
      ],
      ingredients: [
        { name: 'ingredients_list', label: 'اہم اجزاء / Main Ingredients', type: 'textarea', required: true }
      ],
      pricing: [
        { name: 'costPerUnit', label: 'ایک پروڈکٹ کی لاگت / Cost Per Item', type: 'number', required: true },
        { name: 'sellingPrice', label: 'بیچنے کی قیمت / Selling Price', type: 'number', required: true }
      ],
      timing: [
        { name: 'preparationTime', label: 'بنانے میں وقت (مثال: 30م) / Time to Make (minutes)', type: 'number', required: false },
        { name: 'shelf_life', label: 'کتنے دن تک تاز رہے / Days Fresh', type: 'number', required: false }
      ],
      additional: [
        { name: 'allergens', label: 'انتباہات / Warnings', type: 'textarea', required: false }
      ]
    }
  },

  // 3. SALON / BARBER / REPAIR SHOP
  service: {
    label: '✂️ سیلون / ڈھائی / مرمت کی دکان',
    description: 'بال، شاپنگ، فون مرمت وغیرہ',
    fields: {
      basicInfo: [
        { name: 'serviceName', label: 'Service Name / سروس کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true }
      ],
      pricing: [
        { name: 'basicPrice', label: 'قیمت / Price', type: 'number', required: true }
      ],
      timing: [
        { name: 'estimatedTime', label: 'لگ بھگ وقت (منٹ میں) / Time (minutes)', type: 'number', required: false }
      ],
      additional: [
        { name: 'staff_assigned', label: 'کون دے سکتا ہے / Available Person', type: 'text', required: false }
      ]
    }
  },

  // 4. GENERAL WHOLESALE / DISTRIBUTOR
  wholesale: {
    label: '📦 تھوک / ڈسٹری بیوٹر',
    description: 'بڑے پیمانے پر سامان فروخت کریں',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Product Name / پروڈکٹ کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true }
      ],
      wholesale: [
        { name: 'boxesInStock', label: 'ڈبے میں کتنے / Boxes in Stock', type: 'number', required: true },
        { name: 'boxSize', label: 'ایک ڈبے میں کتنا / Items Per Box', type: 'number', required: true }
      ],
      pricing: [
        { name: 'wholesalePrice', label: 'تھوک کی قیمت / Wholesale Price per Box', type: 'number', required: true },
        { name: 'retailPrice', label: 'خردہ قیمت / Retail Price per Item', type: 'number', required: true }
      ],
      additional: [
        { name: 'supplier', label: 'سپلیئر / Supplier', type: 'text', required: false },
        { name: 'reorderLevel', label: 'دوبارہ آرڈر کریں جب / Reorder at', type: 'number', required: false }
      ]
    }
  },

  // 5. RENTAL SHOP (Cars, Equipment)
  rental: {
    label: '🚗 کرائے پر دینے والی دکان / Rental',
    description: 'گاڑیاں، فرنیچر، سجاوٹ وغیرہ',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Item Name / چیز کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true }
      ],
      inventory: [
        { name: 'quantity', label: 'کل تعداد / Total Available', type: 'number', required: true }
      ],
      pricing: [
        { name: 'basicPrice', label: 'ایک دن کا کرایہ / Daily Rate', type: 'number', required: true },
        { name: 'premiumPrice', label: 'ہفتے کا کرایہ / Weekly Rate', type: 'number', required: false }
      ],
      additional: [
        { name: 'depositAmount', label: 'ڈیپوزٹ / Security Deposit', type: 'number', required: false },
        { name: 'maxRentalDays', label: 'زیادہ سے زیادہ دن / Maximum Days', type: 'number', required: false }
      ]
    }
  },

  // 6. PHARMACY / MEDICAL SHOP
  pharmacy: {
    label: '💊 دواخانہ / Pharmacy',
    description: 'دوائیاں، ٹانک وغیرہ',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Medicine Name / دوا کا نام', type: 'text', required: true },
        { name: 'category', label: 'Category / قسم', type: 'text', required: true }
      ],
      pricing: [
        { name: 'purchasePrice', label: 'خریدنے کی قیمت / Cost Price', type: 'number', required: true },
        { name: 'sellingPrice', label: 'بیچنے کی قیمت / Selling Price', type: 'number', required: true }
      ],
      inventory: [
        { name: 'boxesInStock', label: 'اسٹاک / Stock', type: 'number', required: true },
        { name: 'expiry', label: 'ختم ہونے کی تاریخ / Expiry Date', type: 'date', required: true }
      ],
      additional: [
        { name: 'barcode', label: 'Barcode / کوڈ', type: 'text', required: false },
        { name: 'supplier', label: 'فارمیسی / Pharmacy Supplier', type: 'text', required: false }
      ]
    }
  },

  // 7. TAILOR / CLOTH SHOP
  tailor: {
    label: '👔 درزی / کپڑے کی دکان',
    description: 'کپڑے، سلائی',
    fields: {
      basicInfo: [
        { name: 'name', label: 'Cloth / Item Name / کپڑے کا نام', type: 'text', required: true },
        { name: 'category', label: 'Type / قسم', type: 'text', required: true }
      ],
      pricing: [
        { name: 'purchasePrice', label: 'خریدنے کی قیمت / Cost Per Meter', type: 'number', required: true },
        { name: 'sellingPrice', label: 'بیچنے کی قیمت / Selling Price Per Meter', type: 'number', required: true }
      ],
      inventory: [
        { name: 'boxesInStock', label: 'میٹر میں / Meters in Stock', type: 'number', required: true }
      ],
      additional: [
        { name: 'color', label: 'رنگ / Color', type: 'text', required: false },
        { name: 'quality', label: 'معیار / Quality', type: 'text', required: false }
      ]
    }
  }
};

// ============================================================
// PAKISTAN-SPECIFIC HELPER FUNCTION
// ============================================================

export const getPakistanFields = (businessType) => {
  const businessTypes = {
    'retail': PAKISTAN_PRODUCT_FIELDS.product,
    'product': PAKISTAN_PRODUCT_FIELDS.product,
    'restaurant': PAKISTAN_PRODUCT_FIELDS.recipe,
    'bakery': PAKISTAN_PRODUCT_FIELDS.recipe,
    'recipe': PAKISTAN_PRODUCT_FIELDS.recipe,
    'food': PAKISTAN_PRODUCT_FIELDS.recipe,
    'salon': PAKISTAN_PRODUCT_FIELDS.service,
    'barber': PAKISTAN_PRODUCT_FIELDS.service,
    'service': PAKISTAN_PRODUCT_FIELDS.service,
    'repair': PAKISTAN_PRODUCT_FIELDS.service,
    'wholesale': PAKISTAN_PRODUCT_FIELDS.wholesale,
    'rental': PAKISTAN_PRODUCT_FIELDS.rental,
    'pharmacy': PAKISTAN_PRODUCT_FIELDS.pharmacy,
    'tailor': PAKISTAN_PRODUCT_FIELDS.tailor
  };

  return businessTypes[businessType] || PAKISTAN_PRODUCT_FIELDS.product;
};

// ============================================================
// CONVERT GLOBAL FIELDS TO PAKISTAN FORMAT
// ============================================================

export const simplifyFieldsForPakistan = (config) => {
  const simplified = { ...config };
  
  // Keep only essential sections
  const essentialSections = ['basicInfo', 'pricing', 'inventory', 'additional', 'timing'];
  
  simplified.fields = {};
  Object.keys(config.fields).forEach(section => {
    if (essentialSections.includes(section)) {
      simplified.fields[section] = config.fields[section];
    }
  });

  return simplified;
};

// ============================================================
// QUICK SETUP TEMPLATES FOR COMMON BUSINESSES
// ============================================================

export const PAKISTAN_QUICK_TEMPLATES = {
  'دکان': {
    businessType: 'product',
    description: 'عام دکان - کپڑے، کتے وغیرہ',
    defaultCategories: ['کپڑے', 'الیکٹرانکس', 'داخلہ', 'کھانے کی چیزیں']
  },
  'بیکری': {
    businessType: 'recipe',
    description: 'روٹی، بسکٹ، کیک',
    defaultCategories: ['روٹی', 'کیک', 'بسکٹ', 'شاپنگ']
  },
  'سیلون': {
    businessType: 'service',
    description: 'بال، شاپنگ، میک اپ',
    defaultCategories: ['بال کی سروس', 'شاپنگ', 'میک اپ', 'دیگر']
  },
  'دواخانہ': {
    businessType: 'pharmacy',
    description: 'دوائیں اور ادویات',
    defaultCategories: ['ٹیبلٹ', 'شراب', 'انجیکشن', 'سپلزز']
  },
  'درزی': {
    businessType: 'tailor',
    description: 'کپڑے سلائی',
    defaultCategories: ['سوت', 'شفاف', 'اونی', 'درمیانی']
  },
  'کرائے کی دکان': {
    businessType: 'rental',
    description: 'گاڑیں اور سامان کرائے پر',
    defaultCategories: ['گاڑیں', 'موٹرسائیکل', 'سائیکلیں', 'فرنیچر']
  },
  'تھوک': {
    businessType: 'wholesale',
    description: 'بڑے پیمانے پر فروخت',
    defaultCategories: ['الیکٹرانکس', 'کپڑے', 'کھانے کی چیزیں', 'داخلہ']
  }
};

// ============================================================
// PAYMENT METHODS COMMON IN PAKISTAN
// ============================================================

export const PAKISTAN_PAYMENT_METHODS = [
  { label: 'نقد رقم (Cash)', value: 'cash' },
  { label: 'ڈیبٹ کارڈ (Debit Card)', value: 'debit_card' },
  { label: 'کریڈٹ کارڈ (Credit Card)', value: 'credit_card' },
  { label: 'موبائل والٹ - JazzCash', value: 'jazzcash' },
  { label: 'موبائل والٹ - Easypaisa', value: 'easypaisa' },
  { label: 'بینک منتقلی (Bank Transfer)', value: 'bank_transfer' },
  { label: 'اعتماد پر (On Credit)', value: 'credit' }
];

// ============================================================
// UNITS COMMON IN PAKISTAN
// ============================================================

export const PAKISTAN_UNITS = [
  { label: 'ٹکڑا (Piece)', value: 'piece' },
  { label: 'کلوگرام (Kilogram)', value: 'kg' },
  { label: 'گرام (Gram)', value: 'gram' },
  { label: 'لیٹر (Litre)', value: 'litre' },
  { label: 'متر (Meter)', value: 'meter' },
  { label: 'دوجن (Dozen)', value: 'dozen' },
  { label: 'ڈبہ (Box)', value: 'box' },
  { label: 'پیکٹ (Packet)', value: 'packet' }
];
