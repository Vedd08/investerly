const jwt = require('jsonwebtoken');

const SESSION_COOKIE = 'investerly_session';

const USER_SESSION_SECONDS = 30 * 24 * 60 * 60;
const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

const cookieOptions = {
  httpOnly: true,
  // Only `NODE_ENV=development` opts out, so a missing NODE_ENV stays secure.
  secure: process.env.NODE_ENV !== 'development',
  sameSite: 'strict',
  // Keeps the cookie away from the legacy pages (/login.php etc.), which are
  // proxied on the same domain to a different server.
  path: '/api',
};

const startSession = (res, user) => {
  const maxAge = user.role === 'admin' ? ADMIN_SESSION_SECONDS : USER_SESSION_SECONDS;
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: maxAge,
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: maxAge * 1000 });
};

const endSession = (res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
};

module.exports = { SESSION_COOKIE, startSession, endSession };
