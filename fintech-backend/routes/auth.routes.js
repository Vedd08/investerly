const crypto = require('crypto');
const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  registerLimiter,
  loginLimiter,
  redvisionLoginLimiter,
  forgotPasswordLimiter,
  forgotPasswordIpLimiter,
  resetPasswordLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
} = require('../middleware/rateLimiters');
const { startSession, endSession } = require('../utils/session');
const { waitUntil } = require('@vercel/functions');
const sendEmail = require('../utils/sendEmail');
const { escapeHtml } = require('../utils/sanitize');
const { relayToRedvision, SITE_DOMAIN } = require('../utils/redvision');

const REDVISION_ROLES = ['CLIENT', 'EMPLOYEE', 'ADMIN', 'ADVISOR', 'BRANCH', 'RM'];

const publicUser = (user) => ({
  success: true,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

router.post('/register', registerLimiter, [
  body('name').isString().trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name is too long'),
  body('email').isString().isEmail().withMessage('Valid email is required'),
  body('contactNumber').isString().trim().notEmpty().withMessage('Contact number is required')
    .isLength({ max: 20 }).withMessage('Contact number is too long'),
  body('password').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .isLength({ max: 200 }).withMessage('Password is too long')
], validate, async (req, res) => {
  try {
    // `role` is deliberately never taken from the request
    const { name, email, contactNumber, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const user = await User.create({ name, email, contactNumber, password });

    startSession(res, user);
    res.status(201).json(publicUser(user));
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
});

router.post('/login', loginLimiter, [
  body('email').isString().isEmail().withMessage('Valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required')
], validate, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (user && (await user.matchPassword(password))) {
      startSession(res, user);
      res.json(publicUser(user));
    } else {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  endSession(res);
  res.json({ success: true });
});

router.get('/me', protect, (req, res) => {
  res.json(publicUser(req.user));
});

const RESET_TOKEN_MINUTES = 30;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
// Never built from request headers, which a caller could forge
const siteUrl = () => (process.env.FRONTEND_URL || 'https://www.investerly.in').replace(/\/+$/, '');

const sendResetLink = async (email) => {
  const token = crypto.randomBytes(32).toString('hex');
  const user = await User.findOneAndUpdate(
    { email },
    { resetTokenHash: hashToken(token), resetTokenExpires: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000) }
  );
  if (!user) return;

  // After "#" so the token never reaches server logs or Referer headers
  const link = `${siteUrl()}/reset-password#token=${token}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Investerly password',
    html: `
      <p>Hi ${escapeHtml(user.name)},</p>
      <p>Use this link to choose a new password. It works once, for ${RESET_TOKEN_MINUTES} minutes:</p>
      <p><a href="${escapeHtml(link)}">Reset my password</a></p>
      <p>If you did not ask for this, you can ignore this email.</p>
    `,
  });
};

router.post('/forgot-password', forgotPasswordIpLimiter, [
  body('email').isString().isEmail().withMessage('Valid email is required')
], validate, forgotPasswordLimiter, (req, res) => {
  // Answered before the lookup, so neither the reply nor its timing reveals
  // whether the account exists
  res.json({ success: true, message: 'If an account exists for this email, a reset link has been sent.' });
  // waitUntil keeps a Vercel function alive until the email is out; elsewhere it
  // does nothing
  waitUntil(sendResetLink(req.body.email).catch((error) => console.error('Password reset email error:', error.message)));
});

router.post('/reset-password', resetPasswordLimiter, [
  body('token').isString().matches(/^[a-f0-9]{64}$/).withMessage('This reset link is invalid or has expired'),
  body('password').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .isLength({ max: 200 }).withMessage('Password is too long')
], validate, async (req, res) => {
  try {
    // Clearing the token while finding it makes the link single use
    const user = await User.findOneAndUpdate(
      { resetTokenHash: hashToken(req.body.token), resetTokenExpires: { $gt: new Date() } },
      { $unset: { resetTokenHash: 1, resetTokenExpires: 1 } }
    );
    if (!user) {
      return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired' });
    }

    user.password = req.body.password;
    user.passwordChangedAt = new Date();
    await user.save();

    endSession(res);
    res.json({ success: true, message: 'Password updated. Please sign in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Could not reset the password' });
  }
});

const validUsername = body('username').isString().trim().notEmpty().withMessage('Username is required')
  .isLength({ max: 200 }).withMessage('Username is too long');

router.post('/redvision-login', redvisionLoginLimiter, [
  validUsername,
  body('password').isString().notEmpty().withMessage('Password is required')
    .isLength({ max: 200 }).withMessage('Password is too long'),
  body('loginFor').isIn(REDVISION_ROLES).withMessage('Invalid role')
], validate, (req, res) => {
  const { username, password, loginFor } = req.body;
  return relayToRedvision(res, 'ifa-login', {
    username,
    password,
    loginFor,
    callbackUrl: `https://${SITE_DOMAIN}`,
    siteUrl: 'https://wealthelite.in/',
  });
});

router.post('/redvision-forgot-password-send', otpSendLimiter, [
  validUsername,
  body('type').isIn(REDVISION_ROLES).withMessage('Invalid role')
], validate, (req, res) => {
  const { username, type } = req.body;
  return relayToRedvision(res, 'forget-password', { username, type });
});

router.post('/redvision-forgot-password-submit', otpVerifyLimiter, [
  body('OtpMobileNo').isString().notEmpty().withMessage('Please request a new OTP')
    .isLength({ max: 1000 }).withMessage('Please request a new OTP'),
  body('mobileOtp').isString().trim().notEmpty().withMessage('OTP is required')
    .isLength({ max: 20 }).withMessage('Invalid OTP')
], validate, (req, res) => {
  const { OtpMobileNo, mobileOtp } = req.body;
  return relayToRedvision(res, 'submit-forget-password', { OtpMobileNo, mobileOtp });
});

module.exports = router;
