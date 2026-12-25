const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const TOO_MANY = 'Too many attempts. Please try again in 15 minutes.';

const createLimiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, status: false, msgType: 'error', message: TOO_MANY, msg: TOO_MANY },
    ...options,
  });

const normalized = (req, field) => String(req.body?.[field] ?? '').trim().toLowerCase();

// Counts per IP *and* account, so people sharing an IP (an office, a mobile
// network) do not lock each other out.
const byIpAndField = (field) => (req) => `${ipKeyGenerator(req.ip)}|${normalized(req, field)}`;

const apiLimiter = createLimiter({ limit: 1000 });

const registerLimiter = createLimiter({ limit: 20 });
const loginLimiter = createLimiter({
  limit: 10,
  keyGenerator: byIpAndField('email'),
  skipSuccessfulRequests: true,
});
const redvisionLoginLimiter = createLimiter({ limit: 10, keyGenerator: byIpAndField('username') });

// Used after `protect`, so it counts per account
const reportLimiter = createLimiter({ limit: 50, keyGenerator: (req) => String(req.user.id) });

// Per account whatever the IP, so nobody's inbox can be flooded
const forgotPasswordLimiter = createLimiter({ limit: 3, keyGenerator: (req) => normalized(req, 'email') });
const forgotPasswordIpLimiter = createLimiter({ limit: 20 });
const resetPasswordLimiter = createLimiter({ limit: 20 });

// OTP limits deliberately ignore the IP: rotating IPs must not allow more
// messages to, or more guesses for, the same account.
const otpSendLimiter = createLimiter({ limit: 5, keyGenerator: (req) => normalized(req, 'username') });
const otpVerifyLimiter = createLimiter({
  limit: 5,
  keyGenerator: (req) => String(req.body?.OtpMobileNo ?? ''),
});

// Contact and partner forms each get their own per-IP counter
const createFormLimiter = () => createLimiter({ limit: 5 });

module.exports = {
  apiLimiter,
  registerLimiter,
  loginLimiter,
  redvisionLoginLimiter,
  reportLimiter,
  forgotPasswordLimiter,
  forgotPasswordIpLimiter,
  resetPasswordLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
  createFormLimiter,
};
