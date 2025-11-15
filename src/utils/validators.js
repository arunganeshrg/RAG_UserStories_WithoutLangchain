const Joi = require("joi");
const config = require("../config/config");

/**
 * Validation schema for search requests
 */
const searchRequestSchema = Joi.object({
  query: Joi.string().trim().min(1).max(1000).required().messages({
    "string.empty": "Query cannot be empty",
    "string.min": "Query must be at least 1 character long",
    "string.max": "Query cannot exceed 1000 characters",
    "any.required": "Query is required",
  }),

  searchType: Joi.string()
    .valid("vector", "bm25", "hybrid")
    .default("hybrid")
    .messages({
      "any.only": "Search type must be one of: vector, bm25, hybrid",
    }),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(config.search.maxLimit)
    .default(config.search.defaultLimit)
    .messages({
      "number.base": "Limit must be a number",
      "number.integer": "Limit must be an integer",
      "number.min": "Limit must be at least 1",
      "number.max": `Limit cannot exceed ${config.search.maxLimit}`,
    }),

  filter: Joi.object().default({}).messages({
    "object.base": "Filter must be an object",
  }),

  vectorWeight: Joi.number()
    .min(0)
    .max(1)
    .default(config.search.hybridWeights.defaultVectorWeight)
    .messages({
      "number.base": "Vector weight must be a number",
      "number.min": "Vector weight must be between 0 and 1",
      "number.max": "Vector weight must be between 0 and 1",
    }),

  bm25Weight: Joi.number()
    .min(0)
    .max(1)
    .default(config.search.hybridWeights.defaultBm25Weight)
    .messages({
      "number.base": "BM25 weight must be a number",
      "number.min": "BM25 weight must be between 0 and 1",
      "number.max": "BM25 weight must be between 0 and 1",
    }),

  includeAnalysis: Joi.boolean().default(true).messages({
    "boolean.base": "Include analysis must be a boolean",
  }),

  includeSummary: Joi.boolean().default(false).messages({
    "boolean.base": "Include summary must be a boolean",
  }),
});

/**
 * Validation schema for analysis requests
 */
const analysisRequestSchema = Joi.object({
  userStory: Joi.string().trim().min(10).max(5000).required().messages({
    "string.empty": "User story cannot be empty",
    "string.min": "User story must be at least 10 characters long",
    "string.max": "User story cannot exceed 5000 characters",
    "any.required": "User story is required",
  }),

  searchLimit: Joi.number().integer().min(1).max(20).default(5).messages({
    "number.base": "Search limit must be a number",
    "number.integer": "Search limit must be an integer",
    "number.min": "Search limit must be at least 1",
    "number.max": "Search limit cannot exceed 20",
  }),
});

/**
 * Validation schema for batch processing requests
 */
const batchProcessRequestSchema = Joi.object({
  userStories: Joi.array()
    .items(
      Joi.object({
        storyId: Joi.string().required(),
        text: Joi.string().min(1).max(5000),
        summary: Joi.string().max(500),
        projectName: Joi.string().max(100),
        priority: Joi.string().valid("low", "medium", "high", "critical"),
        risk: Joi.string().valid("low", "medium", "high", "critical"),
        metadata: Joi.object().default({}),
      }).or("text", "summary")
    )
    .min(1)
    .max(100)
    .required()
    .messages({
      "array.base": "User stories must be an array",
      "array.min": "At least one user story is required",
      "array.max": "Cannot process more than 100 user stories at once",
    }),

  options: Joi.object({
    batchSize: Joi.number().integer().min(1).max(50).default(10),
    upsert: Joi.boolean().default(false),
  }).default({}),
});

/**
 * Validate search request
 * @param {Object} data - Request data
 * @returns {Object} - Validation result
 */
function validateSearchRequest(data) {
  return searchRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
}

/**
 * Validate analysis request
 * @param {Object} data - Request data
 * @returns {Object} - Validation result
 */
function validateAnalysisRequest(data) {
  return analysisRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
}

/**
 * Validate batch process request
 * @param {Object} data - Request data
 * @returns {Object} - Validation result
 */
function validateBatchProcessRequest(data) {
  return batchProcessRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
}

/**
 * Generic validation middleware
 * @param {Object} schema - Joi validation schema
 * @returns {Function} - Express middleware function
 */
function validateRequest(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
          value: detail.context?.value,
        })),
      });
    }

    req.validatedBody = value;
    next();
  };
}

/**
 * Validate query parameters
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function validateQueryParams(req, res, next) {
  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number()
      .integer()
      .min(1)
      .max(config.search.maxLimit)
      .default(config.search.defaultLimit),
    sort: Joi.string().valid("score", "date", "priority").default("score"),
    order: Joi.string().valid("asc", "desc").default("desc"),
  });

  const { error, value } = schema.validate(req.query, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      error: "Invalid query parameters",
      details: error.details.map((detail) => detail.message),
    });
  }

  req.validatedQuery = value;
  next();
}

module.exports = {
  validateSearchRequest,
  validateAnalysisRequest,
  validateBatchProcessRequest,
  validateRequest,
  validateQueryParams,
  searchRequestSchema,
  analysisRequestSchema,
  batchProcessRequestSchema,
};
