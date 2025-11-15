# Postman Collection for User Stories Search API

This directory contains Postman collection and environment files for comprehensive testing of the User Stories Search System API.

## Files

- `User-Stories-Search-API.postman_collection.json` - Complete API collection with all endpoints
- `User-Stories-Search-Environment.postman_environment.json` - Environment variables for easy configuration

## Quick Setup

### 1. Import Collection and Environment

1. Open Postman
2. Click **Import** button
3. Select **File** tab
4. Import both JSON files from this directory
5. Select the "User Stories Search Environment" from the environment dropdown

### 2. Configure Environment Variables

Update the following variables in the environment:

- `baseUrl`: Set to your server URL (default: `http://localhost:3000`)
- `searchType`: Default search type (`vector`, `bm25`, or `hybrid`)
- `defaultLimit`: Default number of results to return
- `vectorWeight` and `bm25Weight`: Weights for hybrid search

### 3. Start Your Server

Make sure your User Stories Search System is running:

```bash
npm start
# or for development
npm run dev
```

## Collection Structure

### 🔧 System Information

- **Get API Information**: Basic API details and available endpoints
- **Get API Status**: System status, uptime, and environment info
- **Health Check**: Overall system health status
- **Health Check - Services Detail**: Detailed health info for each service

### 🔍 Search Operations

- **Vector Search**: Semantic similarity search using Mistral AI embeddings
- **BM25 Search**: Keyword-based search using MongoDB Atlas
- **Hybrid Search**: Combined vector and BM25 search
- **Unified Search**: Single endpoint supporting all search types

### 🧠 AI Analysis

- **Analyze User Story**: LLM-powered analysis to find linked stories and dependencies

### ⚡ Batch Operations

- **Batch Process User Stories**: Process multiple user stories for indexing

### 🧪 Test Cases

Pre-configured test scenarios:

- Healthcare Workflow Search
- EHR Integration Search
- Compliance and Security Search
- Emergency Medicine Analysis

### ❌ Error Handling Tests

Validation and error handling tests:

- Empty Query Test
- Invalid Search Type Test
- Excessive Limit Test
- Missing Required Fields
- Short User Story Analysis

### 📈 Load Testing

- **Rapid Search Requests**: For testing rate limiting and performance

## Usage Examples

### Basic Search

1. Select **Search Operations → Vector Search**
2. Review the pre-filled request body:
   ```json
   {
     "query": "As a daycare nurse, I want to record and manage my daily patient care activities...",
     "limit": 5,
     "includeAnalysis": true,
     "includeSummary": false,
     "filter": {
       "priority": "high"
     }
   }
   ```
3. Click **Send**
4. Review the response with search results and optional LLM analysis

### Hybrid Search with Custom Weights

1. Select **Search Operations → Hybrid Search**
2. Modify the request body:
   ```json
   {
     "query": "EHR integration API patient data",
     "limit": 10,
     "vectorWeight": 0.8,
     "bm25Weight": 0.2,
     "includeAnalysis": true,
     "includeSummary": true
   }
   ```
3. Click **Send**

### User Story Analysis

1. Select **AI Analysis → Analyze User Story**
2. Provide your user story:
   ```json
   {
     "userStory": "As an emergency physician, I want immediate access to patient allergies...",
     "searchLimit": 5
   }
   ```
3. Click **Send**
4. Review the detailed LLM analysis with linkages and recommendations

## Response Examples

### Successful Search Response

```json
{
  "success": true,
  "data": {
    "query": "patient care nursing workflow",
    "searchType": "hybrid",
    "results": [
      {
        "_id": "...",
        "storyId": "US-001",
        "text": "As a daycare nurse...",
        "summary": "Nurse workflow for patient care...",
        "score": 0.856,
        "hybridScore": 0.789,
        "vectorScore": 0.823,
        "bm25Score": 0.756
      }
    ],
    "resultsCount": 5,
    "executionTimeMs": 245,
    "analysis": {
      "analysis": "**Parameter Analysis:**\n- Functional Dependency: ...",
      "model": "llama-3.1-8b-instant",
      "usage": { "total_tokens": 1250 }
    }
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    {
      "field": "query",
      "message": "Query cannot be empty",
      "value": ""
    }
  ]
}
```

## Testing Workflows

### 1. Basic API Validation

Run these requests in order:

1. **System Information → Get API Information**
2. **System Information → Health Check**
3. **Search Operations → Vector Search**
4. **AI Analysis → Analyze User Story**

### 2. Search Comparison

Test different search types with the same query:

1. **Search Operations → Vector Search**
2. **Search Operations → BM25 Search**
3. **Search Operations → Hybrid Search**

Compare results and scores to understand each approach.

### 3. Error Handling Validation

Run all requests in **Error Handling Tests** folder to validate:

- Input validation
- Rate limiting
- Error messaging
- HTTP status codes

### 4. Performance Testing

Use **Load Testing → Rapid Search Requests** with Postman Runner:

1. Select the request
2. Click **Runner**
3. Set iterations (e.g., 50)
4. Set delay between requests (e.g., 100ms)
5. Run to test rate limiting

## Environment Configuration

### Development Environment

```json
{
  "baseUrl": "http://localhost:3000",
  "searchType": "hybrid",
  "defaultLimit": "10"
}
```

### Production Environment

```json
{
  "baseUrl": "https://your-production-domain.com",
  "searchType": "hybrid",
  "defaultLimit": "10"
}
```

### Testing with Different Search Types

Use collection variables to test different configurations:

- Set `searchType` to `vector`, `bm25`, or `hybrid`
- Adjust `vectorWeight` and `bm25Weight` for hybrid searches
- Modify `defaultLimit` for different result set sizes

## Advanced Usage

### Custom Test Scripts

Add test scripts to validate responses:

```javascript
// Test script example for search requests
pm.test("Status code is 200", function () {
  pm.response.to.have.status(200);
});

pm.test("Response has success field", function () {
  pm.expect(pm.response.json()).to.have.property("success");
});

pm.test("Search results are returned", function () {
  var jsonData = pm.response.json();
  pm.expect(jsonData.data).to.have.property("results");
  pm.expect(jsonData.data.results).to.be.an("array");
});

pm.test("Execution time is reasonable", function () {
  var jsonData = pm.response.json();
  pm.expect(jsonData.data.executionTimeMs).to.be.below(5000);
});
```

### Dynamic Variables

Use Postman's dynamic variables for varied testing:

- `{{$randomInt}}` - Random integer
- `{{$timestamp}}` - Current timestamp
- `{{$randomWord}}` - Random word
- `{{$randomUUID}}` - Random UUID

Example:

```json
{
  "query": "test query {{$randomWord}} {{$randomInt}}",
  "storyId": "US-TEST-{{$timestamp}}"
}
```

## Troubleshooting

### Common Issues

1. **Connection Refused**

   - Ensure the server is running on the correct port
   - Check firewall settings
   - Verify the `baseUrl` in environment

2. **Rate Limiting Errors (429)**

   - Wait for the rate limit window to reset
   - Reduce request frequency in tests
   - Check rate limit configuration

3. **Validation Errors (400)**

   - Check request body format
   - Ensure required fields are present
   - Validate field types and constraints

4. **Service Unavailable (503)**
   - Check system health endpoint
   - Verify database connectivity
   - Ensure API keys are configured

### Debug Tips

1. **Check Console Logs**: Review Postman console for detailed request/response info
2. **Use Health Check**: Always start with health check to verify system status
3. **Test Incrementally**: Start with simple requests before complex scenarios
4. **Monitor Server Logs**: Check application logs for detailed error information

## Contributing

When adding new endpoints to the API:

1. Add corresponding requests to the collection
2. Include example request bodies
3. Add appropriate test cases
4. Update environment variables if needed
5. Document any new response formats

## Support

For issues with the Postman collection:

1. Verify your environment configuration
2. Check the API documentation in the main README
3. Test endpoints individually before running complex workflows
4. Review server logs for detailed error information
