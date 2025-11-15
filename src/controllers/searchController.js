const SearchOrchestrator = require("../services/searchOrchestrator");
const {
  validateSearchRequest,
  validateAnalysisRequest,
} = require("../utils/validators");
const logger = require("../config/logger");

class SearchController {
  constructor() {
    this.searchOrchestrator = new SearchOrchestrator();
  }

  /**
   * Vector similarity search
   */
  vectorSearch = async (req, res) => {
    try {
      const { error, value } = validateSearchRequest(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.details.map((d) => d.message),
        });
      }

      const { query, limit, filter, includeAnalysis, includeSummary } = value;

      const result = await this.searchOrchestrator.search(query, "vector", {
        limit,
        filter,
        includeAnalysis,
        includeSummary,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error("Vector search controller error:", error);
      res.status(500).json({
        success: false,
        error: "Vector search failed",
        message: error.message,
      });
    }
  };

  /**
   * BM25 keyword search
   */
  bm25Search = async (req, res) => {
    try {
      const { error, value } = validateSearchRequest(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.details.map((d) => d.message),
        });
      }

      const { query, limit, filter, includeAnalysis, includeSummary } = value;

      const result = await this.searchOrchestrator.search(query, "bm25", {
        limit,
        filter,
        includeAnalysis,
        includeSummary,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error("BM25 search controller error:", error);
      res.status(500).json({
        success: false,
        error: "BM25 search failed",
        message: error.message,
      });
    }
  };

  /**
   * Hybrid search (vector + BM25)
   */
  hybridSearch = async (req, res) => {
    try {
      const { error, value } = validateSearchRequest(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.details.map((d) => d.message),
        });
      }

      const {
        query,
        limit,
        filter,
        vectorWeight,
        bm25Weight,
        includeAnalysis,
        includeSummary,
      } = value;

      const result = await this.searchOrchestrator.search(query, "hybrid", {
        limit,
        filter,
        vectorWeight,
        bm25Weight,
        includeAnalysis,
        includeSummary,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error("Hybrid search controller error:", error);
      res.status(500).json({
        success: false,
        error: "Hybrid search failed",
        message: error.message,
      });
    }
  };

  /**
   * Unified search endpoint
   */
  search = async (req, res) => {
    try {
      const { error, value } = validateSearchRequest(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.details.map((d) => d.message),
        });
      }

      const {
        query,
        searchType = "hybrid",
        limit,
        filter,
        vectorWeight,
        bm25Weight,
        includeAnalysis,
        includeSummary,
      } = value;

      const result = await this.searchOrchestrator.search(query, searchType, {
        limit,
        filter,
        vectorWeight,
        bm25Weight,
        includeAnalysis,
        includeSummary,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error("Search controller error:", error);
      res.status(500).json({
        success: false,
        error: "Search failed",
        message: error.message,
      });
    }
  };

  /**
   * Analyze user story
   */
  analyzeStory = async (req, res) => {
    try {
      const { error, value } = validateAnalysisRequest(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.details.map((d) => d.message),
        });
      }

      const { userStory, searchLimit = 5 } = value;

      // First, search for related stories
      const searchResult = await this.searchOrchestrator.search(
        userStory,
        "hybrid",
        {
          limit: searchLimit,
          includeAnalysis: true,
          includeSummary: false,
        }
      );

      res.json({
        success: true,
        data: {
          userStory,
          relatedStories: searchResult.results,
          analysis: searchResult.analysis,
          searchMetadata: {
            searchType: searchResult.searchType,
            resultsCount: searchResult.resultsCount,
            executionTimeMs: searchResult.executionTimeMs,
          },
        },
      });
    } catch (error) {
      logger.error("Story analysis controller error:", error);
      res.status(500).json({
        success: false,
        error: "Story analysis failed",
        message: error.message,
      });
    }
  };

  /**
   * Batch process user stories
   */
  batchProcess = async (req, res) => {
    try {
      const { userStories, options = {} } = req.body;

      if (!Array.isArray(userStories) || userStories.length === 0) {
        return res.status(400).json({
          success: false,
          error: "User stories must be a non-empty array",
        });
      }

      const result = await this.searchOrchestrator.batchProcessUserStories(
        userStories,
        options
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error("Batch process controller error:", error);
      res.status(500).json({
        success: false,
        error: "Batch processing failed",
        message: error.message,
      });
    }
  };

  /**
   * Health check
   */
  healthCheck = async (req, res) => {
    try {
      const health = await this.searchOrchestrator.healthCheck();

      const statusCode = health.status === "healthy" ? 200 : 503;

      res.status(statusCode).json({
        success: health.status === "healthy",
        data: health,
      });
    } catch (error) {
      logger.error("Health check controller error:", error);
      res.status(500).json({
        success: false,
        error: "Health check failed",
        message: error.message,
      });
    }
  };
}

module.exports = SearchController;
