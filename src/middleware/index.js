const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const config = require("../config/config");
const logger = require("../config/logger");

/**
 * Security middleware setup
 */
function setupSecurity(app) {
  // Helmet for security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://cdn.jsdelivr.net",
            "https://fonts.googleapis.com",
          ],
          scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
          fontSrc: [
            "'self'",
            "https://cdn.jsdelivr.net",
            "https://fonts.gstatic.com",
          ],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: [
            "'self'",
            "https://cdn.jsdelivr.net",
            "https://api.mistral.ai",
            "https://api.groq.com",
          ],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
    })
  );

  // CORS configuration
  app.use(
    cors({
      origin:
        config.nodeEnv === "production"
          ? ["https://yourdomain.com"] // Update with your production domain
          : ["http://localhost:3000", "http://127.0.0.1:3000"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      credentials: true,
    })
  );

  // Compression middleware
  app.use(compression());
}

/**
 * Rate limiting middleware
 */
const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      error: "Too many requests",
      message,
      retryAfter: Math.ceil(windowMs / 1000),
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn("Rate limit exceeded", {
        ip: req.ip,
        userAgent: req.get("User-Agent"),
        path: req.path,
        method: req.method,
      });

      res.status(429).json({
        success: false,
        error: "Too many requests",
        message,
        retryAfter: Math.ceil(windowMs / 1000),
      });
    },
  });
};

// General rate limiter
const generalLimiter = createRateLimiter(
  config.security.rateLimitWindowMs,
  config.security.rateLimitMaxRequests,
  "Too many requests from this IP, please try again later."
);

// Search-specific rate limiter (more restrictive)
const searchLimiter = createRateLimiter(
  900000, // 15 minutes
  50, // 50 requests per 15 minutes
  "Too many search requests from this IP, please try again later."
);

// Analysis-specific rate limiter (most restrictive)
const analysisLimiter = createRateLimiter(
  900000, // 15 minutes
  20, // 20 requests per 15 minutes
  "Too many analysis requests from this IP, please try again later."
);

/**
 * Request logging middleware
 */
function requestLogger(req, res, next) {
  const start = Date.now();

  // Log request
  logger.info("Request received", {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get("User-Agent"),
    contentLength: req.get("Content-Length") || 0,
  });

  // Override end to log response
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;

    logger.info("Request completed", {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      ip: req.ip,
    });

    originalEnd.apply(this, args);
  };

  next();
}

/**
 * Error handling middleware
 */
function errorHandler(err, req, res, next) {
  logger.error("Unhandled error:", {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    body: req.body,
  });

  // Don't expose error details in production
  const isDevelopment = config.nodeEnv === "development";

  res.status(err.status || 500).json({
    success: false,
    error: "Internal server error",
    message: isDevelopment ? err.message : "Something went wrong",
    ...(isDevelopment && { stack: err.stack }),
  });
}

/**
 * 404 handler middleware
 */
function notFoundHandler(req, res) {
  logger.warn("Route not found", {
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  res.status(404).json({
    success: false,
    error: "Not found",
    message: `Route ${req.method} ${req.path} not found`,
  });
}

/**
 * Request timeout middleware
 */
function requestTimeout(timeout = 30000) {
  return (req, res, next) => {
    const timer = setTimeout(() => {
      if (!res.headersSent) {
        logger.warn("Request timeout", {
          path: req.path,
          method: req.method,
          ip: req.ip,
          timeout,
        });

        res.status(408).json({
          success: false,
          error: "Request timeout",
          message: "Request took too long to process",
        });
      }
    }, timeout);

    // Clear timeout when response finishes
    res.on("finish", () => clearTimeout(timer));
    res.on("close", () => clearTimeout(timer));

    next();
  };
}

/**
 * Body size limiter middleware
 */
function bodySizeLimiter(limit = "1mb") {
  return (req, res, next) => {
    const contentLength = parseInt(req.get("Content-Length") || "0");
    const limitBytes = parseSize(limit);

    if (contentLength > limitBytes) {
      logger.warn("Request body too large", {
        path: req.path,
        method: req.method,
        ip: req.ip,
        contentLength,
        limit: limitBytes,
      });

      return res.status(413).json({
        success: false,
        error: "Request entity too large",
        message: `Request body size exceeds limit of ${limit}`,
      });
    }

    next();
  };
}

/**
 * Parse size string to bytes
 */
function parseSize(size) {
  const units = {
    b: 1,
    kb: 1024,
    mb: 1024 * 1024,
    gb: 1024 * 1024 * 1024,
  };

  const match = size
    .toString()
    .toLowerCase()
    .match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/);
  if (!match) return 0;

  const value = parseFloat(match[1]);
  const unit = match[2] || "b";

  return Math.floor(value * units[unit]);
}

module.exports = {
  setupSecurity,
  generalLimiter,
  searchLimiter,
  analysisLimiter,
  requestLogger,
  errorHandler,
  notFoundHandler,
  requestTimeout,
  bodySizeLimiter,
};
