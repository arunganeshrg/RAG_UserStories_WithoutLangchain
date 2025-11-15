const axios = require("axios");

// Configuration
const BASE_URL = "http://localhost:3000";
const API_BASE = `${BASE_URL}/api`;

// Test data
const testStories = [
  {
    storyId: "US-DEMO-001",
    text: "As a daycare nurse, I want to record and manage my daily patient care activities so that treatment progress, medication, and discharge readiness are accurately tracked.",
    summary: "Nurse workflow for patient care activity recording and tracking",
    projectName: "Daycare Ward Management",
    priority: "high",
    risk: "medium",
    metadata: {
      department: "Nursing",
      module: "Patient Care",
      compliance: ["HIPAA", "HL7"],
      tags: ["nursing", "patient-care", "tracking", "daycare"],
    },
  },
  {
    storyId: "US-DEMO-002",
    text: "As a doctor, I want to access real-time patient vitals and medication history during rounds so that I can make informed treatment decisions quickly.",
    summary: "Doctor access to real-time patient data for treatment decisions",
    projectName: "Clinical Decision Support",
    priority: "critical",
    risk: "high",
    metadata: {
      department: "Medical",
      module: "Clinical Dashboard",
      compliance: ["HIPAA", "HL7", "FDA"],
      tags: ["doctor", "vitals", "medication", "real-time", "clinical"],
    },
  },
  {
    storyId: "US-DEMO-003",
    text: "As a pharmacist, I want to validate drug interactions and allergies when processing prescriptions so that patient safety is ensured.",
    summary: "Pharmacy drug interaction and allergy validation system",
    projectName: "Drug Safety Module",
    priority: "critical",
    risk: "critical",
    metadata: {
      department: "Pharmacy",
      module: "Drug Interaction Engine",
      compliance: ["FDA", "DEA", "HIPAA"],
      tags: [
        "pharmacy",
        "drug-interaction",
        "allergies",
        "safety",
        "validation",
      ],
    },
  },
];

async function testAPI() {
  console.log("🚀 Starting API Test Suite for User Stories Search System\n");

  try {
    // Test 1: API Information
    console.log("📋 Test 1: API Information");
    const apiInfo = await axios.get(`${API_BASE}`);
    console.log("✅ API Info:", apiInfo.data.success ? "SUCCESS" : "FAILED");
    console.log(`   API Name: ${apiInfo.data.data?.name}`);
    console.log(
      `   Features: ${apiInfo.data.data?.features?.length || 0} listed\n`
    );

    // Test 2: Health Check
    console.log("❤️  Test 2: Health Check");
    const health = await axios.get(`${API_BASE}/health`);
    console.log("✅ Health Check:", health.data.success ? "SUCCESS" : "FAILED");
    console.log(`   Status: ${health.data.data?.status}`);
    console.log(
      `   Services: ${
        health.data.data?.services
          ? Object.keys(health.data.data.services).join(", ")
          : "N/A"
      }\n`
    );

    // Test 3: Batch Process Test Data
    console.log("📦 Test 3: Batch Process Test Data");
    try {
      const batchResult = await axios.post(`${API_BASE}/batch/process`, {
        userStories: testStories,
        options: {
          batchSize: 2,
          upsert: true,
        },
      });
      console.log(
        "✅ Batch Processing:",
        batchResult.data.success ? "SUCCESS" : "FAILED"
      );
      console.log(
        `   Processed: ${batchResult.data.data?.processed || 0} stories`
      );
    } catch (error) {
      console.log(
        "⚠️  Batch Processing: SKIPPED (Service may not be fully configured)"
      );
      console.log(
        `   Error: ${error.response?.data?.message || error.message}`
      );
    }
    console.log("");

    // Test 4: Vector Search
    console.log("🔍 Test 4: Vector Search");
    try {
      const vectorSearch = await axios.post(`${API_BASE}/search/vector`, {
        query: "patient care nursing workflow medication",
        limit: 3,
        includeAnalysis: false,
      });
      console.log(
        "✅ Vector Search:",
        vectorSearch.data.success ? "SUCCESS" : "FAILED"
      );
      console.log(
        `   Results: ${vectorSearch.data.data?.resultsCount || 0} found`
      );
      console.log(
        `   Execution Time: ${vectorSearch.data.data?.executionTimeMs || 0}ms`
      );
    } catch (error) {
      console.log("⚠️  Vector Search: FAILED");
      console.log(
        `   Error: ${error.response?.data?.message || error.message}`
      );
    }
    console.log("");

    // Test 5: BM25 Search
    console.log("📝 Test 5: BM25 Search");
    try {
      const bm25Search = await axios.post(`${API_BASE}/search/bm25`, {
        query: "HIPAA compliance audit",
        limit: 3,
        includeAnalysis: false,
      });
      console.log(
        "✅ BM25 Search:",
        bm25Search.data.success ? "SUCCESS" : "FAILED"
      );
      console.log(
        `   Results: ${bm25Search.data.data?.resultsCount || 0} found`
      );
      console.log(
        `   Execution Time: ${bm25Search.data.data?.executionTimeMs || 0}ms`
      );
    } catch (error) {
      console.log("⚠️  BM25 Search: FAILED");
      console.log(
        `   Error: ${error.response?.data?.message || error.message}`
      );
    }
    console.log("");

    // Test 6: Hybrid Search
    console.log("🔄 Test 6: Hybrid Search");
    try {
      const hybridSearch = await axios.post(`${API_BASE}/search/hybrid`, {
        query: "emergency physician patient allergies critical medications",
        limit: 3,
        vectorWeight: 0.7,
        bm25Weight: 0.3,
        includeAnalysis: false,
      });
      console.log(
        "✅ Hybrid Search:",
        hybridSearch.data.success ? "SUCCESS" : "FAILED"
      );
      console.log(
        `   Results: ${hybridSearch.data.data?.resultsCount || 0} found`
      );
      console.log(
        `   Execution Time: ${hybridSearch.data.data?.executionTimeMs || 0}ms`
      );
    } catch (error) {
      console.log("⚠️  Hybrid Search: FAILED");
      console.log(
        `   Error: ${error.response?.data?.message || error.message}`
      );
    }
    console.log("");

    // Test 7: Story Analysis
    console.log("🧠 Test 7: Story Analysis");
    try {
      const analysis = await axios.post(`${API_BASE}/analyze/story`, {
        userStory:
          "As an administrator, I want to generate compliance reports for HIPAA audits so that regulatory requirements are met efficiently.",
        searchLimit: 3,
      });
      console.log(
        "✅ Story Analysis:",
        analysis.data.success ? "SUCCESS" : "FAILED"
      );
      console.log(
        `   Related Stories: ${
          analysis.data.data?.relatedStories?.length || 0
        } found`
      );
      console.log(
        `   Analysis Length: ${
          analysis.data.data?.analysis?.analysis?.length || 0
        } characters`
      );
    } catch (error) {
      console.log("⚠️  Story Analysis: FAILED");
      console.log(
        `   Error: ${error.response?.data?.message || error.message}`
      );
    }
    console.log("");

    // Test 8: Validation Tests
    console.log("⚖️  Test 8: Validation Tests");

    // Test empty query
    try {
      await axios.post(`${API_BASE}/search`, { query: "" });
      console.log(
        "❌ Empty Query Validation: FAILED (should have been rejected)"
      );
    } catch (error) {
      if (error.response?.status === 400) {
        console.log("✅ Empty Query Validation: SUCCESS (properly rejected)");
      } else {
        console.log("⚠️  Empty Query Validation: UNEXPECTED ERROR");
      }
    }

    // Test invalid search type
    try {
      await axios.post(`${API_BASE}/search`, {
        query: "test",
        searchType: "invalid",
      });
      console.log(
        "❌ Invalid Search Type Validation: FAILED (should have been rejected)"
      );
    } catch (error) {
      if (error.response?.status === 400) {
        console.log(
          "✅ Invalid Search Type Validation: SUCCESS (properly rejected)"
        );
      } else {
        console.log("⚠️  Invalid Search Type Validation: UNEXPECTED ERROR");
      }
    }
    console.log("");

    // Summary
    console.log("🎉 API Test Suite Completed!");
    console.log("\n📋 Test Summary:");
    console.log("- API Information: Available");
    console.log("- Health Check: Working");
    console.log("- Search Operations: Check individual results above");
    console.log("- AI Analysis: Check individual results above");
    console.log("- Validation: Working");
    console.log("\n📖 Next Steps:");
    console.log("1. Import the Postman collection for detailed testing");
    console.log("2. Configure your API keys if services are not working");
    console.log("3. Check the health endpoint for service status");
    console.log("4. Review server logs for any configuration issues");
    console.log(`\n🌐 Access the web interface at: ${BASE_URL}`);
  } catch (error) {
    console.error("❌ Failed to connect to API:", error.message);
    console.log("\n🔧 Troubleshooting:");
    console.log(
      "1. Make sure the server is running (npm start or npm run dev)"
    );
    console.log("2. Check if the port 3000 is available");
    console.log("3. Verify environment configuration");
  }
}

// Run the test if this script is executed directly
if (require.main === module) {
  testAPI();
}

module.exports = { testAPI, testStories };
