const { validationResult } = require('express-validator');

// Centralized validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation error',
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// Validation helpers
const validators = {
  positiveNumber: {
    errorMessage: 'Must be a positive number',
    if: (value) => value && (isNaN(value) || value < 0)
  },
  notEmpty: {
    errorMessage: 'This field is required',
    if: (value) => !value || (typeof value === 'string' && value.trim().length === 0)
  },
  email: {
    errorMessage: 'Must be a valid email',
    if: (value) => value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  },
  mongoId: {
    errorMessage: 'Must be a valid ID',
    if: (value) => !value || !/^[0-9a-fA-F]{24}$/.test(value)
  }
};

module.exports = { handleValidationErrors, validators };
