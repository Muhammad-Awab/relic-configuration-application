const Category = require('../models/Category');
const Shop = require('../models/Shop');

// Get all categories for a shop
exports.getCategories = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const categories = await Category.find({ shop }).sort({ name: 1 });
    res.status(200).json({ categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add new category
exports.addCategory = async (req, res) => {
  try {
    const { shop, name, description, businessType } = req.body;

    if (!shop || !name) {
      return res.status(400).json({ message: 'Shop and category name are required' });
    }

    // Verify shop exists
    const shopDoc = await Shop.findById(shop);
    if (!shopDoc) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Check if category already exists
    const existing = await Category.findOne({ shop, name: name.trim() });
    if (existing) {
      return res.status(400).json({ message: 'Category with this name already exists' });
    }

    const category = new Category({
      shop,
      name: name.trim(),
      description: description || '',
      businessType: businessType || shopDoc.businessType
    });

    await category.save();
    res.status(201).json({ message: 'Category added successfully', category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update category
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (name) category.name = name.trim();
    if (description !== undefined) category.description = description;

    await category.save();
    res.status(200).json({ message: 'Category updated successfully', category });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category with this name already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete category
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.status(200).json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
