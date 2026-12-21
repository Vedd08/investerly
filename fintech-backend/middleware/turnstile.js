const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Verifies the Cloudflare Turnstile token sent as `turnstileToken`.
// Fails closed: without a configured secret, submissions are refused.
const verifyTurnstile = async (req, res, next) => {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error('TURNSTILE_SECRET_KEY is not set; rejecting form submission');
    return res.status(503).json({ success: false, message: 'This form is temporarily unavailable. Please contact us by email or phone.' });
  }

  const token = req.body?.turnstileToken;
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return res.status(400).json({ success: false, message: 'Please complete the security check and try again.' });
  }

  let result;
  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(10000),
    });
    result = await response.json();
  } catch (error) {
    console.error('Turnstile verification error:', error.message);
    return res.status(503).json({ success: false, message: 'Security check is unavailable. Please try again shortly.' });
  }

  if (!result.success) {
    console.warn('Turnstile rejected a submission:', result['error-codes']);
    return res.status(400).json({ success: false, message: 'Security check failed. Please try again.' });
  }
  next();
};

module.exports = verifyTurnstile;
