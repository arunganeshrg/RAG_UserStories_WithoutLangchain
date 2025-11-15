# User Stories Search System

A production-ready search system with vector, BM25, and hybrid search capabilities for user stories analysis.

## Features

- **Vector Search**: Semantic similarity using Mistral AI embeddings
- **BM25 Search**: Keyword matching using MongoDB Atlas
- **Hybrid Search**: Combines both approaches for optimal results
- **LLM Analysis**: User story analysis using Groq's LLaMA model
- **Modern UI**: Clean interface with Tailwind CSS
- **Production Ready**: Error handling, logging, rate limiting, security

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Search API     │    │   Services      │
│                 │    │                  │    │                 │
│ • Search UI     │◄──►│ • REST Endpoints │◄──►│ • EmbeddingsService
│ • Results       │    │ • Validation     │    │ • VectorStoreService
│ • LLM Analysis  │    │ • Rate Limiting  │    │ • LLMService    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   MongoDB Atlas  │
                       │                  │
                       │ • Vector Store   │
                       │ • BM25 Index     │
                       │ • User Stories   │
                       └──────────────────┘
```

## Tech Stack

- **Backend**: Node.js, Express
- **Database**: MongoDB Atlas with Vector Search
- **AI Services**: Mistral AI (embeddings), Groq (LLM)
- **Frontend**: Vanilla JS, Tailwind CSS
- **Security**: Helmet, CORS, Rate Limiting

## Getting Started

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Environment Setup**

   ```bash
   cp .env.example .env
   # Edit .env with your API keys and database URL
   ```

3. **Build CSS**

   ```bash
   npm run build:css
   ```

4. **Start Development Server**

   ```bash
   npm run dev
   ```

5. **Access Application**
   Open `http://localhost:3000` in your browser

## Environment Variables

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB Atlas
MONGODB_URI=mongodb+srv://...
DB_NAME=rag_userstories
COLLECTION_NAME=stories
INDEX_NAME=user_story_index_vector
BM25_INDEX_NAME=BM25_Search

# AI Services
MISTRAL_API_KEY=your_mistral_key
MISTRAL_API_URL=https://api.mistral.ai/v1/embeddings
GROQ_API_KEY=your_groq_key
GROQ_API_URL=https://api.groq.com/openai/v1/chat/completions
GROQ_MODEL=llama-3.1-8b-instant

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Search Configuration
DEFAULT_SEARCH_LIMIT=10
MAX_SEARCH_LIMIT=50
VECTOR_DIMENSIONS=1024

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

## API Endpoints

### Search Endpoints

- `POST /api/search` - Unified search endpoint (supports vector, BM25, hybrid)
- `POST /api/search/vector` - Vector similarity search
- `POST /api/search/bm25` - Keyword search using Atlas Search
- `POST /api/search/hybrid` - Combined vector + BM25 search

### Analysis Endpoints

- `POST /api/analyze/story` - LLM analysis of user stories

### Batch Processing

- `POST /api/batch/process` - Process multiple user stories

### Health Endpoints

- `GET /api/health` - Basic health check
- `GET /api/health/services` - Detailed service status

## Usage Examples

### Unified Search (Recommended)

```javascript
const response = await fetch("/api/search", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "patient care activities",
    searchType: "hybrid", // "vector", "bm25", or "hybrid"
    limit: 5,
    includeAnalysis: true,
    vectorWeight: 0.7, // For hybrid search
  }),
});
```

### Vector Search

```javascript
const response = await fetch("/api/search/vector", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "patient care activities",
    limit: 5,
  }),
});
```

### Hybrid Search

```javascript
const response = await fetch("/api/search", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "daycare nurse workflow",
    searchType: "hybrid",
    limit: 10,
    vectorWeight: 0.7,
    includeAnalysis: true,
  }),
});
```

## Database Setup

### Initial Setup

1. **Create MongoDB Atlas Account** and cluster
2. **Run database setup scripts**:

   ```bash
   # Check database connection
   node scripts/check-database.js

   # Create vector and BM25 indexes
   node scripts/setup-indexes.js

   # Seed sample data
   node sample-data/seed-database.js
   ```

### Required Indexes

The system requires these MongoDB indexes:

- **Vector Index**: `user_story_index_vector` (for semantic search)
- **BM25 Index**: `BM25_Search` (for keyword search)
- **Text Index**: Fallback for basic text search

## API Testing

### Postman Collection

The project includes a complete Postman collection for API testing:

```bash
postman/
├── User-Stories-Search-API.postman_collection.json
├── User-Stories-Search-Environment.postman_environment.json
├── README.md
└── api-test-runner.js
```

Import the collection and environment into Postman for comprehensive API testing.

## Development

### Running Tests

```bash
npm test
```

### Code Structure

```
src/
├── config/          # Configuration files
│   ├── config.js    # Main configuration
│   ├── database.js  # MongoDB connection
│   └── logger.js    # Winston logging setup
├── controllers/     # Route controllers
├── middleware/      # Express middleware
├── services/        # Business logic services
│   ├── embeddingsService.js    # Mistral AI integration
│   ├── vectorStoreService.js   # MongoDB vector operations
│   ├── llmService.js          # Groq LLM integration
│   └── searchOrchestrator.js  # Search coordination
├── routes/          # API routes
├── utils/           # Utility functions
└── server.js        # Application entry point

public/
├── css/             # Tailwind CSS files
├── js/              # Frontend JavaScript
└── index.html       # Main HTML file

scripts/             # Database setup scripts
├── check-database.js
├── create-vector-index.js
└── setup-indexes.js

postman/             # API testing
├── User-Stories-Search-API.postman_collection.json
├── User-Stories-Search-Environment.postman_environment.json
└── README.md

sample-data/         # Sample data and seeding
tests/               # Jest test files
```

## Production Deployment

1. **Environment**: Set `NODE_ENV=production`
2. **Database**: Configure MongoDB Atlas with proper indexes
3. **Security**: Review and update security configurations
4. **Monitoring**: Set up logging and monitoring
5. **Scaling**: Configure load balancing if needed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**

   - Verify `MONGODB_URI` in `.env`
   - Check network access and IP whitelist in Atlas
   - Run `node scripts/check-database.js` to test connection

2. **Vector Search Not Working**

   - Ensure vector index `user_story_index_vector` exists
   - Run `node scripts/setup-indexes.js` to create indexes
   - Check vector dimensions match (1024 for Mistral)

3. **API Key Errors**

   - Verify `MISTRAL_API_KEY` and `GROQ_API_KEY` are correct
   - Check API key permissions and quotas
   - Test with `/api/health/services` endpoint

4. **Build Issues**
   - Run `npm run build:css` to compile Tailwind
   - Check Node.js version compatibility (14+ required)
   - Clear `node_modules` and reinstall if needed

## Additional Documentation

- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production deployment guide
- **[postman/README.md](postman/README.md)** - API testing instructions
- **[sample-data/](sample-data/)** - Database seeding information
