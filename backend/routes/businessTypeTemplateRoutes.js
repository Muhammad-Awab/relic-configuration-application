/**
 * Business Type Template Routes
 * Admin-only routes for managing custom field templates
 */

const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const businessTypeTemplateController = require('../controllers/businessTypeTemplateController');

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({ message: 'Only admins can manage field templates' });
  }
  next();
};

// ============= GET ROUTES =============

// Get core fields (always protected) - MUST BE BEFORE :shopId/:businessType
// GET /api/templates/core-fields
router.get('/core-fields', businessTypeTemplateController.getCoreFields);

// Get template for a business type
// GET /api/templates/:shopId/:businessType
router.get('/:shopId/:businessType', auth, isAdmin, businessTypeTemplateController.getTemplate);

// ============= POST ROUTES =============

// Add custom field to business type template
// POST /api/templates/:shopId/:businessType/fields
router.post('/:shopId/:businessType/fields', auth, isAdmin, businessTypeTemplateController.addField);

// Reorder fields
// POST /api/templates/:shopId/:businessType/reorder
router.post('/:shopId/:businessType/reorder', auth, isAdmin, businessTypeTemplateController.reorderFields);

// ============= PUT ROUTES =============

// Update custom field
// PUT /api/templates/:shopId/:businessType/fields/:fieldName
router.put('/:shopId/:businessType/fields/:fieldName', auth, isAdmin, businessTypeTemplateController.updateField);

// Toggle field enabled/disabled
// PUT /api/templates/:shopId/:businessType/fields/:fieldName/toggle
router.put('/:shopId/:businessType/fields/:fieldName/toggle', auth, isAdmin, businessTypeTemplateController.toggleField);

// ============= DELETE ROUTES =============

// Delete custom field
// DELETE /api/templates/:shopId/:businessType/fields/:fieldName
router.delete('/:shopId/:businessType/fields/:fieldName', auth, isAdmin, businessTypeTemplateController.deleteField);

module.exports = router;
