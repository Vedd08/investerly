const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

// Every route here exposes or changes client data: admins only.
router.use(protect, authorize('admin'));

const validId = param('id').isMongoId().withMessage('Invalid user id');

// @route   GET /api/users
// @desc    Get all users
// @access  Private (Admin)
router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update a user
// @access  Private (Admin)
router.put('/:id', [
  validId,
  body('name').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 100 }).withMessage('Name is too long'),
  body('email').optional({ values: 'falsy' }).isString().isEmail().withMessage('Valid email is required'),
  body('contactNumber').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 20 }).withMessage('Contact number is too long')
], validate, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Only update allowed fields
    const { name, email, contactNumber } = req.body;
    user.name = name || user.name;
    user.email = email || user.email;
    user.contactNumber = contactNumber || user.contactNumber;

    await user.save();

    res.json({ success: true, data: { _id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email is already in use' });
    }
    console.error('Update user error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete a user
// @access  Private (Admin)
router.delete('/:id', validId, validate, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await user.deleteOne();

    res.json({ success: true, data: {} });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

module.exports = router;
