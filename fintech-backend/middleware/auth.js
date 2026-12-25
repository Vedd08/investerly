const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { SESSION_COOKIE } = require('../utils/session');

// Resolves the logged-in user from the HttpOnly session cookie, or null.
const getSessionUser = async (req) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null; // expired, tampered with, or signed with another secret
  }

  // The role is always read from the database, never from the token, so a
  // demoted or deleted user loses access immediately.
  const user = await User.findById(decoded.id).select('-password');
  // `iat` has whole-second precision
  if (user?.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    return null;
  }
  return user;
};

const protect = async (req, res, next) => {
  req.user = await getSessionUser(req);
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized, please log in' });
  }
  next();
};

// Use after `protect`
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission to do this' });
  }
  next();
};

// For public routes that show more to some roles. Never rejects.
const optionalAuth = async (req, res, next) => {
  req.user = await getSessionUser(req);
  next();
};

module.exports = { protect, authorize, optionalAuth };
