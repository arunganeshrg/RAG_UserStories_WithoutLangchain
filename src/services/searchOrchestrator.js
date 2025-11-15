const EmbeddingsService = require("./embeddingsService");
const VectorStoreService = require("./vectorStoreService");
const LLMService = require("./llmService");
const config = require("../config/config");
const logger = require("../config/logger");

class SearchOrchestrator {
  constructor() {
    this.embeddingsService = new EmbeddingsService();
    this.vectorStoreService = new VectorStoreService();
    this.llmService = new LLMService();
  }

  /**
   * Orchestrate complete search pipeline
   * @param {string} query - Search query
   * @param {string} searchType - Type of search ('vector', 'bm25', 'hybrid')
   * @param {Object} options - Search options
   * @returns {Promise<Object>} - Complete search result with analysis
   */
  async search(query, searchType = "hybrid", options = {}) {
    try {
      const startTime = Date.now();

      // Validate inputs
      if (!query || typeof query !== "string" || query.trim().length === 0) {
        throw new Error("Query must be a non-empty string");
      }

      const validSearchTypes = ["vector", "bm25", "hybrid"];
      if (!validSearchTypes.includes(searchType)) {
        throw new Error(
          `Invalid search type. Must be one of: ${validSearchTypes.join(", ")}`
        );
      }

      const {
        limit = config.search.defaultLimit,
        vectorWeight = config.search.hybridWeights.defaultVectorWeight,
        bm25Weight = config.search.hybridWeights.defaultBm25Weight,
        filter = {},
        includeAnalysis = true,
        includeSummary = false,
      } = options;

      // Validate limit
      if (limit > config.search.maxLimit) {
        throw new Error(`Limit cannot exceed ${config.search.maxLimit}`);
      }

      logger.info("Starting search orchestration", {
        query,
        searchType,
        limit,
        vectorWeight,
        bm25Weight,
        includeAnalysis,
        includeSummary,
      });

      let searchResults = [];

      // Perform search based on type
      switch (searchType) {
        case "vector":
          searchResults = await this.performVectorSearch(query, limit, filter);
          break;
        case "bm25":
          searchResults = await this.performBM25Search(query, limit, filter);
          break;
        case "hybrid":
          searchResults = await this.performHybridSearch(
            query,
            limit,
            vectorWeight,
            bm25Weight,
            filter
          );
          break;
      }

      // Prepare results
      let analysis = null;
      let summary = null;

      // Generate analysis if requested
      if (includeAnalysis && searchResults.length > 0) {
        try {
          analysis = await this.llmService.analyzeUserStory(
            query,
            searchResults
          );
        } catch (error) {
          logger.warn("Analysis generation failed:", error.message);
          analysis = { error: "Analysis generation failed" };
        }
      }

      // Generate summary if requested
      if (includeSummary && searchResults.length > 0) {
        try {
          summary = await this.llmService.summarizeSearchResults(
            searchResults,
            query
          );
        } catch (error) {
          logger.warn("Summary generation failed:", error.message);
          summary = { error: "Summary generation failed" };
        }
      }

      const executionTime = Date.now() - startTime;

      const result = {
        query,
        searchType,
        results: searchResults,
        resultsCount: searchResults.length,
        executionTimeMs: executionTime,
        timestamp: new Date().toISOString(),
        options: {
          limit,
          vectorWeight,
          bm25Weight,
          filter,
          includeAnalysis,
          includeSummary,
        },
        ...(analysis && { analysis }),
        ...(summary && { summary }),
      };

      logger.info("Search orchestration completed", {
        query,
        searchType,
        resultsCount: searchResults.length,
        executionTimeMs: executionTime,
        hasAnalysis: !!analysis,
        hasSummary: !!summary,
      });

      return result;
    } catch (error) {
      logger.error("Search orchestration failed:", error);
      throw error;
    }
  }

  /**
   * Perform vector similarity search
   * @param {string} query - Search query
   * @param {number} limit - Number of results
   * @param {Object} filter - Filter criteria
   * @returns {Promise<Array>} - Search results
   */
  async performVectorSearch(query, limit, filter) {
    try {
      // Generate query embedding
      const queryVector = await this.embeddingsService.generateQueryEmbedding(
        query
      );

      // Perform vector search
      const results = await this.vectorStoreService.vectorSearch(
        queryVector,
        limit,
        filter
      );

      return results.map((result) => ({
        ...result,
        searchType: "vector",
      }));
    } catch (error) {
      logger.error("Vector search failed:", error);
      throw new Error(`Vector search failed: ${error.message}`);
    }
  }

  /**
   * Perform BM25 text search
   * @param {string} query - Search query
   * @param {number} limit - Number of results
   * @param {Object} filter - Filter criteria
   * @returns {Promise<Array>} - Search results
   */
  async performBM25Search(query, limit, filter) {
    try {
      const results = await this.vectorStoreService.bm25Search(
        query,
        limit,
        filter
      );

      return results.map((result) => ({
        ...result,
        searchType: "bm25",
      }));
    } catch (error) {
      logger.error("BM25 search failed:", error);
      throw new Error(`BM25 search failed: ${error.message}`);
    }
  }

  /**
   * Perform hybrid search (vector + BM25)
   * @param {string} query - Search query
   * @param {number} limit - Number of results
   * @param {number} vectorWeight - Vector search weight
   * @param {number} bm25Weight - BM25 search weight
   * @param {Object} filter - Filter criteria
   * @returns {Promise<Array>} - Search results
   */
  async performHybridSearch(query, limit, vectorWeight, bm25Weight, filter) {
    try {
      // Generate query embedding for vector search
      const queryVector = await this.embeddingsService.generateQueryEmbedding(
        query
      );

      // Perform hybrid search
      const results = await this.vectorStoreService.hybridSearch(
        queryVector,
        query,
        limit,
        vectorWeight,
        bm25Weight,
        filter
      );

      return results.map((result) => ({
        ...result,
        searchType: "hybrid",
      }));
    } catch (error) {
      logger.error("Hybrid search failed:", error);
      throw new Error(`Hybrid search failed: ${error.message}`);
    }
  }

  /**
   * Batch process user stories for indexing
   * @param {Array} userStories - Array of user stories
   * @param {Object} options - Processing options
   * @returns {Promise<Object>} - Processing result
   */
  async batchProcessUserStories(userStories, options = {}) {
    try {
      const { batchSize = 10, upsert = false } = options;

      if (!Array.isArray(userStories) || userStories.length === 0) {
        throw new Error("User stories must be a non-empty array");
      }

      logger.info("Starting batch processing", {
        storiesCount: userStories.length,
        batchSize,
        upsert,
      });

      const results = [];
      let processed = 0;

      for (let i = 0; i < userStories.length; i += batchSize) {
        const batch = userStories.slice(i, i + batchSize);

        // Generate embeddings for the batch
        const texts = batch.map((story) => story.text || story.summary || "");
        const embeddings = await this.embeddingsService.batchGenerateEmbeddings(
          texts
        );

        // Add embeddings to stories
        const documentsWithEmbeddings = batch.map((story, index) => ({
          ...story,
          embedding: embeddings[index],
          indexedAt: new Date().toISOString(),
        }));

        // Insert documents
        const insertResult = await this.vectorStoreService.insertDocuments(
          documentsWithEmbeddings,
          upsert
        );

        results.push(insertResult);
        processed += batch.length;

        logger.info("Batch processed", {
          batchNumber: Math.floor(i / batchSize) + 1,
          batchSize: batch.length,
          totalProcessed: processed,
          remaining: userStories.length - processed,
        });
      }

      const summary = {
        totalStories: userStories.length,
        processed,
        batchCount: results.length,
        success: processed === userStories.length,
        timestamp: new Date().toISOString(),
      };

      logger.info("Batch processing completed", summary);
      return summary;
    } catch (error) {
      logger.error("Batch processing failed:", error);
      throw error;
    }
  }

  /**
   * Health check for all services
   * @returns {Promise<Object>} - Health status of all services
   */
  async healthCheck() {
    try {
      const [embeddingsHealth, vectorStoreHealth, llmHealth] =
        await Promise.all([
          this.embeddingsService.healthCheck(),
          this.vectorStoreService.healthCheck(),
          this.llmService.healthCheck(),
        ]);

      const overallStatus =
        embeddingsHealth.status === "healthy" &&
        vectorStoreHealth.status === "healthy" &&
        llmHealth.status === "healthy"
          ? "healthy"
          : "degraded";

      return {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        services: {
          embeddings: embeddingsHealth,
          vectorStore: vectorStoreHealth,
          llm: llmHealth,
        },
      };
    } catch (error) {
      logger.error("Health check failed:", error);
      return {
        status: "error",
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }
}

module.exports = SearchOrchestrator;
