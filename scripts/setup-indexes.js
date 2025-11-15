const { MongoClient } = require("mongodb");
require("dotenv").config();

async function setupIndexes() {
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db(process.env.DB_NAME);
    const collection = db.collection(process.env.COLLECTION_NAME);

    // Check existing indexes
    const existingIndexes = await collection.indexes();
    console.log(
      "Existing indexes:",
      existingIndexes.map((idx) => idx.name)
    );

    // Create text index for fallback text search
    const textIndexExists = existingIndexes.some(
      (idx) => idx.name === "text_index"
    );

    if (!textIndexExists) {
      console.log("Creating text search index...");
      await collection.createIndex(
        {
          text: "text",
          summary: "text",
          storyId: "text",
          projectName: "text",
          "metadata.tags": "text",
        },
        {
          name: "text_index",
          weights: {
            text: 10,
            summary: 5,
            storyId: 3,
            projectName: 2,
            "metadata.tags": 1,
          },
        }
      );
      console.log("✓ Text search index created");
    } else {
      console.log("✓ Text search index already exists");
    }

    // Test the text search
    console.log("\nTesting text search...");
    const testResults = await collection
      .find(
        { $text: { $search: "user story" } },
        { score: { $meta: "textScore" } }
      )
      .limit(3)
      .toArray();

    console.log(`Found ${testResults.length} results for "user story" query`);
    if (testResults.length > 0) {
      console.log("Sample result:", {
        storyId: testResults[0].storyId,
        text: testResults[0].text?.substring(0, 100) + "...",
        score: testResults[0].score,
      });
    }

    // Test with your radiology query
    console.log("\nTesting radiology-related search...");
    const radiologyResults = await collection
      .find(
        { $text: { $search: "radiology technician worklist" } },
        { score: { $meta: "textScore" } }
      )
      .limit(3)
      .toArray();

    console.log(`Found ${radiologyResults.length} results for radiology query`);
    if (radiologyResults.length > 0) {
      console.log("Sample radiology result:", {
        storyId: radiologyResults[0].storyId,
        text: radiologyResults[0].text?.substring(0, 100) + "...",
        score: radiologyResults[0].score,
      });
    }

    // Try broader terms
    console.log("\nTesting broader search terms...");
    const broadResults = await collection
      .find(
        { $text: { $search: "system user functionality" } },
        { score: { $meta: "textScore" } }
      )
      .limit(5)
      .toArray();

    console.log(`Found ${broadResults.length} results for broad terms`);
    if (broadResults.length > 0) {
      broadResults.forEach((result, index) => {
        console.log(
          `${index + 1}. ${result.storyId}: ${result.text?.substring(0, 80)}...`
        );
      });
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

setupIndexes();
