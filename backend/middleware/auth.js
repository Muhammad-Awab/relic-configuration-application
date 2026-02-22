const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_key');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }

    next();
  };
};

const checkShopAccess = async (req, res, next) => {
  try {
    const shopId = req.params.shopId || req.body.shop;
    const User = require('../models/User');
    
    const user = await User.findById(req.user.id);
    
    if (user.role === 'superadmin') {
      next();
    } else if (user.role === 'admin' && user.shop.toString() === shopId) {
      next();
    } else {
      res.status(403).json({ message: 'Not authorized to access this shop' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { auth, authenticate: auth, authorize, checkShopAccess };
