/**
 * Business Type Template Controller
 * Manages custom field templates for different business types
 * 
 * FEATURES:
 * - Add/Edit/Delete custom fields per business type
 * - Core fields are protected and cannot be removed
 * - All template fields are information-only (never affect calculations)
 * - Admin can enable/disable custom fields
 */

const BusinessTypeTemplate = require('../models/BusinessTypeTemplate');
const Shop = require('../models/Shop');

// ============== CORE FIELDS (Protected) ==============
const CORE_FIELDS = [
  'name',
  'category',
  'costPrice',
  'sellingPrice',
  'stockQuantity',
  'reorderLevel',
  'barcode',
  'sku'
];

// ============== GET TEMPLATE ==============
exports.getTemplate = async (req, res) => {
  try {
    const { shopId, businessType } = req.params;

    // Validate business type
    const validTypes = ['product', 'clothing', 'recipe', 'wholesale'];
    if (!validTypes.includes(businessType)) {
      return res.status(400).json({ message: 'Invalid business type' });
    }

    // Check if shop exists
    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get or create template
    let template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    // If template doesn't exist, create default one
    if (!template) {
      template = new BusinessTypeTemplate({
        shop: shopId,
        businessType,
        templateFields: [],
        coreFields: CORE_FIELDS,
        isActive: true
      });
      await template.save();
    }

    res.status(200).json({
      success: true,
      template,
      coreFields: CORE_FIELDS
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== ADD CUSTOM FIELD ==============
exports.addField = async (req, res) => {
  try {
    const { shopId, businessType } = req.params;
    const { fieldName, label, fieldType, isRequired, description, options, placeholder, section } = req.body;

    // Validation
    if (!fieldName || !label || !fieldType) {
      return res.status(400).json({
        message: 'fieldName, label, and fieldType are required'
      });
    }

    // Prevent modification of core fields
    if (CORE_FIELDS.includes(fieldName)) {
      return res.status(403).json({
        message: `Cannot add/modify core field '${fieldName}'. Core fields are protected.`
      });
    }

    // Validate field type
    const validTypes = ['text', 'number', 'date', 'select', 'multi-select', 'textarea'];
    if (!validTypes.includes(fieldType)) {
      return res.status(400).json({ message: 'Invalid field type' });
    }

    // Validate select/multi-select have options
    if (['select', 'multi-select'].includes(fieldType)) {
      if (!options || !Array.isArray(options) || options.length === 0) {
        return res.status(400).json({
          message: 'Select and multi-select fields must have options'
        });
      }
    }

    // Get template
    let template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    if (!template) {
      template = new BusinessTypeTemplate({
        shop: shopId,
        businessType,
        coreFields: CORE_FIELDS
      });
    }

    // Check if field already exists
    const fieldExists = template.templateFields.some(f => f.fieldName === fieldName);
    if (fieldExists) {
      return res.status(400).json({
        message: `Field '${fieldName}' already exists for this business type`
      });
    }

    // Add new field
    const newField = {
      fieldName,
      label,
      fieldType,
      isRequired: isRequired || false,
      isEnabled: true,
      description: description || '',
      options: fieldType === 'select' || fieldType === 'multi-select' ? options : undefined,
      placeholder: placeholder || '',
      section: section || 'additional',
      displayOrder: template.templateFields.length + 1
    };

    template.templateFields.push(newField);
    await template.save();

    res.status(201).json({
      success: true,
      message: 'Field added successfully',
      template
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== UPDATE FIELD ==============
exports.updateField = async (req, res) => {
  try {
    const { shopId, businessType, fieldName } = req.params;
    const { label, isRequired, isEnabled, description, options, placeholder } = req.body;

    // Prevent modification of core fields
    if (CORE_FIELDS.includes(fieldName)) {
      return res.status(403).json({
        message: `Cannot modify core field '${fieldName}'. Core fields are protected.`
      });
    }

    // Get template
    const template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Find field
    const field = template.templateFields.find(f => f.fieldName === fieldName);
    if (!field) {
      return res.status(404).json({ message: 'Field not found' });
    }

    // Update field (but not fieldName or fieldType for safety)
    if (label !== undefined) field.label = label;
    if (isRequired !== undefined) field.isRequired = isRequired;
    if (isEnabled !== undefined) field.isEnabled = isEnabled;
    if (description !== undefined) field.description = description;
    if (placeholder !== undefined) field.placeholder = placeholder;
    
    // For select fields, allow updating options
    if (['select', 'multi-select'].includes(field.fieldType) && options) {
      field.options = options;
    }

    await template.save();

    res.status(200).json({
      success: true,
      message: 'Field updated successfully',
      template
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== DELETE FIELD ==============
exports.deleteField = async (req, res) => {
  try {
    const { shopId, businessType, fieldName } = req.params;

    // Prevent deletion of core fields
    if (CORE_FIELDS.includes(fieldName)) {
      return res.status(403).json({
        message: `Cannot delete core field '${fieldName}'. Core fields are protected.`
      });
    }

    // Get template
    const template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Remove field
    template.templateFields = template.templateFields.filter(f => f.fieldName !== fieldName);
    await template.save();

    res.status(200).json({
      success: true,
      message: 'Field deleted successfully',
      template
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== ENABLE/DISABLE FIELD ==============
exports.toggleField = async (req, res) => {
  try {
    const { shopId, businessType, fieldName } = req.params;

    // Prevent toggling core fields
    if (CORE_FIELDS.includes(fieldName)) {
      return res.status(403).json({
        message: `Cannot toggle core field '${fieldName}'. Core fields are always enabled.`
      });
    }

    // Get template
    const template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Toggle field
    const field = template.templateFields.find(f => f.fieldName === fieldName);
    if (!field) {
      return res.status(404).json({ message: 'Field not found' });
    }

    field.isEnabled = !field.isEnabled;
    await template.save();

    res.status(200).json({
      success: true,
      message: `Field ${field.isEnabled ? 'enabled' : 'disabled'} successfully`,
      field
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== REORDER FIELDS ==============
exports.reorderFields = async (req, res) => {
  try {
    const { shopId, businessType } = req.params;
    const { fieldOrder } = req.body; // Array of fieldNames in desired order

    if (!fieldOrder || !Array.isArray(fieldOrder)) {
      return res.status(400).json({ message: 'fieldOrder must be an array of field names' });
    }

    // Get template
    const template = await BusinessTypeTemplate.findOne({
      shop: shopId,
      businessType
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Validate all fields exist
    for (const fieldName of fieldOrder) {
      if (!template.templateFields.find(f => f.fieldName === fieldName)) {
        return res.status(404).json({ message: `Field '${fieldName}' not found` });
      }
    }

    // Update display order
    fieldOrder.forEach((fieldName, index) => {
      const field = template.templateFields.find(f => f.fieldName === fieldName);
      if (field) field.displayOrder = index;
    });

    await template.save();

    res.status(200).json({
      success: true,
      message: 'Fields reordered successfully',
      template
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============== GET CORE FIELDS ==============
exports.getCoreFields = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      coreFields: CORE_FIELDS,
      description: 'These fields are protected and cannot be modified or deleted. They are used in all calculations (profit, stock, analytics).'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
