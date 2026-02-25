const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Shop = require('../models/Shop');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
const BCRYPT_ROUNDS = 10;

// Helper function to get enabled features based on business type
const getEnabledFeatures = (businessType) => {
  const baseFeatures = {
    qrScanning: true,
    manualEntry: true,
    analytics: true,
    autoSave: true,
    expenseTracking: true
  };

  const typeFeatures = {
    product: { products: true },
    clothing: { products: true, clothing: true },
    recipe: { products: true, ingredients: true, recipes: true },
    wholesale: { products: true, wholesale: true }
  };

  return { ...baseFeatures, ...(typeFeatures[businessType] || typeFeatures.product) };
};

// Generate JWT token
const generateToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
};

// Register User - Optimized
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, shopId } = req.body;

    // Input validation
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user exists with lean query (faster)
    const existingUser = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password with optimized rounds
    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Create user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'shopkeeper',
      shop: shopId,
      isActive: true
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id, user.role);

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
    console.error('[AUTH] Register error:', error.message);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    res.status(500).json({ message: 'Registration failed' });
  }
};

// Login User - Optimized
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user with password field included
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .lean();

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account is deactivated' });
    }

    // Generate token
    const token = generateToken(user._id, user.role);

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
    console.error('[AUTH] Login error:', error.message);
    res.status(500).json({ message: 'Login failed' });
  }
};

// Get current user - Optimized
exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('shop', 'name businessType enabledFeatures')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ user });
  } catch (error) {
    console.error('[AUTH] Get current user error:', error.message);
    res.status(500).json({ message: 'Failed to fetch user data' });
  }
};

// Logout (client-side: just remove token from localStorage)
exports.logout = (req, res) => {
  res.status(200).json({ message: 'Logout successful' });
};

// Superadmin creates a shop with business type - Optimized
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
    if (!shopName?.trim() || !businessType || !ownerEmail?.trim() || !ownerName?.trim() || !ownerPassword) {
      return res.status(400).json({
        message: 'Shop name, business type, owner email, name, and password are required'
      });
    }

    // Validate business type
    const validBusinessTypes = ['product', 'clothing', 'recipe', 'wholesale'];
    if (!validBusinessTypes.includes(businessType)) {
      return res.status(400).json({
        message: `Business type must be one of: ${validBusinessTypes.join(', ')}`
      });
    }

    // Check if owner user already exists (lean for speed)
    const ownerExists = await User.findOne({ email: ownerEmail.toLowerCase() }).lean();
    if (ownerExists) {
      return res.status(400).json({
        message: 'Email already registered'
      });
    }

    // Create shop WITH business type
    const enabledFeatures = getEnabledFeatures(businessType);
    const shop = new Shop({
      name: shopName.trim(),
      description: shopDescription?.trim(),
      businessType,
      enabledFeatures,
      location,
      currency: currency || 'USD',
      superadmin: req.user.id,
      isActive: true
    });

    await shop.save();

    // Create the ADMIN user for this shop
    const hashedPassword = await bcrypt.hash(ownerPassword, BCRYPT_ROUNDS);

    const ownerUser = new User({
      name: ownerName.trim(),
      email: ownerEmail.toLowerCase(),
      password: hashedPassword,
      role: 'admin',
      shop: shop._id,
      superadminId: req.user.id,
      isActive: true
    });

    await ownerUser.save();

    // Update shop with owner reference
    shop.owner = ownerUser._id;
    await shop.save();

    // Generate token
    const token = generateToken(ownerUser._id, ownerUser.role);

    res.status(201).json({
      message: 'Shop and admin user created successfully',
      shop: {
        id: shop._id,
        name: shop.name,
        businessType: shop.businessType,
        enabledFeatures: shop.enabledFeatures
      },
      admin: {
        name: ownerUser.name,
        email: ownerUser.email,
        role: 'admin'
      },
      token
    });
  } catch (error) {
    console.error('[AUTH] Create shop error:', error.message);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    res.status(500).json({ message: 'Failed to create shop' });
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

    const validBusinessTypes = ['product', 'clothing', 'recipe', 'wholesale'];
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
