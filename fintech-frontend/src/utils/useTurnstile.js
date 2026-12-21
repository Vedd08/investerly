import { useCallback, useEffect, useRef } from 'react';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const TOKEN_TIMEOUT_MS = 30000;

let scriptPromise;

const loadTurnstile = () => {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      scriptPromise = undefined;
      script.remove();
      reject(new Error('Turnstile failed to load'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

/**
 * Cloudflare Turnstile for a form. The widget stays invisible unless
 * Cloudflare needs the visitor to interact with it.
 *
 * Attach `turnstileRef` to an empty element inside the form, send the result of
 * `getToken()` with the submission, and call `resetTurnstile()` afterwards
 * (each token can be used once).
 */
export const useTurnstile = () => {
  const turnstileRef = useRef(null);
  const widgetId = useRef(null);
  const token = useRef('');

  useEffect(() => {
    if (!SITE_KEY) {
      console.error('VITE_TURNSTILE_SITE_KEY is not set: the backend will reject this form');
      return;
    }

    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !turnstileRef.current) return;
        widgetId.current = turnstile.render(turnstileRef.current, {
          sitekey: SITE_KEY,
          appearance: 'interaction-only',
          callback: (value) => { token.current = value; },
          'expired-callback': () => { token.current = ''; },
          'error-callback': () => { token.current = ''; },
        });
      })
      .catch((error) => console.error(error.message));

    return () => {
      cancelled = true;
      token.current = '';
      if (widgetId.current !== null) {
        window.turnstile?.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, []);

  // Resolves to '' when no token could be obtained; the backend then explains why
  const getToken = useCallback(async () => {
    const deadline = Date.now() + TOKEN_TIMEOUT_MS;
    while (!token.current && widgetId.current !== null && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return token.current;
  }, []);

  const resetTurnstile = useCallback(() => {
    token.current = '';
    if (widgetId.current !== null) window.turnstile?.reset(widgetId.current);
  }, []);

  return { turnstileRef, getToken, resetTurnstile };
};
