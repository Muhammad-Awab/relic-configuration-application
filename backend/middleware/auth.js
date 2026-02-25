const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

const auth = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      return res.status(401).json({ message: 'No token provided, authorization denied' });
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Token has expired' });
      }
      return res.status(401).json({ message: 'Invalid token' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    console.error('[AUTH] Unexpected error:', error.message);
    res.status(401).json({ message: 'Authentication failed' });
  }
};

const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to access this resource' });
    }

    next();
  };
};

const checkShopAccess = async (req, res, next) => {
  try {
    const shopId = req.params.shopId || req.body.shop;
    if (!shopId) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const user = await User.findById(req.user.id).select('role shop').lean();
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'superadmin') {
      next();
    } else if (user.role === 'admin' && user.shop.toString() === shopId) {
      next();
    } else {
      res.status(403).json({ message: 'Not authorized to access this shop' });
    }
  } catch (error) {
    console.error('[AUTH] Shop access check error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { auth, authenticate: auth, authorize, checkShopAccess };
