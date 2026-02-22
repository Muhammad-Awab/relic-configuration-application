const User = require('../models/User');
const Shop = require('../models/Shop');
const bcrypt = require('bcryptjs');

// Create new shop (Superadmin only)
exports.createShop = async (req, res) => {
  try {
    const { name, description, location, enabledFeatures, shopkeeper } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({ message: 'Shop name is required' });
    }

    if (!shopkeeper || !shopkeeper.name || !shopkeeper.email || !shopkeeper.password) {
      return res.status(400).json({ message: 'Shopkeeper name, email, and password are required' });
    }

    // Check if shopkeeper email already exists
    const existingUser = await User.findOne({ email: shopkeeper.email });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    // Hash shopkeeper password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(shopkeeper.password, salt);

    // Create shopkeeper user first (without shop reference yet)
    const newShopkeeper = new User({
      name: shopkeeper.name,
      email: shopkeeper.email,
      password: hashedPassword,
      role: 'admin', // Shop owner role
      superadminId: req.user.id,
      isActive: true
    });

    // Save without validation first (shop field is required but doesn't exist yet)
    await newShopkeeper.save({ validateBeforeSave: false });

    // Create shop with the new shopkeeper as owner
    const shop = new Shop({
      name,
      description,
      owner: newShopkeeper._id,
      superadmin: req.user.id,
      location,
      enabledFeatures: enabledFeatures || {}
    });

    await shop.save();

    // Update shopkeeper with shop reference and save with validation
    newShopkeeper.shop = shop._id;
    await newShopkeeper.save();

    // Populate the response
    await shop.populate('owner', 'name email');

    res.status(201).json({
      message: 'Shop and shopkeeper created successfully',
      shop,
      shopkeeper: {
        id: newShopkeeper._id,
        name: newShopkeeper.name,
        email: newShopkeeper.email,
        role: newShopkeeper.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all shops (Superadmin only) - shows all shops owned by this superadmin
exports.getAllShops = async (req, res) => {
  try {
    // Get all shops where this user is the superadmin
    const shops = await Shop.find({ superadmin: req.user.id })
      .populate('owner', 'name email')
      .populate('superadmin', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ count: shops.length, shops });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single shop details
exports.getShopDetails = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId)
      .populate('owner', 'name email')
      .populate('superadmin', 'name email');

    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    res.status(200).json({ shop });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update shop features
exports.updateShopFeatures = async (req, res) => {
  try {
    const { enabledFeatures } = req.body;

    const shop = await Shop.findByIdAndUpdate(
      req.params.shopId,
      { enabledFeatures },
      { new: true }
    );

    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    res.status(200).json({
      message: 'Shop features updated successfully',
      shop
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Activate shop subscription
exports.activateSubscription = async (req, res) => {
  try {
    const { plan, expiryDate } = req.body;

    const shop = await Shop.findById(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    shop.subscription.isActive = true;
    shop.subscription.plan = plan || 'basic';
    shop.subscription.expiryDate = expiryDate ? new Date(expiryDate) : null;
    shop.isActive = true;

    await shop.save();

    res.status(200).json({
      message: 'Subscription activated successfully',
      shop
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Deactivate shop subscription
exports.deactivateSubscription = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    shop.subscription.isActive = false;

    // Validate before save to avoid triggering child model validations
    await shop.validate();
    await shop.save();

    res.status(200).json({
      message: 'Subscription deactivated successfully',
      shop
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Assign user to shop
exports.assignUserToShop = async (req, res) => {
  try {
    const { userId, shopId } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { shop: shopId },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'User assigned to shop successfully',
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all users under superadmin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ superadminId: req.user.id })
      .populate('shop', 'name')
      .select('-password');

    res.status(200).json({ count: users.length, users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Deactivate user
exports.deactivateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: false },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'User deactivated successfully',
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Activate user
exports.activateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'User activated successfully',
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Deactivate shop
exports.deactivateShop = async (req, res) => {
  try {
    const shop = await Shop.findByIdAndUpdate(
      req.params.shopId,
      { isActive: false },
      { new: true }
    );

    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    res.status(200).json({
      message: 'Shop deactivated successfully',
      shop
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ======================== DELETE SHOP (PERMANENT) ========================
// Permanently delete a shop - SUPERADMIN ONLY
exports.deleteShop = async (req, res) => {
  try {
    const { shopId } = req.params;

    // Find shop
    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Verify this superadmin owns the shop
    if (shop.superadmin.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You do not have permission to delete this shop' });
    }

    // Confirmation: require a confirmation flag
    if (!req.body.confirmed) {
      return res.status(400).json({
        message: 'Please confirm deletion with confirmed: true in request body'
      });
    }

    const shopName = shop.name;

    // Delete all users associated with this shop
    const deletedUsers = await User.deleteMany({ shop: shopId });

    // Delete shop
    await Shop.findByIdAndDelete(shopId);

    res.status(200).json({
      message: 'Shop permanently deleted successfully',
      shopName,
      deletedUsersCount: deletedUsers.deletedCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
