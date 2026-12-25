const https = require('https');
const tls = require('tls');
const crypto = require('crypto');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

// The previous website still serves the client login pages. It is reached by IP
// because the domain itself now points at the new site.
const LEGACY_TARGET = 'https://137.59.55.62';
const LEGACY_HOST = 'investerly.in';
const PORTAL_HOST = 'portal.investerly.in';

// SHA-256 of the old server's public key. Its certificate can no longer be
// renewed the usual way (the domain points elsewhere), so instead of accepting
// any certificate we accept a trusted one or this exact key. If the old server
// gets a new key, set LEGACY_TLS_PIN to the new value:
//   openssl s_client -connect 137.59.55.62:443 -servername investerly.in </dev/null \
//     | openssl x509 -pubkey -noout | openssl pkey -pubin -outform der \
//     | openssl dgst -sha256 -binary | base64
const DEFAULT_PIN = 'za9tUAhVYPZh3S0arRgU9GIsJjOWJwJmGKMSz5IuRxA=';

const keyPin = (certificate) =>
  crypto
    .createHash('sha256')
    .update(certificate.publicKey.export({ type: 'spki', format: 'der' }))
    .digest('base64');

class PinnedAgent extends https.Agent {
  constructor({ pin, servername }) {
    super();
    this.pin = pin;
    this.servername = servername;
  }

  // The socket is only handed over (and the request only sent) once the
  // server's identity has been checked.
  createConnection(options, callback) {
    const socket = tls.connect({ ...options, servername: this.servername, rejectUnauthorized: false });
    const onError = (error) => callback(error);
    socket.once('error', onError);
    socket.once('secureConnect', () => {
      const certificate = socket.getPeerX509Certificate();
      if (socket.authorized || (certificate && keyPin(certificate) === this.pin)) {
        socket.removeListener('error', onError);
        callback(null, socket);
      } else {
        socket.destroy(new Error('Legacy server presented an unexpected certificate'));
      }
    });
  }
}

const createLegacyProxy = ({
  target = LEGACY_TARGET,
  agent = new PinnedAgent({ pin: process.env.LEGACY_TLS_PIN || DEFAULT_PIN, servername: LEGACY_HOST }),
} = {}) => {
  // The old server picks the website by Host header
  const base = { target, agent, headers: { host: LEGACY_HOST } };

  const portalProxy = createProxyMiddleware({ ...base, hostRewrite: PORTAL_HOST, protocolRewrite: 'https' });
  const loginProxy = createProxyMiddleware({
    ...base,
    // Express strips the mount path, so only "/" and the query string are left
    pathRewrite: (path) => path.replace(/^\/?/, '/login.php'),
  });
  const assetProxy = createProxyMiddleware(base);

  const router = express.Router();
  router.use((req, res, next) => {
    const host = req.headers['x-forwarded-host'] || req.hostname;
    return host === PORTAL_HOST ? portalProxy(req, res, next) : next();
  });
  router.use('/legacy-login', loginProxy);
  router.use('/legacy-assets', assetProxy);
  router.use('/legacy-proxy', portalProxy);
  return router;
};

module.exports = { createLegacyProxy, PinnedAgent, keyPin };
