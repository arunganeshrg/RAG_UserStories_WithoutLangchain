const axios = require("axios");
const config = require("../config/config");
const logger = require("../config/logger");

class LLMService {
  constructor() {
    this.apiKey = config.groq.apiKey;
    this.apiUrl = config.groq.apiUrl;
    this.model = config.groq.model;
    this.maxTokens = config.groq.maxTokens;
    this.temperature = config.groq.temperature;
    this.axiosInstance = this.createAxiosInstance();
  }

  createAxiosInstance() {
    return axios.create({
      baseURL: this.apiUrl,
      timeout: 60000, // 60 seconds timeout for LLM requests
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Analyze user stories and find linked stories
   * @param {string} userStory - The user story to analyze
   * @param {Array} searchResults - Related search results
   * @returns {Promise<Object>} - Analysis result
   */
  async analyzeUserStory(userStory, searchResults = []) {
    try {
      if (!this.apiKey) {
        throw new Error("Groq API key not configured");
      }

      const systemPrompt = this.createSystemPrompt();
      const userPrompt = this.createUserPrompt(userStory, searchResults);

      const response = await this.axiosInstance.post("", {
        model: this.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        stream: false,
      });

      if (
        !response.data ||
        !response.data.choices ||
        response.data.choices.length === 0
      ) {
        throw new Error("Invalid response from Groq API");
      }

      const analysis = response.data.choices[0].message.content;

      // Log usage
      logger.info("User story analysis completed", {
        userStoryLength: userStory.length,
        searchResultsCount: searchResults.length,
        analysisLength: analysis.length,
        usage: response.data.usage,
      });

      return {
        analysis,
        userStory,
        searchResultsCount: searchResults.length,
        timestamp: new Date().toISOString(),
        model: this.model,
        usage: response.data.usage,
      };
    } catch (error) {
      logger.error("Error analyzing user story:", {
        error: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
      });

      if (error.response?.status === 401) {
        throw new Error("Invalid Groq API key");
      } else if (error.response?.status === 429) {
        throw new Error("Rate limit exceeded for Groq API");
      } else if (error.response?.status >= 500) {
        throw new Error("Groq API service unavailable");
      } else {
        throw error;
      }
    }
  }

  /**
   * Create system prompt for user story analysis
   * @returns {string} - System prompt
   */
  createSystemPrompt() {
    return `You are acting as a senior business analyst with 10+ years of experience in healthcare IT systems, specializing in EHR (Electronic Health Records), clinical workflow automation, and regulatory compliance (HIPAA, HL7, POPIA).

You are skilled in reviewing agile user stories for traceability, linkage analysis, and cross-functional dependency identification.

Your task is to analyze user stories and find linked/related stories based on:
- Functional dependencies
- Data relationships
- Workflow overlaps
- Compliance alignments
- Integration touchpoints

Provide analysis in this EXACT format:

New User Story Text:
[User story text]

For each related story found, provide detailed parameter analysis:

**Story [Number] Parameter Analysis:**
- Functional Dependency: [Description] (Score: X/20)
- Data Relationship: [Description] (Score: X/20)
- Workflow Overlap: [Description] (Score: X/20)
- Compliance Alignment: [Description] (Score: X/20)
- Integration Touchpoints: [Description] (Score: X/20)

Overall Linkage Confidence: X/100

[Repeat for each related story]

Be professional, analytical, and constructive. Emphasize specific, healthcare-domain linkages and provide detailed scoring rationale for each parameter.`;
  }

  /**
   * Create user prompt with story and search results
   * @param {string} userStory - The user story to analyze
   * @param {Array} searchResults - Related search results
   * @returns {string} - User prompt
   */
  createUserPrompt(userStory, searchResults) {
    let prompt = `Please analyze the following user story and identify linked/related stories:\n\n**New User Story:**\n${userStory}\n\n`;

    if (searchResults && searchResults.length > 0) {
      prompt += `**Related Stories Found:**\n`;
      searchResults.forEach((result, index) => {
        prompt += `\n${index + 1}. **Story ID:** ${result.storyId || "N/A"}\n`;
        prompt += `   **Summary:** ${result.summary || "N/A"}\n`;
        prompt += `   **Project:** ${result.projectName || "N/A"}\n`;
        prompt += `   **Priority:** ${result.priority || "N/A"}\n`;
        prompt += `   **Risk:** ${result.risk || "N/A"}\n`;
        prompt += `   **Text:** ${(result.text || "").substring(0, 200)}${
          result.text && result.text.length > 200 ? "..." : ""
        }\n`;
        prompt += `   **Similarity Score:** ${(result.score || 0).toFixed(
          3
        )}\n`;
      });
    }

    prompt += `\nPlease provide a comprehensive analysis of linkages between the new user story and the related stories found.`;

    return prompt;
  }

  /**
   * Generate summary for search results
   * @param {Array} searchResults - Search results to summarize
   * @param {string} query - Original search query
   * @returns {Promise<Object>} - Summary result
   */
  async summarizeSearchResults(searchResults, query) {
    try {
      if (!searchResults || searchResults.length === 0) {
        return {
          summary: "No search results to summarize.",
          resultsCount: 0,
          query,
          timestamp: new Date().toISOString(),
        };
      }

      const systemPrompt = `You are a healthcare IT business analyst. Summarize the search results for user stories in a clear, structured format. Focus on key themes, patterns, and insights.`;

      const userPrompt =
        `Query: "${query}"\n\nSearch Results (${searchResults.length} found):\n\n` +
        searchResults
          .map(
            (result, index) =>
              `${index + 1}. ${result.storyId || "N/A"}: ${
                result.summary || result.text || "N/A"
              } (Score: ${(result.score || 0).toFixed(3)})`
          )
          .join("\n") +
        "\n\nPlease provide a concise summary highlighting key themes, patterns, and insights from these user stories.";

      const response = await this.axiosInstance.post("", {
        model: this.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 1000,
        temperature: 0.3,
        stream: false,
      });

      const summary = response.data.choices[0].message.content;

      return {
        summary,
        resultsCount: searchResults.length,
        query,
        timestamp: new Date().toISOString(),
        model: this.model,
        usage: response.data.usage,
      };
    } catch (error) {
      logger.error("Error summarizing search results:", error);
      throw error;
    }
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

      // Test with a simple request
      const response = await this.axiosInstance.post("", {
        model: this.model,
        messages: [{ role: "user", content: "Hello, this is a test." }],
        max_tokens: 10,
        temperature: 0,
      });

      return {
        status: "healthy",
        model: this.model,
        apiUrl: this.apiUrl,
        responseReceived: !!response.data,
      };
    } catch (error) {
      return {
        status: "error",
        error: error.message,
      };
    }
  }
}

module.exports = LLMService;
