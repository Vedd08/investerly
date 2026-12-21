const { validationResult } = require('express-validator');

// Runs after express-validator chains. Error details never echo the submitted
// value back (it may be a password).
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const details = errors.array().map(({ path, msg }) => ({ path, msg }));
  res.status(400).json({
    success: false,
    status: false,
    msgType: 'error',
    message: details[0].msg,
    msg: details[0].msg,
    errors: details,
  });
};

module.exports = validate;
