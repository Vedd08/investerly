const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
require("dotenv").config();
const { createProxyMiddleware } = require('http-proxy-middleware');
const https = require('https');

const legacyAgent = new https.Agent({
  rejectUnauthorized: false,
  servername: 'investerly.in'
});
const connectDB = require("./config/db");
const { apiLimiter } = require("./middleware/rateLimiters");
const contactRoutes = require("./routes/contact.routes");
const partnerRoutes = require("./routes/partner.routes");
const authRoutes = require("./routes/auth.routes");
const reportRoutes = require("./routes/report.routes");
const testimonialRoutes = require("./routes/testimonial.routes");
const userRoutes = require("./routes/user.routes");

if (!process.env.JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined.");
  process.exit(1);
}

const app = express();

// Number of proxies in front of the app (required for express-rate-limit to
// see the visitor's IP rather than a proxy's)
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);

// Connect to database
connectDB();

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Logging Middleware
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// CORS Configuration
const allowedOrigins = [
  'http://localhost:5173', // Vite default dev server
  'http://localhost:5174', // Admin dev server
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'https://investerly.vercel.app', // Explicit production URL
  'https://investerly.in', // Custom domain
  'https://www.investerly.in', // Custom domain with www
  process.env.FRONTEND_URL, // Additional dynamic production URL
  process.env.ADMIN_URL // Admin panel URL, if deployed
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(Object.assign(new Error('Not allowed by CORS'), { status: 403 }));
    }
  },
  credentials: true
}));

// Rate Limiting
app.use('/api', apiLimiter);

// API responses are per-user: never store them in shared caches
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// General Middleware
app.use('/api', cookieParser());
app.use(['/api/auth', '/api/contact', '/api/partner'], express.json({ limit: '50kb' }));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get("/", (req, res, next) => {
  const host = req.headers['x-forwarded-host'] || req.hostname;
  if (host === 'portal.investerly.in') return next();
  res.json({ status: "Backend running" });
});

// Direct proxy for the portal subdomain
app.use((req, res, next) => {
  const host = req.headers['x-forwarded-host'] || req.hostname;
  if (host === 'portal.investerly.in') {
    return createProxyMiddleware({
      target: 'https://137.59.55.62',
      agent: legacyAgent,
      changeOrigin: true,
      secure: false,
      hostRewrite: 'portal.investerly.in',
      protocolRewrite: 'https',
      onProxyReq: (proxyReq) => {
        proxyReq.setHeader('Host', 'investerly.in');
      }
    })(req, res, next);
  }
  next();
});

// Proxy the legacy login page
app.use('/legacy-login', createProxyMiddleware({
  target: 'https://137.59.55.62', // Old server IP
  agent: legacyAgent,
  changeOrigin: true,
  secure: false, // Ignores SSL certificate errors for the IP
  pathRewrite: { '^/legacy-login': '/login.php' },
  onProxyReq: (proxyReq) => {
    proxyReq.setHeader('Host', 'investerly.in'); // Fool the old server
  }
}));

// Proxy the legacy assets
app.use('/legacy-assets', createProxyMiddleware({
  target: 'https://137.59.55.62',
  agent: legacyAgent,
  changeOrigin: true,
  secure: false,
  autoRewrite: true,
  protocolRewrite: 'https',
  pathRewrite: {
    '^/legacy-assets/css\\?family=Lato': '/css?family=Lato',
    '^/legacy-assets': '/'
  },
  onProxyReq: (proxyReq) => {
    proxyReq.setHeader('Host', 'investerly.in');
  }
}));

// Catch-all proxy for the portal subdomain
app.use('/legacy-proxy', createProxyMiddleware({
  target: 'https://137.59.55.62',
  changeOrigin: true,
  secure: false,
  hostRewrite: 'portal.investerly.in',
  protocolRewrite: 'https',
  pathRewrite: {
    '^/legacy-proxy': '/'
  },
  onProxyReq: (proxyReq) => {
    proxyReq.setHeader('Host', 'investerly.in');
  }
}));

app.use("/api/contact", contactRoutes);
app.use("/api/partner", partnerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/testimonials", testimonialRoutes);

// Catch-all route for undefined endpoints
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
});

// Global Error Handling Middleware
app.use((err, req, res, next) => {
  const statusCode = err.status || (res.statusCode === 200 ? 500 : res.statusCode);
  if (statusCode >= 500) console.error(err);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Server Error' : err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : null,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`); // Backend started
});