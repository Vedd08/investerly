const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
require("dotenv").config();
const { connectDB, requireDB } = require("./config/db");
const { apiLimiter } = require("./middleware/rateLimiters");
const { createLegacyProxy } = require("./middleware/legacyProxy");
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

// Connect early; requireDB below retries if this fails
connectDB().catch((error) => console.error(`Error connecting to MongoDB: ${error.message}`));

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Logging Middleware
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health check
app.get("/", (req, res, next) => {
  const host = req.headers['x-forwarded-host'] || req.hostname;
  if (host === 'portal.investerly.in') return next();
  res.json({ status: "Backend running" });
});

// Pages of the previous website. Mounted before CORS and the body parsers so
// that its form posts reach the old server untouched.
app.use(createLegacyProxy());

// CORS Configuration
const allowedOrigins = [
  'http://localhost:5173', // Vite default dev server
  'http://localhost:5174', // Admin dev server
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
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
app.use(express.json({ limit: '200kb' }));

app.use("/api/contact", contactRoutes);
app.use("/api/partner", partnerRoutes);

// Everything below uses the database
app.use("/api", requireDB);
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

// Vercel imports the app and does the listening itself
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
