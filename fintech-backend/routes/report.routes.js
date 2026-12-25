const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { reportLimiter } = require('../middleware/rateLimiters');

// @desc    Get user's generated reports history
// @route   GET /api/reports
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const reports = await Report.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, count: reports.length, data: reports });
  } catch (error) {
    console.error('Reports error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// @desc    Save a new report
// @route   POST /api/reports
// @access  Private
router.post('/', protect, reportLimiter, [
  body('personName').isString().trim().notEmpty().withMessage('Client name is required')
    .isLength({ max: 200 }).withMessage('Client name is too long'),
  body('reportData').isObject().withMessage('Report data is required'),
], validate, async (req, res) => {
  try {
    const { personName, reportData } = req.body;

    const report = await Report.create({
      user: req.user.id,
      personName,
      reportData,
    });

    res.status(201).json({ success: true, data: report });
  } catch (error) {
    console.error('Reports error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

module.exports = router;
