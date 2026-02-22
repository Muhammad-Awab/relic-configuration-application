const User = require('../models/User');
const Shop = require('../models/Shop');
const bcrypt = require('bcryptjs');

// Create shopkeeper for admin's shop
exports.createShopkeeper = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    // Get admin's shop
    const admin = await User.findById(req.user.id);
    if (!admin || !admin.shop) {
      return res.status(404).json({ message: 'Admin shop not found' });
    }

    // Check if user with email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create shopkeeper user
    const shopkeeper = new User({
      name,
      email,
      password: hashedPassword,
      role: 'shopkeeper',
      shop: admin.shop,
      superadminId: admin.superadminId,
      isActive: true
    });

    await shopkeeper.save();

    res.status(201).json({
      message: 'Shopkeeper created successfully',
      shopkeeper: {
        id: shopkeeper._id,
        name: shopkeeper.name,
        email: shopkeeper.email,
        role: shopkeeper.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all shopkeepers for admin's shop
exports.getShopkeepers = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (!admin || !admin.shop) {
      return res.status(404).json({ message: 'Admin shop not found' });
    }

    const shopkeepers = await User.find({
      shop: admin.shop,
      role: 'shopkeeper',
      isActive: true
    }).select('-password');

    res.status(200).json({
      count: shopkeepers.length,
      shopkeepers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Deactivate shopkeeper
exports.deactivateShopkeeper = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (!admin || !admin.shop) {
      return res.status(404).json({ message: 'Admin shop not found' });
    }

    // Find shopkeeper and verify they belong to admin's shop
    const shopkeeper = await User.findOne({
      _id: req.params.shopkeeperId,
      shop: admin.shop,
      role: 'shopkeeper'
    });

    if (!shopkeeper) {
      return res.status(404).json({ message: 'Shopkeeper not found in your shop' });
    }

    shopkeeper.isActive = false;
    await shopkeeper.save();

    res.status(200).json({
      message: 'Shopkeeper deactivated successfully',
      shopkeeper: {
        id: shopkeeper._id,
        name: shopkeeper.name,
        email: shopkeeper.email,
        isActive: shopkeeper.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Activate shopkeeper
exports.activateShopkeeper = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (!admin || !admin.shop) {
      return res.status(404).json({ message: 'Admin shop not found' });
    }

    // Find shopkeeper and verify they belong to admin's shop
    const shopkeeper = await User.findOne({
      _id: req.params.shopkeeperId,
      shop: admin.shop,
      role: 'shopkeeper'
    });

    if (!shopkeeper) {
      return res.status(404).json({ message: 'Shopkeeper not found in your shop' });
    }

    shopkeeper.isActive = true;
    await shopkeeper.save();

    res.status(200).json({
      message: 'Shopkeeper activated successfully',
      shopkeeper: {
        id: shopkeeper._id,
        name: shopkeeper.name,
        email: shopkeeper.email,
        isActive: shopkeeper.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get shop details for admin
exports.getShopDetails = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id).populate('shop');
    if (!admin || !admin.shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    res.status(200).json({
      shop: admin.shop
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
