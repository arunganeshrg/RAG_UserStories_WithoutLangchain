const axios = require("axios");
const config = require("../config/config");
const logger = require("../config/logger");

class EmbeddingsService {
  constructor() {
    this.apiKey = config.mistral.apiKey;
    this.apiUrl = config.mistral.apiUrl;
    this.model = config.mistral.model;
    this.axiosInstance = this.createAxiosInstance();
  }

  createAxiosInstance() {
    return axios.create({
      baseURL: this.apiUrl,
      timeout: config.mistral.timeout,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Generate embeddings for given text
   * @param {string|string[]} input - Text or array of texts to embed
   * @returns {Promise<number[]|number[][]>} - Embedding vector(s)
   */
  async generateEmbeddings(input) {
    try {
      if (!this.apiKey) {
        throw new Error("Mistral API key not configured");
      }

      const isArray = Array.isArray(input);
      const texts = isArray ? input : [input];

      // Validate input
      if (texts.length === 0) {
        throw new Error("Input cannot be empty");
      }

      if (
        texts.some(
          (text) => typeof text !== "string" || text.trim().length === 0
        )
      ) {
        throw new Error("All inputs must be non-empty strings");
      }

      const response = await this.axiosInstance.post("", {
        model: this.model,
        input: texts,
        encoding_format: "float",
      });

      if (!response.data || !response.data.data) {
        throw new Error("Invalid response from Mistral API");
      }

      const embeddings = response.data.data.map((item) => item.embedding);

      // Log usage
      logger.info("Generated embeddings", {
        inputCount: texts.length,
        inputLengths: texts.map((t) => t.length),
        embeddingDimensions: embeddings[0]?.length || 0,
        usage: response.data.usage,
      });

      return isArray ? embeddings : embeddings[0];
    } catch (error) {
      logger.error("Error generating embeddings:", {
        error: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
      });

      if (error.response?.status === 401) {
        throw new Error("Invalid Mistral API key");
      } else if (error.response?.status === 429) {
        throw new Error("Rate limit exceeded for Mistral API");
      } else if (error.response?.status >= 500) {
        throw new Error("Mistral API service unavailable");
      } else {
        throw error;
      }
    }
  }

  /**
   * Generate embedding for search query
   * @param {string} query - Search query text
   * @returns {Promise<number[]>} - Embedding vector
   */
  async generateQueryEmbedding(query) {
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      throw new Error("Query must be a non-empty string");
    }

    return await this.generateEmbeddings(query.trim());
  }

  /**
   * Batch generate embeddings for multiple texts
   * @param {string[]} texts - Array of texts
   * @param {number} batchSize - Batch size for processing
   * @returns {Promise<number[][]>} - Array of embedding vectors
   */
  async batchGenerateEmbeddings(texts, batchSize = 10) {
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new Error("Texts must be a non-empty array");
    }

    const results = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const embeddings = await this.generateEmbeddings(batch);
      results.push(...embeddings);
    }

    return results;
  }

  /**
   * Health check for the service
   * @returns {Promise<Object>} - Service health status
   */
  async healthCheck() {
    try {
      if (!this.apiKey) {
        return {
          status: "error",
          error: "API key not configured",
        };
      }

      // Test with a simple embedding request
      const testEmbedding = await this.generateEmbeddings("test");

      return {
        status: "healthy",
        model: this.model,
        embeddingDimensions: testEmbedding.length,
        apiUrl: this.apiUrl,
      };
    } catch (error) {
      return {
        status: "error",
        error: error.message,
      };
    }
  }
}

module.exports = EmbeddingsService;
