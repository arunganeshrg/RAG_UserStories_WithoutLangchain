const config = {
  // Server configuration
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || "development",

  // MongoDB configuration
  mongodb: {
    uri: process.env.MONGODB_URI,
    dbName: process.env.DB_NAME || "rag_userstories",
    collectionName: process.env.COLLECTION_NAME || "stories",
    indexName: process.env.INDEX_NAME || "Vector_Index",
  },

  // Mistral AI configuration
  mistral: {
    apiKey: process.env.MISTRAL_API_KEY,
    apiUrl:
      process.env.MISTRAL_API_URL || "https://api.mistral.ai/v1/embeddings",
    model: "mistral-embed",
    maxConcurrentRequests: 64,
    maxRetries: 5,
    timeout: 120000,
  },

  // Groq configuration
  groq: {
    apiKey: process.env.GROQ_API_KEY,
    apiUrl:
      process.env.GROQ_API_URL ||
      "https://api.groq.com/openai/v1/chat/completions",
    model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    maxTokens: 4000,
    temperature: 0.1,
  },

  // Security configuration
  security: {
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  },

  // Search configuration
  search: {
    defaultLimit: parseInt(process.env.DEFAULT_SEARCH_LIMIT) || 10,
    maxLimit: parseInt(process.env.MAX_SEARCH_LIMIT) || 50,
    vectorDimensions: parseInt(process.env.VECTOR_DIMENSIONS) || 1024,
    hybridWeights: {
      defaultVectorWeight: 0.7,
      defaultBm25Weight: 0.3,
    },
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || "info",
    file: process.env.LOG_FILE || "logs/app.log",
  },
};

module.exports = config;
