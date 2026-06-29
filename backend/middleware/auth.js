/**
 * middleware/auth.js — JWT authentication middleware.
 * Validates the Bearer token from the Authorization header and attaches the
 * decoded user ID to req.user for use in protected route controllers.
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // 1. Extract token from Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Not authorized. No token provided.' });
  }

  try {
    // 2. Verify token signature and expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Attach user document to request (excluding password)
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    next();
  } catch (err) {
    console.error('[Auth Middleware]', err.message);
    return res.status(401).json({ error: 'Token is invalid or expired.' });
  }
};

module.exports = { protect };
