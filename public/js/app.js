class UserStoriesSearchApp {
  constructor() {
    this.apiBaseUrl = "/api";
    this.currentSearchData = null;
    this.init();
  }

  init() {
    this.initializeElements();
    this.attachEventListeners();
    this.initializeLucideIcons();
    this.updateSearchTypeOptions();
    this.performHealthCheck();
  }

  initializeElements() {
    // Form elements
    this.searchForm = document.getElementById("searchForm");
    this.queryInput = document.getElementById("query");
    this.searchTypeSelect = document.getElementById("searchType");
    this.limitSelect = document.getElementById("limit");
    this.vectorWeightSelect = document.getElementById("vectorWeight");
    this.vectorWeightDiv = document.getElementById("vectorWeightDiv");
    this.searchButton = document.getElementById("searchButton");

    // Display elements
    this.loadingState = document.getElementById("loadingState");
    this.resultsSection = document.getElementById("resultsSection");
    this.errorState = document.getElementById("errorState");
    this.errorMessage = document.getElementById("errorMessage");
    this.searchResults = document.getElementById("searchResults");
    this.analysisSection = document.getElementById("analysisSection");
    this.analysisContent = document.getElementById("analysisContent");

    // Metadata elements
    this.resultsCount = document.getElementById("resultsCount");
    this.executionTime = document.getElementById("executionTime");
    this.searchTypeDisplay = document.getElementById("searchTypeDisplay");
    this.timestamp = document.getElementById("timestamp");

    // Health check elements
    this.healthCheckBtn = document.getElementById("healthCheckBtn");
    this.healthIndicator = document.getElementById("healthIndicator");
    this.healthModal = document.getElementById("healthModal");
    this.healthContent = document.getElementById("healthContent");
    this.closeHealthModal = document.getElementById("closeHealthModal");
  }

  attachEventListeners() {
    this.searchForm.addEventListener("submit", (e) => this.handleSearch(e));
    this.searchTypeSelect.addEventListener("change", () =>
      this.updateSearchTypeOptions()
    );
    this.healthCheckBtn.addEventListener("click", () => this.showHealthModal());
    this.closeHealthModal.addEventListener("click", () =>
      this.hideHealthModal()
    );

    // Close modal on outside click
    this.healthModal.addEventListener("click", (e) => {
      if (e.target === this.healthModal) {
        this.hideHealthModal();
      }
    });
  }

  initializeLucideIcons() {
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  updateSearchTypeOptions() {
    const searchType = this.searchTypeSelect.value;
    if (searchType === "hybrid") {
      this.vectorWeightDiv.style.display = "block";
    } else {
      this.vectorWeightDiv.style.display = "none";
    }
  }

  async handleSearch(event) {
    event.preventDefault();

    const query = this.queryInput.value.trim();
    if (!query) {
      this.showError("Please enter a search query.");
      return;
    }

    this.showLoading();

    try {
      const searchData = this.getSearchFormData();
      const response = await this.performSearch(searchData);
      this.displayResults(response);
    } catch (error) {
      this.showError(error.message);
    }
  }

  getSearchFormData() {
    const searchType = this.searchTypeSelect.value;
    const vectorWeight = parseFloat(this.vectorWeightSelect.value);
    const bm25Weight = 1 - vectorWeight;

    return {
      query: this.queryInput.value.trim(),
      searchType: searchType,
      limit: parseInt(this.limitSelect.value),
      vectorWeight: searchType === "hybrid" ? vectorWeight : undefined,
      bm25Weight: searchType === "hybrid" ? bm25Weight : undefined,
      includeAnalysis: true, // Always include analysis
    };
  }

  async performSearch(searchData) {
    const response = await fetch(`${this.apiBaseUrl}/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(searchData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.message || `Search failed: ${response.statusText}`
      );
    }

    return await response.json();
  }

  displayResults(response) {
    if (!response.success) {
      this.showError(response.error || "Search failed");
      return;
    }

    this.currentSearchData = response.data;
    this.hideLoading();
    this.hideError();
    this.showResults();

    this.updateMetadata(response.data);
    this.displaySearchResults(response.data.results);

    if (response.data.analysis) {
      this.displayAnalysis(response.data.analysis);
    }

    if (response.data.summary) {
      this.displaySummary(response.data.summary);
    }
  }

  updateMetadata(data) {
    this.resultsCount.textContent = data.resultsCount || 0;
    this.executionTime.textContent = `${data.executionTimeMs || 0}ms`;
    this.searchTypeDisplay.textContent = (data.searchType || "").toUpperCase();

    if (data.timestamp) {
      const time = new Date(data.timestamp).toLocaleTimeString();
      this.timestamp.textContent = time;
    }
  }

  displaySearchResults(results) {
    this.searchResults.innerHTML = "";

    if (!results || results.length === 0) {
      this.searchResults.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i data-lucide="search" class="w-12 h-12 mx-auto mb-4 opacity-50"></i>
                    <p>No results found. Try adjusting your search query or type.</p>
                </div>
            `;
      this.initializeLucideIcons();
      return;
    }

    results.forEach((result, index) => {
      const resultElement = this.createResultElement(result, index);
      this.searchResults.appendChild(resultElement);
    });

    this.initializeLucideIcons();
  }

  createResultElement(result, index) {
    const scoreColor = this.getScoreColor(result.score);
    const priorityBadge = this.getPriorityBadge(result.priority);
    const riskBadge = this.getRiskBadge(result.risk);

    const div = document.createElement("div");
    div.className = "search-result";
    div.innerHTML = `
            <div class="flex justify-between items-start mb-3">
                <div class="flex-1">
                    <h3 class="font-semibold text-gray-900 mb-1">
                        ${result.storyId || `Result #${index + 1}`}
                    </h3>
                    <p class="text-sm text-gray-600 mb-2">${
                      result.projectName || "Unknown Project"
                    }</p>
                </div>
                <div class="flex items-center space-x-2">
                    ${priorityBadge}
                    ${riskBadge}
                    <span class="badge badge-primary">
                        Score: ${(result.score || 0).toFixed(3)}
                    </span>
                </div>
            </div>
            
            ${
              result.summary
                ? `
                <div class="mb-3">
                    <h4 class="text-sm font-medium text-gray-700 mb-1">Summary</h4>
                    <p class="text-sm text-gray-600">${this.truncateText(
                      result.summary,
                      150
                    )}</p>
                </div>
            `
                : ""
            }
            
            <div class="mb-3">
                <h4 class="text-sm font-medium text-gray-700 mb-1">Details</h4>
                <p class="text-sm text-gray-600">${this.truncateText(
                  result.text,
                  300
                )}</p>
            </div>
            
            ${this.createScoreBreakdown(result)}
            
            <div class="mt-3 pt-3 border-t border-blue-200 flex justify-between items-center text-xs text-gray-500">
                <span>Search Type: ${result.searchType || "N/A"}</span>
                ${
                  result._id
                    ? `<span>ID: ${result._id
                        .toString()
                        .substring(0, 8)}...</span>`
                    : ""
                }
            </div>
        `;

    return div;
  }

  createScoreBreakdown(result) {
    if (!result.hybridScore && !result.vectorScore && !result.bm25Score) {
      return "";
    }

    let breakdown =
      '<div class="mt-3"><h5 class="text-xs font-medium text-gray-600 mb-2">Score Breakdown</h5><div class="space-y-1">';

    if (result.vectorScore !== undefined) {
      const vectorPercent = (result.vectorScore * 100).toFixed(1);
      breakdown += `
                <div class="flex justify-between text-xs">
                    <span>Vector:</span>
                    <span>${vectorPercent}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill bg-blue-500" style="width: ${vectorPercent}%"></div>
                </div>
            `;
    }

    if (result.bm25Score !== undefined) {
      const bm25Percent = (result.bm25Score * 100).toFixed(1);
      breakdown += `
                <div class="flex justify-between text-xs">
                    <span>BM25:</span>
                    <span>${bm25Percent}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill bg-green-500" style="width: ${bm25Percent}%"></div>
                </div>
            `;
    }

    if (result.hybridScore !== undefined) {
      const hybridPercent = (result.hybridScore * 100).toFixed(1);
      breakdown += `
                <div class="flex justify-between text-xs">
                    <span>Hybrid:</span>
                    <span>${hybridPercent}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill bg-purple-500" style="width: ${hybridPercent}%"></div>
                </div>
            `;
    }

    breakdown += "</div></div>";
    return breakdown;
  }

  displayAnalysis(analysis) {
    if (!analysis || !analysis.analysis) {
      this.analysisSection.style.display = "none";
      return;
    }

    this.analysisSection.style.display = "block";

    // Parse and format the analysis into structured cards
    const structuredAnalysis = this.parseStructuredAnalysis(analysis.analysis);
    this.analysisContent.innerHTML = structuredAnalysis;

    // Add metadata
    if (analysis.usage || analysis.model) {
      const metadata = document.createElement("div");
      metadata.className =
        "mt-4 pt-4 border-t border-indigo-200 text-xs text-gray-600";
      metadata.innerHTML = `
                <div class="flex justify-between">
                    <span>Model: ${analysis.model || "N/A"}</span>
                    <span>Generated: ${
                      analysis.timestamp
                        ? new Date(analysis.timestamp).toLocaleString()
                        : "N/A"
                    }</span>
                </div>
                ${
                  analysis.usage
                    ? `
                    <div class="mt-1 flex justify-between">
                        <span>Tokens: ${
                          analysis.usage.total_tokens || "N/A"
                        }</span>
                        <span>Results Analyzed: ${
                          analysis.searchResultsCount || "N/A"
                        }</span>
                    </div>
                `
                    : ""
                }
            `;
      this.analysisContent.appendChild(metadata);
    }
  }

  parseStructuredAnalysis(text) {
    console.log("Raw analysis text:", text); // Debug log

    const lines = text.split("\n");
    let html = "";
    let currentStory = null;
    let inParameterAnalysis = false;
    let userStory = "";
    let foundStructuredContent = false;
    let inTable = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Extract user story
      if (line.startsWith("New User Story:")) {
        foundStructuredContent = true;
        userStory = line.replace("New User Story:", "").trim();
        html += `<div class="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                   <h3 class="text-lg font-semibold text-blue-800">New User Story:</h3>
                   <p class="text-blue-700 mt-1">${userStory}</p>
                 </div>`;
        continue;
      }

      // Check for table header (markdown table format)
      if (line.includes("Story ID") && line.includes("|")) {
        foundStructuredContent = true;
        inTable = true;
        continue;
      }

      // Skip table separator line
      if (line.match(/^\|[\-\s\|]+\|$/)) {
        continue;
      }

      // Parse table row
      if (inTable && line.startsWith("|") && line.endsWith("|")) {
        const cells = line
          .split("|")
          .map((cell) => cell.trim())
          .filter((cell) => cell);

        if (cells.length >= 3) {
          // Finish previous story
          if (currentStory) {
            html += this.formatStoryCard(currentStory);
          }

          currentStory = {
            number: cells[0],
            storyId: cells[1],
            similarityScore: parseFloat(cells[2]) || 0,
            summary: "N/A", // Not provided in simplified format
            project: "N/A", // Not provided in simplified format
            priority: "N/A", // Not provided in simplified format
            risk: "N/A", // Not provided in simplified format
            text: "N/A", // Not provided in simplified format
            parameters: [],
            confidence: null,
          };
        }
        continue;
      }

      // End of table
      if (inTable && !line.startsWith("|") && line !== "") {
        inTable = false;
      }

      // Extract story information (fallback for non-table format)
      if (!inTable && line.match(/^\d+\. Story ID: (.+)/)) {
        foundStructuredContent = true;
        if (currentStory) {
          html += this.formatStoryCard(currentStory);
        }
        currentStory = {
          number: line.match(/^(\d+)\./)[1],
          storyId: line.replace(/^\d+\. Story ID: /, ""),
          parameters: [],
          confidence: null,
        };
        inParameterAnalysis = false;
        continue;
      }

      // Extract story metadata (fallback for non-table format)
      if (currentStory && !inTable) {
        if (line.startsWith("Summary: ")) {
          currentStory.summary = line.replace("Summary: ", "");
          continue;
        }
        if (line.startsWith("Project: ")) {
          currentStory.project = line.replace("Project: ", "");
          continue;
        }
        if (line.startsWith("Priority: ")) {
          currentStory.priority = line.replace("Priority: ", "");
          continue;
        }
        if (line.startsWith("Risk: ")) {
          currentStory.risk = line.replace("Risk: ", "");
          continue;
        }
        if (line.startsWith("Text: ")) {
          currentStory.text = line.replace("Text: ", "");
          continue;
        }
        if (line.startsWith("Similarity Score: ")) {
          currentStory.similarityScore = parseFloat(
            line.replace("Similarity Score: ", "")
          );
          continue;
        }
      }

      // Extract parameter analysis
      if (
        line === "Parameter Analysis:" ||
        line.includes("Parameter Analysis:")
      ) {
        inParameterAnalysis = true;
        continue;
      }

      if (
        inParameterAnalysis &&
        line.startsWith("- ") &&
        line.includes("Score:")
      ) {
        // More flexible regex to handle different score formats
        const paramMatch = line.match(
          /- (.+?): (.+?) (?:Score: |.*?Score )(\d+)\/20/
        );
        if (paramMatch) {
          currentStory.parameters.push({
            name: paramMatch[1],
            description: paramMatch[2],
            score: parseInt(paramMatch[3]),
          });
        }
        continue;
      }

      // Extract overall confidence
      if (currentStory && line.includes("Overall Linkage Confidence:")) {
        const confidenceMatch = line.match(/Overall Linkage Confidence: (\d+)/);
        if (confidenceMatch) {
          currentStory.confidence = parseInt(confidenceMatch[1]);
        }
        inParameterAnalysis = false;
        continue;
      }
    }

    // Add the last story
    if (currentStory) {
      html += this.formatStoryCard(currentStory);
    }

    // Fallback to original formatting if no structured content was found
    if (!foundStructuredContent || html.trim() === "") {
      console.log("Falling back to original formatting");
      return this.formatAnalysisText(text);
    }

    return html;
  }

  formatStoryCard(story) {
    const confidenceColor =
      story.confidence >= 50
        ? "text-green-600"
        : story.confidence >= 30
        ? "text-yellow-600"
        : "text-red-600";

    const parametersHtml = story.parameters
      .map((param) => {
        const scoreColor =
          param.score >= 15
            ? "text-green-600"
            : param.score >= 10
            ? "text-yellow-600"
            : "text-red-600";
        return `
        <div class="mb-2 p-3 bg-gray-50 rounded">
          <div class="flex justify-between items-center">
            <span class="font-medium text-gray-700">${param.name}</span>
            <span class="${scoreColor} font-semibold">${param.score}/20</span>
          </div>
          <p class="text-sm text-gray-600 mt-1">${param.description}</p>
        </div>
      `;
      })
      .join("");

    return `
      <div class="mb-6 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
        <div class="flex justify-between items-start mb-3">
          <div>
            <h3 class="text-lg font-semibold text-gray-800">${story.number}. ${
      story.storyId
    }</h3>
            <p class="text-gray-600">${story.summary || "N/A"}</p>
          </div>
          <div class="text-right">
            <div class="${confidenceColor} font-bold text-lg">${
      story.confidence || 0
    }%</div>
            <div class="text-xs text-gray-500">Confidence</div>
          </div>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3 text-sm">
          <div><span class="font-medium">Project:</span> ${
            story.project || "N/A"
          }</div>
          <div><span class="font-medium">Priority:</span> ${
            story.priority || "N/A"
          }</div>
          <div><span class="font-medium">Risk:</span> ${
            story.risk || "N/A"
          }</div>
          <div><span class="font-medium">Similarity:</span> ${(
            story.similarityScore || 0
          ).toFixed(3)}</div>
        </div>
        
        <div class="mb-3">
          <div class="font-medium text-gray-700 mb-2">Text:</div>
          <div class="text-sm text-gray-600 italic">${story.text || "N/A"}</div>
        </div>
        
        <div>
          <div class="font-medium text-gray-700 mb-2">Parameter Analysis:</div>
          ${parametersHtml}
        </div>
      </div>
    `;
  }

  formatAnalysisText(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>")
      .replace(/^/, "<p>")
      .replace(/$/, "</p>")
      .replace(
        /\|(.+?)\|/g,
        '<table class="table-auto w-full mt-2 mb-2"><tr><th class="border px-2 py-1">$1</th></tr></table>'
      );
  }

  getScoreColor(score) {
    if (score >= 0.8) return "text-green-600";
    if (score >= 0.6) return "text-yellow-600";
    return "text-red-600";
  }

  getPriorityBadge(priority) {
    if (!priority) return "";

    const badgeClass =
      {
        low: "badge-success",
        medium: "badge-warning",
        high: "badge-error",
        critical: "badge-error",
      }[priority.toLowerCase()] || "badge-primary";

    return `<span class="badge ${badgeClass}">${priority}</span>`;
  }

  getRiskBadge(risk) {
    if (!risk) return "";

    const badgeClass =
      {
        low: "badge-success",
        medium: "badge-warning",
        high: "badge-error",
        critical: "badge-error",
      }[risk.toLowerCase()] || "badge-primary";

    return `<span class="badge ${badgeClass}">Risk: ${risk}</span>`;
  }

  truncateText(text, maxLength) {
    if (!text || text.length <= maxLength) return text || "";
    return text.substring(0, maxLength) + "...";
  }

  async performHealthCheck() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/health`);
      const data = await response.json();

      if (data.success && data.data.status === "healthy") {
        this.healthIndicator.className = "w-3 h-3 rounded-full bg-green-500";
      } else {
        this.healthIndicator.className = "w-3 h-3 rounded-full bg-yellow-500";
      }
    } catch (error) {
      this.healthIndicator.className = "w-3 h-3 rounded-full bg-red-500";
    }
  }

  async showHealthModal() {
    this.healthModal.style.display = "block";
    this.healthContent.innerHTML =
      '<div class="text-center"><div class="loading-spinner w-6 h-6 mx-auto"></div><p class="mt-2 text-sm text-gray-600">Checking system health...</p></div>';

    try {
      const response = await fetch(`${this.apiBaseUrl}/health`);
      const data = await response.json();

      this.displayHealthStatus(data);
    } catch (error) {
      this.healthContent.innerHTML = `
                <div class="text-red-600">
                    <i data-lucide="x-circle" class="w-6 h-6 mx-auto mb-2"></i>
                    <p>Failed to check system health: ${error.message}</p>
                </div>
            `;
      this.initializeLucideIcons();
    }
  }

  displayHealthStatus(data) {
    if (!data.success) {
      this.healthContent.innerHTML = `
                <div class="text-red-600">
                    <i data-lucide="x-circle" class="w-6 h-6 mx-auto mb-2"></i>
                    <p>System health check failed</p>
                    <p class="text-sm mt-1">${data.error || "Unknown error"}</p>
                </div>
            `;
      this.initializeLucideIcons();
      return;
    }

    const health = data.data;
    const isHealthy = health.status === "healthy";

    let html = `
            <div class="text-center mb-4">
                <i data-lucide="${isHealthy ? "check-circle" : "alert-circle"}" 
                   class="w-8 h-8 mx-auto mb-2 ${
                     isHealthy ? "text-green-600" : "text-yellow-600"
                   }"></i>
                <h4 class="text-lg font-medium ${
                  isHealthy ? "text-green-800" : "text-yellow-800"
                }">
                    System ${isHealthy ? "Healthy" : "Degraded"}
                </h4>
                <p class="text-sm text-gray-600">Last checked: ${new Date(
                  health.timestamp
                ).toLocaleString()}</p>
            </div>
        `;

    if (health.services) {
      html += '<div class="space-y-3">';

      Object.entries(health.services).forEach(
        ([serviceName, serviceHealth]) => {
          const isServiceHealthy = serviceHealth.status === "healthy";
          html += `
                    <div class="flex items-center justify-between p-2 border rounded">
                        <div class="flex items-center">
                            <div class="w-3 h-3 rounded-full mr-2 ${
                              isServiceHealthy ? "bg-green-500" : "bg-red-500"
                            }"></div>
                            <span class="font-medium capitalize">${serviceName}</span>
                        </div>
                        <span class="text-sm text-gray-600">${
                          serviceHealth.status
                        }</span>
                    </div>
                `;
        }
      );

      html += "</div>";
    }

    this.healthContent.innerHTML = html;
    this.initializeLucideIcons();
  }

  hideHealthModal() {
    this.healthModal.style.display = "none";
  }

  showLoading() {
    this.hideError();
    this.hideResults();
    this.loadingState.style.display = "block";
    this.searchButton.disabled = true;
    this.searchButton.innerHTML =
      '<div class="loading-spinner w-4 h-4 mr-2 inline-block"></div>Searching...';
  }

  hideLoading() {
    this.loadingState.style.display = "none";
    this.searchButton.disabled = false;
    this.searchButton.innerHTML =
      '<i data-lucide="search" class="w-4 h-4 mr-2 inline-block"></i>Search';
    this.initializeLucideIcons();
  }

  showResults() {
    this.resultsSection.style.display = "block";
  }

  hideResults() {
    this.resultsSection.style.display = "none";
    this.analysisSection.style.display = "none";
  }

  showError(message) {
    this.hideLoading();
    this.hideResults();
    this.errorMessage.textContent = message;
    this.errorState.style.display = "block";
  }

  hideError() {
    this.errorState.style.display = "none";
  }
}

// Initialize the app when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new UserStoriesSearchApp();
});
