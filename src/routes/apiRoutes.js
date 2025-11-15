const express = require("express");
const router = express.Router();

// API info endpoint
router.get("/", (req, res) => {
  res.json({
    success: true,
    data: {
      name: "User Stories Search API",
      version: "1.0.0",
      description:
        "Production-ready search system with vector, BM25, and hybrid search capabilities",
      endpoints: {
        search: {
          vector: "POST /api/search/vector",
          bm25: "POST /api/search/bm25",
          hybrid: "POST /api/search/hybrid",
          unified: "POST /api/search",
        },
        analysis: {
          story: "POST /api/analyze/story",
        },
        batch: {
          process: "POST /api/batch/process",
        },
        health: {
          general: "GET /api/health",
          services: "GET /api/health/services",
        },
      },
      features: [
        "Vector similarity search using Mistral AI embeddings",
        "BM25 keyword search with MongoDB Atlas",
        "Hybrid search combining both approaches",
        "LLM-powered user story analysis using Groq",
        "Batch processing for multiple user stories",
        "Real-time health monitoring",
      ],
      documentation: "See README.md for detailed usage instructions",
    },
  });
});

// API status endpoint
router.get("/status", (req, res) => {
  res.json({
    success: true,
    data: {
      status: "operational",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
      environment: process.env.NODE_ENV || "development",
    },
  });
});

module.exports = router;
