const dbConnection = require("../config/database");
const config = require("../config/config");
const logger = require("../config/logger");

class VectorStoreService {
  constructor() {
    this.collectionName = config.mongodb.collectionName;
    this.indexName = config.mongodb.indexName;
  }

  getCollection() {
    return dbConnection.getCollection(this.collectionName);
  }

  /**
   * Vector similarity search
   * @param {number[]} queryVector - Query embedding vector
   * @param {number} limit - Number of results to return
   * @param {Object} filter - Optional filter criteria
   * @returns {Promise<Array>} - Array of search results
   */
  async vectorSearch(
    queryVector,
    limit = config.search.defaultLimit,
    filter = {}
  ) {
    try {
      const collection = this.getCollection();

      // Build vector search pipeline
      const pipeline = [
        {
          $vectorSearch: {
            index: this.indexName,
            path: "embedding",
            queryVector: queryVector,
            numCandidates: limit * 10,
            limit: limit,
            ...(Object.keys(filter).length > 0 && { filter }),
          },
        },
        {
          $addFields: {
            score: { $meta: "vectorSearchScore" },
          },
        },
        {
          $project: {
            _id: 1,
            text: 1,
            storyId: 1,
            summary: 1,
            projectName: 1,
            priority: 1,
            risk: 1,
            metadata: 1,
            score: 1,
          },
        },
      ];

      const results = await collection.aggregate(pipeline).toArray();

      logger.info("Vector search completed", {
        queryVectorLength: queryVector.length,
        resultsCount: results.length,
        limit,
        filter,
      });

      return results;
    } catch (error) {
      logger.error("Vector search failed:", error);
      throw new Error(`Vector search failed: ${error.message}`);
    }
  }

  /**
   * BM25 text search
   * @param {string} query - Search query text
   * @param {number} limit - Number of results to return
   * @param {Object} filter - Optional filter criteria
   * @returns {Promise<Array>} - Array of search results
   */
  async bm25Search(query, limit = config.search.defaultLimit, filter = {}) {
    try {
      const collection = this.getCollection();

      // Atlas Search pipeline for BM25 scoring
      const pipeline = [
        {
          $search: {
            index: "BM25_Search",
            text: {
              query: query,
              path: [
                "text",
                "summary",
                "storyId",
                "projectName",
                "metadata.tags",
              ],
              score: { boost: { value: 1.0 } },
            },
          },
        },
        {
          $addFields: {
            bm25Score: { $meta: "searchScore" },
          },
        },
        {
          $limit: limit,
        },
      ];

      // Add filter stage if provided
      if (Object.keys(filter).length > 0) {
        pipeline.splice(1, 0, { $match: filter });
      }

      logger.info(`Performing Atlas Search BM25 query: "${query}"`);
      const results = await collection.aggregate(pipeline).toArray();

      // Normalize BM25 scores to 0-1 range
      if (results.length > 0) {
        const maxScore = Math.max(...results.map((r) => r.bm25Score || 0));
        const minScore = Math.min(...results.map((r) => r.bm25Score || 0));
        const scoreRange = maxScore - minScore;

        results.forEach((result) => {
          if (result.bm25Score !== undefined) {
            // Normalize to 0-1 range, but keep original score for reference
            const originalScore = result.bm25Score;
            result.bm25Score =
              scoreRange > 0 ? (originalScore - minScore) / scoreRange : 1.0;
            result.originalBm25Score = originalScore; // Keep original for debugging
          }
        });

        logger.info(
          `BM25 scores normalized. Original range: ${minScore.toFixed(
            3
          )} - ${maxScore.toFixed(3)}`
        );
      }

      logger.info(`BM25 search returned ${results.length} results`);
      return results;
    } catch (error) {
      logger.warn(
        `Atlas Search BM25 failed: ${error.message}. Falling back to text search.`
      );
      return await this.fallbackTextSearch(query, limit, filter);
    }
  }

  /**
   * Fallback text search using MongoDB text index
   * @param {string} query - Search query text
   * @param {number} limit - Number of results to return
   * @param {Object} filter - Optional filter criteria
   * @returns {Promise<Array>} - Array of search results
   */
  async fallbackTextSearch(query, limit, filter) {
    try {
      const collection = this.getCollection();

      const searchFilter = {
        $text: { $search: query },
        ...filter,
      };

      const results = await collection
        .find(searchFilter, {
          score: { $meta: "textScore" },
        })
        .sort({ score: { $meta: "textScore" } })
        .limit(limit)
        .project({
          _id: 1,
          text: 1,
          storyId: 1,
          summary: 1,
          projectName: 1,
          priority: 1,
          risk: 1,
          metadata: 1,
          score: { $meta: "textScore" },
        })
        .toArray();

      // Normalize text scores to 0-1 range and map to bm25Score
      if (results.length > 0) {
        const maxScore = Math.max(...results.map((r) => r.score || 0));
        const minScore = Math.min(...results.map((r) => r.score || 0));
        const scoreRange = maxScore - minScore;

        results.forEach((result) => {
          if (result.score !== undefined) {
            // Normalize to 0-1 range
            const originalScore = result.score;
            result.bm25Score =
              scoreRange > 0 ? (originalScore - minScore) / scoreRange : 1.0;
            result.originalTextScore = originalScore; // Keep original for debugging
            // Remove the generic 'score' field to avoid confusion
            delete result.score;
          }
        });

        logger.info(
          `Text scores normalized. Original range: ${minScore.toFixed(
            3
          )} - ${maxScore.toFixed(3)}`
        );
      }

      return results;
    } catch (error) {
      logger.error("Fallback text search failed:", error);
      throw new Error(`Text search failed: ${error.message}`);
    }
  }

  /**
   * Hybrid search combining vector and BM25 search
   * @param {number[]} queryVector - Query embedding vector
   * @param {string} queryText - Query text
   * @param {number} limit - Number of results to return
   * @param {number} vectorWeight - Weight for vector search (0-1)
   * @param {number} bm25Weight - Weight for BM25 search (0-1)
   * @param {Object} filter - Optional filter criteria
   * @returns {Promise<Array>} - Array of combined search results
   */
  async hybridSearch(
    queryVector,
    queryText,
    limit = config.search.defaultLimit,
    vectorWeight = config.search.hybridWeights.defaultVectorWeight,
    bm25Weight = config.search.hybridWeights.defaultBm25Weight,
    filter = {}
  ) {
    try {
      // Normalize weights
      const totalWeight = vectorWeight + bm25Weight;
      const normalizedVectorWeight = vectorWeight / totalWeight;
      const normalizedBm25Weight = bm25Weight / totalWeight;

      // Perform both searches in parallel
      const [vectorResults, bm25Results] = await Promise.all([
        this.vectorSearch(queryVector, limit * 2, filter),
        this.bm25Search(queryText, limit * 2, filter),
      ]);

      // Combine and score results
      const combinedResults = this.combineSearchResults(
        vectorResults,
        bm25Results,
        normalizedVectorWeight,
        normalizedBm25Weight
      );

      // Sort by combined score and limit results
      const sortedResults = combinedResults
        .sort((a, b) => b.hybridScore - a.hybridScore)
        .slice(0, limit);

      logger.info("Hybrid search completed", {
        vectorResultsCount: vectorResults.length,
        bm25ResultsCount: bm25Results.length,
        combinedResultsCount: sortedResults.length,
        vectorWeight: normalizedVectorWeight,
        bm25Weight: normalizedBm25Weight,
        limit,
      });

      return sortedResults;
    } catch (error) {
      logger.error("Hybrid search failed:", error);
      throw new Error(`Hybrid search failed: ${error.message}`);
    }
  }

  /**
   * Combine results from vector and BM25 search
   * @param {Array} vectorResults - Vector search results
   * @param {Array} bm25Results - BM25 search results
   * @param {number} vectorWeight - Weight for vector scores
   * @param {number} bm25Weight - Weight for BM25 scores
   * @returns {Array} - Combined results with hybrid scores
   */
  combineSearchResults(vectorResults, bm25Results, vectorWeight, bm25Weight) {
    const resultMap = new Map();

    // Normalize vector scores (0-1)
    const maxVectorScore = Math.max(...vectorResults.map((r) => r.score || 0));
    vectorResults.forEach((result) => {
      const normalizedScore =
        maxVectorScore > 0 ? (result.score || 0) / maxVectorScore : 0;
      resultMap.set(result._id.toString(), {
        ...result,
        vectorScore: normalizedScore,
        bm25Score: 0,
        hybridScore: normalizedScore * vectorWeight,
      });
    });

    // Normalize BM25 scores (0-1)
    const maxBm25Score = Math.max(...bm25Results.map((r) => r.score || 0));
    bm25Results.forEach((result) => {
      const normalizedScore =
        maxBm25Score > 0 ? (result.score || 0) / maxBm25Score : 0;
      const id = result._id.toString();

      if (resultMap.has(id)) {
        // Update existing result
        const existing = resultMap.get(id);
        existing.bm25Score = normalizedScore;
        existing.hybridScore =
          existing.vectorScore * vectorWeight + normalizedScore * bm25Weight;
      } else {
        // Add new result
        resultMap.set(id, {
          ...result,
          vectorScore: 0,
          bm25Score: normalizedScore,
          hybridScore: normalizedScore * bm25Weight,
        });
      }
    });

    return Array.from(resultMap.values());
  }

  /**
   * Insert or update documents in the vector store
   * @param {Array} documents - Documents to insert
   * @param {boolean} upsert - Whether to upsert documents
   * @returns {Promise<Object>} - Insert result
   */
  async insertDocuments(documents, upsert = false) {
    try {
      const collection = this.getCollection();

      if (upsert) {
        const operations = documents.map((doc) => ({
          updateOne: {
            filter: { storyId: doc.storyId },
            update: { $set: doc },
            upsert: true,
          },
        }));

        const result = await collection.bulkWrite(operations);

        logger.info("Documents upserted", {
          documentsCount: documents.length,
          upsertedCount: result.upsertedCount,
          modifiedCount: result.modifiedCount,
        });

        return result;
      } else {
        const result = await collection.insertMany(documents);

        logger.info("Documents inserted", {
          documentsCount: documents.length,
          insertedCount: result.insertedCount,
        });

        return result;
      }
    } catch (error) {
      logger.error("Failed to insert documents:", error);
      throw new Error(`Failed to insert documents: ${error.message}`);
    }
  }

  /**
   * Health check for the service
   * @returns {Promise<Object>} - Service health status
   */
  async healthCheck() {
    try {
      const collection = this.getCollection();

      // Check collection existence and count
      const count = await collection.countDocuments();

      // Check indexes
      const indexes = await collection.indexes();
      const hasVectorIndex = indexes.some(
        (index) => index.name === this.indexName
      );

      return {
        status: "healthy",
        collection: this.collectionName,
        documentCount: count,
        hasVectorIndex,
        indexes: indexes.length,
      };
    } catch (error) {
      logger.error("VectorStore health check failed:", error);
      return {
        status: "error",
        error: error.message,
      };
    }
  }
}

module.exports = VectorStoreService;
