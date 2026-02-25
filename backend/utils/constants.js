// Business type constants
const BUSINESS_TYPES = {
  PRODUCT: 'product',
  CLOTHING: 'clothing',
  RECIPE: 'recipe',
  WHOLESALE: 'wholesale'
};

// User roles
const USER_ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  SHOPKEEPER: 'shopkeeper'
};

// Payment methods
const PAYMENT_METHODS = {
  CASH: 'cash',
  CARD: 'card',
  CHECK: 'check',
  TRANSFER: 'transfer',
  EASYPAISA: 'easypaisa',
  JAZZCASH: 'jazzcash'
};

// Transaction types
const TRANSACTION_TYPES = {
  SALE: 'sale',
  RETURN: 'return',
  PURCHASE: 'purchase'
};

// Response messages
const MESSAGES = {
  SUCCESS: 'Operation completed successfully',
  ERROR: 'An error occurred. Please try again.',
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Forbidden',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation error',
  DUPLICATE_ENTRY: 'This entry already exists',
  INVALID_CREDENTIALS: 'Invalid email or password'
};

// Pagination constants
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100
};

// Time constants (in ms)
const TIME = {
  ONE_HOUR: 3600000,
  ONE_DAY: 86400000,
  ONE_WEEK: 604800000,
  ONE_MONTH: 2592000000
};

module.exports = {
  BUSINESS_TYPES,
  USER_ROLES,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
  MESSAGES,
  PAGINATION,
  TIME
};
