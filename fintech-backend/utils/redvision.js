const BASE_URL = 'https://redvisionassets.com/api/external-apis/login';
const SITE_DOMAIN = 'investerly.in';

const failure = (message) => ({
  success: false,
  status: false,
  msgType: 'error',
  message,
  msg: message,
});

// Calls RedVision with the server-side API key and relays the JSON answer.
// The key is added here only, and is stripped should the provider echo it.
const relayToRedvision = async (res, endpoint, payload) => {
  const apiKey = process.env.REDVISION_API_KEY;
  if (!apiKey) {
    console.error('REDVISION_API_KEY is not set');
    return res.status(503).json(failure('Portal login is temporarily unavailable.'));
  }

  try {
    const response = await fetch(`${BASE_URL}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, domain: SITE_DOMAIN, apiKey }),
      signal: AbortSignal.timeout(20000),
    });

    let text = await response.text();
    if (text.includes(apiKey)) {
      console.error(`RedVision ${endpoint} response contained the API key; it was removed`);
      text = text.replaceAll(apiKey, '');
    }

    // Throws on non-JSON answers; upstream HTML is never served from our domain.
    const data = JSON.parse(text);
    return res.status(response.status).json(data);
  } catch (error) {
    // Do not log the payload or response: they hold credentials and login links.
    console.error(`RedVision ${endpoint} error:`, error.name);
    return res.status(502).json(failure('Unable to reach the portal. Please try again later.'));
  }
};

module.exports = { relayToRedvision, SITE_DOMAIN };
