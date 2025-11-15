require("dotenv").config();
const express = require("express");
const path = require("path");
const dbConnection = require("./config/database");
const config = require("./config/config");
const logger = require("./config/logger");
const {
  setupSecurity,
  generalLimiter,
  requestLogger,
  errorHandler,
  notFoundHandler,
  requestTimeout,
  bodySizeLimiter,
} = require("./middleware");

// Import routes
const apiRoutes = require("./routes/apiRoutes");
const searchRoutes = require("./routes/searchRoutes");

const app = express();

// Trust proxy (for rate limiting behind reverse proxy)
app.set("trust proxy", 1);

// Security middleware
setupSecurity(app);

// Request timeout
app.use(requestTimeout(60000)); // 60 seconds

// Body size limits
app.use(bodySizeLimiter("10mb"));

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logging
app.use(requestLogger);

// General rate limiting
app.use(generalLimiter);

// Static files with proper MIME types
app.use(
  express.static(path.join(__dirname, "..", "public"), {
    setHeaders: (res, path) => {
      if (path.endsWith(".css")) {
        res.setHeader("Content-Type", "text/css");
      } else if (path.endsWith(".js")) {
        res.setHeader("Content-Type", "application/javascript");
      }
    },
  })
);

// API routes
app.use("/api", apiRoutes);
app.use("/api", searchRoutes);

// Serve main HTML file for root route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Graceful shutdown
process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);

async function gracefulShutdown(signal) {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  const server = app.listen();

  // Stop accepting new connections
  server.close(() => {
    logger.info("HTTP server closed.");

    // Close database connection
    dbConnection
      .disconnect()
      .then(() => {
        logger.info("Database connection closed.");
        process.exit(0);
      })
      .catch((error) => {
        logger.error("Error closing database connection:", error);
        process.exit(1);
      });
  });

  // Force close after 30 seconds
  setTimeout(() => {
    logger.error(
      "Could not close connections in time, forcefully shutting down"
    );
    process.exit(1);
  }, 30000);
}

// Start server
async function startServer() {
  try {
    // Connect to database
    await dbConnection.connect();
    logger.info("Database connected successfully");

    // Start HTTP server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`, {
        port: config.port,
        nodeEnv: config.nodeEnv,
        pid: process.pid,
      });

      if (config.nodeEnv === "development") {
        console.log(
          `\n🚀 Server is running at http://localhost:${config.port}`
        );
        console.log(
          `📖 API docs available at http://localhost:${config.port}/api`
        );
        console.log(`🔍 Search interface at http://localhost:${config.port}/`);
        console.log(
          `❤️  Health check at http://localhost:${config.port}/api/health\n`
        );
      }
    });

    // Handle server errors
    server.on("error", (error) => {
      if (error.syscall !== "listen") {
        throw error;
      }

      const bind =
        typeof config.port === "string"
          ? "Pipe " + config.port
          : "Port " + config.port;

      switch (error.code) {
        case "EACCES":
          logger.error(`${bind} requires elevated privileges`);
          process.exit(1);
          break;
        case "EADDRINUSE":
          logger.error(`${bind} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Start the server
if (require.main === module) {
  startServer();
}

module.exports = app;
