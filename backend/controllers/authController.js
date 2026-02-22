const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Shop = require('../models/Shop');

// Helper function to get enabled features based on business type
const getEnabledFeatures = (businessType) => {
  const baseFeatures = {
    qrScanning: true,
    manualEntry: true,
    analytics: true,
    autoSave: true,
    expenseTracking: true
  };

  switch (businessType) {
    case 'product':
      return { ...baseFeatures, products: true };
    case 'recipe':
      return { ...baseFeatures, products: true, ingredients: true, recipes: true };
    case 'service':
      return { ...baseFeatures, services: true };
    case 'hybrid':
      return { ...baseFeatures, products: true, ingredients: true, recipes: true, services: true };
    case 'wholesale':
      return { ...baseFeatures, products: true, wholesale: true };
    default:
      return { ...baseFeatures, products: true };
  }
};

// Register User
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, shopId } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    user = new User({
      name,
      email,
      password: hashedPassword,
      role,
      shop: shopId
    });

    // Skip validation if creating user without shop (shop will be added later)
    await user.save({ validateBeforeSave: false });

    // Create JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Check if user exists
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ message: 'User account is deactivated' });
    }

    // Create JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        shop: user.shop
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('shop');
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Logout (client-side: just remove token from localStorage)
exports.logout = (req, res) => {
  res.status(200).json({ message: 'Logout successful' });
};

// ============ SHOP REGISTRATION WITH BUSINESS TYPE ============

// Superadmin creates a shop with business type (NEW)
// This automatically creates an ADMIN user for the shop
exports.createShopWithBusinessType = async (req, res) => {
  try {
    const {
      shopName,
      shopDescription,
      businessType,
      ownerEmail,
      ownerName,
      ownerPassword,
      location,
      currency
    } = req.body;

    // Validation
    if (!shopName || !businessType || !ownerEmail || !ownerName || !ownerPassword) {
      return res.status(400).json({
        message: 'Shop name, business type, owner email, name, and password are required'
      });
    }

    // Validate business type
    const validBusinessTypes = ['product', 'recipe', 'service', 'hybrid', 'wholesale'];
    if (!validBusinessTypes.includes(businessType)) {
      return res.status(400).json({
        message: `Business type must be one of: ${validBusinessTypes.join(', ')}`
      });
    }

    // Check if owner user already exists
    let ownerUser = await User.findOne({ email: ownerEmail });
    if (ownerUser) {
      return res.status(400).json({
        message: 'A user with this email already exists'
      });
    }

    // Create shop WITH business type FIRST
    const enabledFeatures = getEnabledFeatures(businessType);

    const shop = new Shop({
      name: shopName,
      description: shopDescription,
      businessType,
      enabledFeatures,
      location,
      currency: currency || 'USD',
      superadmin: req.user.id
    });

    await shop.save();

    // NOW create the ADMIN user for this shop
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(ownerPassword, salt);

    ownerUser = new User({
      name: ownerName,
      email: ownerEmail,
      password: hashedPassword,
      role: 'admin', // Admin role - can manage shopkeepers and shop operations
      shop: shop._id,
      superadminId: req.user.id,
      isActive: true
    });

    await ownerUser.save();

    // Update shop with owner reference
    shop.owner = ownerUser._id;
    await shop.save();

    res.status(201).json({
      message: 'Shop created successfully with admin user',
      shop: {
        id: shop._id,
        name: shop.name,
        businessType: shop.businessType,
        enabledFeatures: shop.enabledFeatures,
        admin: {
          name: ownerUser.name,
          email: ownerUser.email,
          role: 'admin'
        }
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
      description: shopDescription,
      owner: ownerUser._id,
      superadmin: req.user.id, // Assuming superadmin is making this request
      businessType,
      enabledFeatures,
      location,
      currency: currency || 'USD'
    });

    await shop.save();

    // Update owner user's shop reference
    ownerUser.shop = shop._id;
    if (ownerUser.role === 'shopkeeper') {
      ownerUser.superadminId = req.user.id;
    }
    await ownerUser.save();

    res.status(201).json({
      message: 'Shop created successfully with business type',
      shop: {
        id: shop._id,
        name: shop.name,
        businessType: shop.businessType,
        enabledFeatures: shop.enabledFeatures,
        owner: ownerUser.name
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update shop business type and features (Superadmin only)
exports.updateShopBusinessType = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { businessType } = req.body;

    if (!businessType) {
      return res.status(400).json({
        message: 'Business type is required'
      });
    }

    const validBusinessTypes = ['product', 'recipe', 'service', 'hybrid', 'wholesale'];
    if (!validBusinessTypes.includes(businessType)) {
      return res.status(400).json({
        message: `Business type must be one of: ${validBusinessTypes.join(', ')}`
      });
    }

    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Update business type and enabled features
    shop.businessType = businessType;
    shop.enabledFeatures = getEnabledFeatures(businessType);

    await shop.save();

    res.status(200).json({
      message: 'Shop business type updated successfully',
      shop: {
        id: shop._id,
        name: shop.name,
        businessType: shop.businessType,
        enabledFeatures: shop.enabledFeatures
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get shop business configuration (any authenticated user)
exports.getShopConfiguration = async (req, res) => {
  try {
    const { shopId } = req.query;

    if (!shopId) {
      return res.status(400).json({
        message: 'Shop ID is required'
      });
    }

    const shop = await Shop.findById(shopId).select(
      'name businessType enabledFeatures location currency'
    );

    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    res.status(200).json({
      shop: {
        id: shop._id,
        name: shop.name,
        businessType: shop.businessType,
        enabledFeatures: shop.enabledFeatures,
        location: shop.location,
        currency: shop.currency
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Enable/disable specific features for a shop
exports.updateShopFeatures = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { featuresToUpdate } = req.body;

    if (!featuresToUpdate || typeof featuresToUpdate !== 'object') {
      return res.status(400).json({
        message: 'featuresToUpdate object is required'
      });
    }

    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Update only the provided features
    shop.enabledFeatures = {
      ...shop.enabledFeatures,
      ...featuresToUpdate
    };

    await shop.save();

    res.status(200).json({
      message: 'Shop features updated successfully',
      shop: {
        id: shop._id,
        enabledFeatures: shop.enabledFeatures
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
