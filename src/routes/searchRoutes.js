const express = require("express");
const SearchController = require("../controllers/searchController");
const { searchLimiter, analysisLimiter } = require("../middleware");
const {
  validateRequest,
  searchRequestSchema,
  analysisRequestSchema,
  batchProcessRequestSchema,
} = require("../utils/validators");

const router = express.Router();
const searchController = new SearchController();

// Search routes
router.post(
  "/search/vector",
  searchLimiter,
  validateRequest(searchRequestSchema),
  searchController.vectorSearch
);

router.post(
  "/search/bm25",
  searchLimiter,
  validateRequest(searchRequestSchema),
  searchController.bm25Search
);

router.post(
  "/search/hybrid",
  searchLimiter,
  validateRequest(searchRequestSchema),
  searchController.hybridSearch
);

router.post(
  "/search",
  searchLimiter,
  validateRequest(searchRequestSchema),
  searchController.search
);

// Analysis routes
router.post(
  "/analyze/story",
  analysisLimiter,
  validateRequest(analysisRequestSchema),
  searchController.analyzeStory
);

// Batch processing routes
router.post(
  "/batch/process",
  analysisLimiter,
  validateRequest(batchProcessRequestSchema),
  searchController.batchProcess
);

// Health check routes
router.get("/health", searchController.healthCheck);
router.get("/health/services", searchController.healthCheck);

module.exports = router;
